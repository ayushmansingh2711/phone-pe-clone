import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Share, Platform, Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { api } from "@/lib/api";
import { Transaction } from "@/store/transactionSlice";

const GREEN = "#1A8C38";
const PURPLE = "#7B2FBE";
const BG = "#F4F4F8";

type BankInfo = { name: string; short: string; color: string };

function getBankFromUPI(upiId: string): BankInfo {
  const handle = (upiId || "").split("@")[1]?.toLowerCase() || "";
  if (handle.includes("oksbi") || handle.includes("sbi")) return { name: "State Bank of India", short: "SBI", color: "#1A3670" };
  if (handle.includes("okicici") || handle.includes("icici")) return { name: "ICICI Bank", short: "ICICI", color: "#B02024" };
  if (handle.includes("okhdfcbank") || handle.includes("hdfc")) return { name: "HDFC Bank", short: "HDFC", color: "#004C8F" };
  if (handle.includes("axl") || handle.includes("axis")) return { name: "Axis Bank", short: "AXIS", color: "#97144D" };
  if (handle.includes("phonepay")) return { name: "Axis Bank", short: "AXIS", color: "#97144D" };
  if (handle.includes("ybl")) return { name: "Yes Bank", short: "YES", color: "#0033A0" };
  if (handle.includes("paytm")) return { name: "Paytm Payments Bank", short: "PTM", color: "#00BAF2" };
  if (handle.includes("bob")) return { name: "Bank of Baroda", short: "BOB", color: "#E35126" };
  if (handle.includes("upi")) return { name: "UPI", short: "UPI", color: "#7B2FBE" };
  return { name: "Bank", short: "BNK", color: "#555" };
}

function maskUPI(upiId: string): string {
  if (!upiId) return "XXXXXX0000";
  const phone = upiId.split("@")[0];
  const last4 = phone.slice(-4);
  return "XXXXXX" + last4;
}

function getUTR(id: string): string {
  let h = 0;
  for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return h.toString().padEnd(12, "0").slice(0, 12);
}

function formatTxnID(id: string): string {
  return "T" + id.replace(/-/g, "").toUpperCase().slice(0, 20);
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleString("en-IN", {
    hour: "2-digit", minute: "2-digit", hour12: true,
    day: "numeric", month: "short", year: "numeric",
  });
}

function BankLogo({ bank }: { bank: BankInfo }) {
  return (
    <View style={[s.bankLogo, { backgroundColor: bank.color }]}>
      <Text style={s.bankLogoTxt}>{bank.short.slice(0, 3)}</Text>
    </View>
  );
}

async function copyToClipboard(text: string, setCopied: (k: string) => void, key: string) {
  try {
    await Clipboard.setStringAsync(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 1500);
  } catch {
    Alert.alert("", text, [{ text: "OK" }]);
  }
}

export default function TransactionDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [copied, setCopied] = useState("");

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      const data = await api.transactions.getById(id);
      setTransaction(data);
    } catch {
      Alert.alert("Error", "Could not load transaction.");
    } finally { setLoading(false); }
  };

  const tx = transaction;
  if (!tx && !loading) return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Transaction Successful</Text>
        <View style={s.backBtn} />
      </View>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#888", fontSize: 15 }}>Transaction not found</Text>
      </View>
    </View>
  );

  const isSent = tx?.type === "sent" || tx?.type === "wallet_debit";
  const isReceived = tx?.type === "received" || tx?.type === "wallet_credit";
  const isFailed = tx?.status === "failed";
  const isPending = tx?.status === "pending";

  const recipientUpi = isSent ? (tx?.recipientUpiId || "") : (tx?.senderUpiId || "");
  const senderUpi = isSent ? (tx?.senderUpiId || "") : (tx?.recipientUpiId || "");
  const recipientName = isSent
    ? (tx?.recipientName || tx?.recipientPhone || "Unknown")
    : (tx?.senderName || tx?.senderPhone || "You");

  const recipientBank = getBankFromUPI(recipientUpi);
  const senderBank = getBankFromUPI(senderUpi || "phonepay@phonepay");
  const txnId = tx ? formatTxnID(tx.id) : "";
  const utr = tx ? getUTR(tx.id) : "";
  const maskedRecipient = maskUPI(recipientUpi);
  const maskedSender = maskUPI(senderUpi || "0000000000@phonepay");

  const headerLabel = isFailed ? "Transaction Failed" : isPending ? "Transaction Pending" : "Transaction Successful";
  const headerColor = isFailed ? "#C62828" : isPending ? "#E65100" : GREEN;
  const timeStr = tx ? formatTime(tx.createdAt) : "";

  const shareReceipt = async () => {
    if (!tx) return;
    await Share.share({
      message:
        `Phone Pay Receipt\n` +
        `Txn ID: ${txnId}\n` +
        `${isSent ? "Paid to" : "Received from"}: ${recipientName}\n` +
        `Amount: ₹${tx.amount}\n` +
        `Status: ${tx.status}\n` +
        `Date: ${timeStr}\n` +
        `UTR: ${utr}`,
    });
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      {/* ── GREEN HEADER ── */}
      <View style={[s.header, { backgroundColor: headerColor }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: "flex-start", marginLeft: 4 }}>
          <Text style={s.headerTitle}>{headerLabel}</Text>
          {tx && <Text style={s.headerSub}>{timeStr}</Text>}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={PURPLE} style={{ marginTop: 60 }} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 48 }}
          style={{ backgroundColor: BG }}
        >
          {/* ── CARD 1: TRANSFER TO ── */}
          <View style={s.card}>
            <Text style={s.cardHeader}>{isReceived ? "Received from" : "Transfer to"}</Text>

            <View style={s.bankRow}>
              <BankLogo bank={recipientBank} />
              <View style={{ flex: 1 }}>
                <Text style={s.maskedAcc}>{maskedRecipient}</Text>
                <Text style={s.bankName}>{recipientBank.name}</Text>
              </View>
              <Text style={s.rowAmount}>₹{tx?.amount}</Text>
            </View>

            <View style={s.divider} />

            <View style={s.bankingNameRow}>
              <Text style={s.bankingLabel}>Banking Name</Text>
              <Text style={s.bankingColon}> : </Text>
              <Text style={s.bankingValue}>{recipientName}</Text>
              <View style={s.verifiedDot} />
            </View>
          </View>

          {/* ── CARD 2: TRANSFER DETAILS ── */}
          <View style={[s.card, { marginTop: 8 }]}>
            {/* Section header — tappable to expand/collapse */}
            <TouchableOpacity
              style={s.detailsHeader}
              onPress={() => setDetailsOpen(v => !v)}
              activeOpacity={0.75}
            >
              <Ionicons name="list-outline" size={20} color="#333" />
              <Text style={s.detailsHeaderTxt}>Transfer Details</Text>
              <Ionicons
                name={detailsOpen ? "chevron-up" : "chevron-down"}
                size={20} color="#555"
                style={{ marginLeft: "auto" }}
              />
            </TouchableOpacity>

            {detailsOpen && (
              <>
                {/* Transaction ID */}
                <View style={s.detailBlock}>
                  <Text style={s.detailLabel}>Transaction ID</Text>
                  <View style={s.copyRow}>
                    <View style={s.idHighlight}>
                      <Text style={s.idTxt} numberOfLines={1} ellipsizeMode="middle">{txnId}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(txnId, setCopied, "txn")}
                      style={s.copyBtn}
                    >
                      <Ionicons
                        name={copied === "txn" ? "checkmark" : "copy-outline"}
                        size={18}
                        color={copied === "txn" ? GREEN : PURPLE}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={s.divider} />

                {/* Debited from */}
                <View style={s.detailBlock}>
                  <Text style={s.detailLabel}>Debited from</Text>
                  <View style={s.bankRow}>
                    <BankLogo bank={senderBank} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.maskedAcc}>{maskedSender}</Text>
                    </View>
                    <Text style={s.rowAmount}>₹{tx?.amount}</Text>
                  </View>
                  <View style={s.copyRow}>
                    <Text style={s.utrTxt}>UTR: {utr}</Text>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(utr, setCopied, "utr")}
                      style={s.copyBtn}
                    >
                      <Ionicons
                        name={copied === "utr" ? "checkmark" : "copy-outline"}
                        size={18}
                        color={copied === "utr" ? GREEN : PURPLE}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </View>

          {/* ── ACTION BUTTONS ── */}
          <View style={s.actionsCard}>
            {isSent && !isFailed && recipientUpi && (
              <TouchableOpacity
                style={s.actionItem}
                onPress={() => router.push({
                  pathname: "/send-money",
                  params: { prefillUpi: recipientUpi, prefillName: recipientName },
                })}
                activeOpacity={0.75}
              >
                <View style={s.actionCircle}>
                  <Ionicons name="arrow-up-outline" size={22} color={PURPLE} style={{ transform: [{ rotate: "45deg" }] }} />
                </View>
                <Text style={s.actionLbl}>Send Again</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={s.actionItem}
              onPress={() => router.push("/(tabs)/transactions")}
              activeOpacity={0.75}
            >
              <View style={s.actionCircle}>
                <Ionicons name="time-outline" size={22} color={PURPLE} />
              </View>
              <Text style={s.actionLbl}>View History</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.actionItem} onPress={shareReceipt} activeOpacity={0.75}>
              <View style={s.actionCircle}>
                <Ionicons name="share-social-outline" size={22} color={PURPLE} />
              </View>
              <Text style={s.actionLbl}>Share Receipt</Text>
            </TouchableOpacity>
          </View>

          {/* ── SUPPORT ROW ── */}
          <TouchableOpacity
            style={s.supportRow}
            activeOpacity={0.75}
            onPress={() => Alert.alert("Contact Support", "Email: support@phonepay.in\nPhone: 1800-XXX-XXXX")}
          >
            <View style={s.supportIcon}>
              <Ionicons name="help-circle-outline" size={22} color="#555" />
            </View>
            <Text style={s.supportTxt}>Contact PhonePe Support</Text>
            <Ionicons name="chevron-forward" size={18} color="#AAA" style={{ marginLeft: "auto" }} />
          </TouchableOpacity>

          {/* ── FOOTER ── */}
          <View style={s.footer}>
            <Text style={s.footerPowered}>Powered by</Text>
            <View style={s.footerLogos}>
              <View style={s.upiPill}>
                <Text style={s.upiPillTxt}>UPI</Text>
              </View>
              <View style={[s.bankPill, { backgroundColor: "#97144D" }]}>
                <Text style={s.bankPillTxt}>AXIS BANK</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  /* Header */
  header: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 14, gap: 8,
    backgroundColor: GREEN,
  },
  backBtn: { width: 32, alignItems: "center" },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "white" },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", marginTop: 2 },

  /* Cards */
  card: {
    backgroundColor: "white",
    marginHorizontal: 0, marginTop: 0,
    paddingVertical: 0,
  },
  cardHeader: {
    fontSize: 16, fontFamily: "Inter_700Bold", color: "#1A1A1A",
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12,
  },
  bankRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  bankLogo: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
  },
  bankLogoTxt: { fontSize: 10, fontFamily: "Inter_700Bold", color: "white", letterSpacing: 0.5 },
  maskedAcc: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  bankName: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888", marginTop: 2 },
  rowAmount: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A" },

  divider: { height: 1, backgroundColor: "#F0F0F0", marginHorizontal: 16 },

  bankingNameRow: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 14,
  },
  bankingLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#888" },
  bankingColon: { fontSize: 13, color: "#888" },
  bankingValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  verifiedDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: GREEN, marginLeft: 6,
  },

  /* Transfer Details */
  detailsHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 16, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: "#F0F0F0",
  },
  detailsHeaderTxt: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A" },

  detailBlock: { paddingHorizontal: 16, paddingVertical: 14 },
  detailLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888", marginBottom: 8 },

  copyRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  idHighlight: {
    flex: 1, backgroundColor: "#EDE0FF", borderRadius: 6,
    paddingHorizontal: 10, paddingVertical: 7,
  },
  idTxt: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#3A0080" },
  copyBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "#F4F4F8",
    alignItems: "center", justifyContent: "center",
  },
  utrTxt: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888", flex: 1 },

  /* Actions */
  actionsCard: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-evenly",
    backgroundColor: "white", paddingVertical: 20, marginTop: 8,
  },
  actionItem: { alignItems: "center", gap: 8, flex: 1 },
  actionCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: "#F0E8FF",
    alignItems: "center", justifyContent: "center",
  },
  actionLbl: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#333", textAlign: "center" },

  /* Support */
  supportRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", paddingHorizontal: 16, paddingVertical: 16,
    marginTop: 8,
  },
  supportIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#F0F0F5",
    alignItems: "center", justifyContent: "center",
  },
  supportTxt: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },

  /* Footer */
  footer: { alignItems: "center", paddingVertical: 24, gap: 8 },
  footerPowered: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#AAA" },
  footerLogos: { flexDirection: "row", alignItems: "center", gap: 10 },
  upiPill: {
    backgroundColor: "#5C1E96", borderRadius: 4,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  upiPillTxt: { fontSize: 13, fontFamily: "Inter_700Bold", color: "white", letterSpacing: 1 },
  bankPill: {
    borderRadius: 4, paddingHorizontal: 10, paddingVertical: 5,
  },
  bankPillTxt: { fontSize: 12, fontFamily: "Inter_700Bold", color: "white", letterSpacing: 0.5 },
});
