import React, { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, ScrollView, Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useSelector } from "react-redux";
import { RootState } from "@/store";

export default function SetupProfileScreen() {
  const insets = useSafeAreaInsets();
  const { refreshUser } = useAuth();
  const { user } = useSelector((state: RootState) => state.auth);
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Required", "Please enter your name");
      return;
    }
    setIsLoading(true);
    try {
      await api.users.updateProfile({ name: name.trim(), email: email.trim() });
      await refreshUser();
      router.replace("/auth/setup-pin");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to update profile");
    } finally {
      setIsLoading(false);
    }
  };

  const initials = name
    ? name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.avatarArea}>
          <View style={styles.avatar}>
            {name ? (
              <Text style={styles.avatarText}>{initials}</Text>
            ) : (
              <Ionicons name="person" size={40} color={Colors.primaryLight} />
            )}
          </View>
          <Text style={styles.title}>Set up your profile</Text>
          <Text style={styles.subtitle}>Let others know who you are on Phone Pay</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor={Colors.textTertiary}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoFocus
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor={Colors.textTertiary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {user?.upiId && (
            <View style={styles.upiCard}>
              <View style={styles.upiIconBg}>
                <Ionicons name="card-outline" size={20} color={Colors.primaryLight} />
              </View>
              <View style={styles.upiInfo}>
                <Text style={styles.upiLabel}>Your UPI ID</Text>
                <Text style={styles.upiValue}>{user.upiId}</Text>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, (!name.trim() || isLoading) && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={!name.trim() || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>Continue →</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: 24 },
  scroll: { flexGrow: 1 },
  avatarArea: { alignItems: "center", marginBottom: 40, marginTop: 20 },
  avatar: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: Colors.iconBg,
    alignItems: "center", justifyContent: "center",
    marginBottom: 20, borderWidth: 2, borderColor: Colors.primary,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 8,
  },
  avatarText: { fontSize: 36, fontFamily: "Inter_700Bold", color: "white" },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", color: "white", marginBottom: 8, textAlign: "center" },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },
  form: { gap: 20 },
  field: { gap: 8 },
  label: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.8 },
  input: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: 14,
    padding: 16, fontSize: 16, fontFamily: "Inter_400Regular",
    color: "white", backgroundColor: Colors.backgroundCard,
  },
  upiCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  upiIconBg: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  upiInfo: { flex: 1 },
  upiLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: Colors.textSecondary, marginBottom: 4 },
  upiValue: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.primaryLight },
  button: {
    backgroundColor: Colors.primary, borderRadius: 14,
    padding: 18, alignItems: "center", marginTop: 8,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "white", fontSize: 17, fontFamily: "Inter_700Bold" },
});
