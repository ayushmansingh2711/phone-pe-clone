import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Platform, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import TransactionItem from "@/components/TransactionItem";

export default function WalletScreen() {
  const insets = useSafeAreaInsets();
  const { refreshBalance } = useAuth();
  const { balance, currency } = useSelector((state: RootState) => state.wallet);
  const { user } = useSelector((state: RootState) => state.auth);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const loadData = async () => {
    try {
      const [txData, bankData] = await Promise.all([
        api.transactions.getAll("all", 1, 10),
        api.bank.getAccounts(),
      ]);
      setTransactions(txData.transactions.filter((t: any) =>
        t.type === "wallet_credit" || t.type === "wallet_debit"
      ));
      setBankAccounts(bankData);
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshBalance(), loadData()]);
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 118 : 100 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      <View style={[styles.headerArea, { paddingTop: topInset + 8 }]}>
        <Text style={styles.screenTitle}>Wallet</Text>
      </View>

      <LinearGradient
        colors={[Colors.walletGradientStart, Colors.walletGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.cardTop}>
          <View style={styles.cardDots}>
            {[...Array(3)].map((_, i) => (
              <View key={i} style={[styles.cardDot, i === 2 && styles.cardDotLight]} />
            ))}
          </View>
          <Ionicons name="flash" size={20} color="rgba(255,255,255,0.7)" />
        </View>

        <Text style={styles.balanceLabel}>Available Balance</Text>
        <Text style={styles.balanceAmount}>
          ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
        </Text>
        <Text style={styles.upiId}>{user?.upiId}</Text>

        <TouchableOpacity
          style={styles.addMoneyBtn}
          onPress={() => router.push("/add-money")}
        >
          <Ionicons name="add" size={18} color={Colors.primary} />
          <Text style={styles.addMoneyText}>Add Money</Text>
        </TouchableOpacity>
      </LinearGradient>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Linked Banks</Text>
          <TouchableOpacity onPress={() => router.push("/bank-accounts")}>
            <Text style={styles.seeAll}>Manage</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={Colors.primary} />
        ) : bankAccounts.length === 0 ? (
          <TouchableOpacity
            style={styles.addBankBtn}
            onPress={() => router.push("/bank-accounts")}
          >
            <View style={styles.addBankIcon}>
              <Ionicons name="business-outline" size={22} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.addBankTitle}>Add Bank Account</Text>
              <Text style={styles.addBankSub}>Link your bank to add money</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        ) : (
          bankAccounts.map((bank) => (
            <View key={bank.id} style={styles.bankCard}>
              <View style={styles.bankIcon}>
                <Ionicons name="business" size={22} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bankName}>{bank.bankName}</Text>
                <Text style={styles.bankAccount}>****{bank.accountNumber.slice(-4)}</Text>
              </View>
              {bank.isDefault && (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultText}>Default</Text>
                </View>
              )}
            </View>
          ))
        )}
      </View>

      {transactions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Wallet History</Text>
          <View style={{ gap: 8, marginTop: 12 }}>
            {transactions.slice(0, 5).map((tx) => (
              <TransactionItem key={tx.id} transaction={tx} />
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerArea: { paddingHorizontal: 20, paddingBottom: 12 },
  screenTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: Colors.text },
  balanceCard: {
    marginHorizontal: 16, borderRadius: 24, padding: 24, marginBottom: 24,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 20, elevation: 10,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  cardDots: { flexDirection: "row", gap: 6 },
  cardDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.4)" },
  cardDotLight: { backgroundColor: "rgba(255,255,255,0.9)" },
  balanceLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)", marginBottom: 6 },
  balanceAmount: { fontSize: 36, fontFamily: "Inter_700Bold", color: "white", letterSpacing: -0.5, marginBottom: 4 },
  upiId: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.65)", marginBottom: 20 },
  addMoneyBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "white", borderRadius: 30,
    paddingHorizontal: 16, paddingVertical: 10, alignSelf: "flex-start",
  },
  addMoneyText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  section: { paddingHorizontal: 16, marginBottom: 24 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  seeAll: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.primary },
  addBankBtn: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: Colors.border, borderStyle: "dashed",
  },
  addBankIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: `${Colors.primary}10`, alignItems: "center", justifyContent: "center",
  },
  addBankTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  addBankSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  bankCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 16, padding: 16,
  },
  bankIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: `${Colors.primary}10`, alignItems: "center", justifyContent: "center",
  },
  bankName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  bankAccount: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  defaultBadge: { backgroundColor: `${Colors.success}15`, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  defaultText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: Colors.success },
});
