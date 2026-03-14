import React, { useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Platform, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { setTransactions } from "@/store/transactionSlice";
import { setNotifications } from "@/store/notificationSlice";
import { useAuth } from "@/context/AuthContext";
import TransactionItem from "@/components/TransactionItem";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { refreshBalance } = useAuth();
  const { user } = useSelector((state: RootState) => state.auth);
  const { balance } = useSelector((state: RootState) => state.wallet);
  const { transactions } = useSelector((state: RootState) => state.transactions);
  const { unreadCount } = useSelector((state: RootState) => state.notifications);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  const loadData = useCallback(async () => {
    try {
      const [txData, notifData] = await Promise.all([
        api.transactions.getAll("all", 1, 5),
        api.notifications.getAll(),
      ]);
      dispatch(setTransactions(txData.transactions));
      dispatch(setNotifications(notifData));
    } catch {}
  }, []);

  useEffect(() => {
    async function init() {
      await Promise.all([refreshBalance(), loadData()]);
      setLoading(false);
    }
    init();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshBalance(), loadData()]);
    setRefreshing(false);
  };

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const quickActions = [
    { icon: "send" as const, label: "Send", route: "/send-money" },
    { icon: "qr-code" as const, label: "Scan", route: "/scan-qr" },
    { icon: "arrow-undo" as const, label: "Request", route: "/request-money" },
    { icon: "wallet" as const, label: "Add Money", route: "/add-money" },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 118 : 90 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      <LinearGradient
        colors={[Colors.gradientStart, Colors.gradientEnd]}
        style={[styles.header, { paddingTop: topInset + 16 }]}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>
              Good {new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 17 ? "Afternoon" : "Evening"}
            </Text>
            <Text style={styles.userName}>{user?.name || user?.phone}</Text>
          </View>
          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => router.push("/notifications")}
          >
            <Ionicons name="notifications-outline" size={24} color="white" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Wallet Balance</Text>
          <Text style={styles.balanceAmount}>
            ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </Text>
          <Text style={styles.upiId}>{user?.upiId}</Text>
        </View>
      </LinearGradient>

      <View style={styles.quickActions}>
        {quickActions.map((action) => (
          <TouchableOpacity
            key={action.label}
            style={styles.quickAction}
            onPress={() => router.push(action.route as any)}
          >
            <View style={styles.quickActionIcon}>
              <Ionicons name={action.icon} size={24} color={Colors.primary} />
            </View>
            <Text style={styles.quickActionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/transactions")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={Colors.primary} style={{ marginTop: 32 }} />
        ) : transactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubtext}>Send or receive money to get started</Text>
          </View>
        ) : (
          <View style={styles.transactionList}>
            {transactions.slice(0, 5).map((tx) => (
              <TransactionItem key={tx.id} transaction={tx} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 28 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)", marginBottom: 2 },
  userName: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white" },
  notifBtn: { position: "relative", padding: 8 },
  badge: {
    position: "absolute", top: 4, right: 4, width: 18, height: 18,
    borderRadius: 9, backgroundColor: Colors.error,
    alignItems: "center", justifyContent: "center",
  },
  badgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "white" },
  balanceCard: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20, padding: 20,
  },
  balanceLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)", marginBottom: 6 },
  balanceAmount: { fontSize: 34, fontFamily: "Inter_700Bold", color: "white", marginBottom: 6, letterSpacing: -0.5 },
  upiId: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.65)" },
  quickActions: {
    flexDirection: "row", paddingHorizontal: 20, paddingVertical: 24,
    backgroundColor: "white", borderRadius: 20, margin: 16,
    shadowColor: Colors.cardShadow, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1, shadowRadius: 12, elevation: 4,
  },
  quickAction: { flex: 1, alignItems: "center", gap: 8 },
  quickActionIcon: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: `${Colors.primary}10`,
    alignItems: "center", justifyContent: "center",
  },
  quickActionLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.text },
  section: { paddingHorizontal: 16 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  seeAll: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.primary },
  emptyState: { alignItems: "center", paddingVertical: 48, gap: 8 },
  emptyText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  emptySubtext: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textTertiary },
  transactionList: { gap: 8 },
});
