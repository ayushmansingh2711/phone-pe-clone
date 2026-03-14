import { Router } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth.js";

const router = Router();

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const notifications = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.userId, req.userId!))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(50);

    res.json(notifications.map(n => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      data: n.data,
      isRead: n.isRead,
      createdAt: n.createdAt,
    })));
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to get notifications" });
  }
});

router.post("/:id/read", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    await db
      .update(notificationsTable)
      .set({ isRead: true })
      .where(eq(notificationsTable.id, id));

    res.json({ success: true, message: "Notification marked as read" });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", message: "Failed to mark notification" });
  }
});

export default router;
