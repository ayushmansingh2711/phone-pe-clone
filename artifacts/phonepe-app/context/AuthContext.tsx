import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useDispatch, useSelector } from "react-redux";
import { setAuth, logout, updateUser, lockApp, unlockApp } from "@/store/authSlice";
import { setBalance } from "@/store/walletSlice";
import { RootState } from "@/store";
import { api } from "@/lib/api";
import { router } from "expo-router";

interface AuthContextType {
  isLoading: boolean;
  signIn: (token: string, user: any) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshBalance: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  isLoading: true,
  signIn: async () => {},
  signOut: async () => {},
  refreshUser: async () => {},
  refreshBalance: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refreshBalance();
    }
  }, [isAuthenticated]);

  async function checkAuth() {
    try {
      const token = await AsyncStorage.getItem("auth_token");
      if (token) {
        const userProfile = await api.users.getMe();
        dispatch(setAuth({ token, user: userProfile }));

        if (userProfile.hasPin) {
          dispatch(lockApp());
          router.replace("/auth/app-lock");
        } else if (!userProfile.isProfileComplete) {
          router.replace("/auth/setup-profile");
        } else {
          router.replace("/(tabs)");
        }
      } else {
        router.replace("/auth/login");
      }
    } catch {
      await AsyncStorage.removeItem("auth_token");
      router.replace("/auth/login");
    } finally {
      setIsLoading(false);
    }
  }

  async function signIn(token: string, userProfile: any) {
    await AsyncStorage.setItem("auth_token", token);
    dispatch(setAuth({ token, user: userProfile }));
    await refreshBalance();
  }

  async function signOut() {
    try {
      await api.auth.logout();
    } catch {}
    await AsyncStorage.removeItem("auth_token");
    dispatch(logout());
    router.replace("/auth/login");
  }

  async function refreshUser() {
    try {
      const userProfile = await api.users.getMe();
      dispatch(updateUser(userProfile));
    } catch {}
  }

  async function refreshBalance() {
    try {
      const walletData = await api.wallet.getBalance();
      dispatch(setBalance({
        balance: walletData.balance,
        currency: walletData.currency,
        lastUpdated: walletData.lastUpdated,
      }));
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ isLoading, signIn, signOut, refreshUser, refreshBalance }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
