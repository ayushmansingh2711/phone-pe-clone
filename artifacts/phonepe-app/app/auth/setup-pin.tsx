import React, { useState, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";

const PIN_LENGTH = 4;

export default function SetupPinScreen() {
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState<string[]>([]);
  const [confirmPin, setConfirmPin] = useState<string[]>([]);
  const [step, setStep] = useState<"set" | "confirm">("set");
  const [isLoading, setIsLoading] = useState(false);

  const currentPin = step === "set" ? pin : confirmPin;
  const setCurrentPin = step === "set" ? setPin : setConfirmPin;

  const handlePress = (digit: string) => {
    if (currentPin.length < PIN_LENGTH) {
      const newPin = [...currentPin, digit];
      setCurrentPin(newPin);

      if (newPin.length === PIN_LENGTH) {
        if (step === "set") {
          setTimeout(() => setStep("confirm"), 200);
        } else {
          submitPin(pin.join(""), newPin.join(""));
        }
      }
    }
  };

  const handleDelete = () => {
    if (currentPin.length > 0) {
      setCurrentPin(currentPin.slice(0, -1));
    }
  };

  const submitPin = async (pinStr: string, confirmStr: string) => {
    if (pinStr !== confirmStr) {
      Alert.alert("Mismatch", "PINs don't match. Please try again.");
      setPin([]);
      setConfirmPin([]);
      setStep("set");
      return;
    }

    setIsLoading(true);
    try {
      await api.users.setupPin(pinStr);
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to set up PIN");
    } finally {
      setIsLoading(false);
    }
  };

  const skipPin = () => {
    router.replace("/(tabs)");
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
        <View style={styles.iconBg}>
          <Ionicons name="lock-closed" size={32} color={Colors.primary} />
        </View>
        <Text style={styles.title}>
          {step === "set" ? "Create your PIN" : "Confirm your PIN"}
        </Text>
        <Text style={styles.subtitle}>
          {step === "set"
            ? "Set a 4-digit PIN to secure your app"
            : "Enter your PIN again to confirm"}
        </Text>
      </View>

      <View style={styles.dotsRow}>
        {Array(PIN_LENGTH).fill(0).map((_, i) => (
          <View
            key={i}
            style={[styles.dot, currentPin.length > i ? styles.dotFilled : {}]}
          />
        ))}
      </View>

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
                disabled={key === "" || isLoading}
              >
                {key === "del" ? (
                  <Ionicons name="backspace-outline" size={24} color={Colors.text} />
                ) : (
                  <Text style={styles.keyText}>{key}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {isLoading && <ActivityIndicator color={Colors.primary} style={styles.loader} />}

      <TouchableOpacity onPress={skipPin} style={styles.skipBtn}>
        <Text style={styles.skipText}>Skip for now</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white", alignItems: "center" },
  header: { alignItems: "center", marginBottom: 48 },
  iconBg: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: `${Colors.primary}12`,
    alignItems: "center", justifyContent: "center", marginBottom: 24,
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", color: Colors.text, marginBottom: 8 },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },
  dotsRow: { flexDirection: "row", gap: 20, marginBottom: 60 },
  dot: {
    width: 16, height: 16, borderRadius: 8,
    borderWidth: 2, borderColor: Colors.border,
  },
  dotFilled: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dialpad: { gap: 12, marginBottom: 32 },
  dialpadRow: { flexDirection: "row", gap: 20 },
  key: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center", justifyContent: "center",
  },
  keyEmpty: { backgroundColor: "transparent" },
  keyText: { fontSize: 26, fontFamily: "Inter_500Medium", color: Colors.text },
  loader: { marginBottom: 16 },
  skipBtn: { marginTop: "auto" },
  skipText: { color: Colors.textSecondary, fontFamily: "Inter_500Medium", fontSize: 15 },
});
