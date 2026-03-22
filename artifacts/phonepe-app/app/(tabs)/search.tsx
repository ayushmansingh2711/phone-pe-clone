import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { api } from "@/lib/api";

const RECENT = [
  { icon: "person-circle-outline", label: "Send Money", sub: "UPI · Phone number", onPress: "/send-money" },
  { icon: "phone-portrait-outline", label: "Mobile Recharge", sub: "Prepaid · Postpaid", onPress: null },
  { icon: "card-outline", label: "Credit Card", sub: "Pay bill", onPress: null },
  { icon: "flash-outline", label: "Electricity", sub: "Pay bill", onPress: null },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const doSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const user = await api.users.search(query.trim());
      setResult(user);
    } catch {
      setResult(null);
    } finally { setLoading(false); }
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <View style={s.searchBar}>
          <Ionicons name="search" size={20} color="#888" />
          <TextInput
            style={s.input}
            placeholder="Search contacts, services..."
            placeholderTextColor="#aaa"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={doSearch}
            returnKeyType="search"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(""); setResult(null); }}>
              <Ionicons name="close-circle" size={18} color="#aaa" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading && <ActivityIndicator color="#7B2FBE" style={{ marginTop: 32 }} />}

      {result && !loading && (
        <TouchableOpacity
          style={s.resultCard}
          onPress={() => router.push({ pathname: "/send-money", params: { prefillUpi: result.upiId, prefillName: result.name } })}
        >
          <View style={s.resultAvatar}>
            <Text style={s.resultAvatarTxt}>{(result.name || result.phone || "?")[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.resultName}>{result.name || result.phone}</Text>
            <Text style={s.resultUpi}>{result.upiId}</Text>
          </View>
          <View style={s.payBtn}>
            <Text style={s.payBtnTxt}>Pay</Text>
          </View>
        </TouchableOpacity>
      )}

      {!loading && !result && (
        <>
          <Text style={s.sectionLabel}>QUICK ACCESS</Text>
          {RECENT.map((r, i) => (
            <TouchableOpacity
              key={i}
              style={s.recentItem}
              onPress={() => r.onPress && router.push(r.onPress as any)}
            >
              <View style={s.recentIcon}><Ionicons name={r.icon as any} size={22} color="#7B2FBE" /></View>
              <View>
                <Text style={s.recentLabel}>{r.label}</Text>
                <Text style={s.recentSub}>{r.sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#ccc" style={{ marginLeft: "auto" }} />
            </TouchableOpacity>
          ))}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F5F5F5" },
  header: { backgroundColor: "white", paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#eee" },
  searchBar: { flexDirection: "row", alignItems: "center", backgroundColor: "#F5F5F5", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  input: { flex: 1, fontSize: 15, color: "#1A1A1A", fontFamily: "Inter_400Regular" },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#999", letterSpacing: 0.8, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
  recentItem: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "white", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#F0F0F0" },
  recentIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#F0E8FF", alignItems: "center", justifyContent: "center" },
  recentLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  recentSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },
  resultCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "white", margin: 14, borderRadius: 16, padding: 14, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4 },
  resultAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#7B2FBE", alignItems: "center", justifyContent: "center" },
  resultAvatarTxt: { fontSize: 20, fontFamily: "Inter_700Bold", color: "white" },
  resultName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  resultUpi: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },
  payBtn: { backgroundColor: "#7B2FBE", borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8 },
  payBtnTxt: { fontSize: 14, fontFamily: "Inter_700Bold", color: "white" },
});
