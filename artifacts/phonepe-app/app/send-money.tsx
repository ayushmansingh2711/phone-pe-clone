import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useSelector } from "react-redux";
import { RootState } from "@/store";

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

export default function SendMoneyScreen() {
  const insets = useSafeAreaInsets();
  const { refreshBalance } = useAuth();
  const { balance } = useSelector((state: RootState) => state.wallet);
  const { prefillUpi, prefillName, prefillAmount } = useLocalSearchParams<{
    prefillUpi?: string; prefillName?: string; prefillAmount?: string;
  }>();

  const [recipient, setRecipient] = useState(prefillUpi || "");
  const [amount, setAmount] = useState(prefillAmount || "");
  const [note, setNote] = useState("");
  const [recipientInfo, setRecipientInfo] = useState<any>(
    prefillUpi && prefillName ? { upiId: prefillUpi, name: prefillName, phone: "" } : null
  );
  const [searching, setSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<"recipient" | "amount">(
    prefillUpi && prefillName ? "amount" : "recipient"
  );
  const inputRef = useRef<TextInput>(null);

  // Auto-search if prefill UPI comes from QR scan
  useEffect(() => {
    if (prefillUpi && !prefillName) {
      searchRecipient(prefillUpi);
    }
  }, []);

  const searchRecipient = async (query?: string) => {
    const searchQuery = (query || recipient).trim();
    if (!searchQuery) return;
    setSearching(true);
    try {
      const user = await api.users.search(searchQuery);
      setRecipientInfo(user);
      setStep("amount");
    } catch {
      Alert.alert(
        "Not Found",
        "No Phone Pay user found with this UPI ID or phone number.\n\nMake sure they are registered on Phone Pay.",
        [{ text: "OK" }]
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSend = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount");
      return;
    }
    if (amountNum > balance) {
      Alert.alert(
        "Insufficient Balance",
        `Your wallet balance is ₹${balance.toLocaleString("en-IN")}.\nPlease add money first.`,
        [
          { text: "Add Money", onPress: () => router.push("/add-money") },
          { text: "Cancel", style: "cancel" },
        ]
      );
      return;
    }
    if (amountNum > 100000) {
      Alert.alert("Limit", "Maximum transaction limit is ₹1,00,000");
      return;
    }

    setIsLoading(true);
    try {
      const result = await api.payments.send({
        recipientUpiId: recipientInfo?.upiId,
        amount: amountNum,
        note: note.trim() || undefined,
      });
      await refreshBalance();
      router.replace({
        pathname: "/payment-result",
        params: {
          success: result.success ? "true" : "false",
          amount: amountNum.toString(),
          recipientName: recipientInfo?.name || recipientInfo?.phone,
          transactionId: result.transactionId || "",
          note: note.trim(),
        },
      });
    } catch (error: any) {
      Alert.alert("Payment Failed", error.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Purple header bar */}
      <View style={[styles.headerBar, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={() => step === "amount" ? setStep("recipient") : router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {step === "recipient" ? "Send Money" : `Pay ${recipientInfo?.name || recipientInfo?.phone || ""}`}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Step indicator */}
      <View style={styles.stepRow}>
        <View style={styles.stepItem}>
          <View style={[styles.stepDot, styles.stepDotActive]}>
            <Ionicons name="person-outline" size={14} color="white" />
          </View>
          <Text style={[styles.stepLabel, styles.stepLabelActive]}>Recipient</Text>
        </View>
        <View style={[styles.stepLine, step === "amount" && styles.stepLineActive]} />
        <View style={styles.stepItem}>
          <View style={[styles.stepDot, step === "amount" && styles.stepDotActive]}>
            <Ionicons name="cash-outline" size={14} color={step === "amount" ? "white" : Colors.textTertiary} />
          </View>
          <Text style={[styles.stepLabel, step === "amount" && styles.stepLabelActive]}>Amount</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === "recipient" ? (
          /* ── STEP 1: Find recipient ── */
          <View style={styles.card}>
            <Text style={styles.fieldTitle}>Enter UPI ID or Mobile Number</Text>

            <View style={styles.searchBox}>
              <Ionicons name="person-circle-outline" size={22} color={Colors.textSecondary} style={{ marginRight: 10 }} />
              <TextInput
                ref={inputRef}
                style={styles.searchInput}
                placeholder="UPI ID or 10-digit phone"
                placeholderTextColor={Colors.textTertiary}
                value={recipient}
                onChangeText={setRecipient}
                autoCapitalize="none"
                autoFocus
                returnKeyType="search"
                onSubmitEditing={() => searchRecipient()}
              />
              {recipient.length > 0 && (
                <TouchableOpacity onPress={() => setRecipient("")} style={{ padding: 4 }}>
                  <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.searchBtn, (!recipient.trim() || searching) && styles.searchBtnDisabled]}
              onPress={() => searchRecipient()}
              disabled={!recipient.trim() || searching}
            >
              {searching ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <>
                  <Ionicons name="search" size={18} color="white" />
                  <Text style={styles.searchBtnText}>Find & Verify</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={styles.qrScanBtn} onPress={() => router.push("/scan-qr")}>
              <View style={styles.qrScanIcon}>
                <Ionicons name="qr-code-outline" size={24} color={Colors.primaryLight} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.qrScanTitle}>Scan QR Code</Text>
                <Text style={styles.qrScanSub}>Pay by scanning their QR code</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.hintBox}>
              <Ionicons name="information-circle-outline" size={16} color={Colors.textTertiary} />
              <Text style={styles.hintText}>
                Enter UPI ID (e.g. 9876543210@phonepay) or a registered mobile number
              </Text>
            </View>
          </View>
        ) : (
          /* ── STEP 2: Enter amount ── */
          <View style={styles.card}>
            {/* Recipient confirmed card */}
            <View style={styles.recipientCard}>
              <View style={styles.recipientAvatar}>
                <Text style={styles.recipientInitial}>
                  {((recipientInfo?.name || recipientInfo?.phone || "?")[0] || "?").toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.recipientName}>{recipientInfo?.name || recipientInfo?.phone}</Text>
                <Text style={styles.recipientUpi}>{recipientInfo?.upiId}</Text>
              </View>
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            </View>

            {/* Amount input */}
            <Text style={styles.fieldTitle}>Enter Amount</Text>
            <TouchableOpacity
              style={styles.amountBox}
              onPress={() => {}}
              activeOpacity={1}
            >
              <Text style={styles.rupeeSym}>₹</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0"
                placeholderTextColor={Colors.textTertiary}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                autoFocus
              />
            </TouchableOpacity>

            <View style={styles.balanceHintRow}>
              <Ionicons name="wallet-outline" size={14} color={Colors.textTertiary} />
              <Text style={styles.balanceHint}>
                Available: ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </Text>
            </View>

            {/* Quick amount chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              <View style={styles.quickRow}>
                {QUICK_AMOUNTS.map((qa) => (
                  <TouchableOpacity
                    key={qa}
                    style={[styles.quickChip, amount === qa.toString() && styles.quickChipActive]}
                    onPress={() => setAmount(qa.toString())}
                  >
                    <Text style={[styles.quickChipText, amount === qa.toString() && styles.quickChipTextActive]}>
                      +₹{qa.toLocaleString("en-IN")}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Note field */}
            <View style={styles.noteField}>
              <Ionicons name="chatbubble-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.noteInput}
                placeholder="Add a note (optional)"
                placeholderTextColor={Colors.textTertiary}
                value={note}
                onChangeText={setNote}
                maxLength={100}
              />
            </View>

            {/* Pay button */}
            <TouchableOpacity
              style={[
                styles.payBtn,
                (isLoading || !amount || parseFloat(amount) <= 0) && styles.payBtnDisabled,
              ]}
              onPress={handleSend}
              disabled={isLoading || !amount || parseFloat(amount) <= 0}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="send" size={20} color="white" />
                  <Text style={styles.payBtnText}>
                    Pay ₹{parseFloat(amount || "0").toLocaleString("en-IN") || "0"}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.secureNote}>
              <Ionicons name="lock-closed" size={12} color={Colors.textTertiary} /> Secured by NPCI UPI
            </Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  headerBar: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 16,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  stepRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingBottom: 16, paddingHorizontal: 60, gap: 0,
  },
  stepItem: { alignItems: "center", gap: 4 },
  stepDot: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.3)", alignItems: "center", justifyContent: "center",
  },
  stepDotActive: { backgroundColor: "rgba(255,255,255,0.9)" },
  stepLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.5)" },
  stepLabelActive: { color: "white" },
  stepLine: { flex: 1, height: 2, backgroundColor: "rgba(255,255,255,0.3)", marginHorizontal: 8, marginBottom: 20 },
  stepLineActive: { backgroundColor: "white" },

  scrollArea: { flex: 1, backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  scrollContent: { padding: 20, paddingBottom: 60 },

  card: { gap: 16 },
  fieldTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.8 },

  searchBox: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.backgroundCard, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 4,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  searchInput: { flex: 1, padding: 12, fontSize: 16, fontFamily: "Inter_400Regular", color: "white" },
  searchBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: Colors.primary, borderRadius: 14, padding: 16,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  searchBtnDisabled: { opacity: 0.45 },
  searchBtnText: { color: "white", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textTertiary },
  qrScanBtn: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: Colors.primary, borderStyle: "dashed",
  },
  qrScanIcon: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  qrScanTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
  qrScanSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  hintBox: {
    flexDirection: "row", gap: 8, alignItems: "flex-start",
    backgroundColor: Colors.backgroundCard, borderRadius: 12, padding: 12,
  },
  hintText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textTertiary, lineHeight: 18 },

  recipientCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: Colors.success + "40",
  },
  recipientAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  recipientInitial: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  recipientName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "white" },
  recipientUpi: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  verifiedBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.success },

  amountBox: {
    flexDirection: "row", alignItems: "center",
    borderBottomWidth: 2.5, borderBottomColor: Colors.primary,
    paddingBottom: 10, marginBottom: 6,
  },
  rupeeSym: { fontSize: 36, fontFamily: "Inter_700Bold", color: "white", marginRight: 6 },
  amountInput: { flex: 1, fontSize: 52, fontFamily: "Inter_700Bold", color: "white", letterSpacing: -1.5 },
  balanceHintRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  balanceHint: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textTertiary },

  quickRow: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  quickChip: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8, backgroundColor: Colors.backgroundCard,
  },
  quickChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  quickChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  quickChipTextActive: { color: "white" },

  noteField: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  noteInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", color: "white" },

  payBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.primary, borderRadius: 16, padding: 20,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.5, shadowRadius: 12, elevation: 8,
  },
  payBtnDisabled: { opacity: 0.45 },
  payBtnText: { color: "white", fontSize: 18, fontFamily: "Inter_700Bold" },
  secureNote: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textTertiary },
});
