import { Router } from "express";
import { db, usersTable, walletsTable, transactionsTable, notificationsTable, paymentRequestsTable } from "@workspace/db";
import { eq, and, or } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";
import { generateId } from "../lib/auth.js";

const router = Router();

async function simulatePayment(amount: number): Promise<boolean> {
  await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
  return Math.random() > 0.05;
}

router.post("/send", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { recipientUpiId, recipientPhone, amount, note, paymentSource } = req.body;

    if (!amount || amount <= 0) {
      res.status(400).json({ error: "Bad Request", message: "Invalid amount" });
      return;
    }

    if (!recipientUpiId && !recipientPhone) {
      res.status(400).json({ error: "Bad Request", message: "Recipient UPI ID or phone required" });
      return;
    }

    const sender = req.user!;

    let recipients = await db.select().from(usersTable)
      .where(
        recipientUpiId
          ? eq(usersTable.upiId, recipientUpiId)
          : eq(usersTable.phone, recipientPhone)
      ).limit(1);

    if (!recipients[0]) {
      res.status(404).json({ error: "Not Found", message: "Recipient not found" });
      return;
    }
    const recipient = recipients[0];

    if (recipient.id === sender.id) {
      res.status(400).json({ error: "Bad Request", message: "Cannot send money to yourself" });
      return;
    }

    const senderWallets = await db.select().from(walletsTable)
      .where(eq(walletsTable.userId, sender.id)).limit(1);
    const senderWallet = senderWallets[0];

    if (!senderWallet || parseFloat(senderWallet.balance) < amount) {
      res.status(400).json({ error: "Bad Request", message: "Insufficient balance" });
      return;
    }

    const paymentSuccess = await simulatePayment(amount);
    const status = paymentSuccess ? "success" : "failed";
    const transactionId = generateId();

    if (paymentSuccess) {
      const newSenderBalance = parseFloat(senderWallet.balance) - amount;
      await db.update(walletsTable)
        .set({ balance: newSenderBalance.toFixed(2), updatedAt: new Date() })
        .where(eq(walletsTable.userId, sender.id));

      const recipientWallets = await db.select().from(walletsTable)
        .where(eq(walletsTable.userId, recipient.id)).limit(1);
      if (recipientWallets[0]) {
        const newRecipientBalance = parseFloat(recipientWallets[0].balance) + amount;
        await db.update(walletsTable)
          .set({ balance: newRecipientBalance.toFixed(2), updatedAt: new Date() })
          .where(eq(walletsTable.userId, recipient.id));
      }

      await db.insert(transactionsTable).values([
        {
          id: transactionId,
          type: "sent",
          status: "success",
          amount: amount.toFixed(2),
          note,
          senderId: sender.id,
          senderName: sender.name,
          senderPhone: sender.phone,
          senderUpiId: sender.upiId,
          recipientId: recipient.id,
          recipientName: recipient.name,
          recipientPhone: recipient.phone,
          recipientUpiId: recipient.upiId,
        },
        {
          id: generateId(),
          type: "received",
          status: "success",
          amount: amount.toFixed(2),
          note,
          senderId: sender.id,
          senderName: sender.name,
          senderPhone: sender.phone,
          senderUpiId: sender.upiId,
          recipientId: recipient.id,
          recipientName: recipient.name,
          recipientPhone: recipient.phone,
          recipientUpiId: recipient.upiId,
        },
      ]);

      await db.insert(notificationsTable).values([
        {
          id: generateId(),
          userId: sender.id,
          type: "payment_sent",
          title: "Payment Sent",
          body: `₹${amount.toLocaleString("en-IN")} sent to ${recipient.name || recipient.phone}`,
          isRead: false,
        },
        {
          id: generateId(),
          userId: recipient.id,
          type: "payment_received",
          title: "Payment Received",
          body: `₹${amount.toLocaleString("en-IN")} received from ${sender.name || sender.phone}`,
          isRead: false,
        },
      ]);
    } else {
      await db.insert(transactionsTable).values({
        id: transactionId,
        type: "sent",
        status: "failed",
        amount: amount.toFixed(2),
        note,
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
        userId: sender.id,
        type: "payment_failed",
        title: "Payment Failed",
        body: `Payment of ₹${amount.toLocaleString("en-IN")} to ${recipient.name || recipient.phone} failed`,
        isRead: false,
      });
    }

    res.json({
      success: paymentSuccess,
      transactionId,
      status,
      amount,
      recipientName: recipient.name || recipient.phone,
      note,
      timestamp: new Date().toISOString(),
      message: paymentSuccess ? "Payment successful" : "Payment failed. Please try again.",
    });
  } catch (error) {
    console.error("Send payment error:", error);
    res.status(500).json({ error: "Internal Server Error", message: "Payment failed" });
  }
});

router.post("/request", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { fromUpiId, fromPhone, amount, note } = req.body;

    if (!amount || amount <= 0) {
      res.status(400).json({ error: "Bad Request", message: "Invalid amount" });
      return;
    }

    const requester = req.user!;

    let targets = await db.select().from(usersTable)
      .where(
        fromUpiId ? eq(usersTable.upiId, fromUpiId) : eq(usersTable.phone, fromPhone)
      ).limit(1);

    if (!targets[0]) {
      res.status(404).json({ error: "Not Found", message: "User not found" });
      return;
    }
    const target = targets[0];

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
      await db.update(paymentRequestsTable)
        .set({ status: "rejected", updatedAt: new Date() })
        .where(eq(paymentRequestsTable.id, requestId));

      await db.insert(notificationsTable).values({
        id: generateId(),
        userId: request.toUserId,
        type: "request_rejected",
        title: "Payment Request Rejected",
        body: "Your payment request was rejected",
        isRead: false,
      });

      res.json({
        success: false,
        status: "failed",
        amount: parseFloat(request.amount),
        timestamp: new Date().toISOString(),
        message: "Payment request rejected",
      });
      return;
    }

    const amount = parseFloat(request.amount);
    const senderWallets = await db.select().from(walletsTable)
      .where(eq(walletsTable.userId, req.userId!)).limit(1);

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

      const recipientWallets = await db.select().from(walletsTable)
        .where(eq(walletsTable.userId, request.toUserId)).limit(1);
      if (recipientWallets[0]) {
        const newRecipientBal = parseFloat(recipientWallets[0].balance) + amount;
        await db.update(walletsTable).set({ balance: newRecipientBal.toFixed(2), updatedAt: new Date() })
          .where(eq(walletsTable.userId, request.toUserId));
      }

      await db.update(paymentRequestsTable)
        .set({ status: "accepted", updatedAt: new Date() })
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

router.get("/requests", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const requests = await db.select().from(paymentRequestsTable)
      .where(and(
        eq(paymentRequestsTable.fromUserId, req.userId!),
        eq(paymentRequestsTable.status, "pending")
      ))
      .orderBy(paymentRequestsTable.createdAt);

    const enriched = await Promise.all(requests.map(async (r) => {
      const toUsers = await db.select().from(usersTable).where(eq(usersTable.id, r.toUserId)).limit(1);
      const fromUsers = await db.select().from(usersTable).where(eq(usersTable.id, r.fromUserId)).limit(1);
      const to = toUsers[0];
      const from = fromUsers[0];
      return {
        id: r.id,
        fromUser: { id: from?.id, name: from?.name, phone: from?.phone, upiId: from?.upiId },
        toUser: { id: to?.id, name: to?.name, phone: to?.phone, upiId: to?.upiId },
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
