import React, { useEffect, useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  ActivityIndicator,
  Dimensions,
  Image,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { setTransactions } from "@/store/transactionSlice";
import { setNotifications } from "@/store/notificationSlice";
import { useAuth } from "@/context/AuthContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

function ServiceIcon({ icon, label, color, onPress }: {
  icon: string; label: string; color?: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.serviceItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.serviceIconBg, color ? { backgroundColor: color } : {}]}>
        <Ionicons name={icon as any} size={26} color="white" />
      </View>
      <Text style={styles.serviceLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return <View style={styles.sectionCard}>{children}</View>;
}

function SectionHeader({ title, onViewAll }: { title: string; onViewAll?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onViewAll && (
        <TouchableOpacity onPress={onViewAll}>
          <Text style={styles.viewAll}>View All →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { refreshBalance } = useAuth();
  const { user } = useSelector((state: RootState) => state.auth);
  const { balance } = useSelector((state: RootState) => state.wallet);
  const { unreadCount } = useSelector((state: RootState) => state.notifications);
  const [refreshing, setRefreshing] = useState(false);
  const [showBalance, setShowBalance] = useState(false);
  const [promoBannerVisible, setPromoBannerVisible] = useState(true);

  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const loadData = useCallback(async () => {
    try {
      const [txData, notifData] = await Promise.all([
        api.transactions.getAll("all", 1, 5),
        api.notifications.getAll(),
      ]);
      dispatch(setTransactions(txData.transactions));
      dispatch(setNotifications(notifData));
    } catch {}
  }, []);

  useEffect(() => {
    async function init() {
      await Promise.all([refreshBalance(), loadData()]);
    }
    init();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshBalance(), loadData()]);
    setRefreshing(false);
  };

  const transferActions = [
    { icon: "person-outline", label: "To Mobile\nNumber", onPress: () => router.push("/send-money") },
    { icon: "business-outline", label: "To Bank/\nUPI ID", onPress: () => router.push("/send-money") },
    { icon: "person-circle-outline", label: "To Self\nAccount", onPress: () => router.push("/add-money") },
    { icon: "analytics-outline", label: "Check Bank\nBalance", onPress: () => router.push("/(tabs)/wallet") },
  ];

  const rechargeActions = [
    { icon: "phone-portrait-outline", label: "Mobile\nRecharge", onPress: () => {} },
    { icon: "cash-outline", label: "Loan\nRepayment", onPress: () => {} },
    { icon: "card-outline", label: "Credit Card\nPayment", onPress: () => {} },
    { icon: "home-outline", label: "Rent", onPress: () => {} },
  ];

  const loanActions = [
    { icon: "speedometer-outline", label: "Credit Score", onPress: () => {} },
    { icon: "bicycle-outline", label: "Bike Loan", onPress: () => {} },
    { icon: "trending-up-outline", label: "Mutual Fund\nLoan", onPress: () => {} },
    { icon: "home-outline", label: "Home Loan", onPress: () => {} },
  ];

  const insuranceActions = [
    { icon: "bicycle-outline", label: "Bike", onPress: () => {} },
    { icon: "car-outline", label: "Car", onPress: () => {} },
    { icon: "fitness-outline", label: "Health", onPress: () => {} },
    { icon: "heart-outline", label: "Life", onPress: () => {} },
  ];

  const travelActions = [
    { icon: "airplane-outline", label: "Flights", onPress: () => {} },
    { icon: "bus-outline", label: "Bus", onPress: () => {} },
    { icon: "train-outline", label: "Trains", onPress: () => {} },
    { icon: "bed-outline", label: "Hotels", onPress: () => {} },
  ];

  const initials = user?.name
    ? user.name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  return (
    <View style={[styles.root, { backgroundColor: Colors.background }]}>
      {/* Fixed Header */}
      <View style={[styles.topBar, { paddingTop: topInset + 12 }]}>
        <TouchableOpacity
          style={styles.profileBtn}
          onPress={() => router.push("/(tabs)/profile")}
        >
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarSmallText}>{initials}</Text>
          </View>
          <View style={styles.flagDot}>
            <Text style={{ fontSize: 10 }}>🇮🇳</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.addressRow} onPress={() => {}}>
          <Text style={styles.addressText}>Add Address</Text>
          <Ionicons name="chevron-down" size={14} color="white" />
        </TouchableOpacity>

        <View style={styles.topBarRight}>
          <TouchableOpacity onPress={() => router.push("/scan-qr")} style={styles.topBarIcon}>
            <Ionicons name="qr-code-outline" size={22} color="white" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/notifications")} style={styles.topBarIcon}>
            <Ionicons name="notifications-outline" size={22} color="white" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.topBarIcon}>
            <Ionicons name="help-circle-outline" size={22} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Promo Banner */}
        {promoBannerVisible && (
          <SectionCard>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setPromoBannerVisible(false)}
            >
              <Ionicons name="close" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
            <View style={styles.promoBanner}>
              <View style={styles.promoIconBox}>
                <Ionicons name="card" size={28} color={Colors.primary} />
              </View>
              <View style={styles.promoContent}>
                <Text style={styles.promoTitle}>Get Flat ₹100 on RuPay Card</Text>
                <Text style={styles.promoSub}>
                  Link your Credit Card to UPI & get Cashback on first 2 payments. T&C apply.
                </Text>
                <View style={styles.promoActions}>
                  <TouchableOpacity>
                    <Text style={styles.promoKnowMore}>KNOW MORE</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.promoLinkBtn}>
                    <Text style={styles.promoLinkText}>LINK CARD</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </SectionCard>
        )}

        {/* Coupons Banner */}
        <TouchableOpacity style={styles.couponBanner} activeOpacity={0.85}>
          <View style={styles.couponLeft}>
            <View style={[styles.couponBrand, { backgroundColor: "#E8001D" }]}>
              <Text style={styles.couponBrandText}>M</Text>
            </View>
            <View style={[styles.couponBrand, { backgroundColor: "#FF9900" }]}>
              <Text style={[styles.couponBrandText, { fontSize: 9 }]}>amazon</Text>
            </View>
            <View style={[styles.couponBrand, { backgroundColor: "#000000" }]}>
              <Text style={[styles.couponBrandText, { fontSize: 9 }]}>PUMA</Text>
            </View>
            <View style={[styles.couponBrand, { backgroundColor: "#FF6600" }]}>
              <Ionicons name="flash" size={14} color="white" />
            </View>
          </View>
          <View style={styles.couponCenter}>
            <Text style={styles.couponTitle}>YOUR</Text>
            <Text style={styles.couponTitleBig}>COUPONS!</Text>
            <TouchableOpacity style={styles.couponBtn}>
              <Text style={styles.couponBtnText}>Unlock Rewards ›</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* Transfer Money */}
        <SectionCard>
          <Text style={styles.cardTitle}>Transfer Money</Text>
          <View style={styles.serviceRow}>
            {transferActions.map((a, i) => (
              <ServiceIcon key={i} icon={a.icon} label={a.label} color={Colors.primary} onPress={a.onPress} />
            ))}
          </View>
          <TouchableOpacity style={styles.upiIdRow} onPress={() => router.push("/scan-qr")}>
            <Ionicons name="qr-code-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.upiIdText}>UPI ID: </Text>
            <Text style={styles.upiIdValue}>{user?.upiId}</Text>
            <View style={{ flex: 1 }} />
            <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
        </SectionCard>

        {/* 3 Feature Tiles */}
        <View style={styles.featureTiles}>
          <TouchableOpacity
            style={[styles.featureTile, { backgroundColor: "#1A3A7A" }]}
            onPress={() => router.push("/(tabs)/wallet")}
          >
            <Ionicons name="wallet-outline" size={26} color="white" />
            <Text style={styles.featureTileText}>Phone Pay{"\n"}Wallet</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.featureTile, { backgroundColor: "#1A2A5A" }]}>
            <View style={styles.rewardsBadge}>
              <Text style={styles.rewardsBadgeText}>6</Text>
            </View>
            <Ionicons name="gift-outline" size={26} color="white" />
            <Text style={styles.featureTileText}>Rewards</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.featureTile, { backgroundColor: "#2A1A5A" }]}>
            <Ionicons name="megaphone-outline" size={26} color="white" />
            <Text style={styles.featureTileText}>Refer & Get{"\n"}₹50</Text>
          </TouchableOpacity>
        </View>

        {/* UPI Lite */}
        <TouchableOpacity style={styles.upiLiteBanner} activeOpacity={0.8}>
          <View style={styles.upiLiteLeft}>
            <View style={styles.upiLiteTag}>
              <Text style={styles.upiLiteTagText}>UPI</Text>
              <View style={styles.liteBadge}>
                <Text style={styles.liteBadgeText}>LITE</Text>
              </View>
            </View>
            <Text style={styles.upiLiteDesc}>PIN-less Payments</Text>
          </View>
          <TouchableOpacity style={styles.tryNowBtn}>
            <Text style={styles.tryNowText}>TRY NOW</Text>
          </TouchableOpacity>
        </TouchableOpacity>

        {/* Recharge & Pay Bills */}
        <SectionCard>
          <SectionHeader title="Recharge & Pay Bills" onViewAll={() => {}} />
          <View style={styles.serviceRow}>
            {rechargeActions.map((a, i) => (
              <ServiceIcon key={i} icon={a.icon} label={a.label} color={Colors.primary} onPress={a.onPress} />
            ))}
          </View>
        </SectionCard>

        {/* Loan */}
        <SectionCard>
          <SectionHeader title="Loan" onViewAll={() => {}} />
          <View style={styles.serviceRow}>
            {loanActions.map((a, i) => (
              <ServiceIcon key={i} icon={a.icon} label={a.label} color={Colors.primary} onPress={a.onPress} />
            ))}
          </View>
        </SectionCard>

        {/* Sponsored Links */}
        <SectionCard>
          <Text style={styles.cardTitle}>Sponsored Links</Text>
          <View style={styles.sponsoredRow}>
            {[
              { label: "Buddy Loan", color: "#2563EB", icon: "cash-outline" },
              { label: "Bajaj Finserv", color: "#1F2937", icon: "card-outline" },
              { label: "Moneyview", color: "#15803D", icon: "trending-up-outline" },
              { label: "Audible", color: "#F59E0B", icon: "headset-outline" },
            ].map((s, i) => (
              <TouchableOpacity key={i} style={styles.sponsoredItem} activeOpacity={0.7}>
                <View style={[styles.sponsoredIcon, { backgroundColor: s.color }]}>
                  <Ionicons name={s.icon as any} size={22} color="white" />
                </View>
                <Text style={styles.sponsoredLabel} numberOfLines={2}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </SectionCard>

        {/* Insurance */}
        <SectionCard>
          <SectionHeader title="Insurance" onViewAll={() => {}} />
          <View style={styles.serviceRow}>
            {insuranceActions.map((a, i) => (
              <ServiceIcon key={i} icon={a.icon} label={a.label} color={Colors.primary} onPress={a.onPress} />
            ))}
          </View>
        </SectionCard>

        {/* Travel */}
        <SectionCard>
          <SectionHeader title="Travel" onViewAll={() => {}} />
          <View style={styles.serviceRow}>
            {travelActions.map((a, i) => (
              <ServiceIcon key={i} icon={a.icon} label={a.label} color={Colors.primary} onPress={a.onPress} />
            ))}
          </View>
        </SectionCard>

        {/* Bottom promo */}
        <TouchableOpacity style={styles.bottomPromo} activeOpacity={0.85}>
          <View style={styles.bottomPromoContent}>
            <Ionicons name="shield-checkmark" size={36} color="#4ADE80" />
            <Ionicons name="fitness" size={36} color="#F472B6" style={{ marginLeft: -8 }} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.bottomPromoTag}>*T&C Apply</Text>
              <Text style={styles.bottomPromoTitle}>Affordable</Text>
              <Text style={styles.bottomPromoSub}>Health Insurance Plans</Text>
            </View>
          </View>
        </TouchableOpacity>

        <View style={{ height: Platform.OS === "web" ? 90 : 80 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.background,
    zIndex: 10,
  },
  profileBtn: { position: "relative", marginRight: 10 },
  avatarSmall: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "rgba(255,255,255,0.15)",
  },
  avatarSmallText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "white" },
  flagDot: {
    position: "absolute", bottom: -2, right: -2,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: Colors.background,
    alignItems: "center", justifyContent: "center",
  },
  addressRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  addressText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
  topBarRight: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4 },
  topBarIcon: { padding: 8, position: "relative" },
  badge: {
    position: "absolute", top: 4, right: 4,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: Colors.error, alignItems: "center", justifyContent: "center",
  },
  badgeText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "white" },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 12, paddingTop: 8 },

  sectionCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: 16, padding: 16, marginBottom: 10,
  },
  sectionHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 14,
  },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white" },
  viewAll: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.primaryLight },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white", marginBottom: 14 },

  serviceRow: { flexDirection: "row", justifyContent: "space-between" },
  serviceItem: { alignItems: "center", flex: 1 },
  serviceIconBg: {
    width: 54, height: 54, borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: "center", justifyContent: "center",
    marginBottom: 8,
  },
  serviceLabel: {
    fontSize: 11, fontFamily: "Inter_500Medium",
    color: Colors.textSecondary, textAlign: "center", lineHeight: 15,
  },

  upiIdRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderTopWidth: 1, borderTopColor: Colors.border,
    marginTop: 14, paddingTop: 12,
  },
  upiIdText: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  upiIdValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "white" },

  featureTiles: { flexDirection: "row", gap: 8, marginBottom: 10 },
  featureTile: {
    flex: 1, borderRadius: 14, padding: 14,
    alignItems: "flex-start", gap: 8, minHeight: 90,
    position: "relative",
  },
  featureTileText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "white", lineHeight: 16 },
  rewardsBadge: {
    position: "absolute", top: 8, right: 8,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  rewardsBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "white" },

  upiLiteBanner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: Colors.backgroundCard, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 12, marginBottom: 10,
  },
  upiLiteLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  upiLiteTag: { flexDirection: "row", alignItems: "center", gap: 3 },
  upiLiteTagText: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.primaryLight },
  liteBadge: {
    backgroundColor: Colors.primaryLight, borderRadius: 4,
    paddingHorizontal: 4, paddingVertical: 1,
  },
  liteBadgeText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "white" },
  upiLiteDesc: { fontSize: 13, fontFamily: "Inter_500Medium", color: "white" },
  tryNowBtn: {
    backgroundColor: Colors.primary, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  tryNowText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "white" },

  sponsoredRow: { flexDirection: "row", justifyContent: "space-between" },
  sponsoredItem: { alignItems: "center", flex: 1 },
  sponsoredIcon: {
    width: 54, height: 54, borderRadius: 16,
    alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  sponsoredLabel: {
    fontSize: 11, fontFamily: "Inter_500Medium",
    color: Colors.textSecondary, textAlign: "center",
  },

  promoBanner: { flexDirection: "row", gap: 12 },
  promoIconBox: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: Colors.iconBg,
    alignItems: "center", justifyContent: "center",
  },
  promoContent: { flex: 1 },
  promoTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "white", marginBottom: 4 },
  promoSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary, lineHeight: 16, marginBottom: 10 },
  promoActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  promoKnowMore: { fontSize: 13, fontFamily: "Inter_700Bold", color: Colors.primaryLight },
  promoLinkBtn: {
    backgroundColor: Colors.primary, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  promoLinkText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "white" },
  closeBtn: {
    position: "absolute", top: 10, right: 10, zIndex: 1,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: Colors.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
  },

  couponBanner: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.backgroundCard,
    borderRadius: 16, padding: 16, marginBottom: 10, overflow: "hidden",
  },
  couponLeft: { gap: 4 },
  couponBrand: {
    width: 32, height: 32, borderRadius: 8,
    alignItems: "center", justifyContent: "center", marginBottom: 2,
  },
  couponBrandText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "white" },
  couponCenter: { flex: 1, paddingLeft: 16, paddingRight: 8 },
  couponTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "white" },
  couponTitleBig: { fontSize: 28, fontFamily: "Inter_700Bold", color: Colors.primaryLight, marginBottom: 8, lineHeight: 32 },
  couponBtn: {
    backgroundColor: Colors.primary, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7, alignSelf: "flex-start",
  },
  couponBtnText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "white" },

  bottomPromo: {
    backgroundColor: Colors.promoBlue,
    borderRadius: 16, padding: 16, marginBottom: 8,
  },
  bottomPromoContent: { flexDirection: "row", alignItems: "center" },
  bottomPromoTag: { fontSize: 10, fontFamily: "Inter_400Regular", color: Colors.textTertiary, alignSelf: "flex-end" },
  bottomPromoTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "white" },
  bottomPromoSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
});
