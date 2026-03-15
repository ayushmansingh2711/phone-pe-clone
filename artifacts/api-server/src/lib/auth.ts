import crypto from "crypto";
import { db, usersTable, walletsTable, otpsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export function generateId(): string {
  return crypto.randomUUID();
}

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function generateUpiId(phone: string): string {
  return `${phone}@phonepay`;
}

export async function getUserFromToken(token: string) {
  const users = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, token))
    .limit(1);
  return users[0] || null;
}

export async function createUserWithWallet(phone: string) {
  const userId = generateId();
  const upiId = generateUpiId(phone);

  const newUser = await db.insert(usersTable).values({
    id: userId,
    phone,
    upiId,
    isProfileComplete: false,
    isAdmin: false,
    hasPin: false,
  }).returning();

  const walletId = generateId();
  await db.insert(walletsTable).values({
    id: walletId,
    userId,
    balance: "1000.00",
    currency: "INR",
  });

  return newUser[0];
}

const tokenStore = new Map<string, string>();

export function createSession(userId: string): string {
  const token = generateToken();
  tokenStore.set(token, userId);
  return token;
}

export function getUserIdFromSession(token: string): string | null {
  return tokenStore.get(token) || null;
}

export function deleteSession(token: string): void {
  tokenStore.delete(token);
}
