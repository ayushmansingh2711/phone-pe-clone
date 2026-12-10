import crypto from "node:crypto";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { MongoClient, type Db, type Document } from "mongodb";

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/phonepay";
const port = Number(process.env.PORT || 3001);
const client = new MongoClient(mongoUri);
const app = express();
let database: Db;

type AuthRequest = Request & { user?: Document; userId?: string };
const id = () => crypto.randomUUID();
const hashPin = (pin: string) => crypto.createHash("sha256").update(pin).digest("hex");
const collection = (name: string) => database.collection<Document>(name);

function publicUser(user: Document) {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name ?? null,
    email: user.email ?? null,
    upiId: user.upiId,
    avatarUrl: user.avatarUrl ?? null,
    isProfileComplete: Boolean(user.isProfileComplete),
    isAdmin: Boolean(user.isAdmin),
    hasPin: Boolean(user.hasPin),
    createdAt: user.createdAt,
  };
}

app.use(cors());
app.use(express.json());

async function requireUser(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) {
    res.status(401).json({ error: "Unauthorized", message: "No token provided" });
    return;
  }
  const session = await collection("sessions").findOne({ token, expiresAt: { $gt: new Date() } });
  const user = session ? await collection("users").findOne({ id: session.userId }) : null;
  if (!user) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid or expired token" });
    return;
  }
  req.user = user;
  req.userId = String(user.id);
  next();
}

app.get("/api/health", (_req, res) => res.json({ status: "ok", database: "mongodb" }));

app.post("/api/auth/send-otp", async (req, res) => {
  const phone = String(req.body.phone || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(phone)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid phone number" });
    return;
  }
  const otp = String(crypto.randomInt(100000, 1000000));
  await collection("otps").insertOne({ id: id(), phone, otp, used: false, expiresAt: new Date(Date.now() + 5 * 60_000), createdAt: new Date() });
  console.log(`Demo OTP for ${phone}: ${otp}`);
  res.json({ success: true, message: "Demo OTP generated", otp });
});

app.post("/api/auth/verify-otp", async (req, res) => {
  const phone = String(req.body.phone || "").replace(/\D/g, "");
  const otp = String(req.body.otp || "");
  const otpDoc = await collection("otps").findOne({ phone, otp, used: false, expiresAt: { $gt: new Date() } });
  if (!otpDoc) {
    res.status(400).json({ error: "Bad Request", message: "Invalid or expired OTP" });
    return;
  }
  const marked = await collection("otps").updateOne({ _id: otpDoc._id, used: false }, { $set: { used: true } });
  if (!marked.modifiedCount) {
    res.status(400).json({ error: "Bad Request", message: "OTP has already been used" });
    return;
  }

  let user: Document | null = await collection("users").findOne({ phone });
  const isNewUser = user === null;
  if (user === null) {
    const newUser: Document = { id: id(), phone, name: null, email: null, upiId: `${phone}@phonepay`, avatarUrl: null, isProfileComplete: false, isAdmin: false, hasPin: false, pin: null, createdAt: new Date(), updatedAt: new Date() };
    await collection("users").insertOne(newUser);
    user = newUser;
    await collection("wallets").insertOne({ id: id(), userId: user.id, balance: 1000, currency: "INR", createdAt: new Date(), updatedAt: new Date() });
  }
  const token = crypto.randomBytes(32).toString("hex");
  await collection("sessions").insertOne({ token, userId: user.id, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60_000), createdAt: new Date() });
  res.json({ token, user: publicUser(user), isNewUser });
});

app.post("/api/auth/logout", requireUser, async (req: AuthRequest, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (token) await collection("sessions").deleteOne({ token });
  res.json({ success: true, message: "Logged out" });
});

app.get("/api/users/me", requireUser, (req: AuthRequest, res) => res.json(publicUser(req.user!)));

app.put("/api/users/me", requireUser, async (req: AuthRequest, res) => {
  const name = String(req.body.name ?? req.user!.name ?? "").trim();
  const email = String(req.body.email ?? req.user!.email ?? "").trim();
  const avatarUrl = req.body.avatarUrl ?? req.user!.avatarUrl ?? null;
  await collection("users").updateOne({ id: req.userId }, { $set: { name: name || null, email: email || null, avatarUrl, isProfileComplete: Boolean(name), updatedAt: new Date() } });
  const user = await collection("users").findOne({ id: req.userId });
  res.json(publicUser(user!));
});

app.post("/api/users/setup-pin", requireUser, async (req: AuthRequest, res) => {
  const pin = String(req.body.pin || "");
  if (!/^\d{4,6}$/.test(pin)) {
    res.status(400).json({ error: "Bad Request", message: "PIN must be 4-6 digits" });
    return;
  }
  await collection("users").updateOne({ id: req.userId }, { $set: { pin: hashPin(pin), hasPin: true, updatedAt: new Date() } });
  res.json({ success: true, message: "PIN set up successfully" });
});

app.post("/api/users/verify-pin", requireUser, (req: AuthRequest, res) => {
  if (!req.user!.pin || req.user!.pin !== hashPin(String(req.body.pin || ""))) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid PIN" });
    return;
  }
  res.json({ success: true, message: "PIN verified" });
});

app.get("/api/users/search", requireUser, async (req: AuthRequest, res) => {
  const query = String(req.query.query || "").trim();
  if (!query) {
    res.status(400).json({ error: "Bad Request", message: "Query is required" });
    return;
  }
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const user = await collection("users").findOne({ id: { $ne: req.userId }, $or: [{ phone: { $regex: escaped, $options: "i" } }, { upiId: { $regex: escaped, $options: "i" } }, { name: { $regex: escaped, $options: "i" } }] });
  if (!user) {
    res.status(404).json({ error: "Not Found", message: "User not found" });
    return;
  }
  res.json({ id: user.id, name: user.name, phone: user.phone, upiId: user.upiId, avatarUrl: user.avatarUrl });
});

app.get("/api/wallet/balance", requireUser, async (req: AuthRequest, res) => {
  const wallet = await collection("wallets").findOne({ userId: req.userId });
  if (!wallet) {
    res.status(404).json({ error: "Not Found", message: "Wallet not found" });
    return;
  }
  res.json({ balance: wallet.balance, currency: wallet.currency || "INR", lastUpdated: wallet.updatedAt });
});

app.post("/api/wallet/add-money", requireUser, async (req: AuthRequest, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    res.status(400).json({ error: "Bad Request", message: "Invalid amount" });
    return;
  }
  const wallet = await collection("wallets").findOneAndUpdate({ userId: req.userId }, { $inc: { balance: amount }, $set: { updatedAt: new Date() } }, { returnDocument: "after" });
  if (!wallet) {
    res.status(404).json({ error: "Not Found", message: "Wallet not found" });
    return;
  }
  await collection("transactions").insertOne({ id: id(), type: "wallet_credit", status: "success", amount, note: "Added to wallet", recipientId: req.userId, recipientName: req.user!.name, recipientPhone: req.user!.phone, recipientUpiId: req.user!.upiId, createdAt: new Date() });
  res.json({ balance: wallet.balance, currency: wallet.currency || "INR", lastUpdated: wallet.updatedAt });
});

app.post("/api/payments/send", requireUser, async (req: AuthRequest, res) => {
  const amount = Number(req.body.amount);
  const recipientUpiId = String(req.body.recipientUpiId || "");
  const recipientPhone = String(req.body.recipientPhone || "");
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000 || (!recipientUpiId && !recipientPhone)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid amount or recipient" });
    return;
  }
  const recipient = recipientUpiId ? await collection("users").findOne({ upiId: recipientUpiId }) : await collection("users").findOne({ phone: recipientPhone.replace(/\D/g, "").slice(-10) });
  if (recipient?.id === req.userId) {
    res.status(400).json({ error: "Bad Request", message: "Cannot send money to yourself" });
    return;
  }
  const success = Math.random() > 0.05;
  const wallet = success ? await collection("wallets").findOneAndUpdate({ userId: req.userId, balance: { $gte: amount } }, { $inc: { balance: -amount }, $set: { updatedAt: new Date() } }, { returnDocument: "after" }) : null;
  if (success && !wallet) {
    res.status(400).json({ error: "Bad Request", message: "Insufficient balance" });
    return;
  }
  const transactionId = id();
  const transaction = {
    id: transactionId,
    type: "sent",
    status: success ? "success" : "failed",
    amount,
    note: req.body.note || null,
    senderId: req.userId,
    senderName: req.user!.name,
    senderPhone: req.user!.phone,
    senderUpiId: req.user!.upiId,
    recipientId: recipient?.id || null,
    recipientName: recipient?.name || req.body.recipientName || null,
    recipientPhone: recipient?.phone || recipientPhone || null,
    recipientUpiId: recipientUpiId || recipient?.upiId || null,
    createdAt: new Date(),
  };
  await collection("transactions").insertOne(transaction);
  if (success && recipient) {
    await collection("wallets").updateOne({ userId: recipient.id }, { $inc: { balance: amount }, $set: { updatedAt: new Date() } });
  }
  res.json({ success, message: success ? "Payment successful" : "Payment failed", transactionId, transaction, balance: wallet?.balance });
});

app.get("/api/transactions", requireUser, async (req: AuthRequest, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter: Document = { $or: [{ senderId: req.userId }, { recipientId: req.userId }] };
  if (req.query.type && req.query.type !== "all") filter.type = req.query.type;
  const transactions = await collection("transactions").find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
  res.json({ transactions, total: await collection("transactions").countDocuments(filter), page, limit });
});

app.get("/api/transactions/:id", requireUser, async (req: AuthRequest, res) => {
  const transaction = await collection("transactions").findOne({ id: req.params.id, $or: [{ senderId: req.userId }, { recipientId: req.userId }] });
  if (!transaction) {
    res.status(404).json({ error: "Not Found", message: "Transaction not found" });
    return;
  }
  res.json(transaction);
});

app.get("/api/notifications", requireUser, async (req: AuthRequest, res) => {
  const notifications = await collection("notifications").find({ userId: req.userId }).sort({ createdAt: -1 }).limit(100).toArray();
  res.json(notifications);
});

app.post("/api/notifications/:id/read", requireUser, async (req: AuthRequest, res) => {
  await collection("notifications").updateOne({ id: req.params.id, userId: req.userId }, { $set: { isRead: true } });
  res.json({ success: true });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Mongo API error:", error);
  res.status(500).json({ error: "Internal Server Error", message: "The local API could not complete the request" });
});

await client.connect();
database = client.db();
await Promise.all([
  collection("users").createIndex({ phone: 1 }, { unique: true }),
  collection("users").createIndex({ upiId: 1 }, { unique: true }),
  collection("sessions").createIndex({ token: 1 }, { unique: true }),
  collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  collection("otps").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  collection("transactions").createIndex({ id: 1 }, { unique: true }),
]);
app.listen(port, "0.0.0.0", () => console.log(`MongoDB API listening on port ${port} (${mongoUri})`));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => { void client.close().finally(() => process.exit(0)); });
}
