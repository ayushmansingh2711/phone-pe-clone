import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq, or, ilike } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";
import crypto from "crypto";

const router = Router();

function hashPin(pin: string): string {
  return crypto.createHash("sha256").update(pin).digest("hex");
}

router.get("/me", authMiddleware, async (req: AuthRequest, res) => {
  const user = req.user!;
  res.json({
    id: user.id,
    phone: user.phone,
    name: user.name,
    email: user.email,
    upiId: user.upiId,
    avatarUrl: user.avatarUrl,
    isProfileComplete: user.isProfileComplete,
    isAdmin: user.isAdmin,
    hasPin: user.hasPin,
    createdAt: user.createdAt,
  });
});

router.put("/me", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, email, avatarUrl } = req.body;
    const userId = req.userId!;

    const updated = await db
      .update(usersTable)
      .set({
        name: name || req.user!.name,
        email: email || req.user!.email,
        avatarUrl: avatarUrl || req.user!.avatarUrl,
        isProfileComplete: !!(name || req.user!.name),
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, userId))
      .returning();

    const user = updated[0];
    res.json({
      id: user.id,
      phone: user.phone,
      name: user.name,
      email: user.email,
      upiId: user.upiId,
      avatarUrl: user.avatarUrl,
      isProfileComplete: user.isProfileComplete,
      isAdmin: user.isAdmin,
      hasPin: user.hasPin,
      createdAt: user.createdAt,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: "Internal Server Error", message: "Failed to update profile" });
  }
});

router.post("/setup-pin", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { pin } = req.body;
    if (!pin || !/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ error: "Bad Request", message: "PIN must be 4-6 digits" });
      return;
    }

    await db
      .update(usersTable)
      .set({ pin: hashPin(pin), hasPin: true, updatedAt: new Date() })
      .where(eq(usersTable.id, req.userId!));

    res.json({ success: true, message: "PIN set up successfully" });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to set up PIN" });
  }
});

router.post("/verify-pin", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { pin } = req.body;
    const user = req.user!;

    if (!user.pin || user.pin !== hashPin(pin)) {
      res.status(401).json({ error: "Unauthorized", message: "Invalid PIN" });
      return;
    }

    res.json({ success: true, message: "PIN verified" });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to verify PIN" });
  }
});

router.get("/search", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { query } = req.query as { query: string };
    if (!query) {
      res.status(400).json({ error: "Bad Request", message: "Query is required" });
      return;
    }

    const users = await db
      .select()
      .from(usersTable)
      .where(
        or(
          ilike(usersTable.phone, `%${query}%`),
          ilike(usersTable.upiId, `%${query}%`),
          ilike(usersTable.name, `%${query}%`)
        )
      )
      .limit(5);

    const result = users.find(u => u.id !== req.userId);
    if (!result) {
      res.status(404).json({ error: "Not Found", message: "User not found" });
      return;
    }

    res.json({
      id: result.id,
      name: result.name,
      phone: result.phone,
      upiId: result.upiId,
      avatarUrl: result.avatarUrl,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to search users" });
  }
});

export default router;
