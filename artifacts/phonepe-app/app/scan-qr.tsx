import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Platform,
  Alert, Vibration, Dimensions, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { Colors } from "@/constants/colors";
import QRCode from "react-native-qrcode-svg";

const { width: SCREEN_W } = Dimensions.get("window");

type Tab = "my-qr" | "scan";

// --- Web-safe scanner wrapper ---
let BarcodeScanner: any = null;
let BarCodeScannerResult: any = null;

if (Platform.OS !== "web") {
  try {
    const mod = require("expo-barcode-scanner");
    BarcodeScanner = mod.BarCodeScanner;
  } catch {}
}

export default function ScanQRScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state: RootState) => state.auth);
  const [activeTab, setActiveTab] = useState<Tab>("my-qr");
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [torch, setTorch] = useState(false);

  const topPad = Platform.OS === "web" ? 0 : insets.top;

  useEffect(() => {
    if (activeTab === "scan" && Platform.OS !== "web") {
      requestPermission();
    }
  }, [activeTab]);

  const requestPermission = async () => {
    if (!BarcodeScanner) return;
    const { status } = await BarcodeScanner.requestPermissionsAsync();
    setHasPermission(status === "granted");
  };

  const handleBarCodeScanned = ({ data }: { type: string; data: string }) => {
    if (scanned) return;
    setScanned(true);
    Vibration.vibrate(100);

    try {
      let parsed: any = {};
      try {
        parsed = JSON.parse(data);
      } catch {
        // maybe it's a plain UPI ID string
        parsed = { upiId: data.trim() };
      }

      const upiId = parsed.upiId || parsed.pa || "";
      const name = parsed.name || parsed.pn || "";
      const amount = parsed.amount || parsed.am || "";

      if (!upiId) {
        Alert.alert("Invalid QR", "This QR code is not a valid Phone Pay payment code.", [
          { text: "Scan Again", onPress: () => setScanned(false) },
        ]);
        return;
      }

      Alert.alert(
        "QR Code Detected",
        `Pay to: ${name || upiId}\nUPI ID: ${upiId}${amount ? `\nAmount: ₹${amount}` : ""}`,
        [
          { text: "Cancel", style: "cancel", onPress: () => setScanned(false) },
          {
            text: "Pay Now",
            onPress: () => {
              router.replace({
                pathname: "/send-money",
                params: { prefillUpi: upiId, prefillName: name, prefillAmount: amount },
              });
            },
          },
        ]
      );
    } catch {
      Alert.alert("Scan Error", "Could not read QR code.", [
        { text: "Try Again", onPress: () => setScanned(false) },
      ]);
    }
  };

  const qrData = JSON.stringify({
    upiId: user?.upiId,
    name: user?.name,
    phone: user?.phone,
    app: "phonepay",
    amount: "",
  });

  const initials = user?.name
    ? user.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={26} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>QR Code</Text>
        {activeTab === "scan" && Platform.OS !== "web" ? (
          <TouchableOpacity style={styles.torchBtn} onPress={() => setTorch(!torch)}>
            <Ionicons name={torch ? "flash" : "flash-outline"} size={22} color="white" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {(["my-qr", "scan"] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => { setActiveTab(tab); setScanned(false); }}
          >
            <Ionicons
              name={tab === "my-qr" ? "qr-code-outline" : "scan-outline"}
              size={16}
              color={activeTab === tab ? "white" : Colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === "my-qr" ? "My QR Code" : "Scan & Pay"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {activeTab === "my-qr" ? (
          <View style={styles.myQrSection}>
            <Text style={styles.qrTitle}>Scan to pay me</Text>
            <Text style={styles.qrSubtitle}>Works with any UPI payment app</Text>

            <View style={styles.qrCard}>
              <View style={styles.qrWrapper}>
                <QRCode
                  value={qrData}
                  size={Math.min(SCREEN_W - 120, 220)}
                  color="#1a0533"
                  backgroundColor="white"
                  logo={undefined}
                />
              </View>

              <View style={styles.qrUserRow}>
                <View style={styles.qrAvatar}>
                  <Text style={styles.qrAvatarText}>{initials}</Text>
                </View>
                <View>
                  <Text style={styles.qrUserName}>{user?.name || user?.phone}</Text>
                  <Text style={styles.qrUserUpi}>{user?.upiId}</Text>
                </View>
              </View>

              <View style={styles.qrBadgeRow}>
                <View style={styles.qrBadge}>
                  <Text style={styles.qrBadgePe}>Pe</Text>
                  <Text style={styles.qrBadgeLabel}>Phone Pay</Text>
                </View>
                <Text style={styles.upiVerified}>✓ UPI Verified</Text>
              </View>
            </View>

            <View style={styles.upiDisplay}>
              <Ionicons name="qr-code-outline" size={16} color={Colors.textSecondary} />
              <Text style={styles.upiIdText}>{user?.upiId}</Text>
              <TouchableOpacity
                onPress={() => Alert.alert("Copied!", "UPI ID copied to clipboard")}
                style={styles.copyBtn}
              >
                <Ionicons name="copy-outline" size={16} color={Colors.primaryLight} />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* SCAN TAB */
          <View style={styles.scanSection}>
            {Platform.OS === "web" ? (
              <WebScanFallback />
            ) : hasPermission === null ? (
              <View style={styles.permissionBox}>
                <ActivityIndicator color={Colors.primary} size="large" />
                <Text style={styles.permissionText}>Requesting camera access...</Text>
              </View>
            ) : hasPermission === false ? (
              <View style={styles.permissionBox}>
                <Ionicons name="camera-outline" size={64} color={Colors.textTertiary} />
                <Text style={styles.permissionTitle}>Camera Permission Needed</Text>
                <Text style={styles.permissionText}>
                  Allow camera access to scan QR codes and pay instantly
                </Text>
                <TouchableOpacity style={styles.grantBtn} onPress={requestPermission}>
                  <Text style={styles.grantBtnText}>Grant Permission</Text>
                </TouchableOpacity>
              </View>
            ) : BarcodeScanner ? (
              <View style={styles.cameraBox}>
                <BarcodeScanner
                  style={StyleSheet.absoluteFill}
                  onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
                  barCodeTypes={["qr"]}
                  // @ts-ignore
                  enableTorch={torch}
                />
                {/* Scan overlay */}
                <View style={styles.overlay}>
                  <View style={styles.overlayTop} />
                  <View style={styles.overlayMiddle}>
                    <View style={styles.overlaySide} />
                    <View style={styles.scanFrame}>
                      <View style={[styles.corner, styles.cornerTL]} />
                      <View style={[styles.corner, styles.cornerTR]} />
                      <View style={[styles.corner, styles.cornerBL]} />
                      <View style={[styles.corner, styles.cornerBR]} />
                      {scanned && (
                        <View style={styles.scannedBg}>
                          <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
                        </View>
                      )}
                    </View>
                    <View style={styles.overlaySide} />
                  </View>
                  <View style={styles.overlayBottom}>
                    <Text style={styles.scanHint}>
                      {scanned ? "QR code detected!" : "Align the QR code within the frame"}
                    </Text>
                    {scanned && (
                      <TouchableOpacity
                        style={styles.rescanBtn}
                        onPress={() => setScanned(false)}
                      >
                        <Text style={styles.rescanText}>Scan Again</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            ) : (
              <WebScanFallback />
            )}
          </View>
        )}
      </View>
    </View>
  );
}

function WebScanFallback() {
  const [upiId, setUpiId] = useState("");

  const handlePay = () => {
    if (!upiId.trim()) {
      Alert.alert("Enter UPI ID", "Please enter a valid UPI ID to pay");
      return;
    }
    router.replace({
      pathname: "/send-money",
      params: { prefillUpi: upiId.trim() },
    });
  };

  return (
    <View style={fb.container}>
      <Ionicons name="qr-code-outline" size={72} color={Colors.primary} />
      <Text style={fb.title}>Scan QR Code</Text>
      <Text style={fb.subtitle}>
        Camera scanning works on the mobile app.{"\n"}
        Enter a UPI ID to pay directly:
      </Text>
      <View style={fb.inputRow}>
        <Ionicons name="card-outline" size={20} color={Colors.textSecondary} />
        <View>
          {/* @ts-ignore */}
          <input
            placeholder="Enter UPI ID (e.g. 9876543210@phonepay)"
            style={{
              background: "transparent", border: "none", outline: "none",
              color: "white", fontSize: 15, fontFamily: "inherit",
              width: "100%",
            }}
            value={upiId}
            onChange={(e: any) => setUpiId(e.target.value)}
          />
        </View>
      </View>
      <TouchableOpacity style={fb.btn} onPress={handlePay}>
        <Text style={fb.btnText}>Pay via UPI ID</Text>
      </TouchableOpacity>
    </View>
  );
}

const fb = StyleSheet.create({
  container: { alignItems: "center", paddingTop: 60, paddingHorizontal: 24, gap: 16 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center", lineHeight: 22 },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: Colors.border, width: "100%",
  },
  btn: {
    backgroundColor: Colors.primary, borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14,
  },
  btnText: { color: "white", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});

const FRAME_SIZE = Math.min(SCREEN_W * 0.7, 260);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 14,
  },
  closeBtn: { padding: 4 },
  torchBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },

  tabBar: {
    flexDirection: "row", marginHorizontal: 16, marginBottom: 20,
    backgroundColor: Colors.backgroundCard, borderRadius: 14, padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 10, flexDirection: "row", justifyContent: "center" },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  tabTextActive: { color: "white" },

  content: { flex: 1 },

  // My QR tab
  myQrSection: { alignItems: "center", paddingHorizontal: 20, gap: 14 },
  qrTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  qrSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  qrCard: {
    backgroundColor: "white", borderRadius: 24, padding: 20,
    alignItems: "center", gap: 16, width: "100%",
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 20, elevation: 12,
  },
  qrWrapper: { padding: 8, backgroundColor: "white", borderRadius: 12 },
  qrUserRow: { flexDirection: "row", alignItems: "center", gap: 12, alignSelf: "flex-start" },
  qrAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  qrAvatarText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white" },
  qrUserName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#1a0533" },
  qrUserUpi: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#666" },
  qrBadgeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", width: "100%" },
  qrBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: `${Colors.primary}15`, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  qrBadgePe: { fontSize: 14, fontFamily: "Inter_700Bold", color: Colors.primary },
  qrBadgeLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  upiVerified: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.success },
  upiDisplay: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: Colors.backgroundCard, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, width: "100%",
    borderWidth: 1, borderColor: Colors.border,
  },
  upiIdText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: "white" },
  copyBtn: { padding: 4 },

  // Scan tab
  scanSection: { flex: 1 },
  cameraBox: { flex: 1, position: "relative" },
  overlay: { ...StyleSheet.absoluteFillObject, flexDirection: "column" },
  overlayTop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  overlayMiddle: { flexDirection: "row", height: FRAME_SIZE },
  overlaySide: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  overlayBottom: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", paddingTop: 24, gap: 16 },
  scanFrame: {
    width: FRAME_SIZE, height: FRAME_SIZE,
    position: "relative", alignItems: "center", justifyContent: "center",
  },
  corner: { position: "absolute", width: 32, height: 32, borderColor: Colors.primary, borderWidth: 3.5 },
  cornerTL: { top: 0, left: 0, borderBottomWidth: 0, borderRightWidth: 0, borderTopLeftRadius: 10 },
  cornerTR: { top: 0, right: 0, borderBottomWidth: 0, borderLeftWidth: 0, borderTopRightRadius: 10 },
  cornerBL: { bottom: 0, left: 0, borderTopWidth: 0, borderRightWidth: 0, borderBottomLeftRadius: 10 },
  cornerBR: { bottom: 0, right: 0, borderTopWidth: 0, borderLeftWidth: 0, borderBottomRightRadius: 10 },
  scannedBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", borderRadius: 8,
  },
  scanHint: { fontSize: 16, fontFamily: "Inter_500Medium", color: "white", textAlign: "center" },
  rescanBtn: {
    backgroundColor: Colors.primary, borderRadius: 20,
    paddingHorizontal: 24, paddingVertical: 10,
  },
  rescanText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "white" },

  permissionBox: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 16 },
  permissionTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white", textAlign: "center" },
  permissionText: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center", lineHeight: 22 },
  grantBtn: {
    backgroundColor: Colors.primary, borderRadius: 14,
    paddingHorizontal: 24, paddingVertical: 14, marginTop: 8,
  },
  grantBtnText: { color: "white", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
