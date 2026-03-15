import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Switch, Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state: RootState) => state.auth);
  const { signOut } = useAuth();
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: signOut },
      ]
    );
  };

  const initials = user?.name
    ? user.name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  const sections = [
    {
      title: "Account",
      items: [
        { icon: "person-outline", label: "Edit Profile", onPress: () => router.push("/auth/setup-profile") },
        { icon: "card-outline", label: "Bank Accounts", onPress: () => router.push("/bank-accounts") },
        { icon: "qr-code-outline", label: "My QR Code", onPress: () => router.push("/scan-qr") },
        { icon: "wallet-outline", label: "Wallet", onPress: () => router.push("/(tabs)/wallet") },
      ],
    },
    {
      title: "Security",
      items: [
        { icon: "lock-closed-outline", label: "Change PIN", onPress: () => router.push("/auth/setup-pin") },
        { icon: "finger-print-outline", label: "Biometric Auth", isSwitch: true, value: biometricEnabled, onValueChange: setBiometricEnabled },
      ],
    },
    {
      title: "",
      items: [
        { icon: "log-out-outline", label: "Sign Out", onPress: handleLogout, danger: true },
      ],
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { paddingTop: topInset }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 80 : 90 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.profileHeader}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{user?.name || "Your Name"}</Text>
        <Text style={styles.phone}>+91 {user?.phone}</Text>
        <View style={styles.upiRow}>
          <Ionicons name="card-outline" size={14} color={Colors.primaryLight} />
          <Text style={styles.upiId}>{user?.upiId}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        {[
          { label: "UPI ID", value: user?.upiId?.split("@")[0] || "" },
          { label: "Account", value: user?.isProfileComplete ? "Complete" : "Incomplete" },
          { label: "PIN", value: user?.hasPin ? "Active" : "Not set" },
        ].map((stat) => (
          <View key={stat.label} style={styles.statItem}>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {sections.map((section, si) => (
        <View key={si} style={styles.section}>
          {section.title ? (
            <Text style={styles.sectionTitle}>{section.title}</Text>
          ) : null}
          <View style={styles.sectionCard}>
            {section.items.map((item: any, ii) => (
              <TouchableOpacity
                key={item.label}
                style={[styles.settingRow, ii < section.items.length - 1 && styles.settingRowBorder]}
                onPress={item.onPress}
                activeOpacity={item.isSwitch ? 1 : 0.7}
              >
                <View style={[styles.settingIcon, item.danger && styles.settingIconDanger]}>
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={item.danger ? Colors.error : Colors.primaryLight}
                  />
                </View>
                <Text style={[styles.settingLabel, item.danger && styles.settingLabelDanger]}>
                  {item.label}
                </Text>
                {item.isSwitch ? (
                  <Switch
                    value={!!item.value}
                    onValueChange={item.onValueChange}
                    trackColor={{ true: Colors.primary }}
                    thumbColor="white"
                  />
                ) : !item.danger ? (
                  <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      <Text style={styles.version}>Phone Pay v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  profileHeader: { alignItems: "center", paddingTop: 24, paddingBottom: 20, backgroundColor: Colors.backgroundCard },
  avatarCircle: {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: Colors.primary,
    alignItems: "center", justifyContent: "center", marginBottom: 12,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  avatarText: { fontSize: 32, fontFamily: "Inter_700Bold", color: "white" },
  name: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white", marginBottom: 4 },
  phone: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginBottom: 8 },
  upiRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  upiId: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.primaryLight },
  statsRow: {
    flexDirection: "row", backgroundColor: Colors.backgroundCard,
    paddingVertical: 16,
    borderTopWidth: 1, borderTopColor: Colors.border, marginBottom: 16,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 14, fontFamily: "Inter_700Bold", color: "white", marginBottom: 2 },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  section: { paddingHorizontal: 16, marginBottom: 14 },
  sectionTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 },
  sectionCard: { backgroundColor: Colors.backgroundCard, borderRadius: 16, overflow: "hidden" },
  settingRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    padding: 14, minHeight: 54,
  },
  settingRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  settingIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  settingIconDanger: { backgroundColor: `${Colors.error}15` },
  settingLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: "white" },
  settingLabelDanger: { color: Colors.error },
  version: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textTertiary, paddingVertical: 16 },
});
