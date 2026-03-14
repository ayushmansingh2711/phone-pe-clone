import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface UserProfile {
  id: string;
  phone: string;
  name?: string | null;
  email?: string | null;
  upiId: string;
  avatarUrl?: string | null;
  isProfileComplete: boolean;
  isAdmin: boolean;
  hasPin: boolean;
  createdAt: string;
}

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAppLocked: boolean;
}

const initialState: AuthState = {
  token: null,
  user: null,
  isAuthenticated: false,
  isAppLocked: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuth: (state, action: PayloadAction<{ token: string; user: UserProfile }>) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
    },
    updateUser: (state, action: PayloadAction<UserProfile>) => {
      state.user = action.payload;
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.isAppLocked = false;
    },
    lockApp: (state) => {
      state.isAppLocked = true;
    },
    unlockApp: (state) => {
      state.isAppLocked = false;
    },
  },
});

export const { setAuth, updateUser, logout, lockApp, unlockApp } = authSlice.actions;
export default authSlice.reducer;
