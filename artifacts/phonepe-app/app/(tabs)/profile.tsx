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
import { useAuth } from "@/context/AuthContext";

const PURPLE = "#7B2FBE";
const BG = "#F4F4F8";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state: RootState) => state.auth);
  const { signOut } = useAuth();
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: signOut },
    ]);
  };

  const initials = user?.name
    ? user.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2)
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
      style={[s.root, { paddingTop: topInset }]}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Purple profile header */}
      <View style={s.profileTop}>
        <View style={s.avatar}>
          <Text style={s.avatarTxt}>{initials}</Text>
        </View>
        <Text style={s.name}>{user?.name || "Your Name"}</Text>
        <Text style={s.phone}>+91 {user?.phone}</Text>
        <View style={s.upiPill}>
          <Ionicons name="card-outline" size={13} color="rgba(255,255,255,0.8)" />
          <Text style={s.upiTxt}>{user?.upiId}</Text>
        </View>
      </View>

      {/* Stats strip */}
      <View style={s.statsStrip}>
        {[
          { label: "UPI ID", value: user?.upiId?.split("@")[0] || "" },
          { label: "Profile", value: user?.isProfileComplete ? "Complete ✓" : "Incomplete" },
          { label: "PIN", value: user?.hasPin ? "Active ✓" : "Not set" },
        ].map((stat, i) => (
          <React.Fragment key={stat.label}>
            {i > 0 && <View style={s.statsDivider} />}
            <View style={s.statItem}>
              <Text style={s.statValue} numberOfLines={1}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </View>
          </React.Fragment>
        ))}
      </View>

      {/* Sections */}
      {sections.map((section, si) => (
        <View key={si} style={s.sectionWrap}>
          {section.title ? (
            <Text style={s.sectionTitle}>{section.title}</Text>
          ) : null}
          <View style={s.sectionCard}>
            {section.items.map((item: any, ii) => (
              <TouchableOpacity
                key={item.label}
                style={[s.row, ii < section.items.length - 1 && s.rowBorder]}
                onPress={item.onPress}
                activeOpacity={item.isSwitch ? 1 : 0.7}
              >
                <View style={[s.rowIcon, item.danger && s.rowIconDanger]}>
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={item.danger ? "#E53935" : PURPLE}
                  />
                </View>
                <Text style={[s.rowLabel, item.danger && s.rowLabelDanger]}>{item.label}</Text>
                {item.isSwitch ? (
                  <Switch
                    value={!!item.value}
                    onValueChange={item.onValueChange}
                    trackColor={{ true: PURPLE }}
                    thumbColor="white"
                  />
                ) : !item.danger ? (
                  <Ionicons name="chevron-forward" size={18} color="#CCC" />
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      <Text style={s.version}>Phone Pay v1.0.0 · UPI Powered</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  profileTop: {
    alignItems: "center", paddingTop: 28, paddingBottom: 24,
    backgroundColor: PURPLE,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center", justifyContent: "center",
    marginBottom: 12, borderWidth: 3, borderColor: "rgba(255,255,255,0.4)",
  },
  avatarTxt: { fontSize: 30, fontFamily: "Inter_700Bold", color: "white" },
  name: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white", marginBottom: 3 },
  phone: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)", marginBottom: 10 },
  upiPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  upiTxt: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.9)" },

  statsStrip: {
    flexDirection: "row", backgroundColor: "white",
    paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#F0F0F0", marginBottom: 12,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#1A1A1A", marginBottom: 3 },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#888" },
  statsDivider: { width: 1, backgroundColor: "#F0F0F0", marginVertical: 4 },

  sectionWrap: { paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: {
    fontSize: 11, fontFamily: "Inter_700Bold", color: "#999",
    textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8,
  },
  sectionCard: { backgroundColor: "white", borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: "#F0F0F0" },

  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: "#F5F5F5" },
  rowIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "#EDE0FF", alignItems: "center", justifyContent: "center",
  },
  rowIconDanger: { backgroundColor: "#FFEBEE" },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: "#1A1A1A" },
  rowLabelDanger: { color: "#E53935" },

  version: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", color: "#AAA", paddingVertical: 20 },
});
