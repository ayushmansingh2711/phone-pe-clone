import React, { useEffect, useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Dimensions,
  Image,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import { api } from "@/lib/api";
import { setTransactions } from "@/store/transactionSlice";
import { setNotifications } from "@/store/notificationSlice";
import { useAuth } from "@/context/AuthContext";

const { width: W } = Dimensions.get("window");

function ServiceIcon({ emoji, label, onPress, color }: { emoji: string; label: string; onPress?: () => void; color?: string }) {
  return (
    <TouchableOpacity style={s.svcItem} onPress={onPress} activeOpacity={0.75}>
      <View style={[s.svcCircle, color ? { backgroundColor: color } : {}]}>
        <Text style={s.svcEmoji}>{emoji}</Text>
      </View>
      <Text style={s.svcLabel} numberOfLines={2}>{label}</Text>
    </TouchableOpacity>
  );
}

function Section({ title, onMore, children, promoChild }: {
  title: string; onMore?: () => void; children: React.ReactNode; promoChild?: React.ReactNode;
}) {
  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{title}</Text>
        {onMore && (
          <TouchableOpacity onPress={onMore}>
            <Text style={s.moreBtn}>More →</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={s.svcRow}>{children}</View>
      {promoChild && <View style={s.promoStrip}>{promoChild}</View>}
    </View>
  );
}

function ReferChip() {
  return (
    <View style={s.referChip}>
      <Text style={s.referIcon}>🪙</Text>
      <Text style={s.referTxt}>Refer → ₹200</Text>
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { refreshBalance } = useAuth();
  const { user } = useSelector((s: RootState) => s.auth);
  const { balance } = useSelector((s: RootState) => s.wallet);
  const [refreshing, setRefreshing] = useState(false);
  const [showBal, setShowBal] = useState(false);

  const topPad = Platform.OS === "web" ? 0 : insets.top;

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
    async function init() { await Promise.all([refreshBalance(), loadData()]); }
    init();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshBalance(), loadData()]);
    setRefreshing(false);
  };

  const initials = user?.name
    ? user.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  const upiId = user?.upiId || "";

  return (
    <View style={s.root}>
      {/* ── DARK HEADER ── */}
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <View style={s.headerTop}>
          <TouchableOpacity onPress={() => router.push("/(tabs)/profile")} style={s.avatarBtn}>
            <View style={s.avatar}>
              <Text style={s.avatarTxt}>{initials}</Text>
            </View>
            <View style={s.flagPip}><Text style={{ fontSize: 9 }}>🇮🇳</Text></View>
          </TouchableOpacity>

          <View style={{ flex: 1 }} />

          <TouchableOpacity style={s.helpBtn}>
            <Ionicons name="help-circle-outline" size={26} color="rgba(255,255,255,0.85)" />
          </TouchableOpacity>
        </View>

        {/* Promo banner */}
        <TouchableOpacity style={s.promoBanner} activeOpacity={0.85}>
          <View style={{ flex: 1 }}>
            <Text style={s.promoTitle}>Save up to ₹500{"\n"}on your bus trips</Text>
            <Text style={s.promoSub}>Use code PP500 · T&C apply</Text>
            <View style={s.bookBtn}>
              <Text style={s.bookTxt}>Book ticket</Text>
              <Ionicons name="arrow-forward-circle" size={18} color="white" />
            </View>
          </View>
          <Text style={s.busBig}>🚌</Text>
        </TouchableOpacity>
      </View>

      {/* ── SCROLL ── */}
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7B2FBE" />}
      >
        {/* ── MONEY TRANSFERS ── */}
        <View style={s.section}>
          <View style={s.sectionHead}>
            <Text style={s.sectionTitle}>Money Transfers</Text>
            <ReferChip />
          </View>
          <View style={s.svcRow}>
            <ServiceIcon emoji="📱" label={"To Mobile\nNumber"} onPress={() => router.push("/send-money")} />
            <ServiceIcon emoji="🏦" label={"To Bank &\nSelf A/c"} onPress={() => router.push("/send-money")} />
            <ServiceIcon emoji="⬇️" label={"Receive\nMoney"} onPress={() => router.push("/(tabs)/wallet")} />
            <ServiceIcon emoji="💳" label={"Check\nBalance"} onPress={() => router.push("/(tabs)/wallet")} />
          </View>
        </View>

        {/* ── GOLD BANNER ── */}
        <TouchableOpacity style={s.goldBanner} activeOpacity={0.85}>
          <Text style={s.goldIcon}>🪙</Text>
          <Text style={s.goldTxt}>24K</Text>
          <Text style={s.goldLabel}>Buy 24K Gold instantly</Text>
          <Ionicons name="chevron-forward" size={18} color="#C8860A" style={{ marginLeft: "auto" }} />
        </TouchableOpacity>

        {/* ── RECHARGE & BILLS ── */}
        <Section
          title="Recharge & Bills"
          onMore={() => {}}
          promoChild={
            <View style={s.promoRow}>
              <Text style={s.promoRowIcon}>📶</Text>
              <Text style={s.promoRowTxt}>Buy Jio SIM: Home Delivered</Text>
              <Text style={s.promoRowMore}>More →</Text>
            </View>
          }
        >
          <ServiceIcon emoji="📱" label={"Mobile\nRecharge"} />
          <ServiceIcon emoji="💳" label={"Credit Card\nBill"} />
          <ServiceIcon emoji="💡" label={"Electricity\nBill"} />
          <ServiceIcon emoji="💰" label={"Loan\nRepayment"} />
        </Section>

        {/* ── LOANS ── */}
        <Section title="Loans" onMore={() => {}}>
          <ServiceIcon emoji="🙋" label={"Personal\nLoan"} />
          <ServiceIcon emoji="📈" label={"Mutual Funds\nLoan"} />
          <ServiceIcon emoji="🥇" label={"Gold\nLoan"} />
          <ServiceIcon emoji="📊" label={"Credit\nScore"} />
        </Section>

        {/* ── GOLD & SILVER ── */}
        <Section
          title="Gold & Silver"
          onMore={() => {}}
          promoChild={
            <View style={s.promoRow}>
              <Text style={s.promoRowIcon}>💍</Text>
              <Text style={s.promoRowTxt}>CaratLane Jewellery Scheme</Text>
              <Text style={s.promoRowMore}>More →</Text>
            </View>
          }
        >
          <ServiceIcon emoji="🏅" label={"Buy\nGold"} />
          <ServiceIcon emoji="🪙" label={"Daily Gold\nwith ₹10"} />
          <ServiceIcon emoji="🥈" label={"Buy 999\nSilver"} />
          <ServiceIcon emoji="⚪" label={"Daily Silver\nwith ₹10"} />
        </Section>

        {/* ── TRAVEL INSURANCE PROMO ── */}
        <TouchableOpacity style={s.darkBanner} activeOpacity={0.85}>
          <View style={{ flex: 1 }}>
            <Text style={s.darkBannerSub}>Did you know?</Text>
            <Text style={s.darkBannerTitle}>Travel insurance starts at ₹39/day*</Text>
          </View>
          <View style={s.darkBannerArrow}>
            <Ionicons name="arrow-forward" size={16} color="white" />
          </View>
          <Text style={s.planeEmoji}>✈️</Text>
        </TouchableOpacity>

        {/* ── INSURANCE ── */}
        <Section
          title="Insurance"
          onMore={() => {}}
          promoChild={
            <View style={s.promoRow}>
              <Text style={s.promoRowIcon}>🏥</Text>
              <Text style={s.promoRowTxt}>25% Off* on Health Insurance</Text>
              <Text style={s.promoRowMore}>More →</Text>
            </View>
          }
        >
          <ServiceIcon emoji="🛵" label="Bike" />
          <ServiceIcon emoji="🚗" label="Car" />
          <ServiceIcon emoji="🧳" label="Health" />
          <ServiceIcon emoji="🌂" label="Life" />
        </Section>

        {/* ── MUTUAL FUNDS ── */}
        <Section
          title="Mutual Funds"
          onMore={() => {}}
          promoChild={
            <View style={s.promoRow}>
              <Text style={s.promoRowIcon}>📊</Text>
              <Text style={s.promoRowTxt}>Start a SIP in 5 seconds</Text>
              <Text style={s.promoRowMore}>More →</Text>
            </View>
          }
        >
          <ServiceIcon emoji="🏆" label={"Best SIP\nFunds"} />
          <ServiceIcon emoji="🚀" label={"High Growth\nFunds"} />
          <ServiceIcon emoji="🏢" label={"Top\nCompanies"} />
          <ServiceIcon emoji="💵" label={"Daily SIP\nwith ₹10"} />
        </Section>

        {/* ── TRAVEL & TRANSIT ── */}
        <Section
          title="Travel & Transit"
          onMore={() => {}}
          promoChild={
            <View style={s.promoRow}>
              <Text style={s.promoRowIcon}>🚌</Text>
              <Text style={s.promoRowTxt}>Up to ₹500 off on Bus Tickets</Text>
              <Text style={s.promoRowMore}>More →</Text>
            </View>
          }
        >
          <ServiceIcon emoji="✈️" label="Flight" />
          <ServiceIcon emoji="🚌" label="Bus" />
          <ServiceIcon emoji="🚂" label="Train" />
          <ServiceIcon emoji="🏨" label="Hotel" />
        </Section>

        {/* ── MANAGE PAYMENTS ── */}
        <View style={s.section}>
          <View style={s.sectionHead}>
            <Text style={s.sectionTitle}>Manage Payments</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/wallet")}>
              <Text style={s.moreBtn}>View All</Text>
            </TouchableOpacity>
          </View>
          <View style={s.svcRow}>
            <ServiceIcon emoji="👛" label="Wallet" onPress={() => router.push("/(tabs)/wallet")} />
            <ServiceIcon emoji="💎" label={"Wish Credit\nCard"} />
            <ServiceIcon emoji="🏦" label={"PhonePe\nHDFC card"} />
            <ServiceIcon emoji="💰" label={"PhonePe\nSBI card"} />
          </View>
          {/* QR Row */}
          <TouchableOpacity style={s.qrRow} onPress={() => router.push("/scan-qr")} activeOpacity={0.8}>
            <Ionicons name="qr-code-outline" size={18} color="#7B2FBE" />
            <Text style={s.qrRowLabel}>My QR</Text>
            <View style={s.qrDivider} />
            <Text style={s.qrRowUpi}>UPI ID: {upiId}</Text>
            <Ionicons name="chevron-forward" size={16} color="#999" style={{ marginLeft: "auto" }} />
          </TouchableOpacity>
        </View>

        {/* ── REWARDS ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Rewards</Text>
          <View style={s.rewardsRow}>
            <TouchableOpacity style={[s.rewardCard, { backgroundColor: "#FFF3E0" }]} activeOpacity={0.8}>
              <Text style={s.rewardEmoji}>🎁</Text>
              <Text style={s.rewardCardTitle}>Offers For You</Text>
              <View style={s.rewardTag}><Text style={s.rewardTagTxt}>Exciting Offers</Text></View>
            </TouchableOpacity>
            <TouchableOpacity style={[s.rewardCard, { backgroundColor: "#FFF8E1" }]} activeOpacity={0.8}>
              <Text style={s.rewardEmoji}>⭐</Text>
              <Text style={s.rewardCardTitle}>Most Popular</Text>
              <Text style={s.rewardCardSub}>Top Picks Today</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.rewardCard, { backgroundColor: "#F3E5F5" }]} activeOpacity={0.8}>
              <Text style={s.rewardEmoji}>🏅</Text>
              <Text style={{ marginTop: "auto" as any }}>
                <Text style={s.moreBtn}>More →</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── SHARE MARKET BANNER ── */}
        <TouchableOpacity style={s.shareMarketBanner} activeOpacity={0.85}>
          <Text style={s.shareMarketTxt}>Looking for stocks or ETFs? Find both on{" "}</Text>
          <Text style={s.shareMarketBrand}>share<Text style={{ color: "#4CAF50" }}>.</Text>market</Text>
        </TouchableOpacity>

        <View style={{ height: 90 }} />
      </ScrollView>
    </View>
  );
}

const PURPLE = "#7B2FBE";
const CIRCLE_BG = "#EDE0FF";

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F4F4F8" },

  /* HEADER */
  header: {
    backgroundColor: "#4A148C",
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  headerTop: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  avatarBtn: { position: "relative" },
  avatar: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: "#E6A817",
    alignItems: "center", justifyContent: "center",
  },
  avatarTxt: { fontSize: 16, fontFamily: "Inter_700Bold", color: "white" },
  flagPip: {
    position: "absolute", bottom: -3, right: -3,
    width: 15, height: 15, borderRadius: 8,
    backgroundColor: "white",
    alignItems: "center", justifyContent: "center",
  },
  helpBtn: { padding: 4 },

  promoBanner: {
    flexDirection: "row", alignItems: "flex-end",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 16, padding: 16,
  },
  promoTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "white", lineHeight: 24, marginBottom: 4 },
  promoSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", marginBottom: 10 },
  bookBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  bookTxt: { fontSize: 14, fontFamily: "Inter_700Bold", color: "white" },
  busBig: { fontSize: 64, lineHeight: 80, marginBottom: -8 },

  /* SCROLL */
  scroll: { flex: 1 },
  scrollContent: { paddingTop: 0 },

  /* SECTION */
  section: {
    backgroundColor: "white",
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
  moreBtn: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: PURPLE },

  /* SERVICE ICONS */
  svcRow: { flexDirection: "row", justifyContent: "space-between" },
  svcItem: { alignItems: "center", flex: 1 },
  svcCircle: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: CIRCLE_BG,
    alignItems: "center", justifyContent: "center",
    marginBottom: 8,
  },
  svcEmoji: { fontSize: 26 },
  svcLabel: {
    fontSize: 11, fontFamily: "Inter_500Medium",
    color: "#333", textAlign: "center", lineHeight: 14,
  },

  /* PROMO STRIP */
  promoStrip: {
    borderTopWidth: 1, borderTopColor: "#F0F0F0",
    marginTop: 14, paddingTop: 12,
  },
  promoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  promoRowIcon: { fontSize: 20 },
  promoRowTxt: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#333", flex: 1 },
  promoRowMore: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: PURPLE },

  /* REFER CHIP */
  referChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#FFF3E0", borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: "#FFE0B2",
  },
  referIcon: { fontSize: 13 },
  referTxt: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#E65100" },

  /* GOLD BANNER */
  goldBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "white",
    paddingHorizontal: 16, paddingVertical: 14,
    marginBottom: 8,
    borderLeftWidth: 4, borderLeftColor: "#F9A825",
  },
  goldIcon: { fontSize: 22 },
  goldTxt: {
    fontSize: 12, fontFamily: "Inter_700Bold", color: "#C8860A",
    backgroundColor: "#FFF8E1", borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1,
  },
  goldLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A", flex: 1 },

  /* DARK BANNER */
  darkBanner: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#1A2A4A",
    paddingHorizontal: 16, paddingVertical: 16,
    marginBottom: 8, gap: 12,
  },
  darkBannerSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.65)", marginBottom: 4 },
  darkBannerTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: "white" },
  darkBannerArrow: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  planeEmoji: { fontSize: 36 },

  /* QR ROW in Manage Payments */
  qrRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderTopWidth: 1, borderTopColor: "#F0F0F0",
    marginTop: 14, paddingTop: 12,
  },
  qrRowLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#333" },
  qrDivider: { width: 1, height: 16, backgroundColor: "#DDD", marginHorizontal: 4 },
  qrRowUpi: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#555" },

  /* REWARDS */
  rewardsRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  rewardCard: {
    flex: 1, borderRadius: 14, padding: 12, minHeight: 110,
    alignItems: "flex-start",
  },
  rewardEmoji: { fontSize: 30, marginBottom: 8 },
  rewardCardTitle: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#1A1A1A", marginBottom: 4 },
  rewardCardSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#666" },
  rewardTag: { backgroundColor: "#FF6D00", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  rewardTagTxt: { fontSize: 9, fontFamily: "Inter_700Bold", color: "white" },

  /* SHARE MARKET */
  shareMarketBanner: {
    backgroundColor: "white", paddingHorizontal: 16, paddingVertical: 14,
    marginBottom: 8,
  },
  shareMarketTxt: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#333" },
  shareMarketBrand: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#1A1A1A" },
});
