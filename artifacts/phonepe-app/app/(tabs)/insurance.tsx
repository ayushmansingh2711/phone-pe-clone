import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";

const insuranceTypes = [
  { icon: "bicycle-outline", label: "Bike", color: "#7B2FBE" },
  { icon: "car-outline", label: "Car", color: "#1A3A7A" },
  { icon: "fitness-outline", label: "Health", color: "#15803D" },
  { icon: "heart-outline", label: "Life", color: "#BE2F2F" },
  { icon: "home-outline", label: "Home", color: "#7B6F2F" },
  { icon: "airplane-outline", label: "Travel", color: "#2F7B7B" },
];

export default function InsuranceScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topInset + 12 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Insurance</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
        <View style={styles.heroCard}>
          <Ionicons name="shield-checkmark" size={44} color="#4ADE80" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.heroTitle}>Protect what matters</Text>
            <Text style={styles.heroSub}>Get affordable insurance plans</Text>
          </View>
        </View>
        <Text style={styles.sectionTitle}>Choose Insurance Type</Text>
        <View style={styles.grid}>
          {insuranceTypes.map((t, i) => (
            <TouchableOpacity key={i} style={styles.gridItem} activeOpacity={0.7}>
              <View style={[styles.gridIcon, { backgroundColor: t.color }]}>
                <Ionicons name={t.icon as any} size={28} color="white" />
              </View>
              <Text style={styles.gridLabel}>{t.label}</Text>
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
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 20, marginBottom: 24,
  },
  heroTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "white", marginBottom: 4 },
  heroSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white", marginBottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: {
    width: "47%", backgroundColor: Colors.backgroundCard,
    borderRadius: 16, padding: 20, alignItems: "center", gap: 10,
  },
  gridIcon: { width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  gridLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
});
