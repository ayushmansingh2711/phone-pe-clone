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
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import TransactionItem from "@/components/TransactionItem";

const PURPLE = "#7B2FBE";
const BG = "#F4F4F8";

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
      setTransactions(txData.transactions.slice(0, 5));
      setBankAccounts(bankData);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshBalance(), loadData()]);
    setRefreshing(false);
  };

  return (
    <View style={s.root}>
      {/* Purple header */}
      <View style={[s.header, { paddingTop: topInset + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Phone Pay Wallet</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}
      >
        {/* Balance card */}
        <View style={s.balCard}>
          <View style={s.balTop}>
            <View style={s.walletIcon}>
              <Ionicons name="wallet" size={26} color="white" />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={s.balLabel}>Available Balance</Text>
              <Text style={s.balAmount}>₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</Text>
            </View>
          </View>
          <View style={s.upiRow}>
            <Ionicons name="qr-code-outline" size={13} color="rgba(255,255,255,0.7)" />
            <Text style={s.upiTxt}>{user?.upiId}</Text>
          </View>
          <View style={s.actionRow}>
            <TouchableOpacity style={s.actionBtn} onPress={() => router.push("/add-money")}>
              <Ionicons name="add-circle-outline" size={18} color="white" />
              <Text style={s.actionTxt}>Add Money</Text>
            </TouchableOpacity>
            <View style={s.actionDivider} />
            <TouchableOpacity style={s.actionBtn} onPress={() => router.push("/send-money")}>
              <Ionicons name="send-outline" size={18} color="white" />
              <Text style={s.actionTxt}>Send Money</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Linked Banks */}
        <View style={s.section}>
          <View style={s.sectionHead}>
            <Text style={s.sectionTitle}>Linked Bank Accounts</Text>
            <TouchableOpacity onPress={() => router.push("/bank-accounts")}>
              <Text style={s.manageBtn}>Manage</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={PURPLE} style={{ marginTop: 8 }} />
          ) : bankAccounts.length === 0 ? (
            <TouchableOpacity style={s.addBankRow} onPress={() => router.push("/bank-accounts")}>
              <View style={s.addBankIcon}>
                <Ionicons name="business-outline" size={22} color={PURPLE} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.addBankTitle}>Add Bank Account</Text>
                <Text style={s.addBankSub}>Link your bank to add money</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#AAA" />
            </TouchableOpacity>
          ) : bankAccounts.map((bank) => (
            <View key={bank.id} style={s.bankRow}>
              <View style={s.bankIcon}>
                <Ionicons name="business" size={20} color={PURPLE} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.bankName}>{bank.bankName}</Text>
                <Text style={s.bankAcc}>••••{bank.accountNumber.slice(-4)}</Text>
              </View>
              {bank.isDefault && (
                <View style={s.defaultBadge}>
                  <Text style={s.defaultTxt}>Default</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Recent transactions */}
        {transactions.length > 0 && (
          <View style={[s.section, { paddingHorizontal: 0 }]}>
            <View style={[s.sectionHead, { paddingHorizontal: 16 }]}>
              <Text style={s.sectionTitle}>Recent Transactions</Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/transactions")}>
                <Text style={s.manageBtn}>View All</Text>
              </TouchableOpacity>
            </View>
            <View style={s.txCard}>
              {transactions.map((tx, i) => (
                <React.Fragment key={tx.id}>
                  <TransactionItem transaction={tx} />
                  {i < transactions.length - 1 && <View style={s.txDivider} />}
                </React.Fragment>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F4F4F8" },

  header: {
    backgroundColor: PURPLE, flexDirection: "row",
    alignItems: "center", paddingHorizontal: 16, paddingBottom: 14,
  },
  backBtn: { width: 40 },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 17, fontFamily: "Inter_600SemiBold", color: "white" },

  scroll: { flex: 1 },

  balCard: {
    backgroundColor: PURPLE, margin: 16, borderRadius: 20, padding: 20,
    shadowColor: PURPLE, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
  },
  balTop: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  walletIcon: {
    width: 50, height: 50, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center",
  },
  balLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginBottom: 4 },
  balAmount: { fontSize: 30, fontFamily: "Inter_700Bold", color: "white" },
  upiRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 16 },
  upiTxt: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  actionRow: { flexDirection: "row", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 12 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 11 },
  actionTxt: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "white" },
  actionDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.25)", marginVertical: 8 },

  section: { paddingHorizontal: 16, marginBottom: 8 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  manageBtn: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: PURPLE },

  addBankRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: "#E8E8E8", borderStyle: "dashed",
  },
  addBankIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: "#EDE0FF", alignItems: "center", justifyContent: "center",
  },
  addBankTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  addBankSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },

  bankRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "white", borderRadius: 14, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: "#F0F0F0",
  },
  bankIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: "#EDE0FF", alignItems: "center", justifyContent: "center",
  },
  bankName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  bankAcc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },
  defaultBadge: { backgroundColor: "#E8F5E9", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  defaultTxt: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#2E7D32" },

  txCard: { backgroundColor: "white" },
  txDivider: { height: 1, backgroundColor: "#F0F0F0", marginLeft: 74 },
});
