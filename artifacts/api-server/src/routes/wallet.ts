import { Router } from "express";
import { db, walletsTable, transactionsTable, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";
import { generateId } from "../lib/auth.js";

const router = Router();

router.get("/balance", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const wallets = await db
      .select()
      .from(walletsTable)
      .where(eq(walletsTable.userId, req.userId!))
      .limit(1);

    if (!wallets[0]) {
      res.status(404).json({ error: "Not Found", message: "Wallet not found" });
      return;
    }

    res.json({
      balance: parseFloat(wallets[0].balance),
      currency: wallets[0].currency,
      lastUpdated: wallets[0].updatedAt,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get balance" });
  }
});

router.post("/add-money", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0 || amount > 100000) {
      res.status(400).json({ error: "Bad Request", message: "Invalid amount" });
      return;
    }

    const wallets = await db
      .select()
      .from(walletsTable)
      .where(eq(walletsTable.userId, req.userId!))
      .limit(1);

    if (!wallets[0]) {
      res.status(404).json({ error: "Not Found", message: "Wallet not found" });
      return;
    }

    const newBalance = parseFloat(wallets[0].balance) + amount;

    const updated = await db
      .update(walletsTable)
      .set({ balance: newBalance.toFixed(2), updatedAt: new Date() })
      .where(eq(walletsTable.userId, req.userId!))
      .returning();

    await db.insert(transactionsTable).values({
      id: generateId(),
      type: "wallet_credit",
      status: "success",
      amount: amount.toFixed(2),
      note: "Added to wallet",
      recipientId: req.userId,
      recipientName: req.user!.name,
      recipientPhone: req.user!.phone,
      recipientUpiId: req.user!.upiId,
    });

    await db.insert(notificationsTable).values({
      id: generateId(),
      userId: req.userId!,
      type: "wallet_credit",
      title: "Money Added",
      body: `₹${amount.toLocaleString("en-IN")} added to your wallet`,
      isRead: false,
    });

    res.json({
      balance: parseFloat(updated[0].balance),
      currency: updated[0].currency,
      lastUpdated: updated[0].updatedAt,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to add money" });
  }
});

export default router;
