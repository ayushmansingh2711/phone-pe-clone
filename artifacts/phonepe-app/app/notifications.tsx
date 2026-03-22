import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator, Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/store";
import { setNotifications, markRead } from "@/store/notificationSlice";
import { api } from "@/lib/api";

const PURPLE = "#7B2FBE";

function getNotifConfig(type: string) {
  switch (type) {
    case "payment_sent": return { icon: "arrow-up-circle", color: "#E53935", bg: "#FFEBEE" };
    case "payment_received": return { icon: "arrow-down-circle", color: "#2E7D32", bg: "#E8F5E9" };
    case "wallet_credit": return { icon: "add-circle", color: "#2E7D32", bg: "#E8F5E9" };
    case "system": return { icon: "information-circle", color: PURPLE, bg: "#EDE0FF" };
    default: return { icon: "notifications", color: PURPLE, bg: "#EDE0FF" };
  }
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { notifications } = useSelector((state: RootState) => state.notifications);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const load = async () => {
    try {
      const data = await api.notifications.getAll();
      dispatch(setNotifications(data));
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      notifications.forEach((n: any) => dispatch(markRead(n.id)));
    } catch {}
  };

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  return (
    <View style={[s.root, { paddingTop: topInset }]}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Notifications</Text>
        <TouchableOpacity onPress={handleMarkAllRead}>
          <Text style={s.markAllTxt}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={PURPLE} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 8, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}
          ItemSeparatorComponent={() => <View style={s.divider} />}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyEmoji}>🔔</Text>
              <Text style={s.emptyTitle}>No notifications</Text>
              <Text style={s.emptySub}>You're all caught up!</Text>
            </View>
          }
          renderItem={({ item }) => {
            const cfg = getNotifConfig(item.type);
            return (
              <TouchableOpacity
                style={[s.notifRow, !item.isRead && s.notifRowUnread]}
                activeOpacity={0.7}
                onPress={() => dispatch(markRead(item.id))}
              >
                <View style={[s.notifIcon, { backgroundColor: cfg.bg }]}>
                  <Ionicons name={cfg.icon as any} size={22} color={cfg.color} />
                </View>
                <View style={s.notifBody}>
                  <View style={s.notifTopRow}>
                    <Text style={s.notifTitle}>{item.title}</Text>
                    <Text style={s.notifTime}>
                      {new Date(item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </Text>
                  </View>
                  <Text style={s.notifMsg} numberOfLines={2}>{item.message}</Text>
                </View>
                {!item.isRead && <View style={s.unreadDot} />}
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F4F4F8" },

  header: {
    backgroundColor: PURPLE, flexDirection: "row",
    alignItems: "center", paddingHorizontal: 16, paddingVertical: 14,
  },
  backBtn: { width: 36 },
  headerTitle: { flex: 1, fontSize: 17, fontFamily: "Inter_600SemiBold", color: "white" },
  markAllTxt: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.85)" },

  divider: { height: 1, backgroundColor: "#F0F0F0" },

  notifRow: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: "white", paddingHorizontal: 16, paddingVertical: 14,
  },
  notifRowUnread: { borderLeftWidth: 3, borderLeftColor: PURPLE },
  notifIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", marginTop: 2 },
  notifBody: { flex: 1 },
  notifTopRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  notifTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  notifTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#AAA" },
  notifMsg: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#666", lineHeight: 18 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: PURPLE, marginTop: 4 },

  empty: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#555" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#AAA" },
});
