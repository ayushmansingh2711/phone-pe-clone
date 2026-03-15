import React, { useState, useEffect } from "react";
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

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export default function AddMoneyScreen() {
  const insets = useSafeAreaInsets();
  const { refreshBalance } = useAuth();
  const { balance } = useSelector((state: RootState) => state.wallet);
  const [amount, setAmount] = useState("");
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingBanks, setLoadingBanks] = useState(true);

  useEffect(() => {
    api.bank.getAccounts().then((data) => {
      setBankAccounts(data);
      if (data.length > 0) setSelectedBank(data.find((b: any) => b.isDefault)?.id || data[0].id);
    }).catch(() => {}).finally(() => setLoadingBanks(false));
  }, []);

  const handleAddMoney = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) { Alert.alert("Invalid Amount", "Please enter a valid amount"); return; }
    if (!selectedBank) { Alert.alert("Select Bank", "Please select a bank account"); return; }
    setIsLoading(true);
    try {
      await api.wallet.addMoney({ amount: amountNum, bankAccountId: selectedBank });
      await refreshBalance();
      Alert.alert("Success!", `₹${amountNum.toLocaleString("en-IN")} added to wallet`, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert("Failed", error.message || "Could not add money");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Money</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.balanceRow}>
            <Ionicons name="wallet-outline" size={18} color={Colors.textSecondary} />
            <Text style={styles.balanceText}>
              Current balance: ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </Text>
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
          <View style={styles.quickAmounts}>
            {QUICK_AMOUNTS.map((qa) => (
              <TouchableOpacity key={qa} style={styles.quickBtn} onPress={() => setAmount(qa.toString())}>
                <Text style={styles.quickText}>₹{qa.toLocaleString("en-IN")}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>From Bank Account</Text>
          {loadingBanks ? (
            <ActivityIndicator color={Colors.primary} />
          ) : bankAccounts.length === 0 ? (
            <TouchableOpacity style={styles.noBankBtn} onPress={() => router.push("/bank-accounts")}>
              <Ionicons name="add-circle-outline" size={20} color={Colors.primaryLight} />
              <Text style={styles.noBankText}>Add Bank Account</Text>
            </TouchableOpacity>
          ) : (
            bankAccounts.map((bank) => (
              <TouchableOpacity
                key={bank.id}
                style={[styles.bankOption, selectedBank === bank.id && styles.bankOptionSelected]}
                onPress={() => setSelectedBank(bank.id)}
              >
                <View style={styles.bankIcon}>
                  <Ionicons name="business" size={20} color={Colors.primaryLight} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankName}>{bank.bankName}</Text>
                  <Text style={styles.bankAcc}>****{bank.accountNumber.slice(-4)}</Text>
                </View>
                {selectedBank === bank.id && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
              </TouchableOpacity>
            ))
          )}

          <TouchableOpacity
            style={[styles.addBtn, (isLoading || !amount || !selectedBank) && styles.addBtnDisabled]}
            onPress={handleAddMoney}
            disabled={isLoading || !amount || !selectedBank}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.addBtnText}>Add ₹{amount || "0"} to Wallet</Text>
            )}
          </TouchableOpacity>
        </View>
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
  balanceRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.backgroundCard, borderRadius: 12, padding: 12,
  },
  balanceText: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  amountRow: {
    flexDirection: "row", alignItems: "center",
    borderBottomWidth: 2, borderBottomColor: Colors.primary, paddingBottom: 8,
  },
  rupee: { fontSize: 32, fontFamily: "Inter_700Bold", color: "white", marginRight: 4 },
  amountInput: { flex: 1, fontSize: 44, fontFamily: "Inter_700Bold", color: "white", letterSpacing: -1 },
  quickAmounts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickBtn: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8, backgroundColor: Colors.backgroundCard,
  },
  quickText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "white" },
  noBankBtn: {
    flexDirection: "row", alignItems: "center", gap: 10, justifyContent: "center",
    borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 14, padding: 14, borderStyle: "dashed",
  },
  noBankText: { color: Colors.primaryLight, fontFamily: "Inter_600SemiBold", fontSize: 15 },
  bankOption: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  bankOptionSelected: { borderColor: Colors.primary },
  bankIcon: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  bankName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
  bankAcc: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  addBtn: {
    backgroundColor: Colors.primary, borderRadius: 16, padding: 18, alignItems: "center",
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  addBtnDisabled: { opacity: 0.5 },
  addBtnText: { color: "white", fontSize: 17, fontFamily: "Inter_700Bold" },
});
