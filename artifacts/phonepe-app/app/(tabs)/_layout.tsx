import { Tabs, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function CenterQRButton() {
  return (
    <TouchableOpacity
      style={styles.qrBtn}
      onPress={() => router.push("/scan-qr")}
      activeOpacity={0.85}
    >
      <View style={styles.qrInner}>
        <Ionicons name="qr-code" size={26} color="white" />
      </View>
    </TouchableOpacity>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = Platform.OS === "web" ? 60 : 56 + Math.max(insets.bottom - 4, 0);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#5C1E96",
        tabBarInactiveTintColor: "#999",
        tabBarStyle: {
          backgroundColor: "white",
          borderTopWidth: 1,
          borderTopColor: "#E8E8E8",
          height: tabBarHeight,
          paddingBottom: Platform.OS === "web" ? 8 : Math.max(insets.bottom - 4, 8),
          paddingTop: 6,
          elevation: 8,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontFamily: "Inter_500Medium",
          fontSize: 11,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "home" : "home-outline"} size={23} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Search",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "search" : "search-outline"} size={23} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="scan-placeholder"
        options={{
          title: "",
          tabBarButton: () => <CenterQRButton />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Alerts",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "notifications" : "notifications-outline"} size={23} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: "History",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "time" : "time-outline"} size={23} color={color} />
          ),
        }}
      />
      <Tabs.Screen name="wallet" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
      <Tabs.Screen name="credit" options={{ href: null }} />
      <Tabs.Screen name="insurance" options={{ href: null }} />
      <Tabs.Screen name="wealth" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  qrBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 6,
  },
  qrInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#7B2FBE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
    shadowColor: "#7B2FBE",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
    transform: [{ translateY: -10 }],
  },
});
