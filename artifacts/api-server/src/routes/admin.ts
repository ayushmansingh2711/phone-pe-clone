import { Router } from "express";
import { db, usersTable, transactionsTable, walletsTable } from "@workspace/db";
import { desc, sum, count } from "drizzle-orm";
import { authMiddleware, adminMiddleware, AuthRequest } from "../middlewares/auth.js";

const router = Router();

router.use(authMiddleware, adminMiddleware as any);

router.get("/users", async (req: AuthRequest, res) => {
  try {
    const users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
    res.json(users.map(u => ({
      id: u.id,
      phone: u.phone,
      name: u.name,
      email: u.email,
      upiId: u.upiId,
      isProfileComplete: u.isProfileComplete,
      isAdmin: u.isAdmin,
      hasPin: u.hasPin,
      createdAt: u.createdAt,
    })));
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get users" });
  }
});

router.get("/transactions", async (req: AuthRequest, res) => {
  try {
    const transactions = await db.select().from(transactionsTable)
      .orderBy(desc(transactionsTable.createdAt)).limit(100);

    res.json({
      transactions: transactions.map(t => ({
        id: t.id,
        type: t.type,
        amount: parseFloat(t.amount),
        status: t.status,
        note: t.note,
        senderName: t.senderName,
        senderPhone: t.senderPhone,
        recipientName: t.recipientName,
        recipientPhone: t.recipientPhone,
        createdAt: t.createdAt,
      })),
      total: transactions.length,
      page: 1,
      limit: 100,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get transactions" });
  }
});

router.get("/stats", async (req: AuthRequest, res) => {
  try {
    const users = await db.select({ count: count() }).from(usersTable);
    const transactions = await db.select({ count: count() }).from(transactionsTable);

    res.json({
      totalUsers: users[0]?.count || 0,
      totalTransactions: transactions[0]?.count || 0,
      totalVolume: 0,
      activeUsers: users[0]?.count || 0,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get stats" });
  }
});

export default router;
