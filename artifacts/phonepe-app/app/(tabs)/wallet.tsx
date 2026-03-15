import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Platform, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
  const { balance } = useSelector((state: RootState) => state.wallet);
  const { user } = useSelector((state: RootState) => state.auth);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const topInset = Platform.OS === "web" ? 0 : insets.top;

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
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 80 : 90 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      <View style={[styles.headerArea, { paddingTop: topInset + 12 }]}>
        <Text style={styles.screenTitle}>Phone Pay Wallet</Text>
      </View>

      <View style={styles.balanceCard}>
        <View style={styles.balanceTop}>
          <View style={styles.walletIcon}>
            <Ionicons name="wallet" size={28} color="white" />
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <Text style={styles.balanceAmount}>
              ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>
        <View style={styles.upiRow}>
          <Ionicons name="qr-code-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.upiId}>{user?.upiId}</Text>
        </View>
        <View style={styles.walletActions}>
          <TouchableOpacity
            style={styles.walletActionBtn}
            onPress={() => router.push("/add-money")}
          >
            <Ionicons name="add-circle-outline" size={20} color="white" />
            <Text style={styles.walletActionText}>Add Money</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.walletActionBtn}
            onPress={() => router.push("/send-money")}
          >
            <Ionicons name="send-outline" size={20} color="white" />
            <Text style={styles.walletActionText}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>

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
              <Ionicons name="business-outline" size={22} color={Colors.primaryLight} />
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
                <Ionicons name="business" size={22} color={Colors.primaryLight} />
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
  headerArea: { paddingHorizontal: 16, paddingBottom: 12 },
  screenTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  balanceCard: {
    marginHorizontal: 16, borderRadius: 20,
    padding: 20, marginBottom: 20,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
  },
  balanceTop: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  walletIcon: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  balanceLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginBottom: 4 },
  balanceAmount: { fontSize: 32, fontFamily: "Inter_700Bold", color: "white", letterSpacing: -0.5 },
  upiRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 16 },
  upiId: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  walletActions: { flexDirection: "row", gap: 12 },
  walletActionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 12, paddingVertical: 10,
  },
  walletActionText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "white" },
  section: { paddingHorizontal: 16, marginBottom: 20 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: "white" },
  seeAll: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.primaryLight },
  addBankBtn: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: Colors.border, borderStyle: "dashed",
  },
  addBankIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  addBankTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
  addBankSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  bankCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 16, marginBottom: 8,
  },
  bankIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  bankName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
  bankAccount: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  defaultBadge: { backgroundColor: `${Colors.success}20`, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  defaultText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: Colors.success },
});
