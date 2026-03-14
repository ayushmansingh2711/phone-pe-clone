import { boolean, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  phone: varchar("phone", { length: 20 }).notNull().unique(),
  name: text("name"),
  email: text("email"),
  upiId: text("upi_id").notNull().unique(),
  avatarUrl: text("avatar_url"),
  isProfileComplete: boolean("is_profile_complete").default(false).notNull(),
  isAdmin: boolean("is_admin").default(false).notNull(),
  pin: text("pin"),
  hasPin: boolean("has_pin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
