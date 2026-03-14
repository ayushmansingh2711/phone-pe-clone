import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface WalletState {
  balance: number;
  currency: string;
  lastUpdated: string | null;
  isLoading: boolean;
}

const initialState: WalletState = {
  balance: 0,
  currency: "INR",
  lastUpdated: null,
  isLoading: false,
};

const walletSlice = createSlice({
  name: "wallet",
  initialState,
  reducers: {
    setBalance: (state, action: PayloadAction<{ balance: number; currency: string; lastUpdated: string }>) => {
      state.balance = action.payload.balance;
      state.currency = action.payload.currency;
      state.lastUpdated = action.payload.lastUpdated;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const { setBalance, setLoading } = walletSlice.actions;
export default walletSlice.reducer;
