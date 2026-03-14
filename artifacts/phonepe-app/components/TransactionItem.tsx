import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { Transaction } from "@/store/transactionSlice";

function formatAmount(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function getTypeConfig(type: Transaction["type"]) {
  switch (type) {
    case "sent": return { icon: "arrow-up-circle" as const, color: Colors.sent, label: "Sent" };
    case "received": return { icon: "arrow-down-circle" as const, color: Colors.received, label: "Received" };
    case "wallet_credit": return { icon: "add-circle" as const, color: Colors.received, label: "Added" };
    case "wallet_debit": return { icon: "remove-circle" as const, color: Colors.sent, label: "Deducted" };
  }
}

interface Props {
  transaction: Transaction;
  showDetail?: boolean;
}

export default function TransactionItem({ transaction, showDetail }: Props) {
  const config = getTypeConfig(transaction.type);
  const isSent = transaction.type === "sent" || transaction.type === "wallet_debit";
  const counterparty = isSent
    ? (transaction.recipientName || transaction.recipientPhone || transaction.recipientUpiId || "Unknown")
    : (transaction.senderName || transaction.senderPhone || transaction.senderUpiId || "Wallet");

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => router.push({ pathname: "/transaction-detail", params: { id: transaction.id } })}
      activeOpacity={0.7}
    >
      <View style={[styles.iconBg, { backgroundColor: `${config.color}15` }]}>
        <Ionicons name={config.icon} size={24} color={config.color} />
      </View>

      <View style={styles.info}>
        <Text style={styles.counterparty} numberOfLines={1}>{counterparty}</Text>
        <Text style={styles.meta}>
          {config.label} • {formatDate(transaction.createdAt)}
        </Text>
        {transaction.note ? (
          <Text style={styles.note} numberOfLines={1}>{transaction.note}</Text>
        ) : null}
      </View>

      <View style={styles.amountSection}>
        <Text style={[styles.amount, { color: config.color }]}>
          {isSent ? "-" : "+"}{formatAmount(transaction.amount)}
        </Text>
        <View style={[styles.statusBadge, transaction.status === "failed" && styles.failedBadge]}>
          <Text style={[styles.statusText, transaction.status === "failed" && styles.failedText]}>
            {transaction.status}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "white", borderRadius: 16, padding: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  iconBg: {
    width: 48, height: 48, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  info: { flex: 1, gap: 3 },
  counterparty: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textTertiary },
  amountSection: { alignItems: "flex-end", gap: 4 },
  amount: { fontSize: 16, fontFamily: "Inter_700Bold" },
  statusBadge: {
    backgroundColor: `${Colors.success}15`,
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2,
  },
  failedBadge: { backgroundColor: `${Colors.error}15` },
  statusText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: Colors.success, textTransform: "capitalize" },
  failedText: { color: Colors.error },
});
