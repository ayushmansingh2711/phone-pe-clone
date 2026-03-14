import { Router } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, or, desc, and } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";

const router = Router();

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { type, page = "1", limit = "20" } = req.query as {
      type?: string;
      page?: string;
      limit?: string;
    };

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, parseInt(limit));
    const offset = (pageNum - 1) * limitNum;

    let whereClause;
    if (type === "sent") {
      whereClause = eq(transactionsTable.senderId, req.userId!);
    } else if (type === "received") {
      whereClause = eq(transactionsTable.recipientId, req.userId!);
    } else {
      whereClause = or(
        eq(transactionsTable.senderId, req.userId!),
        eq(transactionsTable.recipientId, req.userId!)
      );
    }

    const transactions = await db
      .select()
      .from(transactionsTable)
      .where(whereClause)
      .orderBy(desc(transactionsTable.createdAt))
      .limit(limitNum)
      .offset(offset);

    const total = transactions.length;

    res.json({
      transactions: transactions.map(t => ({
        id: t.id,
        type: t.type,
        amount: parseFloat(t.amount),
        status: t.status,
        note: t.note,
        senderName: t.senderName,
        senderPhone: t.senderPhone,
        senderUpiId: t.senderUpiId,
        recipientName: t.recipientName,
        recipientPhone: t.recipientPhone,
        recipientUpiId: t.recipientUpiId,
        createdAt: t.createdAt,
      })),
      total,
      page: pageNum,
      limit: limitNum,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get transactions" });
  }
});

router.get("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const transactions = await db
      .select()
      .from(transactionsTable)
      .where(
        and(
          eq(transactionsTable.id, id),
          or(
            eq(transactionsTable.senderId, req.userId!),
            eq(transactionsTable.recipientId, req.userId!)
          )
        )
      )
      .limit(1);

    if (!transactions[0]) {
      res.status(404).json({ error: "Not Found", message: "Transaction not found" });
      return;
    }

    const t = transactions[0];
    res.json({
      id: t.id,
      type: t.type,
      amount: parseFloat(t.amount),
      status: t.status,
      note: t.note,
      senderName: t.senderName,
      senderPhone: t.senderPhone,
      senderUpiId: t.senderUpiId,
      recipientName: t.recipientName,
      recipientPhone: t.recipientPhone,
      recipientUpiId: t.recipientUpiId,
      createdAt: t.createdAt,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get transaction" });
  }
});

export default router;
