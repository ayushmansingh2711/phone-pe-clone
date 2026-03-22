import React from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { RootState } from "@/store";

const SAMPLE_ALERTS = [
  { id: "1", icon: "shield-checkmark", color: "#4CAF50", title: "Security Tip", body: "Never share your UPI PIN with anyone, including PhonePe agents.", time: "Today" },
  { id: "2", icon: "gift", color: "#FF9800", title: "Offer for you!", body: "Get ₹50 cashback on your next electricity bill payment. Valid till 31 March.", time: "Yesterday" },
  { id: "3", icon: "information-circle", color: "#2196F3", title: "UPI Update", body: "Your UPI payment limit has been refreshed for the day.", time: "2 days ago" },
];

export default function AlertsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Alerts</Text>
      </View>

      <FlatList
        data={SAMPLE_ALERTS}
        keyExtractor={i => i.id}
        contentContainerStyle={{ paddingVertical: 8 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.alertItem} activeOpacity={0.7}>
            <View style={[s.alertIcon, { backgroundColor: item.color + "20" }]}>
              <Ionicons name={item.icon as any} size={22} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 2 }}>
                <Text style={s.alertTitle}>{item.title}</Text>
                <Text style={s.alertTime}>{item.time}</Text>
              </View>
              <Text style={s.alertBody}>{item.body}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="notifications-off-outline" size={48} color="#ccc" />
            <Text style={s.emptyText}>No alerts yet</Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F5F5F5" },
  header: { backgroundColor: "white", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#eee" },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  alertItem: { flexDirection: "row", alignItems: "flex-start", gap: 12, backgroundColor: "white", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#F0F0F0" },
  alertIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", marginTop: 2 },
  alertTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  alertTime: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#999" },
  alertBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#666", lineHeight: 18 },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#aaa" },
});
