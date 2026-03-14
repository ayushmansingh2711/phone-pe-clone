import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Platform, Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { Colors } from "@/constants/colors";
import QRCode from "react-native-qrcode-svg";

type Tab = "my-qr" | "scan";

export default function ScanQRScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state: RootState) => state.auth);
  const [activeTab, setActiveTab] = useState<Tab>("my-qr");

  const qrData = JSON.stringify({
    upiId: user?.upiId,
    name: user?.name,
    phone: user?.phone,
  });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={26} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>QR Code</Text>
        <View style={{ width: 26 }} />
      </View>

      <View style={styles.tabBar}>
        {(["my-qr", "scan"] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === "my-qr" ? "My QR" : "Scan QR"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.content}>
        {activeTab === "my-qr" ? (
          <View style={styles.qrSection}>
            <Text style={styles.qrTitle}>Your payment QR code</Text>
            <Text style={styles.qrSubtitle}>Share this to receive payments</Text>

            <View style={styles.qrCard}>
              <View style={styles.qrWrapper}>
                <QRCode
                  value={qrData}
                  size={220}
                  color={Colors.text}
                  backgroundColor="white"
                />
              </View>

              <View style={styles.userInfo}>
                <View style={styles.userAvatar}>
                  <Ionicons name="person" size={24} color={Colors.primary} />
                </View>
                <View>
                  <Text style={styles.userName}>{user?.name || user?.phone}</Text>
                  <Text style={styles.userUpi}>{user?.upiId}</Text>
                </View>
              </View>

              <View style={styles.qrBadge}>
                <Ionicons name="flash" size={14} color={Colors.primary} />
                <Text style={styles.qrBadgeText}>PayFlow</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.shareBtn}
              onPress={() => Alert.alert("Share", "QR code sharing coming soon!")}
            >
              <Ionicons name="share-social-outline" size={20} color={Colors.primary} />
              <Text style={styles.shareBtnText}>Share QR Code</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.scanSection}>
            {Platform.OS === "web" ? (
              <View style={styles.webScanPlaceholder}>
                <Ionicons name="camera-outline" size={64} color={Colors.textTertiary} />
                <Text style={styles.webScanTitle}>Camera not available</Text>
                <Text style={styles.webScanText}>
                  QR scanning requires the mobile app. Open on your phone to use this feature.
                </Text>
              </View>
            ) : (
              <View style={styles.scanFrame}>
                <Text style={styles.scanText}>Point camera at QR code</Text>
                <View style={styles.scanBorder}>
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />
                  <Ionicons name="qr-code-outline" size={120} color="rgba(255,255,255,0.3)" />
                </View>
                <Text style={styles.scanHint}>Camera access required for QR scanning</Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingVertical: 16,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  tabBar: {
    flexDirection: "row", marginHorizontal: 20, marginBottom: 24,
    backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 12, padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 10 },
  tabActive: { backgroundColor: "white" },
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.7)" },
  tabTextActive: { color: Colors.primary },
  content: { flex: 1, backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24 },
  qrSection: { alignItems: "center", gap: 16 },
  qrTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  qrSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  qrCard: {
    backgroundColor: "white", borderRadius: 24, padding: 24,
    alignItems: "center", gap: 20,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 20, elevation: 8,
    width: "100%",
  },
  qrWrapper: { padding: 4 },
  userInfo: { flexDirection: "row", alignItems: "center", gap: 12 },
  userAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: `${Colors.primary}15`, alignItems: "center", justifyContent: "center",
  },
  userName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: Colors.text },
  userUpi: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  qrBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: `${Colors.primary}10`, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  qrBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  shareBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 14,
    paddingHorizontal: 24, paddingVertical: 12,
  },
  shareBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  scanSection: { flex: 1, alignItems: "center", justifyContent: "center" },
  webScanPlaceholder: { alignItems: "center", gap: 12, paddingHorizontal: 40 },
  webScanTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  webScanText: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textTertiary, textAlign: "center", lineHeight: 22 },
  scanFrame: { alignItems: "center", gap: 16, flex: 1, justifyContent: "center" },
  scanText: { fontSize: 16, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  scanBorder: {
    width: 260, height: 260, alignItems: "center", justifyContent: "center",
    borderRadius: 8, backgroundColor: Colors.surfaceSecondary,
  },
  corner: { position: "absolute", width: 28, height: 28, borderColor: Colors.primary, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderBottomWidth: 0, borderRightWidth: 0, borderTopLeftRadius: 6 },
  cornerTR: { top: 0, right: 0, borderBottomWidth: 0, borderLeftWidth: 0, borderTopRightRadius: 6 },
  cornerBL: { bottom: 0, left: 0, borderTopWidth: 0, borderRightWidth: 0, borderBottomLeftRadius: 6 },
  cornerBR: { bottom: 0, right: 0, borderTopWidth: 0, borderLeftWidth: 0, borderBottomRightRadius: 6 },
  scanHint: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textTertiary, textAlign: "center" },
});
