import React, { useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  Share, Platform, Dimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

const { height: SCREEN_H } = Dimensions.get("window");

const GREEN = "#1A8C38";
const GREEN_LIGHT = "#21A845";
const PURPLE = "#6B3FA0";
const GRAY_BG = "#F2F2F7";
const RED = "#D32F2F";

// ── UPI handle → bank name
function bankFromUpi(upiId: string) {
  const handle = (upiId || "").split("@")[1]?.toLowerCase();
  const map: Record<string, string> = {
    phonepay: "Phone Pay Wallet",
    okicici: "ICICI Bank",
    ybl: "Yes Bank (PhonePe)",
    oksbi: "State Bank of India",
    okaxis: "Axis Bank",
    axl: "Axis Bank",
    paytm: "Paytm Payments Bank",
    apl: "Amazon Pay",
    upi: "NPCI UPI",
    ibl: "IndusInd Bank",
    hdfcbank: "HDFC Bank",
    kotak: "Kotak Bank",
    barodampay: "Bank of Baroda",
    idfcbank: "IDFC Bank",
  };
  return map[handle] || "UPI Bank Account";
}

// ── Play a PhonePe-style success chime via Web Audio API on web
function playSuccessChime() {
  if (Platform.OS !== "web") return;
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const note = (freq: number, t: number, dur: number, vol = 0.28) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    };
    const n = ctx.currentTime;
    note(880, n, 0.12);
    note(1175, n + 0.13, 0.12);
    note(1320, n + 0.26, 0.22);
    note(1760, n + 0.45, 0.35, 0.2);
  } catch {}
}

export default function PaymentResultScreen() {
  const insets = useSafeAreaInsets();
  const { success, amount, recipientName, recipientUpi, transactionId, note } =
    useLocalSearchParams<{
      success: string;
      amount: string;
      recipientName: string;
      recipientUpi?: string;
      transactionId: string;
      note?: string;
    }>();

  const isSuccess = success === "true";
  const checkScale = useRef(new Animated.Value(0)).current;
  const cardSlide = useRef(new Animated.Value(60)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  const formattedAmount = parseFloat(amount || "0").toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  // Date/time string like "17 March 2026 at 01:26 PM"
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const dateTimeStr = `${dateStr} at ${timeStr}`;

  // Derive bank info from UPI / phone
  const upiSuffix = (recipientUpi || "").split("@")[1];
  const phone = (recipientName || "").replace(/\D/g, "").slice(-4).padStart(4, "0");
  const maskedAcc = `XXXXXX${phone}`;
  const bankName = recipientUpi ? bankFromUpi(recipientUpi) : "Phone Pay Wallet";

  useEffect(() => {
    // Haptics (native tune simulation)
    if (isSuccess) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 350);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 550);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    // Web chime
    playSuccessChime();

    // Entry animations
    Animated.sequence([
      Animated.spring(checkScale, { toValue: 1, useNativeDriver: true, tension: 120, friction: 7 }),
      Animated.parallel([
        Animated.timing(cardOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.spring(cardSlide, { toValue: 0, useNativeDriver: true, tension: 90, friction: 9 }),
      ]),
    ]).start();
  }, []);

  const handleShare = async () => {
    const msg =
      `Phone Pay Receipt\n` +
      `——————————————\n` +
      (isSuccess ? "✅ Payment Successful" : "❌ Payment Failed") + `\n` +
      `Amount: ₹${formattedAmount}\n` +
      `To: ${recipientName || ""}\n` +
      (recipientUpi ? `UPI: ${recipientUpi}\n` : "") +
      `Date: ${dateTimeStr}\n` +
      `Txn ID: ${transactionId || ""}\n` +
      (note ? `Note: ${note}\n` : "") +
      `\nPowered by Phone Pay · UPI`;
    try { await Share.share({ message: msg }); } catch {}
  };

  const bgColor = isSuccess ? GREEN : RED;

  return (
    <View style={styles.root}>
      {/* ── TOP GREEN / RED SECTION ── */}
      <View style={[styles.top, { backgroundColor: bgColor, paddingTop: insets.top + 24 }]}>
        {/* Animated checkmark circle */}
        <Animated.View style={[styles.checkCircle, { transform: [{ scale: checkScale }] }]}>
          <Ionicons name={isSuccess ? "checkmark" : "close"} size={42} color={bgColor} />
        </Animated.View>

        <Text style={styles.statusTitle}>
          {isSuccess ? "Payment Successful" : "Payment Failed"}
        </Text>
        <Text style={styles.dateTime}>{dateTimeStr}</Text>
      </View>

      {/* ── BOTTOM GRAY SECTION ── */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>

        {/* Floating white card */}
        <Animated.View
          style={[styles.card, { opacity: cardOpacity, transform: [{ translateY: cardSlide }] }]}
        >
          {/* Bank + amount row */}
          <View style={styles.cardRow}>
            <View style={styles.bankLogoCircle}>
              <Ionicons name="card" size={24} color={PURPLE} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardAccNo}>{maskedAcc}</Text>
              <Text style={styles.cardBankName}>{bankName}</Text>
            </View>
          </View>

          <Text style={styles.cardAmount}>₹{formattedAmount}</Text>

          {recipientName ? (
            <Text style={styles.cardRecipient} numberOfLines={1}>
              {isSuccess ? "Paid to" : "Attempted to"}: {recipientName}
            </Text>
          ) : null}

          {note ? <Text style={styles.cardNote}>"{note}"</Text> : null}

          <View style={styles.divider} />

          {/* Action buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => router.replace("/(tabs)/wallet" as any)}>
              <View style={styles.actionIconCircle}>
                <Ionicons name="business-outline" size={20} color={PURPLE} />
              </View>
              <Text style={styles.actionLbl}>Check Balance</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => transactionId && router.push({ pathname: "/transaction-detail", params: { id: transactionId } })}
            >
              <View style={styles.actionIconCircle}>
                <Ionicons name="document-text-outline" size={20} color={PURPLE} />
              </View>
              <Text style={styles.actionLbl}>View Details</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
              <View style={styles.actionIconCircle}>
                <Ionicons name="share-social-outline" size={20} color={PURPLE} />
              </View>
              <Text style={styles.actionLbl}>Share Receipt</Text>
            </TouchableOpacity>
          </View>

          {/* UPI badge */}
          <View style={styles.upiRow}>
            <Text style={styles.upiPowered}>POWERED BY</Text>
            <View style={styles.upiBadge}>
              <Text style={styles.upiU}>UPI</Text>
              <Text style={styles.upiArrow}>›</Text>
            </View>
          </View>
        </Animated.View>

        {/* Done button */}
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={() => router.replace("/(tabs)")}
        >
          <Text style={styles.doneTxt}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  top: {
    alignItems: "center",
    paddingBottom: 70,
    gap: 10,
  },
  checkCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: "white",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 10, elevation: 10,
    marginBottom: 4,
  },
  statusTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  dateTime: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#FFE082" },

  bottom: {
    flex: 1, backgroundColor: GRAY_BG,
    alignItems: "center", paddingHorizontal: 16,
  },

  card: {
    backgroundColor: "white",
    borderRadius: 20,
    width: "100%",
    padding: 20,
    marginTop: -48,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 12,
    gap: 10,
  },

  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  bankLogoCircle: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: "#F3EEF9",
    alignItems: "center", justifyContent: "center",
  },
  cardAccNo: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#1A1A1A", letterSpacing: 0.5 },
  cardBankName: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#666" },
  cardAmount: { fontSize: 38, fontFamily: "Inter_700Bold", color: "#1A1A1A", letterSpacing: -1 },
  cardRecipient: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#888" },
  cardNote: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#999", fontStyle: "italic" },

  divider: { height: 1, backgroundColor: "#F0F0F0", marginVertical: 4 },

  actionRow: { flexDirection: "row", justifyContent: "space-around" },
  actionBtn: { alignItems: "center", gap: 8, flex: 1 },
  actionIconCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: "#F3EEF9", alignItems: "center", justifyContent: "center",
  },
  actionLbl: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#444", textAlign: "center" },

  upiRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 4 },
  upiPowered: { fontSize: 9, fontFamily: "Inter_600SemiBold", color: "#999", letterSpacing: 1 },
  upiBadge: { flexDirection: "row", alignItems: "center", gap: 1 },
  upiU: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#4A4A9A", letterSpacing: 1 },
  upiArrow: { fontSize: 18, color: "#F57C00", fontFamily: "Inter_700Bold" },

  doneBtn: { marginTop: "auto", paddingVertical: 14, paddingHorizontal: 48 },
  doneTxt: { fontSize: 17, fontFamily: "Inter_700Bold", color: PURPLE },
});
