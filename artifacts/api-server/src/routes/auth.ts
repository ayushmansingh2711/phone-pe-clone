import { Router } from "express";
import { db, usersTable, otpsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import {
  generateId,
  generateOtp,
  createSession,
  deleteSession,
  createUserWithWallet,
} from "../lib/auth.js";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";

const router = Router();

router.post("/send-otp", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone || !/^\d{10}$/.test(phone.replace(/\D/g, ""))) {
      res.status(400).json({ error: "Bad Request", message: "Invalid phone number" });
      return;
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await db.insert(otpsTable).values({
      id: generateId(),
      phone,
      otp,
      expiresAt,
      used: false,
    });

    console.log(`OTP for ${phone}: ${otp}`);

    res.json({
      success: true,
      message: "OTP sent successfully",
      otp,
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    res.status(500).json({ error: "Internal Server Error", message: "Failed to send OTP" });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      res.status(400).json({ error: "Bad Request", message: "Phone and OTP required" });
      return;
    }

    const otps = await db
      .select()
      .from(otpsTable)
      .where(
        and(
          eq(otpsTable.phone, phone),
          eq(otpsTable.otp, otp),
          eq(otpsTable.used, false),
          gt(otpsTable.expiresAt, new Date())
        )
      )
      .orderBy(otpsTable.createdAt)
      .limit(1);

    if (!otps[0]) {
      res.status(400).json({ error: "Bad Request", message: "Invalid or expired OTP" });
      return;
    }

    await db.update(otpsTable).set({ used: true }).where(eq(otpsTable.id, otps[0].id));

    let users = await db.select().from(usersTable).where(eq(usersTable.phone, phone)).limit(1);
    let isNewUser = false;

    if (!users[0]) {
      const newUser = await createUserWithWallet(phone);
      users = [newUser];
      isNewUser = true;
    }

    const user = users[0];
    const token = createSession(user.id);

    res.json({
      token,
      user: {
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
      },
      isNewUser,
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    res.status(500).json({ error: "Internal Server Error", message: "Failed to verify OTP" });
  }
});

router.post("/logout", authMiddleware, async (req: AuthRequest, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(" ")[1];
  if (token) deleteSession(token);
  res.json({ success: true, message: "Logged out successfully" });
});

export default router;
