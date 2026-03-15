import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Platform
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { useDispatch } from "react-redux";
import { unlockApp } from "@/store/authSlice";
import { useAuth } from "@/context/AuthContext";

const PIN_LENGTH = 4;

export default function AppLockScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { signOut } = useAuth();
  const [pin, setPin] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    checkBiometric();
  }, []);

  const checkBiometric = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (compatible && enrolled) {
        setBiometricAvailable(true);
        tryBiometric();
      }
    } catch {}
  };

  const tryBiometric = async () => {
    if (Platform.OS === "web") return;
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to continue",
        disableDeviceFallback: false,
      });
      if (result.success) {
        dispatch(unlockApp());
        router.replace("/(tabs)");
      }
    } catch {}
  };

  const handlePress = (digit: string) => {
    if (pin.length < PIN_LENGTH) {
      const newPin = [...pin, digit];
      setPin(newPin);
      setError("");
      if (newPin.length === PIN_LENGTH) {
        verifyPin(newPin.join(""));
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) setPin(pin.slice(0, -1));
  };

  const verifyPin = async (pinStr: string) => {
    try {
      await api.users.verifyPin(pinStr);
      dispatch(unlockApp());
      router.replace("/(tabs)");
    } catch {
      setError("Incorrect PIN. Please try again.");
      setPin([]);
    }
  };

  const dialpad = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["", "0", "del"],
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.header}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoText}>Pe</Text>
        </View>
        <Text style={styles.title}>Phone Pay</Text>
        <Text style={styles.subtitle}>Enter your PIN to continue</Text>
      </View>

      <View style={styles.dotsRow}>
        {Array(PIN_LENGTH).fill(0).map((_, i) => (
          <View key={i} style={[styles.dot, pin.length > i ? styles.dotFilled : {}]} />
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.dialpad}>
        {dialpad.map((row, ri) => (
          <View key={ri} style={styles.dialpadRow}>
            {row.map((key, ki) => (
              <TouchableOpacity
                key={ki}
                style={[styles.key, key === "" && styles.keyEmpty]}
                onPress={() => {
                  if (key === "del") handleDelete();
                  else if (key !== "") handlePress(key);
                }}
              >
                {key === "del" ? (
                  <Ionicons name="backspace-outline" size={24} color="white" />
                ) : (
                  <Text style={styles.keyText}>{key}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {biometricAvailable && (
        <TouchableOpacity onPress={tryBiometric} style={styles.biometricBtn}>
          <Ionicons name="finger-print" size={28} color={Colors.primaryLight} />
          <Text style={styles.biometricText}>Use Biometrics</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity onPress={signOut} style={styles.logoutBtn}>
        <Text style={styles.logoutText}>Sign out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, alignItems: "center" },
  header: { alignItems: "center", marginBottom: 48 },
  logoCircle: {
    width: 72, height: 72, borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5, shadowRadius: 16, elevation: 12,
  },
  logoText: { fontSize: 28, fontFamily: "Inter_700Bold", color: "white" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", color: "white", marginBottom: 6 },
  subtitle: { fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  dotsRow: { flexDirection: "row", gap: 20, marginBottom: 12 },
  dot: {
    width: 16, height: 16, borderRadius: 8,
    borderWidth: 2, borderColor: Colors.border,
  },
  dotFilled: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  error: { color: Colors.error, fontFamily: "Inter_500Medium", fontSize: 14, marginBottom: 24 },
  dialpad: { gap: 12, marginTop: 36 },
  dialpadRow: { flexDirection: "row", gap: 20 },
  key: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.backgroundCard,
    alignItems: "center", justifyContent: "center",
  },
  keyEmpty: { backgroundColor: "transparent" },
  keyText: { fontSize: 26, fontFamily: "Inter_500Medium", color: "white" },
  biometricBtn: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 32 },
  biometricText: { color: Colors.primaryLight, fontFamily: "Inter_500Medium", fontSize: 15 },
  logoutBtn: { marginTop: "auto" },
  logoutText: { color: Colors.textSecondary, fontFamily: "Inter_500Medium", fontSize: 14 },
});
