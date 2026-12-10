import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import { prependTransaction } from "@/store/transactionSlice";

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000, 2000, 5000];

function isValidUpi(s: string) {
  return s.includes("@") && s.length > 3;
}
function isValidPhone(s: string) {
  return /^\d{10}$/.test(s.replace(/\s/g, ""));
}
function formatPhone(s: string) {
  return s.replace(/\D/g, "").slice(-10);
}

type RecipientInfo = {
  upiId: string;
  name?: string;
  phone?: string;
  isExternal?: boolean;
  isPhonePay?: boolean;
};

export default function SendMoneyScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { refreshBalance } = useAuth();
  const { balance } = useSelector((state: RootState) => state.wallet);
  const { prefillUpi, prefillName, prefillAmount } = useLocalSearchParams<{
    prefillUpi?: string; prefillName?: string; prefillAmount?: string;
  }>();

  const [query, setQuery] = useState(prefillUpi || "");
  const [amount, setAmount] = useState(prefillAmount || "");
  const [note, setNote] = useState("");
  const [recipient, setRecipient] = useState<RecipientInfo | null>(
    prefillUpi && prefillName ? { upiId: prefillUpi, name: prefillName, isExternal: !prefillUpi.endsWith("@phonepay") } : null
  );
  const [searching, setSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sourceAccounts, setSourceAccounts] = useState<any[]>([]);
  const [step, setStep] = useState<"find" | "pay">(
    prefillUpi && prefillName ? "pay" : "find"
  );
  const inputRef = useRef<TextInput>(null);
  const sourceAccount = sourceAccounts.find((account) => account.isDefault) || sourceAccounts[0] || null;

  useFocusEffect(useCallback(() => {
    let active = true;
    if (step === "pay") {
      api.bank.getAccounts()
        .then((accounts) => { if (active) setSourceAccounts(accounts); })
        .catch(() => { if (active) setSourceAccounts([]); });
    }
    return () => { active = false; };
  }, [step]));

  // Auto-search when prefill has no name (from QR scan with only UPI ID)
  useEffect(() => {
    if (prefillUpi && !prefillName) {
      handleSearch(prefillUpi);
    }
  }, []);

  const handleSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery || query).trim();
    if (!q) return;

    setSearching(true);
    try {
      // Normalise phone → 10 digits
      const cleanedPhone = isValidPhone(q) ? formatPhone(q) : null;

      // Try internal search first
      const found = await api.users.search(q).catch(() => null);

      if (found) {
        setRecipient({
          upiId: found.upiId,
          name: found.name || found.phone,
          phone: found.phone,
          isPhonePay: true,
          isExternal: false,
        });
        setStep("pay");
        return;
      }

      // Not internal — handle as external UPI
      if (isValidUpi(q)) {
        // Known UPI ID — allow direct payment
        setRecipient({ upiId: q, name: "", isExternal: true });
        setStep("pay");
        return;
      }

      if (cleanedPhone) {
        // Phone number not registered — create an external UPI placeholder
        const upiId = `${cleanedPhone}@phonepay`;
        Alert.alert(
          "New User",
          `${cleanedPhone} is not on Phone Pay yet.\nWe'll send to ${upiId}.`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Pay Anyway",
              onPress: () => {
                setRecipient({ upiId, name: "", phone: cleanedPhone, isExternal: true });
                setStep("pay");
              },
            },
          ]
        );
        return;
      }

      Alert.alert(
        "Not Found",
        "No user found. Enter a valid:\n• Phone Pay UPI ID (e.g. 9876543210@phonepay)\n• Phone number\n• Any UPI ID (e.g. name@okicici)",
        [{ text: "OK" }]
      );
    } catch {
      Alert.alert("Error", "Could not search. Please check your connection.");
    } finally {
      setSearching(false);
    }
  };

  const handleSend = async () => {
    if (!recipient) return;
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount greater than ₹0");
      return;
    }
    if (amountNum > balance) {
      Alert.alert(
        "Insufficient Balance",
        `Your balance is ₹${balance.toLocaleString("en-IN")}.\nPlease add money first.`,
        [
          { text: "Add Money", onPress: () => router.push("/add-money") },
          { text: "Cancel", style: "cancel" },
        ]
      );
      return;
    }
    if (amountNum > 100000) {
      Alert.alert("Limit Exceeded", "Maximum single transaction limit is ₹1,00,000");
      return;
    }

    setIsLoading(true);
    try {
      const result = await api.payments.send({
        recipientUpiId: recipient.upiId,
        recipientPhone: recipient.phone,
        recipientName: recipient.name,
        amount: amountNum,
        note: note.trim() || undefined,
        paymentSource: sourceAccount ? `bank:${sourceAccount.id}` : "wallet",
      });
      await refreshBalance();

      router.replace({
        pathname: "/payment-result",
        params: {
          success: result.success ? "true" : "false",
          amount: amountNum.toString(),
          recipientName: recipient.name || recipient.phone || recipient.upiId,
          recipientUpi: recipient.upiId,
          sourceBankName: sourceAccount?.bankName || "Phone Pay Wallet",
          sourceAccountLast4: sourceAccount?.accountLast4 || sourceAccount?.accountNumber?.slice(-4) || "",
          transactionId: result.transactionId || "",
          note: note.trim(),
        },
      });
    } catch (err: any) {
      Alert.alert("Payment Failed", err.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const recipientInitials = recipient?.name
    ? recipient.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : (recipient?.upiId?.[0] || "?").toUpperCase();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Purple top bar */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <TouchableOpacity
          onPress={() => {
            if (step === "pay") { setStep("find"); setRecipient(null); }
            else router.back();
          }}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          {step === "find" ? "Send Money" : `Pay ${recipient?.name || recipient?.phone || ""}`}
        </Text>

        {step === "find" ? (
          <TouchableOpacity onPress={() => router.push("/scan-qr")}>
            <Ionicons name="scan-outline" size={24} color="white" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}
      </View>

      {/* Steps indicator */}
      <View style={styles.steps}>
        <View style={styles.stepItem}>
          <View style={[styles.stepDot, styles.stepDotActive]}>
            <Ionicons name="person" size={12} color="white" />
          </View>
          <Text style={[styles.stepTxt, styles.stepTxtActive]}>Recipient</Text>
        </View>
        <View style={[styles.stepLine, step === "pay" && styles.stepLineActive]} />
        <View style={styles.stepItem}>
          <View style={[styles.stepDot, step === "pay" && styles.stepDotActive]}>
            <Ionicons name="cash" size={12} color={step === "pay" ? "white" : "rgba(255,255,255,0.4)"} />
          </View>
          <Text style={[styles.stepTxt, step === "pay" && styles.stepTxtActive]}>Amount & Pay</Text>
        </View>
      </View>

      {/* White/dark body */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === "find" ? (
          /* ── STEP 1: Find recipient ── */
          <>
            <Text style={styles.sectionLabel}>Search by Phone, UPI ID or Name</Text>

            <View style={styles.inputRow}>
              <Ionicons name="person-circle-outline" size={22} color={Colors.textSecondary} />
              <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder="Phone number or UPI ID"
                placeholderTextColor={Colors.textTertiary}
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
                autoFocus
                returnKeyType="search"
                keyboardType="email-address"
                onSubmitEditing={() => handleSearch()}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery("")}>
                  <Ionicons name="close-circle" size={20} color={Colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Format hints */}
            <View style={styles.hintGrid}>
              {[
                { icon: "call-outline", txt: "9876543210" },
                { icon: "card-outline", txt: "name@phonepay" },
                { icon: "globe-outline", txt: "name@okicici · @ybl · @paytm" },
                { icon: "scan-outline", txt: "Scan any UPI QR code" },
              ].map((h) => (
                <View key={h.txt} style={styles.hintRow}>
                  <Ionicons name={h.icon as any} size={14} color={Colors.primary} />
                  <Text style={styles.hintTxt}>{h.txt}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.btn, (!query.trim() || searching) && styles.btnDim]}
              onPress={() => handleSearch()}
              disabled={!query.trim() || searching}
            >
              {searching
                ? <ActivityIndicator color="white" />
                : <>
                    <Ionicons name="search" size={18} color="white" />
                    <Text style={styles.btnTxt}>Find & Verify</Text>
                  </>
              }
            </TouchableOpacity>

            <View style={styles.divRow}>
              <View style={styles.divLine} />
              <Text style={styles.divTxt}>OR</Text>
              <View style={styles.divLine} />
            </View>

            <TouchableOpacity style={styles.qrBtn} onPress={() => router.push("/scan-qr")}>
              <View style={styles.qrBtnIcon}>
                <Ionicons name="qr-code-outline" size={24} color={Colors.primaryLight} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.qrBtnTitle}>Scan QR to Pay</Text>
                <Text style={styles.qrBtnSub}>Google Pay · PhonePe · Paytm · Any UPI</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </>
        ) : (
          /* ── STEP 2: Amount & Pay ── */
          <>
            {/* Recipient confirmed card */}
            <View style={styles.recipientCard}>
              <View style={styles.recipientAvatar}>
                <Text style={styles.recipientAvatarTxt}>{recipientInitials}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.recipientName} numberOfLines={1}>
                  {recipient?.name || recipient?.phone || recipient?.upiId}
                </Text>
                <Text style={styles.recipientUpi} numberOfLines={1}>{recipient?.upiId}</Text>
              </View>
              <View style={styles.verifiedTag}>
                <Ionicons
                  name={recipient?.isPhonePay ? "shield-checkmark" : "checkmark-circle"}
                  size={18}
                  color={recipient?.isPhonePay ? Colors.success : Colors.primaryLight}
                />
                <Text style={[styles.verifiedTxt, { color: recipient?.isPhonePay ? Colors.success : Colors.primaryLight }]}>
                  {recipient?.isPhonePay ? "Phone Pay" : "UPI"}
                </Text>
              </View>
            </View>

            {/* Amount */}
            <Text style={styles.sectionLabel}>Enter Amount</Text>
            <View style={styles.amountRow}>
              <Text style={styles.rupee}>₹</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0"
                placeholderTextColor={Colors.textTertiary}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                autoFocus
              />
            </View>

            <View style={styles.balRow}>
              <Ionicons name="wallet-outline" size={14} color={Colors.textTertiary} />
              <Text style={styles.balTxt}>
                Available: ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </Text>
            </View>

            <View style={styles.sourceCard}>
              <View style={styles.sourceIcon}>
                <Ionicons name={sourceAccount ? "business" : "wallet"} size={20} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sourceTitle}>Receipt bank account</Text>
                <Text style={styles.sourceSubtitle}>
                  {sourceAccount
                    ? `${sourceAccount.bankName} ····${sourceAccount.accountLast4 || sourceAccount.accountNumber.slice(-4)}`
                    : "Phone Pay Wallet · No bank account linked"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => router.push("/bank-accounts")}>
                <Text style={styles.sourceAction}>{sourceAccount ? "Change" : "Add"}</Text>
              </TouchableOpacity>
              <Text style={styles.sourceFootnote}>
                Demo payments use wallet balance; this account is shown on the receipt.
              </Text>
            </View>

            {/* Quick amounts */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chips}>
                {QUICK_AMOUNTS.map((qa) => (
                  <TouchableOpacity
                    key={qa}
                    style={[styles.chip, amount === String(qa) && styles.chipActive]}
                    onPress={() => setAmount(String(qa))}
                  >
                    <Text style={[styles.chipTxt, amount === String(qa) && styles.chipTxtActive]}>
                      ₹{qa >= 1000 ? `${qa / 1000}K` : qa}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Note */}
            <View style={styles.noteRow}>
              <Ionicons name="chatbubble-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.noteInput}
                placeholder="Add a note (optional)"
                placeholderTextColor={Colors.textTertiary}
                value={note}
                onChangeText={setNote}
                maxLength={100}
                returnKeyType="done"
              />
            </View>

            {/* Pay button */}
            <TouchableOpacity
              style={[styles.payBtn, (isLoading || !amount || parseFloat(amount) <= 0) && styles.btnDim]}
              onPress={handleSend}
              disabled={isLoading || !amount || parseFloat(amount) <= 0}
            >
              {isLoading ? (
                <ActivityIndicator color="white" size="large" />
              ) : (
                <>
                  <Ionicons name="shield-checkmark" size={20} color="white" />
                  <Text style={styles.payBtnTxt}>
                    Pay ₹{parseFloat(amount || "0").toLocaleString("en-IN") || "0"}
                  </Text>
                  <Ionicons name="send" size={18} color="white" />
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.secureTxt}>🔒 Secured by NPCI · UPI Encrypted</Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.primary,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 18, paddingBottom: 18,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white", flex: 1, textAlign: "center" },

  steps: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primary, paddingHorizontal: 60, paddingBottom: 18, gap: 0,
  },
  stepItem: { alignItems: "center", gap: 4 },
  stepDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.3)", alignItems: "center", justifyContent: "center",
  },
  stepDotActive: { backgroundColor: "white" },
  stepTxt: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.5)" },
  stepTxtActive: { color: "white" },
  stepLine: { flex: 1, height: 2, backgroundColor: "rgba(255,255,255,0.3)", marginHorizontal: 8, marginBottom: 20 },
  stepLineActive: { backgroundColor: "white" },

  body: { flex: 1, backgroundColor: "#F4F4F8", borderTopLeftRadius: 26, borderTopRightRadius: 26, marginTop: -2 },
  bodyContent: { padding: 20, paddingBottom: 60, gap: 14 },

  sectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#999", textTransform: "uppercase", letterSpacing: 0.8 },

  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "white", borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 4,
    borderWidth: 1.5, borderColor: "#E8E8E8",
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  input: { flex: 1, padding: 12, fontSize: 16, fontFamily: "Inter_400Regular", color: "#1A1A1A" },

  hintGrid: { gap: 8 },
  hintRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  hintTxt: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#666" },

  btn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: Colors.primary, borderRadius: 14, padding: 16,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  btnDim: { opacity: 0.45 },
  btnTxt: { color: "white", fontSize: 16, fontFamily: "Inter_600SemiBold" },

  divRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  divLine: { flex: 1, height: 1, backgroundColor: "#E8E8E8" },
  divTxt: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#AAA" },

  qrBtn: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "white", borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: Colors.primary, borderStyle: "dashed",
  },
  qrBtnIcon: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: "#EDE0FF", alignItems: "center", justifyContent: "center",
  },
  qrBtnTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  qrBtnSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },

  recipientCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "white", borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: "#C8E6C9",
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  recipientAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  recipientAvatarTxt: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white" },
  recipientName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  recipientUpi: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },
  verifiedTag: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedTxt: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  amountRow: {
    flexDirection: "row", alignItems: "center",
    borderBottomWidth: 2.5, borderBottomColor: Colors.primary, paddingBottom: 8,
  },
  rupee: { fontSize: 38, fontFamily: "Inter_700Bold", color: "#1A1A1A", marginRight: 6 },
  amountInput: { flex: 1, fontSize: 52, fontFamily: "Inter_700Bold", color: "#1A1A1A", letterSpacing: -1.5 },

  balRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  balTxt: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#888" },

  sourceCard: {
    flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10,
    backgroundColor: "white", borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: "#E8E8E8",
  },
  sourceIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#F3EEF9", alignItems: "center", justifyContent: "center" },
  sourceTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#333" },
  sourceSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#666", marginTop: 2 },
  sourceAction: { color: Colors.primary, fontSize: 13, fontFamily: "Inter_600SemiBold", paddingHorizontal: 4 },
  sourceFootnote: { width: "100%", color: "#999", fontSize: 10, fontFamily: "Inter_400Regular", marginTop: -2 },

  chips: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  chip: {
    borderWidth: 1.5, borderColor: "#E0E0E0", borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8, backgroundColor: "white",
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#555" },
  chipTxtActive: { color: "white" },

  noteRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: "#E8E8E8",
  },
  noteInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", color: "#1A1A1A" },

  payBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12,
    backgroundColor: Colors.primary, borderRadius: 16, padding: 20,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 14, elevation: 10,
    marginTop: 6,
  },
  payBtnTxt: { color: "white", fontSize: 20, fontFamily: "Inter_700Bold", flex: 1, textAlign: "center" },
  secureTxt: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", color: "#AAA" },
});
