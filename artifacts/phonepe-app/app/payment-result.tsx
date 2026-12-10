import React, { useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  Share, Dimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Path } from "react-native-svg";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";

const { height: SCREEN_H } = Dimensions.get("window");

const GREEN = "#1A8C38";
const GREEN_LIGHT = "#21A845";
const PURPLE = "#6B3FA0";
const GRAY_BG = "#F2F2F7";
const RED = "#D32F2F";

function bankBrand(name: string) {
  const normalized = name.toLowerCase();
  if (normalized.includes("state bank") || normalized === "sbi") return { mark: "SBI", color: "#1769D2", logo: "sbi" };
  if (normalized.includes("hdfc")) return { mark: "HDFC", color: "#004C8F" };
  if (normalized.includes("icici")) return { mark: "ICICI", color: "#E85D24" };
  if (normalized.includes("axis")) return { mark: "AXIS", color: "#97144D" };
  if (normalized.includes("punjab national") || normalized === "pnb") return { mark: "PNB", color: "#D71920" };
  if (normalized.includes("baroda")) return { mark: "BOB", color: "#F15A24", logo: "bob" };
  if (normalized.includes("canara")) return { mark: "CNRB", color: "#007A53" };
  if (normalized.includes("kotak")) return { mark: "KOTAK", color: "#C8102E" };
  if (normalized.includes("yes bank")) return { mark: "YES", color: "#00529B" };
  if (normalized.includes("indusind")) return { mark: "INDUS", color: "#7B1FA2" };
  return { mark: "BANK", color: PURPLE };
}

function BankLogo({ bankName }: { bankName: string }) {
  const brand = bankBrand(bankName);
  if (brand.logo === "sbi") {
    return (
      <Svg width={68} height={68} viewBox="0 0 68 68">
        <Circle cx="34" cy="34" r="34" fill="#0866D9" />
        <Circle cx="34" cy="24" r="6.3" fill="white" />
        <Path d="M31.7 29.5h4.6v38.2h-4.6z" fill="white" />
      </Svg>
    );
  }
  if (brand.logo === "bob") {
    return (
      <Svg width={68} height={44} viewBox="0 0 678 418">
        <Path fill="#F15A24" d="M179 37h177c81 0 112 46 112 91 0 35-28 61-93 72 62 8 94 35 94 75 0 52-49 91-128 101l-178 8v-21l207-25 16-12-226 43-14-11 239-116-12-12-232 110-12-11L335 55l-13-2-186 285-15 4L235 59h-7L105 339l-8-1z" />
        <Path fill="#F15A24" d="M445 52c77 5 105 41 105 76 0 39-37 67-91 82 61 11 89 39 89 75 0 48-43 84-112 96l-47 2c73-24 113-62 113-106 0-41-29-67-78-78 58-22 91-55 91-92 0-26-20-45-70-55z" />
      </Svg>
    );
  }
  return <Text style={styles.bankLogoText}>{brand.mark}</Text>;
}

async function playPaymentConfirmation() {
  let sound: Audio.Sound | null = null;
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, shouldDuckAndroid: true });
    const loaded = await Audio.Sound.createAsync(
      require("../assets/audio/phone_pe_notification.mp3"),
      { volume: 1 },
    );
    sound = loaded.sound;
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(resolve, 5000);
      sound!.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          clearTimeout(timeout);
          resolve();
        }
      });
      sound!.playAsync().catch((error) => {
        clearTimeout(timeout);
        reject(error);
      });
    });
  } catch (error) {
    console.warn("Payment confirmation tune could not play:", error);
  } finally {
    if (sound) await sound.unloadAsync().catch(() => {});
  }
}

export default function PaymentResultScreen() {
  const insets = useSafeAreaInsets();
  const { success, amount, recipientName, recipientUpi, sourceBankName, sourceAccountLast4, transactionId, note } =
    useLocalSearchParams<{
      success: string;
      amount: string;
      recipientName: string;
      recipientUpi?: string;
      sourceBankName?: string;
      sourceAccountLast4?: string;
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

  const bankName = sourceBankName || "Phone Pay Wallet";
  const hasSourceAccount = Boolean(sourceAccountLast4);
  const maskedAcc = hasSourceAccount ? `XXXXXX${sourceAccountLast4}` : "Wallet balance";
  const brand = bankBrand(bankName);

  useEffect(() => {
    // Haptics (native tune simulation)
    if (isSuccess) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 350);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 550);
      void playPaymentConfirmation();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    // Entry animations
    Animated.parallel([
      Animated.spring(checkScale, { toValue: 1, useNativeDriver: true, tension: 120, friction: 7 }),
      Animated.timing(cardOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.spring(cardSlide, { toValue: 0, useNativeDriver: true, tension: 90, friction: 9 }),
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
      `Paid from: ${bankName}${hasSourceAccount ? ` ····${sourceAccountLast4}` : ""}\n` +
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
        <View style={styles.statusIcon}>
          {isSuccess ? (
            <Svg width={42} height={42} viewBox="0 0 42 42">
              <Path d="M8 21.5 17 30l18-20" fill="none" stroke={bgColor} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : <Ionicons name="close" size={38} color={bgColor} />}
        </View>
        <Text style={styles.statusTitle}>{isSuccess ? "Payment Successful" : "Payment Failed"}</Text>
        <Text style={styles.dateTime}>{dateTimeStr}</Text>
      </View>

      {/* ── BOTTOM GRAY SECTION ── */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>

        {/* Floating white card */}
        <Animated.View
          style={[styles.card, { opacity: cardOpacity, transform: [{ translateY: cardSlide }] }]}
        >
          <View style={styles.receiptDetails}>
            <View style={styles.cardRow}>
              <View style={[styles.bankLogoCircle, hasSourceAccount && { backgroundColor: brand.logo ? "transparent" : brand.color }]}>
                {hasSourceAccount
                  ? <BankLogo bankName={bankName} />
                  : <Ionicons name="wallet" size={30} color={PURPLE} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardAccNo}>{maskedAcc}</Text>
                <Text style={styles.cardBankName}>{hasSourceAccount ? bankName : "Phone Pay Wallet"}</Text>
              </View>
            </View>

            <Text style={styles.cardAmount}>₹{formattedAmount}</Text>

            {recipientName ? (
              <Text style={styles.cardRecipient} numberOfLines={1}>
                {isSuccess ? "Paid to" : "Attempted to"}: {recipientName}
              </Text>
            ) : null}

            {note ? <Text style={styles.cardNote}>"{note}"</Text> : null}
          </View>

          {/* Action buttons */}
          <View style={styles.actionPanel}>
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
          </View>
        </Animated.View>

        {/* UPI mark below the receipt, like the reference screen */}
        <View style={styles.upiRow}>
          <Text style={styles.upiPowered}>POWERED BY</Text>
          <View style={styles.upiBadge}>
            <Text style={styles.upiU}>UPI</Text>
            <Text style={styles.upiArrow}>›</Text>
          </View>
        </View>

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
    height: SCREEN_H * 0.36,
    gap: 10,
  },
  statusIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  statusTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  dateTime: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#FFE082" },

  bottom: {
    flex: 1, backgroundColor: GRAY_BG,
    alignItems: "center", paddingHorizontal: 16,
  },

  card: {
    backgroundColor: "white",
    borderRadius: 18,
    width: "100%",
    marginTop: -58,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 12,
  },

  receiptDetails: { paddingHorizontal: 24, paddingVertical: 22, gap: 10 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  bankLogoCircle: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: "#F3EEF9",
    alignItems: "center", justifyContent: "center",
  },
  bankLogoText: { color: "white", fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "center" },
  cardAccNo: { fontSize: 19, fontFamily: "Inter_700Bold", color: "#1A1A1A", letterSpacing: 0.5 },
  cardBankName: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#666", marginTop: 3 },
  cardAmount: { fontSize: 34, fontFamily: "Inter_700Bold", color: "#1A1A1A", letterSpacing: -1, marginTop: 3 },
  cardRecipient: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#888" },
  cardNote: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#999", fontStyle: "italic" },

  actionPanel: { borderTopWidth: 1, borderTopColor: "#EEEEEE", paddingHorizontal: 12, paddingVertical: 20, backgroundColor: "white" },
  actionRow: { flexDirection: "row", justifyContent: "space-around" },
  actionBtn: { alignItems: "center", gap: 8, flex: 1 },
  actionIconCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: "#F3EEF9", alignItems: "center", justifyContent: "center",
  },
  actionLbl: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#444", textAlign: "center" },

  upiRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 30 },
  upiPowered: { fontSize: 9, fontFamily: "Inter_600SemiBold", color: "#999", letterSpacing: 1 },
  upiBadge: { flexDirection: "row", alignItems: "center", gap: 1 },
  upiU: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#4A4A9A", letterSpacing: 1 },
  upiArrow: { fontSize: 18, color: "#F57C00", fontFamily: "Inter_700Bold" },

  doneBtn: { marginTop: "auto", paddingVertical: 14, paddingHorizontal: 48 },
  doneTxt: { fontSize: 17, fontFamily: "Inter_700Bold", color: PURPLE },
});
