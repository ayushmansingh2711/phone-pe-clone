import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface Transaction {
  id: string;
  type: "sent" | "received" | "wallet_credit" | "wallet_debit";
  amount: number;
  status: "success" | "failed" | "pending";
  note?: string | null;
  senderName?: string | null;
  senderPhone?: string | null;
  senderUpiId?: string | null;
  recipientName?: string | null;
  recipientPhone?: string | null;
  recipientUpiId?: string | null;
  createdAt: string;
}

interface TransactionState {
  transactions: Transaction[];
  isLoading: boolean;
  filter: "all" | "sent" | "received";
}

const initialState: TransactionState = {
  transactions: [],
  isLoading: false,
  filter: "all",
};

const transactionSlice = createSlice({
  name: "transactions",
  initialState,
  reducers: {
    setTransactions: (state, action: PayloadAction<Transaction[]>) => {
      state.transactions = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setFilter: (state, action: PayloadAction<"all" | "sent" | "received">) => {
      state.filter = action.payload;
    },
    prependTransaction: (state, action: PayloadAction<Transaction>) => {
      state.transactions.unshift(action.payload);
    },
  },
});

export const { setTransactions, setLoading, setFilter, prependTransaction } = transactionSlice.actions;
export default transactionSlice.reducer;
