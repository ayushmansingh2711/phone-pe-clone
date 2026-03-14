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

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

export default function RequestMoneyScreen() {
  const insets = useSafeAreaInsets();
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

  const handleRequest = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount");
      return;
    }

    setIsLoading(true);
    try {
      await api.payments.request({
        fromUpiId: recipientInfo?.upiId,
        amount: amountNum,
        note: note.trim() || undefined,
      });

      Alert.alert("Request Sent", `Payment request of ₹${amountNum.toLocaleString("en-IN")} sent to ${recipientInfo?.name || recipientInfo?.phone}`, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert("Failed", error.message || "Failed to send request");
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
        <Text style={styles.headerTitle}>Request Money</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === "recipient" ? (
          <View style={styles.card}>
            <Text style={styles.label}>Request from</Text>
            <View style={styles.searchRow}>
              <TextInput
                style={styles.searchInput}
                placeholder="UPI ID or phone number"
                placeholderTextColor={Colors.textTertiary}
                value={recipient}
                onChangeText={setRecipient}
                autoCapitalize="none"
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
            </View>

            <Text style={styles.label}>Amount to Request</Text>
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
                placeholder="Add a reason (optional)"
                placeholderTextColor={Colors.textTertiary}
                value={note}
                onChangeText={setNote}
                maxLength={100}
              />
            </View>

            <TouchableOpacity
              style={[styles.requestBtn, (isLoading || !amount) && styles.requestBtnDisabled]}
              onPress={handleRequest}
              disabled={isLoading || !amount}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="arrow-undo" size={20} color="white" />
                  <Text style={styles.requestBtnText}>Request ₹{amount || "0"}</Text>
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
  container: { flex: 1, backgroundColor: Colors.accent },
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
    backgroundColor: Colors.accent, alignItems: "center", justifyContent: "center",
  },
  searchBtnDisabled: { opacity: 0.5 },
  recipientCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.surfaceSecondary, borderRadius: 16, padding: 14,
  },
  recipientAvatar: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: Colors.accent, alignItems: "center", justifyContent: "center",
  },
  recipientInitial: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white" },
  recipientName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: Colors.text },
  recipientUpi: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  amountRow: { flexDirection: "row", alignItems: "center", borderBottomWidth: 2, borderBottomColor: Colors.accent, paddingBottom: 8 },
  rupee: { fontSize: 32, fontFamily: "Inter_700Bold", color: Colors.text, marginRight: 4 },
  amountInput: { flex: 1, fontSize: 44, fontFamily: "Inter_700Bold", color: Colors.text, letterSpacing: -1 },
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
  requestBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.accent, borderRadius: 16, padding: 18,
  },
  requestBtnDisabled: { opacity: 0.5 },
  requestBtnText: { color: "white", fontSize: 17, fontFamily: "Inter_600SemiBold" },
});
