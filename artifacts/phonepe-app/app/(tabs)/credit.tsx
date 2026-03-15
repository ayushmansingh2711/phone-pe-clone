import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";

const creditOptions = [
  { icon: "speedometer-outline", label: "Credit Score", color: "#7B2FBE", sub: "Check free" },
  { icon: "cash-outline", label: "Personal Loan", color: "#1A3A7A", sub: "Up to ₹5L" },
  { icon: "card-outline", label: "Credit Card", color: "#15803D", sub: "Apply now" },
  { icon: "bicycle-outline", label: "Bike Loan", color: "#7B2FBE", sub: "Low EMI" },
  { icon: "home-outline", label: "Home Loan", color: "#1A3A7A", sub: "Low rates" },
  { icon: "trending-up-outline", label: "Mutual Fund\nLoan", color: "#15803D", sub: "Instant" },
];

export default function CreditScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topInset + 12 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Credit</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
        <View style={styles.scoreCard}>
          <Ionicons name="speedometer" size={48} color={Colors.primaryLight} />
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={styles.scoreLabel}>Your Credit Score</Text>
            <Text style={styles.scoreValue}>--</Text>
            <TouchableOpacity style={styles.checkBtn}>
              <Text style={styles.checkBtnText}>Check Now</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.sectionTitle}>Explore Credit Products</Text>
        <View style={styles.grid}>
          {creditOptions.map((opt, i) => (
            <TouchableOpacity key={i} style={styles.gridItem} activeOpacity={0.7}>
              <View style={[styles.gridIcon, { backgroundColor: opt.color }]}>
                <Ionicons name={opt.icon as any} size={26} color="white" />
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
  scoreCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 20, marginBottom: 24,
  },
  scoreLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginBottom: 4 },
  scoreValue: { fontSize: 32, fontFamily: "Inter_700Bold", color: "white", marginBottom: 8 },
  checkBtn: { backgroundColor: Colors.primary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7, alignSelf: "flex-start" },
  checkBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "white" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white", marginBottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: {
    width: "47%", backgroundColor: Colors.backgroundCard,
    borderRadius: 16, padding: 16, alignItems: "center", gap: 8,
  },
  gridIcon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  gridLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "white", textAlign: "center" },
  gridSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
});
