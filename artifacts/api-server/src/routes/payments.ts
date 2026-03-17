import { Router } from "express";
import { db, usersTable, walletsTable, transactionsTable, notificationsTable, paymentRequestsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";
import { generateId } from "../lib/auth.js";

const router = Router();

async function simulatePayment(amount: number): Promise<boolean> {
  await new Promise(resolve => setTimeout(resolve, 600 + Math.random() * 900));
  return Math.random() > 0.05; // 95% success
}

// POST /payments/send — works with internal Phone Pay users AND external UPI IDs
router.post("/send", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { recipientUpiId, recipientPhone, amount, note } = req.body;

    if (!amount || amount <= 0) {
      res.status(400).json({ error: "Bad Request", message: "Invalid amount" });
      return;
    }

    if (!recipientUpiId && !recipientPhone) {
      res.status(400).json({ error: "Bad Request", message: "Recipient UPI ID or phone required" });
      return;
    }

    const sender = req.user!;

    // Try to find internal recipient
    let recipient: any = null;
    if (recipientUpiId) {
      const rows = await db.select().from(usersTable).where(eq(usersTable.upiId, recipientUpiId)).limit(1);
      recipient = rows[0] || null;
    } else if (recipientPhone) {
      const cleaned = recipientPhone.replace(/\D/g, "").slice(-10);
      const rows = await db.select().from(usersTable).where(eq(usersTable.phone, cleaned)).limit(1);
      recipient = rows[0] || null;
    }

    // Block self-payment
    if (recipient && recipient.id === sender.id) {
      res.status(400).json({ error: "Bad Request", message: "Cannot send money to yourself" });
      return;
    }

    // Check sender balance
    const senderWallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, sender.id)).limit(1);
    const senderWallet = senderWallets[0];

    if (!senderWallet || parseFloat(senderWallet.balance) < amount) {
      res.status(400).json({ error: "Bad Request", message: "Insufficient balance" });
      return;
    }

    const paymentSuccess = await simulatePayment(amount);
    const status = paymentSuccess ? "success" : "failed";
    const transactionId = generateId();

    // Determine final display info for the counterparty
    const finalUpiId = recipientUpiId || (recipient?.upiId) || (recipientPhone ? `${recipientPhone}@phonepay` : "external@upi");
    const finalName = recipient?.name || null;
    const finalPhone = recipient?.phone || recipientPhone || null;
    const finalId = recipient?.id || null;

    if (paymentSuccess) {
      // Debit sender
      const newSenderBalance = parseFloat(senderWallet.balance) - amount;
      await db.update(walletsTable)
        .set({ balance: newSenderBalance.toFixed(2), updatedAt: new Date() })
        .where(eq(walletsTable.userId, sender.id));

      // Credit internal recipient if they exist
      if (recipient) {
        const recipientWallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, recipient.id)).limit(1);
        if (recipientWallets[0]) {
          const newRecipientBalance = parseFloat(recipientWallets[0].balance) + amount;
          await db.update(walletsTable)
            .set({ balance: newRecipientBalance.toFixed(2), updatedAt: new Date() })
            .where(eq(walletsTable.userId, recipient.id));
        }

        // "Received" record for internal recipient
        await db.insert(transactionsTable).values({
          id: generateId(),
          type: "received",
          status: "success",
          amount: amount.toFixed(2),
          note: note || null,
          senderId: sender.id,
          senderName: sender.name,
          senderPhone: sender.phone,
          senderUpiId: sender.upiId,
          recipientId: recipient.id,
          recipientName: recipient.name,
          recipientPhone: recipient.phone,
          recipientUpiId: recipient.upiId,
        });

        await db.insert(notificationsTable).values({
          id: generateId(),
          userId: recipient.id,
          type: "payment_received",
          title: "Payment Received",
          body: `₹${amount.toLocaleString("en-IN")} received from ${sender.name || sender.phone}`,
          isRead: false,
        });
      }

      // "Sent" record for sender
      await db.insert(transactionsTable).values({
        id: transactionId,
        type: "sent",
        status: "success",
        amount: amount.toFixed(2),
        note: note || null,
        senderId: sender.id,
        senderName: sender.name,
        senderPhone: sender.phone,
        senderUpiId: sender.upiId,
        recipientId: finalId,
        recipientName: finalName,
        recipientPhone: finalPhone,
        recipientUpiId: finalUpiId,
      });

      await db.insert(notificationsTable).values({
        id: generateId(),
        userId: sender.id,
        type: "payment_sent",
        title: "Payment Sent",
        body: `₹${amount.toLocaleString("en-IN")} sent to ${finalName || finalPhone || finalUpiId}`,
        isRead: false,
      });
    } else {
      // Failed transaction record
      await db.insert(transactionsTable).values({
        id: transactionId,
        type: "sent",
        status: "failed",
        amount: amount.toFixed(2),
        note: note || null,
        senderId: sender.id,
        senderName: sender.name,
        senderPhone: sender.phone,
        senderUpiId: sender.upiId,
        recipientId: finalId,
        recipientName: finalName,
        recipientPhone: finalPhone,
        recipientUpiId: finalUpiId,
      });

      await db.insert(notificationsTable).values({
        id: generateId(),
        userId: sender.id,
        type: "payment_failed",
        title: "Payment Failed",
        body: `Payment of ₹${amount.toLocaleString("en-IN")} to ${finalName || finalPhone || finalUpiId} failed`,
        isRead: false,
      });
    }

    res.json({
      success: paymentSuccess,
      transactionId,
      status,
      amount,
      recipientName: finalName || finalPhone || finalUpiId,
      recipientUpiId: finalUpiId,
      note: note || null,
      timestamp: new Date().toISOString(),
      message: paymentSuccess ? "Payment successful" : "Payment failed. Please try again.",
    });
  } catch (error) {
    console.error("Send payment error:", error);
    res.status(500).json({ error: "Internal Server Error", message: "Payment failed" });
  }
});

// POST /payments/request
router.post("/request", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { fromUpiId, fromPhone, amount, note } = req.body;

    if (!amount || amount <= 0) {
      res.status(400).json({ error: "Bad Request", message: "Invalid amount" });
      return;
    }

    const requester = req.user!;

    let target: any = null;
    if (fromUpiId) {
      const rows = await db.select().from(usersTable).where(eq(usersTable.upiId, fromUpiId)).limit(1);
      target = rows[0] || null;
    } else if (fromPhone) {
      const cleaned = fromPhone.replace(/\D/g, "").slice(-10);
      const rows = await db.select().from(usersTable).where(eq(usersTable.phone, cleaned)).limit(1);
      target = rows[0] || null;
    }

    if (!target) {
      res.status(404).json({ error: "Not Found", message: "User not found" });
      return;
    }

    const requestId = generateId();
    await db.insert(paymentRequestsTable).values({
      id: requestId,
      fromUserId: target.id,
      toUserId: requester.id,
      amount: amount.toFixed(2),
      note,
      status: "pending",
    });

    await db.insert(notificationsTable).values({
      id: generateId(),
      userId: target.id,
      type: "payment_request",
      title: "Payment Requested",
      body: `${requester.name || requester.phone} requested ₹${amount.toLocaleString("en-IN")} from you`,
      isRead: false,
    });

    res.json({
      id: requestId,
      fromUser: { id: target.id, name: target.name, phone: target.phone, upiId: target.upiId },
      toUser: { id: requester.id, name: requester.name, phone: requester.phone, upiId: requester.upiId },
      amount,
      note,
      status: "pending",
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Request payment error:", error);
    res.status(500).json({ error: "Internal Server Error", message: "Failed to create request" });
  }
});

// POST /payments/request/:requestId/respond
router.post("/request/:requestId/respond", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { requestId } = req.params;
    const { action } = req.body;

    const requests = await db.select().from(paymentRequestsTable)
      .where(and(eq(paymentRequestsTable.id, requestId), eq(paymentRequestsTable.fromUserId, req.userId!)))
      .limit(1);

    if (!requests[0] || requests[0].status !== "pending") {
      res.status(404).json({ error: "Not Found", message: "Payment request not found" });
      return;
    }

    const request = requests[0];

    if (action === "reject") {
      await db.update(paymentRequestsTable).set({ status: "rejected", updatedAt: new Date() })
        .where(eq(paymentRequestsTable.id, requestId));

      await db.insert(notificationsTable).values({
        id: generateId(),
        userId: request.toUserId,
        type: "request_rejected",
        title: "Payment Request Rejected",
        body: "Your payment request was rejected",
        isRead: false,
      });

      res.json({ success: false, status: "failed", message: "Payment request rejected" });
      return;
    }

    const amount = parseFloat(request.amount);
    const senderWallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, req.userId!)).limit(1);

    if (!senderWallets[0] || parseFloat(senderWallets[0].balance) < amount) {
      res.status(400).json({ error: "Bad Request", message: "Insufficient balance" });
      return;
    }

    const paymentSuccess = await simulatePayment(amount);
    const transactionId = generateId();

    if (paymentSuccess) {
      const newBalance = parseFloat(senderWallets[0].balance) - amount;
      await db.update(walletsTable).set({ balance: newBalance.toFixed(2), updatedAt: new Date() })
        .where(eq(walletsTable.userId, req.userId!));

      const recipientWallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, request.toUserId)).limit(1);
      if (recipientWallets[0]) {
        const newRecipientBal = parseFloat(recipientWallets[0].balance) + amount;
        await db.update(walletsTable).set({ balance: newRecipientBal.toFixed(2), updatedAt: new Date() })
          .where(eq(walletsTable.userId, request.toUserId));
      }

      await db.update(paymentRequestsTable).set({ status: "accepted", updatedAt: new Date() })
        .where(eq(paymentRequestsTable.id, requestId));

      await db.insert(notificationsTable).values({
        id: generateId(),
        userId: request.toUserId,
        type: "request_accepted",
        title: "Payment Request Accepted",
        body: `Your payment request of ₹${amount.toLocaleString("en-IN")} was accepted`,
        isRead: false,
      });
    }

    res.json({
      success: paymentSuccess,
      transactionId,
      status: paymentSuccess ? "success" : "failed",
      amount,
      timestamp: new Date().toISOString(),
      message: paymentSuccess ? "Payment sent" : "Payment failed",
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to respond to request" });
  }
});

// GET /payments/requests
router.get("/requests", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const requests = await db.select().from(paymentRequestsTable)
      .where(and(eq(paymentRequestsTable.fromUserId, req.userId!), eq(paymentRequestsTable.status, "pending")))
      .orderBy(paymentRequestsTable.createdAt);

    const enriched = await Promise.all(requests.map(async (r) => {
      const toUsers = await db.select().from(usersTable).where(eq(usersTable.id, r.toUserId)).limit(1);
      const fromUsers = await db.select().from(usersTable).where(eq(usersTable.id, r.fromUserId)).limit(1);
      return {
        id: r.id,
        fromUser: fromUsers[0] ? { id: fromUsers[0].id, name: fromUsers[0].name, phone: fromUsers[0].phone, upiId: fromUsers[0].upiId } : null,
        toUser: toUsers[0] ? { id: toUsers[0].id, name: toUsers[0].name, phone: toUsers[0].phone, upiId: toUsers[0].upiId } : null,
        amount: parseFloat(r.amount),
        note: r.note,
        status: r.status,
        createdAt: r.createdAt,
      };
    }));

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get requests" });
  }
});

export default router;
