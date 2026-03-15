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
    app: "phonepay",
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
            <Text style={styles.qrSubtitle}>Share this to receive payments instantly</Text>

            <View style={styles.qrCard}>
              <View style={styles.qrWrapper}>
                <QRCode
                  value={qrData}
                  size={200}
                  color={Colors.text}
                  backgroundColor="white"
                />
              </View>

              <View style={styles.userInfo}>
                <View style={styles.userAvatar}>
                  <Text style={styles.userInitial}>
                    {(user?.name || "U")[0].toUpperCase()}
                  </Text>
                </View>
                <View>
                  <Text style={styles.userName}>{user?.name || user?.phone}</Text>
                  <Text style={styles.userUpi}>{user?.upiId}</Text>
                </View>
              </View>

              <View style={styles.qrBadge}>
                <Text style={styles.qrBadgeText}>Pe</Text>
                <Text style={styles.qrBadgeLabel}>Phone Pay</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.shareBtn}
              onPress={() => Alert.alert("Share", "QR code sharing coming soon!")}
            >
              <Ionicons name="share-social-outline" size={20} color={Colors.primaryLight} />
              <Text style={styles.shareBtnText}>Share QR Code</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.scanSection}>
            <View style={styles.scanFrame}>
              <Text style={styles.scanText}>Point camera at QR code</Text>
              <View style={styles.scanBorder}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
                <Ionicons name="qr-code-outline" size={100} color="rgba(123,47,190,0.3)" />
              </View>
              <Text style={styles.scanHint}>
                {Platform.OS === "web"
                  ? "Camera scanning available on mobile app"
                  : "Camera access required for QR scanning"}
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingVertical: 16,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  tabBar: {
    flexDirection: "row", marginHorizontal: 20, marginBottom: 24,
    backgroundColor: Colors.backgroundCard, borderRadius: 12, padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 10 },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  tabTextActive: { color: "white" },
  content: { flex: 1, paddingHorizontal: 20 },
  qrSection: { alignItems: "center", gap: 16 },
  qrTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white" },
  qrSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  qrCard: {
    backgroundColor: "white", borderRadius: 24, padding: 24,
    alignItems: "center", gap: 16, width: "100%",
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 20, elevation: 10,
  },
  qrWrapper: { padding: 4 },
  userInfo: { flexDirection: "row", alignItems: "center", gap: 12 },
  userAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  userInitial: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white" },
  userName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: Colors.text },
  userUpi: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  qrBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: `${Colors.primary}15`, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  qrBadgeText: { fontSize: 14, fontFamily: "Inter_700Bold", color: Colors.primary },
  qrBadgeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  shareBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 14,
    paddingHorizontal: 24, paddingVertical: 12,
  },
  shareBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.primaryLight },
  scanSection: { flex: 1, alignItems: "center", justifyContent: "center" },
  scanFrame: { alignItems: "center", gap: 20 },
  scanText: { fontSize: 16, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  scanBorder: {
    width: 260, height: 260, alignItems: "center", justifyContent: "center",
    borderRadius: 12, backgroundColor: Colors.backgroundCard,
  },
  corner: { position: "absolute", width: 28, height: 28, borderColor: Colors.primary, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderBottomWidth: 0, borderRightWidth: 0, borderTopLeftRadius: 8 },
  cornerTR: { top: 0, right: 0, borderBottomWidth: 0, borderLeftWidth: 0, borderTopRightRadius: 8 },
  cornerBL: { bottom: 0, left: 0, borderTopWidth: 0, borderRightWidth: 0, borderBottomLeftRadius: 8 },
  cornerBR: { bottom: 0, right: 0, borderTopWidth: 0, borderLeftWidth: 0, borderBottomRightRadius: 8 },
  scanHint: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textTertiary, textAlign: "center" },
});
