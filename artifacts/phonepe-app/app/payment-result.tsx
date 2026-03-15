import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Animated } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import * as Haptics from "expo-haptics";

export default function PaymentResultScreen() {
  const insets = useSafeAreaInsets();
  const { success, amount, recipientName, transactionId, note } = useLocalSearchParams<{
    success: string; amount: string; recipientName: string; transactionId: string; note?: string;
  }>();

  const isSuccess = success === "true";
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Haptics.notificationAsync(
      isSuccess ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error
    );
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 100, friction: 6 }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.content}>
        <Animated.View style={[styles.iconCircle, isSuccess ? styles.successCircle : styles.errorCircle, { transform: [{ scale: scaleAnim }] }]}>
          <Ionicons name={isSuccess ? "checkmark" : "close"} size={56} color="white" />
        </Animated.View>

        <Animated.View style={[styles.details, { opacity: fadeAnim }]}>
          <Text style={[styles.statusText, { color: isSuccess ? Colors.success : Colors.error }]}>
            {isSuccess ? "Payment Successful!" : "Payment Failed"}
          </Text>
          <Text style={styles.amount}>
            ₹{parseFloat(amount || "0").toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </Text>
          {recipientName && (
            <Text style={styles.recipient}>
              {isSuccess ? "Sent to" : "Attempted to"} {recipientName}
            </Text>
          )}
          {note ? <Text style={styles.note}>{note}</Text> : null}

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status</Text>
              <View style={[styles.statusBadge, { backgroundColor: isSuccess ? `${Colors.success}20` : `${Colors.error}20` }]}>
                <Text style={[styles.statusBadgeText, { color: isSuccess ? Colors.success : Colors.error }]}>
                  {isSuccess ? "Success" : "Failed"}
                </Text>
              </View>
            </View>
            {transactionId && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Transaction ID</Text>
                <Text style={styles.infoValue} numberOfLines={1}>{transactionId.slice(0, 16)}...</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Time</Text>
              <Text style={styles.infoValue}>{new Date().toLocaleTimeString("en-IN")}</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      <View style={styles.actions}>
        {!isSuccess && (
          <TouchableOpacity style={styles.retryBtn} onPress={() => { router.back(); router.back(); }}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.homeBtn} onPress={() => router.replace("/(tabs)")}>
          <Text style={styles.homeText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: 24 },
  content: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24 },
  iconCircle: {
    width: 120, height: 120, borderRadius: 60,
    alignItems: "center", justifyContent: "center",
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 12,
  },
  successCircle: { backgroundColor: Colors.success, shadowColor: Colors.success },
  errorCircle: { backgroundColor: Colors.error, shadowColor: Colors.error },
  details: { alignItems: "center", gap: 8, width: "100%" },
  statusText: { fontSize: 24, fontFamily: "Inter_700Bold" },
  amount: { fontSize: 42, fontFamily: "Inter_700Bold", color: "white", letterSpacing: -1 },
  recipient: { fontSize: 16, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  note: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textTertiary, fontStyle: "italic" },
  infoCard: {
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 16,
    width: "100%", gap: 12, marginTop: 8, borderWidth: 1, borderColor: Colors.border,
  },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  infoLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  infoValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: "white", flex: 1, textAlign: "right", marginLeft: 16 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  actions: { gap: 12 },
  retryBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, padding: 18, alignItems: "center",
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  retryText: { color: "white", fontSize: 17, fontFamily: "Inter_600SemiBold" },
  homeBtn: {
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 18, alignItems: "center",
    borderWidth: 1, borderColor: Colors.border,
  },
  homeText: { color: "white", fontSize: 17, fontFamily: "Inter_600SemiBold" },
});
