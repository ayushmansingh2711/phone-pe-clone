import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Transaction } from "@/store/transactionSlice";

function formatAmount(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000 * 1) return "1 day ago";
  if (diff < 86400000 * 2) return "2 days ago";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function maskName(name: string): string {
  if (!name) return "Unknown";
  // If it looks like a phone number, mask it
  if (/^\d{10}$/.test(name)) {
    return "XXXXXX" + name.slice(-4);
  }
  // If it's a UPI ID, mask it
  if (name.includes("@")) {
    const parts = name.split("@");
    const masked = "XXXXXXXX" + parts[0].slice(-4);
    return masked;
  }
  // Full merchant name — keep as is (uppercase)
  return name.toUpperCase();
}

interface Props {
  transaction: Transaction;
}

export default function TransactionItem({ transaction }: Props) {
  const isSent = transaction.type === "sent" || transaction.type === "wallet_debit";
  const isReceived = transaction.type === "received" || transaction.type === "wallet_credit";
  const isFailed = transaction.status === "failed";
  const isPending = transaction.status === "pending";

  const counterparty = isSent
    ? (transaction.recipientName || transaction.recipientPhone || transaction.recipientUpiId || "Unknown")
    : (transaction.senderName || transaction.senderPhone || transaction.senderUpiId || "Wallet");

  const maskedName = maskName(counterparty);
  const isBank = transaction.type === "wallet_credit" || transaction.type === "wallet_debit";

  const typeLabel = isReceived ? "Received from" : isBank ? "Transfer to" : "Payment to";

  return (
    <TouchableOpacity
      style={s.row}
      onPress={() => router.push({ pathname: "/transaction-detail", params: { id: transaction.id } })}
      activeOpacity={0.6}
    >
      {/* Icon */}
      <View style={s.iconWrap}>
        {isReceived ? (
          <View style={s.iconCircle}>
            <Ionicons name="arrow-down-outline" size={20} color="#555" style={{ transform: [{ rotate: "45deg" }] }} />
          </View>
        ) : isBank ? (
          <View style={[s.iconCircle, { backgroundColor: "#FFF0E6" }]}>
            <Ionicons name="business" size={20} color="#E65100" />
          </View>
        ) : (
          <View style={s.iconCircle}>
            <Ionicons name="arrow-up-outline" size={20} color="#555" style={{ transform: [{ rotate: "45deg" }] }} />
          </View>
        )}
        {isFailed && (
          <View style={s.failBadge}>
            <Text style={s.failBadgeTxt}>!</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={s.info}>
        <Text style={s.typeLabel}>{typeLabel}</Text>
        <Text style={s.name} numberOfLines={1}>{maskedName}</Text>
        <Text style={s.date}>{formatDate(transaction.createdAt)}</Text>
      </View>

      {/* Amount + Status */}
      <View style={s.right}>
        <Text style={[s.amount, isReceived && !isFailed && s.amountGreen]}>
          {isReceived && !isFailed ? "+ " : ""}{formatAmount(transaction.amount)}
        </Text>
        <View style={s.statusRow}>
          {isFailed ? (
            <>
              <View style={s.statusDot} />
              <Text style={s.statusFailed}>Failed</Text>
            </>
          ) : isPending ? (
            <Text style={s.statusPending}>Pending</Text>
          ) : isReceived ? (
            <>
              <Text style={s.statusGray}>Credited to </Text>
              <Text style={s.statusApp}>G Pay</Text>
            </>
          ) : (
            <>
              <Text style={s.statusGray}>Debited from </Text>
              <View style={s.pePip}>
                <Text style={s.pePipTxt}>Pe</Text>
              </View>
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "white",
    gap: 14,
  },
  iconWrap: { position: "relative" },
  iconCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "#F0F0F5",
    alignItems: "center", justifyContent: "center",
  },
  failBadge: {
    position: "absolute", bottom: -2, right: -2,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: "#E53935",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "white",
  },
  failBadgeTxt: { fontSize: 10, fontFamily: "Inter_700Bold", color: "white", lineHeight: 12 },
  info: { flex: 1, gap: 2 },
  typeLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },
  name: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  date: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#AAA", marginTop: 1 },
  right: { alignItems: "flex-end", gap: 3 },
  amount: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  amountGreen: { color: "#1A8C38" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  statusGray: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#888" },
  statusApp: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#4285F4" },
  statusFailed: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#E53935" },
  statusPending: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#F59E0B" },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#E53935" },
  pePip: {
    backgroundColor: "#5C1E96", borderRadius: 3,
    paddingHorizontal: 3, paddingVertical: 1,
  },
  pePipTxt: { fontSize: 9, fontFamily: "Inter_700Bold", color: "white" },
});
