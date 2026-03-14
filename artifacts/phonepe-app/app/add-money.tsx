import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

export default function AddMoneyScreen() {
  const insets = useSafeAreaInsets();
  const { refreshBalance } = useAuth();
  const [amount, setAmount] = useState("");
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingBanks, setLoadingBanks] = useState(true);

  useEffect(() => {
    loadBanks();
  }, []);

  const loadBanks = async () => {
    try {
      const accounts = await api.bank.getAccounts();
      setBankAccounts(accounts);
      if (accounts.length > 0) {
        setSelectedBank(accounts.find((a: any) => a.isDefault)?.id || accounts[0].id);
      }
    } catch {} finally {
      setLoadingBanks(false);
    }
  };

  const handleAddMoney = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0 || amountNum > 100000) {
      Alert.alert("Invalid Amount", "Please enter an amount between ₹1 and ₹1,00,000");
      return;
    }

    setIsLoading(true);
    try {
      await api.wallet.addMoney(amountNum, selectedBank || undefined);
      await refreshBalance();
      Alert.alert(
        "Money Added!",
        `₹${amountNum.toLocaleString("en-IN")} has been added to your wallet`,
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (error: any) {
      Alert.alert("Failed", error.message || "Failed to add money");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Money</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.amountSection}>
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
              <TouchableOpacity
                key={qa}
                style={styles.quickAmountBtn}
                onPress={() => setAmount(qa.toString())}
              >
                <Text style={styles.quickAmountText}>₹{qa.toLocaleString("en-IN")}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.bankSection}>
          <Text style={styles.sectionTitle}>Payment Source</Text>
          {loadingBanks ? (
            <ActivityIndicator color={Colors.primary} />
          ) : bankAccounts.length === 0 ? (
            <TouchableOpacity
              style={styles.addBankBtn}
              onPress={() => {
                router.back();
                setTimeout(() => router.push("/bank-accounts"), 300);
              }}
            >
              <Ionicons name="business-outline" size={20} color={Colors.primary} />
              <Text style={styles.addBankText}>Add Bank Account First</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          ) : (
            bankAccounts.map((bank) => (
              <TouchableOpacity
                key={bank.id}
                style={[styles.bankCard, selectedBank === bank.id && styles.bankCardSelected]}
                onPress={() => setSelectedBank(bank.id)}
              >
                <View style={styles.bankIcon}>
                  <Ionicons name="business" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankName}>{bank.bankName}</Text>
                  <Text style={styles.bankNum}>****{bank.accountNumber.slice(-4)}</Text>
                </View>
                <View style={[styles.radio, selectedBank === bank.id && styles.radioSelected]}>
                  {selectedBank === bank.id && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.addBtn, (isLoading || !amount || bankAccounts.length === 0) && styles.addBtnDisabled]}
            onPress={handleAddMoney}
            disabled={isLoading || !amount || bankAccounts.length === 0}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="add-circle" size={22} color="white" />
                <Text style={styles.addBtnText}>
                  Add ₹{amount || "0"} to Wallet
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingVertical: 16,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  content: { flex: 1, backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  amountSection: { padding: 24, gap: 16 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  amountRow: { flexDirection: "row", alignItems: "center", borderBottomWidth: 2, borderBottomColor: Colors.primary, paddingBottom: 8 },
  rupee: { fontSize: 32, fontFamily: "Inter_700Bold", color: Colors.text, marginRight: 4 },
  amountInput: { flex: 1, fontSize: 44, fontFamily: "Inter_700Bold", color: Colors.text, letterSpacing: -1 },
  quickAmounts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickAmountBtn: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  quickAmountText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.text },
  bankSection: { paddingHorizontal: 24, gap: 12 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  addBankBtn: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 14,
    padding: 14, borderStyle: "dashed",
  },
  addBankText: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: Colors.primary },
  bankCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 16, padding: 14,
    borderWidth: 2, borderColor: "transparent",
  },
  bankCardSelected: { borderColor: Colors.primary },
  bankIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: `${Colors.primary}10`, alignItems: "center", justifyContent: "center",
  },
  bankName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  bankNum: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  radio: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: Colors.border,
    alignItems: "center", justifyContent: "center",
  },
  radioSelected: { borderColor: Colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  footer: { padding: 24 },
  addBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.primary, borderRadius: 16, padding: 18,
  },
  addBtnDisabled: { opacity: 0.5 },
  addBtnText: { color: "white", fontSize: 17, fontFamily: "Inter_600SemiBold" },
});
