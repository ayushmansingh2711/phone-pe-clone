import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleSendOtp = async () => {
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      Alert.alert("Invalid Number", "Please enter a valid 10-digit phone number");
      return;
    }

    setIsLoading(true);
    try {
      const result = await api.auth.sendOtp(cleanPhone);
      await AsyncStorage.setItem("otp_phone", cleanPhone);
      router.push({
        pathname: "/auth/otp",
        params: { phone: cleanPhone, otp: result.otp },
      });
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to send OTP. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <View style={styles.logoSection}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>Pe</Text>
          </View>
          <Text style={styles.appName}>Phone Pay</Text>
          <Text style={styles.tagline}>India's Payment App</Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.title}>Login / Sign Up</Text>
          <Text style={styles.subtitle}>Enter your mobile number to continue</Text>

          <View style={styles.inputWrapper}>
            <View style={styles.countryCode}>
              <Text style={styles.countryFlag}>🇮🇳</Text>
              <Text style={styles.countryCodeText}>+91</Text>
            </View>
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder="Enter mobile number"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={setPhone}
              autoFocus
            />
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              (isLoading || phone.replace(/\D/g, "").length !== 10) && styles.buttonDisabled,
            ]}
            onPress={handleSendOtp}
            disabled={isLoading || phone.replace(/\D/g, "").length !== 10}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>Proceed Securely →</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.terms}>
            By continuing, you agree to our{" "}
            <Text style={styles.termsLink}>Terms of Service</Text> &{" "}
            <Text style={styles.termsLink}>Privacy Policy</Text>
          </Text>
        </View>

        <View style={styles.footer}>
          <Ionicons name="shield-checkmark" size={14} color={Colors.success} />
          <Text style={styles.footerText}>Secured by NPCI & RBI regulated</Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  keyboardView: { flex: 1 },
  logoSection: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 20 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5, shadowRadius: 16, elevation: 12,
  },
  logoText: { fontSize: 32, fontFamily: "Inter_700Bold", color: "white" },
  appName: { fontSize: 32, fontFamily: "Inter_700Bold", color: "white", marginBottom: 6 },
  tagline: { fontSize: 14, color: Colors.textSecondary, fontFamily: "Inter_400Regular" },
  formCard: {
    backgroundColor: Colors.backgroundCard,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    padding: 28, paddingBottom: 20,
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", color: "white", marginBottom: 6 },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginBottom: 24 },
  inputWrapper: {
    flexDirection: "row",
    backgroundColor: Colors.surfaceTertiary,
    borderRadius: 14, overflow: "hidden",
    marginBottom: 20, borderWidth: 1, borderColor: Colors.border,
  },
  countryCode: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, borderRightWidth: 1, borderRightColor: Colors.border,
  },
  countryFlag: { fontSize: 18 },
  countryCodeText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "white" },
  input: {
    flex: 1, padding: 16, fontSize: 18,
    fontFamily: "Inter_500Medium", color: "white", letterSpacing: 1.5,
  },
  button: {
    backgroundColor: Colors.primary, borderRadius: 14,
    padding: 18, alignItems: "center", marginBottom: 16,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "white", fontSize: 16, fontFamily: "Inter_700Bold" },
  terms: {
    textAlign: "center", fontSize: 12, color: Colors.textTertiary,
    fontFamily: "Inter_400Regular", lineHeight: 18,
  },
  termsLink: { color: Colors.primaryLight, fontFamily: "Inter_500Medium" },
  footer: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 16, backgroundColor: Colors.backgroundCard,
  },
  footerText: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
});
