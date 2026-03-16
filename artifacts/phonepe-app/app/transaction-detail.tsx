import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Share, Platform, Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { Transaction } from "@/store/transactionSlice";

function DetailRow({ label, value, selectable = false }: { label: string; value?: string | null; selectable?: boolean }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} selectable={selectable} numberOfLines={selectable ? 0 : 2}>{value}</Text>
    </View>
  );
}

export default function TransactionDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadTransaction(); }, [id]);

  const loadTransaction = async () => {
    try {
      const data = await api.transactions.getById(id);
      setTransaction(data);
    } catch {
      Alert.alert("Error", "Could not load transaction.");
    } finally {
      setLoading(false);
    }
  };

  const isSent = transaction?.type === "sent" || transaction?.type === "wallet_debit";
  const isReceived = transaction?.type === "received" || transaction?.type === "wallet_credit";
  const isFailed = transaction?.status === "failed";
  const isPending = transaction?.status === "pending";

  const amountColor = isFailed ? Colors.error : isSent ? Colors.sent : Colors.received;
  const statusColor = isFailed ? Colors.error : isPending ? Colors.warning : Colors.success;
  const statusLabel = isFailed ? "Failed" : isPending ? "Pending" : "Success";
  const statusIcon = isFailed ? "close-circle" : isPending ? "time" : "checkmark-circle";

  const counterpartyName = isSent
    ? transaction?.recipientName || transaction?.recipientPhone || "Unknown"
    : transaction?.senderName || transaction?.senderPhone || "Wallet";
  const counterpartyUpi = isSent ? transaction?.recipientUpiId : transaction?.senderUpiId;

  const counterpartyInitials = counterpartyName
    .split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);

  const shareReceipt = async () => {
    if (!transaction) return;
    const msg =
      `Phone Pay Receipt\n` +
      `—————————————\n` +
      `${isSent ? "Paid" : "Received"}: ₹${transaction.amount.toFixed(2)}\n` +
      `${isSent ? "To" : "From"}: ${counterpartyName}\n` +
      (counterpartyUpi ? `UPI: ${counterpartyUpi}\n` : "") +
      `Status: ${statusLabel}\n` +
      `Date: ${new Date(transaction.createdAt).toLocaleString("en-IN")}\n` +
      `Txn ID: ${transaction.id}\n` +
      `\nPowered by Phone Pay · UPI`;
    try {
      await Share.share({ message: msg });
    } catch {}
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transaction Details</Text>
        <TouchableOpacity style={styles.backBtn} onPress={shareReceipt}>
          <Ionicons name="share-outline" size={22} color="white" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : !transaction ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={64} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>Transaction not found</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadTransaction}>
            <Text style={styles.retryTxt}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          {/* Hero card */}
          <View style={styles.hero}>
            <View style={[styles.heroAvatarBg, { backgroundColor: `${amountColor}18` }]}>
              <Text style={[styles.heroAvatarTxt, { color: amountColor }]}>{counterpartyInitials}</Text>
            </View>
            <Text style={styles.heroName}>{counterpartyName}</Text>
            {counterpartyUpi && <Text style={styles.heroUpi}>{counterpartyUpi}</Text>}

            <Text style={[styles.heroAmount, { color: amountColor }]}>
              {isSent ? "−" : "+"}₹{transaction.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>

            <View style={[styles.statusRow, { backgroundColor: `${statusColor}15` }]}>
              <Ionicons name={statusIcon as any} size={16} color={statusColor} />
              <Text style={[styles.statusTxt, { color: statusColor }]}>{statusLabel}</Text>
            </View>

            <Text style={styles.heroDate}>
              {new Date(transaction.createdAt).toLocaleString("en-IN", {
                weekday: "short", day: "numeric", month: "short", year: "numeric",
                hour: "2-digit", minute: "2-digit",
              })}
            </Text>
          </View>

          {/* Details section */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment Details</Text>
            <DetailRow label="Transaction ID" value={transaction.id} selectable />
            <DetailRow
              label="Type"
              value={transaction.type.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())}
            />
            <DetailRow
              label={isSent ? "Paid to" : "Received from"}
              value={counterpartyName}
            />
            <DetailRow
              label={isSent ? "Recipient UPI" : "Sender UPI"}
              value={counterpartyUpi}
              selectable
            />
            <DetailRow label="Note" value={transaction.note || "No message"} />
            <DetailRow
              label="Payment via"
              value="Phone Pay · UPI"
            />
          </View>

          {/* Actions */}
          <View style={styles.actionsRow}>
            {!isFailed && isSent && counterpartyUpi && (
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: "/send-money",
                    params: {
                      prefillUpi: counterpartyUpi,
                      prefillName: counterpartyName,
                    },
                  })
                }
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="repeat" size={20} color={Colors.primary} />
                </View>
                <Text style={styles.actionTxt}>Repeat</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.actionBtn} onPress={shareReceipt}>
              <View style={styles.actionIcon}>
                <Ionicons name="share-social" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.actionTxt}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => Alert.alert("Help", "For support, contact help@phonepay.in")}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="help-circle" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.actionTxt}>Help</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  retryBtn: {
    backgroundColor: Colors.primary, borderRadius: 12,
    paddingHorizontal: 24, paddingVertical: 12,
  },
  retryTxt: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },

  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 14, paddingVertical: 14,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: Colors.backgroundCard, alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "white" },

  hero: {
    alignItems: "center", paddingHorizontal: 24, paddingVertical: 28, gap: 8,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  heroAvatarBg: {
    width: 72, height: 72, borderRadius: 22, alignItems: "center", justifyContent: "center",
    marginBottom: 4,
  },
  heroAvatarTxt: { fontSize: 28, fontFamily: "Inter_700Bold" },
  heroName: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white" },
  heroUpi: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  heroAmount: { fontSize: 40, fontFamily: "Inter_700Bold", letterSpacing: -1, marginTop: 6 },
  statusRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6,
  },
  statusTxt: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: 0.3 },
  heroDate: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textTertiary, marginTop: 2 },

  card: {
    backgroundColor: Colors.backgroundCard, margin: 16, borderRadius: 18,
    padding: 4, borderWidth: 1, borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.textTertiary,
    letterSpacing: 0.8, textTransform: "uppercase",
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10,
  },
  detailRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 13,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  detailLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, flex: 1 },
  detailValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "white", flex: 2, textAlign: "right" },

  actionsRow: {
    flexDirection: "row", justifyContent: "center", gap: 24,
    paddingHorizontal: 24, paddingTop: 4, paddingBottom: 16,
  },
  actionBtn: { alignItems: "center", gap: 6 },
  actionIcon: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: Colors.backgroundCard, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: Colors.border,
  },
  actionTxt: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
});
