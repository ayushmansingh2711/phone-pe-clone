import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { Transaction } from "@/store/transactionSlice";

export default function TransactionDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTransaction();
  }, [id]);

  const loadTransaction = async () => {
    try {
      const data = await api.transactions.getById(id);
      setTransaction(data);
    } catch {} finally {
      setLoading(false);
    }
  };

  const isSent = transaction?.type === "sent" || transaction?.type === "wallet_debit";
  const color = isSent ? Colors.sent : Colors.received;
  const icon = isSent ? "arrow-up-circle" : "arrow-down-circle";

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Transaction Details</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} />
      ) : !transaction ? (
        <View style={styles.notFound}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.notFoundText}>Transaction not found</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={styles.heroCard}>
            <View style={[styles.iconBig, { backgroundColor: `${color}15` }]}>
              <Ionicons name={icon as any} size={48} color={color} />
            </View>
            <Text style={[styles.amountBig, { color }]}>
              {isSent ? "-" : "+"}₹{transaction.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </Text>
            <View style={[styles.statusBadge, transaction.status === "failed" ? styles.failedBadge : styles.successBadge]}>
              <Text style={[styles.statusText, transaction.status === "failed" && styles.failedText]}>
                {transaction.status.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.detailsCard}>
            {[
              { label: "Transaction ID", value: transaction.id },
              {
                label: isSent ? "To" : "From",
                value: isSent
                  ? (transaction.recipientName || transaction.recipientPhone || transaction.recipientUpiId || "Unknown")
                  : (transaction.senderName || transaction.senderPhone || transaction.senderUpiId || "Wallet"),
              },
              {
                label: isSent ? "Recipient UPI ID" : "Sender UPI ID",
                value: isSent ? transaction.recipientUpiId : transaction.senderUpiId,
              },
              { label: "Type", value: transaction.type.replace("_", " ").toUpperCase() },
              { label: "Date & Time", value: new Date(transaction.createdAt).toLocaleString("en-IN") },
              { label: "Note", value: transaction.note || "—" },
            ].map((row) => row.value && (
              <View key={row.label} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{row.label}</Text>
                <Text style={styles.detailValue} selectable>{row.value}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8,
    backgroundColor: "white", borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  notFound: { alignItems: "center", paddingTop: 80, gap: 8 },
  notFoundText: { fontSize: 16, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  heroCard: {
    backgroundColor: "white", margin: 16, borderRadius: 20, padding: 32,
    alignItems: "center", gap: 12,
  },
  iconBig: { width: 96, height: 96, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  amountBig: { fontSize: 38, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  statusBadge: { backgroundColor: `${Colors.success}15`, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
  successBadge: { backgroundColor: `${Colors.success}15` },
  failedBadge: { backgroundColor: `${Colors.error}15` },
  statusText: { fontSize: 12, fontFamily: "Inter_700Bold", color: Colors.success, letterSpacing: 1 },
  failedText: { color: Colors.error },
  detailsCard: { backgroundColor: "white", marginHorizontal: 16, borderRadius: 20, overflow: "hidden" },
  detailRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start",
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  detailLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, flex: 1 },
  detailValue: {
    fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.text,
    flex: 2, textAlign: "right",
  },
});
