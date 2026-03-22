import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, SectionList, TouchableOpacity,
  RefreshControl, ActivityIndicator, Platform, TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/store";
import { setTransactions, Transaction } from "@/store/transactionSlice";
import { api } from "@/lib/api";
import TransactionItem from "@/components/TransactionItem";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function groupByMonth(txns: Transaction[]): { title: string; data: Transaction[] }[] {
  const map = new Map<string, Transaction[]>();
  for (const t of txns) {
    const d = new Date(t.createdAt);
    const key = `${MONTHS[d.getMonth()].toUpperCase()} ${d.getFullYear()}`;
    const arr = map.get(key) || [];
    arr.push(t);
    map.set(key, arr);
  }
  return Array.from(map.entries()).map(([title, data]) => ({ title, data }));
}

export default function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { transactions } = useSelector((state: RootState) => state.transactions);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [showRefer, setShowRefer] = useState(true);
  const topPad = Platform.OS === "web" ? 0 : insets.top;

  const load = useCallback(async () => {
    try {
      const data = await api.transactions.getAll("all", 1, 100);
      dispatch(setTransactions(data.transactions));
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, []);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const filtered = query.trim()
    ? transactions.filter(t => {
        const q = query.toLowerCase();
        return (
          (t.recipientName || "").toLowerCase().includes(q) ||
          (t.senderName || "").toLowerCase().includes(q) ||
          (t.recipientUpiId || "").toLowerCase().includes(q) ||
          (t.senderUpiId || "").toLowerCase().includes(q) ||
          (t.note || "").toLowerCase().includes(q) ||
          String(t.amount).includes(q)
        );
      })
    : transactions;

  const sections = groupByMonth(filtered);

  return (
    <View style={[s.root, { paddingTop: topPad }]}>
      {/* ── HEADER ── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>History</Text>
        <TouchableOpacity style={s.stmtBtn} activeOpacity={0.75}>
          <Ionicons name="download-outline" size={15} color="#5C1E96" />
          <Text style={s.stmtTxt}>My Statements</Text>
        </TouchableOpacity>
      </View>

      {/* ── SEARCH ── */}
      <View style={s.searchWrap}>
        <View style={s.searchBar}>
          <Ionicons name="search-outline" size={18} color="#AAA" />
          <TextInput
            style={s.searchInput}
            placeholder="Search"
            placeholderTextColor="#AAA"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
          />
        </View>
        <TouchableOpacity style={s.filterBtn}>
          <Ionicons name="options-outline" size={20} color="#555" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#7B2FBE" style={{ marginTop: 60 }} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7B2FBE" />}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: 100 }}

          ListHeaderComponent={
            showRefer ? (
              <View style={s.referCard}>
                <View style={{ flex: 1 }}>
                  <Text style={s.referTitle}>Refer and earn ₹200</Text>
                  <Text style={s.referSub}>Invite your friends and family to PhonePe</Text>
                  <TouchableOpacity style={s.inviteBtn} activeOpacity={0.8}>
                    <Text style={s.inviteTxt}>Invite a friend</Text>
                  </TouchableOpacity>
                </View>
                <Text style={s.referEmoji}>🤝</Text>
                <TouchableOpacity style={s.closeBtn} onPress={() => setShowRefer(false)}>
                  <Ionicons name="close" size={16} color="#999" />
                </TouchableOpacity>
              </View>
            ) : null
          }

          renderSectionHeader={({ section: { title } }) => (
            <View style={s.sectionHeader}>
              <Text style={s.sectionLabel}>{title}</Text>
            </View>
          )}

          renderItem={({ item, index, section }) => (
            <>
              <TransactionItem transaction={item} />
              {index < section.data.length - 1 && <View style={s.divider} />}
            </>
          )}

          SectionSeparatorComponent={() => <View style={s.sectionGap} />}

          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyEmoji}>🕐</Text>
              <Text style={s.emptyTitle}>No transactions yet</Text>
              <Text style={s.emptySub}>Your payment history will appear here</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F4F4F8" },

  /* Header */
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10,
    backgroundColor: "white",
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  stmtBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1.2, borderColor: "#CCC", borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 7,
  },
  stmtTxt: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#5C1E96" },

  /* Search */
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: "white", borderBottomWidth: 1, borderBottomColor: "#F0F0F0",
  },
  searchBar: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#F0F0F5", borderRadius: 24,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", color: "#1A1A1A" },
  filterBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#F0F0F5",
    alignItems: "center", justifyContent: "center",
  },

  /* Refer card */
  referCard: {
    flexDirection: "row", alignItems: "flex-start",
    backgroundColor: "white", margin: 12, marginBottom: 0,
    borderRadius: 14, padding: 16, gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  referTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A", marginBottom: 4 },
  referSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#666", marginBottom: 12, lineHeight: 17 },
  inviteBtn: {
    backgroundColor: "#7B2FBE", borderRadius: 8,
    paddingHorizontal: 18, paddingVertical: 10, alignSelf: "flex-start",
  },
  inviteTxt: { fontSize: 14, fontFamily: "Inter_700Bold", color: "white" },
  referEmoji: { fontSize: 48, marginTop: 4 },
  closeBtn: {
    position: "absolute", top: 10, right: 10,
    width: 24, height: 24, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },

  /* Section */
  sectionHeader: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8, backgroundColor: "#F4F4F8" },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#999", letterSpacing: 0.8 },
  sectionGap: { height: 0 },
  divider: { height: 1, backgroundColor: "#F0F0F0", marginLeft: 74, marginRight: 0 },

  /* Empty */
  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#555" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#AAA" },
});
