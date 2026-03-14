import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function OtpScreen() {
  const insets = useSafeAreaInsets();
  const { phone, otp: demoOtp } = useLocalSearchParams<{ phone: string; otp?: string }>();
  const { signIn } = useAuth();
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((t) => {
        if (t <= 1) {
          setCanResend(true);
          clearInterval(interval);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const updateDigit = (index: number, value: string) => {
    const newDigits = [...digits];
    if (value.length > 1) {
      const pasted = value.replace(/\D/g, "").slice(0, 6);
      const newArr = [...pasted.split(""), ...Array(6).fill("")].slice(0, 6);
      setDigits(newArr);
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }
    newDigits[index] = value;
    setDigits(newDigits);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpCode = digits.join("");
    if (otpCode.length !== 6) {
      Alert.alert("Invalid OTP", "Please enter all 6 digits");
      return;
    }

    setIsLoading(true);
    try {
      const result = await api.auth.verifyOtp(phone, otpCode);
      await signIn(result.token, result.user);

      if (result.isNewUser || !result.user.isProfileComplete) {
        router.replace("/auth/setup-profile");
      } else if (!result.user.hasPin) {
        router.replace("/auth/setup-pin");
      } else {
        router.replace("/(tabs)");
      }
    } catch (error: any) {
      Alert.alert("Invalid OTP", error.message || "Please check and try again");
      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const result = await api.auth.sendOtp(phone);
      setTimer(30);
      setCanResend(false);
      Alert.alert("OTP Sent", `New OTP: ${result.otp}`);
    } catch (error: any) {
      Alert.alert("Error", "Failed to resend OTP");
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }]}>
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color={Colors.text} />
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.iconBg}>
          <Ionicons name="chatbubble-ellipses" size={32} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Verify your number</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit code to{"\n"}
          <Text style={styles.phone}>+91 {phone}</Text>
        </Text>

        {demoOtp && (
          <View style={styles.demoOtpBanner}>
            <Ionicons name="information-circle" size={16} color={Colors.primary} />
            <Text style={styles.demoOtpText}>Demo OTP: {demoOtp}</Text>
          </View>
        )}

        <View style={styles.otpRow}>
          {digits.map((d, i) => (
            <TextInput
              key={i}
              ref={(r) => { inputRefs.current[i] = r; }}
              style={[styles.otpBox, d ? styles.otpBoxFilled : {}]}
              value={d}
              onChangeText={(v) => updateDigit(i, v)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(i, nativeEvent.key)}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus={i === 0}
              selectTextOnFocus
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={isLoading || digits.join("").length !== 6}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Verify OTP</Text>
          )}
        </TouchableOpacity>

        <View style={styles.resendRow}>
          {canResend ? (
            <TouchableOpacity onPress={handleResend}>
              <Text style={styles.resendLink}>Resend OTP</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.timerText}>Resend in {timer}s</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white", paddingHorizontal: 24 },
  back: { marginBottom: 32 },
  content: { flex: 1 },
  iconBg: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: `${Colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 28,
  },
  phone: { fontFamily: "Inter_600SemiBold", color: Colors.text },
  demoOtpBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${Colors.primary}10`,
    borderRadius: 10,
    padding: 12,
    marginBottom: 24,
    gap: 8,
  },
  demoOtpText: {
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
    fontSize: 14,
  },
  otpRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 32,
    justifyContent: "space-between",
  },
  otpBox: {
    flex: 1,
    height: 58,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    textAlign: "center",
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  otpBoxFilled: { borderColor: Colors.primary, backgroundColor: `${Colors.primary}08` },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    marginBottom: 20,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "white", fontSize: 17, fontFamily: "Inter_600SemiBold" },
  resendRow: { alignItems: "center" },
  resendLink: { color: Colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 15 },
  timerText: { color: Colors.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14 },
});
