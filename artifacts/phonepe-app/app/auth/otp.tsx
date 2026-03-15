import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, Platform,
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
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((t) => {
        if (t <= 1) { setCanResend(true); clearInterval(interval); return 0; }
        return t - 1;
      });
    }, 1000);
    setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearInterval(interval);
  }, []);

  const handleVerify = async (code?: string) => {
    const otpCode = code || otp;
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
      setOtp("");
      inputRef.current?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (val: string) => {
    const clean = val.replace(/\D/g, "").slice(0, 6);
    setOtp(clean);
    if (clean.length === 6) handleVerify(clean);
  };

  const handleResend = async () => {
    try {
      const result = await api.auth.sendOtp(phone);
      setTimer(30);
      setCanResend(false);
      Alert.alert("OTP Sent", `Your new OTP is: ${result.otp}`);
    } catch {
      Alert.alert("Error", "Failed to resend OTP");
    }
  };

  const fillDemoOtp = () => {
    if (demoOtp) {
      setOtp(demoOtp);
      handleVerify(demoOtp);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }]}>
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <View style={styles.iconBg}>
        <Ionicons name="chatbubble-ellipses" size={32} color={Colors.primaryLight} />
      </View>

      <Text style={styles.title}>Verify your number</Text>
      <Text style={styles.subtitle}>
        We sent a 6-digit code to{"\n"}
        <Text style={styles.phone}>+91 {phone}</Text>
      </Text>

      {demoOtp && (
        <TouchableOpacity style={styles.demoOtpBanner} onPress={fillDemoOtp} activeOpacity={0.8}>
          <Ionicons name="information-circle" size={18} color={Colors.primaryLight} />
          <Text style={styles.demoOtpText}>Demo OTP: <Text style={styles.demoOtpCode}>{demoOtp}</Text></Text>
          <View style={styles.tapBtn}>
            <Text style={styles.tapBtnText}>Tap to fill</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Single hidden input with visual 6-box display */}
      <View style={styles.otpContainer}>
        <TextInput
          ref={inputRef}
          style={styles.hiddenInput}
          value={otp}
          onChangeText={handleChange}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus={Platform.OS !== "web"}
          caretHidden
          textContentType="oneTimeCode"
          importantForAutofill="yes"
          autoComplete="sms-otp"
        />
        <View style={styles.otpBoxRow} pointerEvents="none">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View key={i} style={[styles.otpBox, otp.length === i && styles.otpBoxActive, otp[i] ? styles.otpBoxFilled : {}]}>
              <Text style={styles.otpDigit}>{otp[i] || ""}</Text>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={[styles.button, (isLoading || otp.length !== 6) && styles.buttonDisabled]}
        onPress={() => handleVerify()}
        disabled={isLoading || otp.length !== 6}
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
          <Text style={styles.timerText}>Resend OTP in {timer}s</Text>
        )}
      </View>

      {Platform.OS === "web" && (
        <Text style={styles.webHint}>
          Click on the boxes above and type your 6-digit OTP
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: 24 },
  back: { marginBottom: 32 },
  iconBg: {
    width: 68, height: 68, borderRadius: 20,
    backgroundColor: Colors.iconBg,
    alignItems: "center", justifyContent: "center", marginBottom: 24,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", color: "white", marginBottom: 8 },
  subtitle: {
    fontSize: 15, fontFamily: "Inter_400Regular",
    color: Colors.textSecondary, lineHeight: 22, marginBottom: 24,
  },
  phone: { fontFamily: "Inter_600SemiBold", color: "white" },

  demoOtpBanner: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.backgroundCard, borderRadius: 14,
    padding: 14, marginBottom: 28, gap: 10,
    borderWidth: 1.5, borderColor: Colors.primary,
  },
  demoOtpText: { fontFamily: "Inter_500Medium", color: Colors.textSecondary, fontSize: 14, flex: 1 },
  demoOtpCode: { fontFamily: "Inter_700Bold", color: Colors.primaryLight, fontSize: 18, letterSpacing: 2 },
  tapBtn: {
    backgroundColor: Colors.primary, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  tapBtnText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "white" },

  otpContainer: {
    position: "relative", marginBottom: 28,
    height: 64,
  },
  hiddenInput: {
    position: "absolute",
    width: "100%",
    height: "100%",
    opacity: 0.01,
    zIndex: 10,
    fontSize: 1,
    color: "transparent",
  },
  otpBoxRow: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  otpBox: {
    flex: 1,
    height: 64,
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 14, alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.backgroundCard,
  },
  otpBoxActive: { borderColor: Colors.primary, borderWidth: 2 },
  otpBoxFilled: { borderColor: Colors.primary, backgroundColor: Colors.iconBg },
  otpDigit: {
    fontSize: 24, fontFamily: "Inter_700Bold", color: "white",
  },

  button: {
    backgroundColor: Colors.primary, borderRadius: 14,
    padding: 18, alignItems: "center", marginBottom: 20,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "white", fontSize: 17, fontFamily: "Inter_700Bold" },

  resendRow: { alignItems: "center", marginBottom: 16 },
  resendLink: { color: Colors.primaryLight, fontFamily: "Inter_600SemiBold", fontSize: 15 },
  timerText: { color: Colors.textSecondary, fontFamily: "Inter_400Regular", fontSize: 14 },

  webHint: {
    textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular",
    color: Colors.textTertiary, marginTop: 8,
  },
});
