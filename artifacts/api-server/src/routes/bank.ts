import { Router } from "express";
import { db, bankAccountsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";
import { generateId } from "../lib/auth.js";

const router = Router();

router.get("/accounts", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const accounts = await db
      .select()
      .from(bankAccountsTable)
      .where(eq(bankAccountsTable.userId, req.userId!))
      .orderBy(bankAccountsTable.createdAt);

    res.json(accounts.map(a => ({
      id: a.id,
      bankName: a.bankName,
      accountNumber: a.accountNumber,
      ifscCode: a.ifscCode,
      accountHolderName: a.accountHolderName,
      isDefault: a.isDefault,
      createdAt: a.createdAt,
    })));
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get accounts" });
  }
});

router.post("/accounts", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { bankName, accountNumber, ifscCode, accountHolderName } = req.body;
    if (!bankName || !accountNumber || !ifscCode || !accountHolderName) {
      res.status(400).json({ error: "Bad Request", message: "All fields are required" });
      return;
    }

    const existing = await db.select().from(bankAccountsTable)
      .where(eq(bankAccountsTable.userId, req.userId!)).limit(1);
    const isDefault = existing.length === 0;

    const account = await db.insert(bankAccountsTable).values({
      id: generateId(),
      userId: req.userId!,
      bankName,
      accountNumber,
      ifscCode,
      accountHolderName,
      isDefault,
    }).returning();

    res.json({
      id: account[0].id,
      bankName: account[0].bankName,
      accountNumber: account[0].accountNumber,
      ifscCode: account[0].ifscCode,
      accountHolderName: account[0].accountHolderName,
      isDefault: account[0].isDefault,
      createdAt: account[0].createdAt,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to add account" });
  }
});

router.delete("/accounts/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    await db.delete(bankAccountsTable)
      .where(eq(bankAccountsTable.id, id));

    res.json({ success: true, message: "Bank account removed" });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to remove account" });
  }
});

export default router;
