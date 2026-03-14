import { decimal, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const transactionTypeEnum = pgEnum("transaction_type", [
  "sent",
  "received",
  "wallet_credit",
  "wallet_debit",
]);

export const transactionStatusEnum = pgEnum("transaction_status", [
  "success",
  "failed",
  "pending",
]);

export const transactionsTable = pgTable("transactions", {
  id: text("id").primaryKey(),
  type: transactionTypeEnum("type").notNull(),
  status: transactionStatusEnum("status").notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  note: text("note"),
  senderId: text("sender_id").references(() => usersTable.id),
  senderName: text("sender_name"),
  senderPhone: text("sender_phone"),
  senderUpiId: text("sender_upi_id"),
  recipientId: text("recipient_id").references(() => usersTable.id),
  recipientName: text("recipient_name"),
  recipientPhone: text("recipient_phone"),
  recipientUpiId: text("recipient_upi_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({
  createdAt: true,
});
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;
