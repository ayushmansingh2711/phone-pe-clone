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

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 25000];

const MOCK_BANKS = [
  { id: "sbi", name: "State Bank of India", last4: "4821", icon: "business-outline" },
  { id: "hdfc", name: "HDFC Bank", last4: "7392", icon: "business-outline" },
  { id: "icici", name: "ICICI Bank", last4: "1056", icon: "business-outline" },
];

export default function AddMoneyScreen() {
  const insets = useSafeAreaInsets();
  const { refreshBalance } = useAuth();
  const { balance } = useSelector((state: RootState) => state.wallet);
  const [amount, setAmount] = useState("");
  const [selectedBank, setSelectedBank] = useState(MOCK_BANKS[0].id);
  const [isLoading, setIsLoading] = useState(false);

  const selectedBankInfo = MOCK_BANKS.find((b) => b.id === selectedBank)!;
  const parsedAmount = parseFloat(amount) || 0;

  const handleAddMoney = async () => {
    if (parsedAmount <= 0) {
      Alert.alert("Enter Amount", "Please enter an amount to add.");
      return;
    }
    if (parsedAmount > 100000) {
      Alert.alert("Limit Exceeded", "Maximum top-up is ₹1,00,000 per transaction.");
      return;
    }

    setIsLoading(true);
    try {
      // Small delay to simulate a bank UPI auth
      await new Promise((r) => setTimeout(r, 900));
      await api.wallet.addMoney(parsedAmount, selectedBankInfo.id);
      await refreshBalance();

      Alert.alert(
        "Demo Top-up Complete",
        `₹${parsedAmount.toLocaleString("en-IN")} added to your Phone Pay wallet. ${selectedBankInfo.name} ****${selectedBankInfo.last4} is shown as the demo source; no real bank charge was made.`,
        [{ text: "Done", onPress: () => router.back() }]
      );
    } catch (error: any) {
      Alert.alert("Failed", error.message || "Could not add money. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Purple header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Money</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Current balance */}
        <View style={styles.balCard}>
          <View style={styles.balIcon}>
            <Ionicons name="wallet" size={20} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.balLabel}>Phone Pay Wallet</Text>
            <Text style={styles.balValue}>
              ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.balBadge}>
            <Text style={styles.balBadgeTxt}>Current</Text>
          </View>
        </View>

        {/* Amount input */}
        <Text style={styles.sectionLabel}>Enter Amount</Text>
        <View style={styles.amountBox}>
          <Text style={styles.rupee}>₹</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0"
            placeholderTextColor={Colors.textTertiary}
            value={amount}
            onChangeText={(t) => {
              // Only allow valid numbers
              if (t === "" || /^\d+\.?\d{0,2}$/.test(t)) setAmount(t);
            }}
            keyboardType="numeric"
            autoFocus
          />
        </View>
        {parsedAmount > 0 && (
          <Text style={styles.newBal}>
            New balance: ₹{(balance + parsedAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </Text>
        )}

        {/* Quick amounts */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((qa) => (
              <TouchableOpacity
                key={qa}
                style={[styles.quickChip, amount === String(qa) && styles.quickChipActive]}
                onPress={() => setAmount(String(qa))}
              >
                <Text style={[styles.quickChipTxt, amount === String(qa) && styles.quickChipTxtActive]}>
                  +₹{qa >= 1000 ? `${qa / 1000}K` : qa}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Bank selection */}
        <Text style={styles.sectionLabel}>Pay From</Text>
        {MOCK_BANKS.map((bank) => (
          <TouchableOpacity
            key={bank.id}
            style={[styles.bankCard, selectedBank === bank.id && styles.bankCardActive]}
            onPress={() => setSelectedBank(bank.id)}
          >
            <View style={styles.bankIconBg}>
              <Ionicons name="card" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bankName}>{bank.name}</Text>
              <Text style={styles.bankAcc}>Savings ••••{bank.last4} · Linked UPI</Text>
            </View>
            <View style={[styles.radio, selectedBank === bank.id && styles.radioActive]}>
              {selectedBank === bank.id && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        ))}

        {/* Info note */}
        <View style={styles.infoBox}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.success} />
          <Text style={styles.infoTxt}>
            Demo top-up · Credits instantly to your wallet · No real bank charge
          </Text>
        </View>

        {/* Add button */}
        <TouchableOpacity
          style={[styles.addBtn, (isLoading || parsedAmount <= 0) && styles.addBtnDim]}
          onPress={handleAddMoney}
          disabled={isLoading || parsedAmount <= 0}
        >
          {isLoading ? (
            <>
              <ActivityIndicator color="white" />
              <Text style={styles.addBtnTxt}>Adding demo money...</Text>
            </>
          ) : (
            <>
              <Ionicons name="add-circle" size={22} color="white" />
              <Text style={styles.addBtnTxt}>
                {parsedAmount > 0
                  ? `Add ₹${parsedAmount.toLocaleString("en-IN")} to Wallet`
                  : "Add Money to Wallet"}
              </Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footnote}>
          Demo only. Your selected bank account is not charged.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.primary,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 18, paddingBottom: 20,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },

  body: { flex: 1, backgroundColor: "#F4F4F8", borderTopLeftRadius: 26, borderTopRightRadius: 26, marginTop: -2 },
  bodyContent: { padding: 20, paddingBottom: 60, gap: 14 },

  balCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: "#F0F0F0",
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  balIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: "#EDE0FF", alignItems: "center", justifyContent: "center",
  },
  balLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },
  balValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  balBadge: {
    marginLeft: "auto",
    backgroundColor: "#E8F5E9", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4,
  },
  balBadgeTxt: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#2E7D32" },

  sectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#999", textTransform: "uppercase", letterSpacing: 0.8 },

  amountBox: {
    flexDirection: "row", alignItems: "center",
    borderBottomWidth: 2.5, borderBottomColor: Colors.primary, paddingBottom: 8,
  },
  rupee: { fontSize: 38, fontFamily: "Inter_700Bold", color: "#1A1A1A", marginRight: 6 },
  amountInput: { flex: 1, fontSize: 52, fontFamily: "Inter_700Bold", color: "#1A1A1A", letterSpacing: -1.5 },
  newBal: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#2E7D32" },

  quickRow: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  quickChip: {
    borderWidth: 1.5, borderColor: "#E0E0E0", borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8, backgroundColor: "white",
  },
  quickChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  quickChipTxt: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#555" },
  quickChipTxtActive: { color: "white" },

  bankCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: "#E8E8E8",
  },
  bankCardActive: { borderColor: Colors.primary, backgroundColor: "#F5EEFF" },
  bankIconBg: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: "#EDE0FF", alignItems: "center", justifyContent: "center",
  },
  bankName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  bankAcc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },
  radio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: "#CCC",
    alignItems: "center", justifyContent: "center",
  },
  radioActive: { borderColor: Colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },

  infoBox: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "#E8F5E9", borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: "#C8E6C9",
  },
  infoTxt: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: "#2E7D32", lineHeight: 18 },

  addBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.primary, borderRadius: 16, padding: 18,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.45, shadowRadius: 12, elevation: 8,
    marginTop: 6,
  },
  addBtnDim: { opacity: 0.45 },
  addBtnTxt: { color: "white", fontSize: 17, fontFamily: "Inter_700Bold" },

  footnote: {
    textAlign: "center", fontSize: 11,
    fontFamily: "Inter_400Regular", color: "#AAA", lineHeight: 16,
  },
});
