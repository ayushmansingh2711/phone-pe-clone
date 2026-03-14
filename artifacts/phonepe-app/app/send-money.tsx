import React, { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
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
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [recipientInfo, setRecipientInfo] = useState<any>(null);
  const [searching, setSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<"recipient" | "amount">("recipient");

  const searchRecipient = async () => {
    if (!recipient.trim()) return;
    setSearching(true);
    try {
      const user = await api.users.search(recipient.trim());
      setRecipientInfo(user);
      setStep("amount");
    } catch {
      Alert.alert("Not Found", "No user found with this UPI ID or phone number");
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
      Alert.alert("Insufficient Balance", `Your wallet balance is ₹${balance.toLocaleString("en-IN")}`);
      return;
    }
    if (amountNum > 100000) {
      Alert.alert("Limit Exceeded", "Maximum transfer limit is ₹1,00,000");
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
      Alert.alert("Payment Failed", error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={() => step === "amount" ? setStep("recipient") : router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Send Money</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === "recipient" ? (
          <View style={styles.card}>
            <Text style={styles.label}>Enter UPI ID or Phone Number</Text>
            <View style={styles.searchRow}>
              <TextInput
                style={styles.searchInput}
                placeholder="e.g. 9876543210@payflow"
                placeholderTextColor={Colors.textTertiary}
                value={recipient}
                onChangeText={setRecipient}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="default"
              />
              <TouchableOpacity
                style={[styles.searchBtn, !recipient.trim() && styles.searchBtnDisabled]}
                onPress={searchRecipient}
                disabled={!recipient.trim() || searching}
              >
                {searching ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Ionicons name="search" size={20} color="white" />
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.orText}>— OR —</Text>
            <TouchableOpacity
              style={styles.qrBtn}
              onPress={() => router.push("/scan-qr")}
            >
              <Ionicons name="qr-code-outline" size={20} color={Colors.primary} />
              <Text style={styles.qrBtnText}>Scan QR Code</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.recipientCard}>
              <View style={styles.recipientAvatar}>
                <Text style={styles.recipientInitial}>
                  {(recipientInfo?.name || recipientInfo?.phone || "?")[0].toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.recipientName}>
                  {recipientInfo?.name || recipientInfo?.phone}
                </Text>
                <Text style={styles.recipientUpi}>{recipientInfo?.upiId}</Text>
              </View>
              <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
            </View>

            <Text style={styles.label}>Enter Amount</Text>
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

            <Text style={styles.balanceHint}>
              Available: ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </Text>

            <View style={styles.quickAmounts}>
              {QUICK_AMOUNTS.map((qa) => (
                <TouchableOpacity
                  key={qa}
                  style={styles.quickAmountBtn}
                  onPress={() => setAmount(qa.toString())}
                >
                  <Text style={styles.quickAmountText}>₹{qa.toLocaleString("en-IN")}</Text>
                </TouchableOpacity>
              ))}
            </View>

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

            <TouchableOpacity
              style={[styles.sendBtn, (isLoading || !amount) && styles.sendBtnDisabled]}
              onPress={handleSend}
              disabled={isLoading || !amount}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="send" size={20} color="white" />
                  <Text style={styles.sendBtnText}>Pay ₹{amount || "0"}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 24,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  content: { flex: 1, backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  card: { padding: 24, gap: 16 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  searchRow: { flexDirection: "row", gap: 12 },
  searchInput: {
    flex: 1, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 14, padding: 14, fontSize: 15,
    fontFamily: "Inter_400Regular", color: Colors.text,
  },
  searchBtn: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  searchBtnDisabled: { opacity: 0.5 },
  orText: { textAlign: "center", color: Colors.textTertiary, fontFamily: "Inter_400Regular", fontSize: 13 },
  qrBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 14,
    padding: 14, borderStyle: "dashed",
  },
  qrBtnText: { color: Colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 15 },
  recipientCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.surfaceSecondary, borderRadius: 16, padding: 14,
  },
  recipientAvatar: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  recipientInitial: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white" },
  recipientName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: Colors.text },
  recipientUpi: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  amountRow: { flexDirection: "row", alignItems: "center", borderBottomWidth: 2, borderBottomColor: Colors.primary, paddingBottom: 8 },
  rupee: { fontSize: 32, fontFamily: "Inter_700Bold", color: Colors.text, marginRight: 4 },
  amountInput: { flex: 1, fontSize: 44, fontFamily: "Inter_700Bold", color: Colors.text, letterSpacing: -1 },
  balanceHint: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  quickAmounts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickAmountBtn: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  quickAmountText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.text },
  noteField: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: 14, padding: 14,
  },
  noteInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.text },
  sendBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.primary, borderRadius: 16, padding: 18,
  },
  sendBtnDisabled: { opacity: 0.5 },
  sendBtnText: { color: "white", fontSize: 17, fontFamily: "Inter_600SemiBold" },
});
