import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Platform,
  Alert, Vibration, Dimensions, ActivityIndicator, TextInput,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { Colors } from "@/constants/colors";
import QRCode from "react-native-qrcode-svg";

const { width: SCREEN_W } = Dimensions.get("window");
const FRAME_SIZE = Math.min(SCREEN_W * 0.7, 270);

type Tab = "my-qr" | "scan";

// Lazy-load expo-camera only on native
let CameraView: any = null;
let useCameraPermissions: any = null;
if (Platform.OS !== "web") {
  try {
    const mod = require("expo-camera");
    CameraView = mod.CameraView;
    useCameraPermissions = mod.useCameraPermissions;
  } catch {}
}

function ScannerView({ onScanned }: { onScanned: (data: string) => void }) {
  const [permission, requestPermission] = (useCameraPermissions ?? (() => [null, async () => {}]))();
  const [scanned, setScanned] = useState(false);
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []);

  const handleScan = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    Vibration.vibrate(80);
    onScanned(data);
    setTimeout(() => setScanned(false), 3000);
  };

  if (!permission) {
    return (
      <View style={ss.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={ss.hint}>Requesting camera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={ss.center}>
        <Ionicons name="camera-outline" size={72} color={Colors.textTertiary} />
        <Text style={ss.permTitle}>Camera Access Required</Text>
        <Text style={ss.hint}>Allow camera to scan QR codes and pay instantly</Text>
        <TouchableOpacity style={ss.grantBtn} onPress={requestPermission}>
          <Ionicons name="camera" size={18} color="white" />
          <Text style={ss.grantText}>Enable Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      {CameraView && (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={scanned ? undefined : handleScan}
        />
      )}

      {/* Dark overlay with scan frame cutout */}
      <View style={ss.overlayTop} />
      <View style={ss.overlayRow}>
        <View style={ss.overlaySide} />
        <View style={ss.frame}>
          <View style={[ss.corner, ss.tl]} />
          <View style={[ss.corner, ss.tr]} />
          <View style={[ss.corner, ss.bl]} />
          <View style={[ss.corner, ss.br]} />
          <View style={ss.scanLine} />
        </View>
        <View style={ss.overlaySide} />
      </View>
      <View style={ss.overlayBottom}>
        <Text style={ss.scanText}>
          {scanned ? "✓ QR Detected!" : "Point camera at a Phone Pay QR code"}
        </Text>
        {scanned && (
          <TouchableOpacity style={ss.rescanBtn} onPress={() => setScanned(false)}>
            <Text style={ss.rescanText}>Tap to scan again</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Torch toggle */}
      <TouchableOpacity style={ss.torchBtn} onPress={() => setTorch(!torch)}>
        <Ionicons name={torch ? "flash" : "flash-outline"} size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
}

export default function ScanQRScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state: RootState) => state.auth);
  const [activeTab, setActiveTab] = useState<Tab>("my-qr");
  const [manualUpi, setManualUpi] = useState("");

  const topPad = Platform.OS === "web" ? 0 : insets.top;

  const qrPayload = JSON.stringify({
    upiId: user?.upiId,
    name: user?.name,
    phone: user?.phone,
    app: "phonepay",
  });

  const initials = user?.name
    ? user.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  const handleScannedData = (rawData: string) => {
    let upiId = "";
    let name = "";
    let amount = "";

    const raw = rawData.trim();

    // 1. Standard UPI deep link: upi://pay?pa=...&pn=...&am=...
    if (raw.toLowerCase().startsWith("upi://")) {
      try {
        // Parse as URL
        const url = raw.replace(/^upi:\/\/pay\?/, "https://x.com?");
        const params = new URL(url).searchParams;
        upiId = params.get("pa") || "";
        name = params.get("pn") || "";
        amount = params.get("am") || params.get("mc") || "";
      } catch {
        // Manual parse fallback
        const parts = raw.split("?")[1]?.split("&") || [];
        parts.forEach((p) => {
          const [k, v] = p.split("=");
          const val = decodeURIComponent(v || "");
          if (k === "pa") upiId = val;
          if (k === "pn") name = val;
          if (k === "am") amount = val;
        });
      }
    } else {
      // 2. Try JSON (our app's QR code)
      try {
        const parsed = JSON.parse(raw);
        upiId = parsed.upiId || parsed.pa || "";
        name = parsed.name || parsed.pn || "";
        amount = parsed.amount || parsed.am || "";
      } catch {
        // 3. Plain UPI ID or phone number
        if (raw.includes("@") || /^\d{10}$/.test(raw)) {
          upiId = raw;
        }
      }
    }

    if (!upiId) {
      Alert.alert(
        "Unrecognised QR",
        "This QR code doesn't contain UPI payment info.\n\nTry a QR from Google Pay, PhonePe, Paytm or any UPI app.",
        [{ text: "OK" }]
      );
      return;
    }

    // Clean up name encoding (e.g. "John+Doe" → "John Doe")
    name = name.replace(/\+/g, " ").trim();

    Alert.alert(
      "Pay via QR",
      `Sending to:\n${name ? `${name}\n` : ""}UPI ID: ${upiId}${amount ? `\nAmount: ₹${amount}` : ""}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Proceed to Pay →",
          onPress: () =>
            router.replace({
              pathname: "/send-money",
              params: { prefillUpi: upiId, prefillName: name, prefillAmount: amount },
            }),
        },
      ]
    );
  };

  const handleManualPay = () => {
    const id = manualUpi.trim();
    if (!id) return;
    router.replace({ pathname: "/send-money", params: { prefillUpi: id } });
  };

  return (
    <View style={[styles.root, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={26} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>QR & Pay</Text>
        <View style={{ width: 30 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(["my-qr", "scan"] as Tab[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, activeTab === t && styles.tabActive]}
            onPress={() => setActiveTab(t)}
          >
            <Ionicons
              name={t === "my-qr" ? "qr-code" : "scan"}
              size={16}
              color={activeTab === t ? "white" : Colors.textSecondary}
            />
            <Text style={[styles.tabTxt, activeTab === t && styles.tabTxtActive]}>
              {t === "my-qr" ? "My QR Code" : "Scan & Pay"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Body */}
      {activeTab === "my-qr" ? (
        <View style={styles.myQrBody}>
          <Text style={styles.qrTitle}>Scan to pay me instantly</Text>
          <Text style={styles.qrSub}>Works with all UPI apps · Phonepe, GPay, Paytm</Text>

          <View style={styles.qrCard}>
            <View style={styles.qrInner}>
              <QRCode
                value={qrPayload}
                size={Math.min(SCREEN_W - 140, 210)}
                color="#160B30"
                backgroundColor="white"
              />
            </View>

            <View style={styles.qrMeta}>
              <View style={styles.qrAvatar}>
                <Text style={styles.qrAvatarTxt}>{initials}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.qrName}>{user?.name || user?.phone}</Text>
                <Text style={styles.qrUpi}>{user?.upiId}</Text>
              </View>
              <View style={styles.verifiedTag}>
                <Ionicons name="shield-checkmark" size={12} color={Colors.success} />
                <Text style={styles.verifiedTxt}>Verified</Text>
              </View>
            </View>

            <View style={styles.qrBrandRow}>
              <View style={styles.peBadge}>
                <Text style={styles.peBadgeTxt}>Pe</Text>
              </View>
              <Text style={styles.peBadgeLabel}>Phone Pay · Powered by UPI</Text>
            </View>
          </View>

          <View style={styles.upiCopy}>
            <Ionicons name="card-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.upiCopyTxt} numberOfLines={1}>{user?.upiId}</Text>
            <TouchableOpacity
              style={styles.copyBtn}
              onPress={() => Alert.alert("Copied", `UPI ID copied: ${user?.upiId}`)}
            >
              <Ionicons name="copy-outline" size={16} color={Colors.primaryLight} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.scanBody}>
          {Platform.OS !== "web" ? (
            <ScannerView onScanned={handleScannedData} />
          ) : (
            /* Web fallback */
            <View style={styles.webFallback}>
              <View style={styles.wfIconBg}>
                <Ionicons name="scan-outline" size={52} color={Colors.primaryLight} />
              </View>
              <Text style={styles.wfTitle}>Scan QR on Mobile App</Text>
              <Text style={styles.wfSub}>
                Camera scanning works on your phone.{"\n"}
                Enter a UPI ID directly to pay:
              </Text>
              <View style={styles.wfInput}>
                <Ionicons name="card-outline" size={18} color={Colors.textSecondary} />
                <TextInput
                  style={styles.wfInputText}
                  placeholder="e.g. 9876543210@phonepay"
                  placeholderTextColor={Colors.textTertiary}
                  value={manualUpi}
                  onChangeText={setManualUpi}
                  autoCapitalize="none"
                  onSubmitEditing={handleManualPay}
                  returnKeyType="go"
                />
              </View>
              <TouchableOpacity
                style={[styles.wfBtn, !manualUpi.trim() && { opacity: 0.45 }]}
                onPress={handleManualPay}
                disabled={!manualUpi.trim()}
              >
                <Ionicons name="send" size={18} color="white" />
                <Text style={styles.wfBtnTxt}>Pay via UPI ID</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const ss = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 },
  permTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white", textAlign: "center" },
  hint: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center", lineHeight: 22 },
  grantBtn: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: Colors.primary, borderRadius: 14, paddingHorizontal: 24, paddingVertical: 14,
  },
  grantText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
  overlayTop: { height: (Dimensions.get("window").height - FRAME_SIZE) / 2 - 40, backgroundColor: "rgba(0,0,0,0.65)" },
  overlayRow: { flexDirection: "row", height: FRAME_SIZE },
  overlaySide: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)" },
  overlayBottom: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", alignItems: "center", paddingTop: 28, gap: 14 },
  frame: { width: FRAME_SIZE, height: FRAME_SIZE, position: "relative" },
  corner: { position: "absolute", width: 28, height: 28, borderColor: Colors.primary, borderWidth: 4 },
  tl: { top: 0, left: 0, borderBottomWidth: 0, borderRightWidth: 0, borderTopLeftRadius: 8 },
  tr: { top: 0, right: 0, borderBottomWidth: 0, borderLeftWidth: 0, borderTopRightRadius: 8 },
  bl: { bottom: 0, left: 0, borderTopWidth: 0, borderRightWidth: 0, borderBottomLeftRadius: 8 },
  br: { bottom: 0, right: 0, borderTopWidth: 0, borderLeftWidth: 0, borderBottomRightRadius: 8 },
  scanLine: {
    position: "absolute", left: 0, right: 0, height: 2,
    backgroundColor: Colors.primary, top: "50%", opacity: 0.8,
  },
  scanText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "white", textAlign: "center", paddingHorizontal: 20 },
  rescanBtn: { backgroundColor: Colors.primary, borderRadius: 20, paddingHorizontal: 22, paddingVertical: 10 },
  rescanText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "white" },
  torchBtn: {
    position: "absolute", top: 16, right: 16,
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center",
  },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 18, paddingVertical: 14,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  tabRow: {
    flexDirection: "row", marginHorizontal: 16, marginBottom: 18,
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 4,
  },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10 },
  tabActive: { backgroundColor: Colors.primary },
  tabTxt: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  tabTxtActive: { color: "white" },

  myQrBody: { flex: 1, paddingHorizontal: 20, gap: 14, alignItems: "center" },
  qrTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white" },
  qrSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },

  qrCard: {
    backgroundColor: "white", borderRadius: 24, padding: 20,
    width: "100%", alignItems: "center", gap: 14,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 24, elevation: 14,
  },
  qrInner: { padding: 10, backgroundColor: "white", borderRadius: 12 },

  qrMeta: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%" },
  qrAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  qrAvatarTxt: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white" },
  qrName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#160B30" },
  qrUpi: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#666" },
  verifiedTag: { flexDirection: "row", alignItems: "center", gap: 3 },
  verifiedTxt: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: Colors.success },

  qrBrandRow: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" },
  peBadge: {
    backgroundColor: Colors.primary, borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  peBadgeTxt: { fontSize: 13, fontFamily: "Inter_700Bold", color: "white" },
  peBadgeLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },

  upiCopy: {
    flexDirection: "row", alignItems: "center", gap: 10, width: "100%",
    backgroundColor: Colors.backgroundCard, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: Colors.border,
  },
  upiCopyTxt: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", color: "white" },
  copyBtn: { padding: 4 },

  scanBody: { flex: 1, overflow: "hidden" },

  webFallback: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, gap: 18 },
  wfIconBg: {
    width: 100, height: 100, borderRadius: 30,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  wfTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  wfSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center", lineHeight: 22 },
  wfInput: {
    flexDirection: "row", alignItems: "center", gap: 12, width: "100%",
    backgroundColor: Colors.backgroundCard, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 14,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  wfInputText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", color: "white" },
  wfBtn: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: Colors.primary, borderRadius: 14,
    paddingHorizontal: 28, paddingVertical: 16, width: "100%", justifyContent: "center",
  },
  wfBtnTxt: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "white" },
});
