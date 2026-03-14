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
import { setNotifications, markRead, AppNotification } from "@/store/notificationSlice";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";

function getNotifIcon(type: string) {
  switch (type) {
    case "payment_received": return { icon: "arrow-down-circle" as const, color: Colors.received };
    case "payment_sent": return { icon: "arrow-up-circle" as const, color: Colors.sent };
    case "payment_failed": return { icon: "close-circle" as const, color: Colors.error };
    case "payment_request": return { icon: "arrow-undo-circle" as const, color: Colors.warning };
    case "wallet_credit": return { icon: "add-circle" as const, color: Colors.success };
    default: return { icon: "notifications" as const, color: Colors.primary };
  }
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { notifications } = useSelector((state: RootState) => state.notifications);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const loadNotifications = async () => {
    try {
      const data = await api.notifications.getAll();
      dispatch(setNotifications(data));
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadNotifications(); }, []);

  const handleRead = async (id: string) => {
    dispatch(markRead(id));
    try { await api.notifications.markRead(id); } catch {}
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: AppNotification }) => {
    const iconConfig = getNotifIcon(item.type);
    return (
      <TouchableOpacity
        style={[styles.notifItem, !item.isRead && styles.notifUnread]}
        onPress={() => handleRead(item.id)}
      >
        <View style={[styles.notifIcon, { backgroundColor: `${iconConfig.color}15` }]}>
          <Ionicons name={iconConfig.icon} size={24} color={iconConfig.color} />
        </View>
        <View style={styles.notifContent}>
          <View style={styles.notifTop}>
            <Text style={styles.notifTitle}>{item.title}</Text>
            <Text style={styles.notifTime}>{timeAgo(item.createdAt)}</Text>
          </View>
          <Text style={styles.notifBody}>{item.body}</Text>
        </View>
        {!item.isRead && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="notifications-outline" size={56} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>No notifications yet</Text>
            </View>
          }
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: Colors.borderLight }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8,
    backgroundColor: "white", borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  list: { paddingBottom: 24 },
  notifItem: {
    flexDirection: "row", alignItems: "flex-start", gap: 14,
    backgroundColor: "white", padding: 16,
  },
  notifUnread: { backgroundColor: `${Colors.primary}04` },
  notifIcon: {
    width: 48, height: 48, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  notifContent: { flex: 1 },
  notifTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  notifTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text, flex: 1 },
  notifTime: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textTertiary, marginLeft: 8 },
  notifBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, lineHeight: 18 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary, marginTop: 4 },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyText: { fontSize: 16, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
});
