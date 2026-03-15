import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";

const wealthOptions = [
  { icon: "trending-up-outline", label: "Mutual Funds", color: "#7B2FBE", sub: "Start SIP" },
  { icon: "diamond-outline", label: "Digital Gold", color: "#B8860B", sub: "Buy gold" },
  { icon: "bar-chart-outline", label: "Stocks", color: "#1A3A7A", sub: "Invest now" },
  { icon: "stats-chart-outline", label: "Fixed Deposit", color: "#15803D", sub: "Up to 9.5%" },
];

export default function WealthScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topInset + 12 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Wealth</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Ionicons name="trending-up" size={40} color={Colors.primaryLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Start Investing Today</Text>
            <Text style={styles.heroSub}>Grow your money with smart investments</Text>
            <TouchableOpacity style={styles.heroBtn}>
              <Text style={styles.heroBtnText}>Explore</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.sectionTitle}>Investment Options</Text>
        <View style={styles.grid}>
          {wealthOptions.map((opt, i) => (
            <TouchableOpacity key={i} style={styles.gridItem} activeOpacity={0.7}>
              <View style={[styles.gridIcon, { backgroundColor: opt.color }]}>
                <Ionicons name={opt.icon as any} size={28} color="white" />
              </View>
              <Text style={styles.gridLabel}>{opt.label}</Text>
              <Text style={styles.gridSub}>{opt.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: 16 },
  header: { marginBottom: 16 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", color: "white" },
  heroCard: {
    flexDirection: "row", alignItems: "center", gap: 16,
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 20, marginBottom: 24,
  },
  heroIcon: {
    width: 64, height: 64, borderRadius: 18,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  heroTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "white", marginBottom: 4 },
  heroSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginBottom: 10 },
  heroBtn: { backgroundColor: Colors.primary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7, alignSelf: "flex-start" },
  heroBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "white" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white", marginBottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: {
    width: "47%", backgroundColor: Colors.backgroundCard,
    borderRadius: 16, padding: 16, alignItems: "center", gap: 8,
  },
  gridIcon: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  gridLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "white", textAlign: "center" },
  gridSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
});
