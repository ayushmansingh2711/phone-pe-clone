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
import { setNotifications, markAllRead } from "@/store/notificationSlice";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";

function getNotifIcon(type: string) {
  switch (type) {
    case "payment_sent": return { icon: "arrow-up-circle", color: Colors.sent };
    case "payment_received": return { icon: "arrow-down-circle", color: Colors.received };
    case "wallet_credit": return { icon: "add-circle", color: Colors.received };
    case "system": return { icon: "information-circle", color: Colors.primary };
    default: return { icon: "notifications", color: Colors.primary };
  }
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { notifications } = useSelector((state: RootState) => state.notifications);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const loadNotifications = async () => {
    try {
      const data = await api.notifications.getAll();
      dispatch(setNotifications(data));
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadNotifications(); }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      dispatch(markAllRead());
    } catch {}
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity onPress={handleMarkAllRead}>
          <Text style={styles.markAll}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={56} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>No notifications</Text>
            </View>
          }
          renderItem={({ item }) => {
            const { icon, color } = getNotifIcon(item.type);
            return (
              <View style={[styles.notifCard, !item.isRead && styles.notifCardUnread]}>
                <View style={[styles.notifIcon, { backgroundColor: `${color}20` }]}>
                  <Ionicons name={icon as any} size={24} color={color} />
                </View>
                <View style={styles.notifContent}>
                  <Text style={styles.notifTitle}>{item.title}</Text>
                  <Text style={styles.notifMsg}>{item.message}</Text>
                  <Text style={styles.notifTime}>
                    {new Date(item.createdAt).toLocaleString("en-IN", {
                      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </Text>
                </View>
                {!item.isRead && <View style={styles.unreadDot} />}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 16,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  markAll: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.primaryLight },
  notifCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 14, position: "relative",
  },
  notifCardUnread: { borderLeftWidth: 3, borderLeftColor: Colors.primary },
  notifIcon: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  notifContent: { flex: 1, gap: 3 },
  notifTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "white" },
  notifMsg: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, lineHeight: 18 },
  notifTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textTertiary },
  unreadDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: Colors.primary, marginTop: 4,
  },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyText: { fontSize: 16, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
});
