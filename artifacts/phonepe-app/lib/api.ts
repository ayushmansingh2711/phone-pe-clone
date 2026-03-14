import AsyncStorage from "@react-native-async-storage/async-storage";

const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "";
const BASE_URL = domain
  ? `https://${domain}/api`
  : "/api";

async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem("auth_token");
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  requiresAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (requiresAuth) {
    const token = await getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data as T;
}

export const api = {
  auth: {
    sendOtp: (phone: string) =>
      request<{ success: boolean; message: string; otp: string }>(
        "POST", "/auth/send-otp", { phone }, false
      ),
    verifyOtp: (phone: string, otp: string) =>
      request<{ token: string; user: any; isNewUser: boolean }>(
        "POST", "/auth/verify-otp", { phone, otp }, false
      ),
    logout: () => request<{ success: boolean; message: string }>("POST", "/auth/logout"),
  },
  users: {
    getMe: () => request<any>("GET", "/users/me"),
    updateProfile: (data: { name?: string; email?: string }) =>
      request<any>("PUT", "/users/me", data),
    setupPin: (pin: string) => request<any>("POST", "/users/setup-pin", { pin }),
    verifyPin: (pin: string) => request<any>("POST", "/users/verify-pin", { pin }),
    search: (query: string) => request<any>("GET", `/users/search?query=${encodeURIComponent(query)}`),
  },
  wallet: {
    getBalance: () => request<{ balance: number; currency: string; lastUpdated: string }>("GET", "/wallet/balance"),
    addMoney: (amount: number, bankAccountId?: string) =>
      request<any>("POST", "/wallet/add-money", { amount, bankAccountId }),
  },
  payments: {
    send: (data: {
      recipientUpiId?: string;
      recipientPhone?: string;
      amount: number;
      note?: string;
      paymentSource?: string;
    }) => request<any>("POST", "/payments/send", data),
    request: (data: {
      fromUpiId?: string;
      fromPhone?: string;
      amount: number;
      note?: string;
    }) => request<any>("POST", "/payments/request", data),
    respondToRequest: (requestId: string, action: "accept" | "reject") =>
      request<any>("POST", `/payments/request/${requestId}/respond`, { action }),
    getRequests: () => request<any[]>("GET", "/payments/requests"),
  },
  transactions: {
    getAll: (type?: "sent" | "received" | "all", page = 1, limit = 20) =>
      request<any>("GET", `/transactions?type=${type || "all"}&page=${page}&limit=${limit}`),
    getById: (id: string) => request<any>("GET", `/transactions/${id}`),
  },
  bank: {
    getAccounts: () => request<any[]>("GET", "/bank/accounts"),
    addAccount: (data: { bankName: string; accountNumber: string; ifscCode: string; accountHolderName: string }) =>
      request<any>("POST", "/bank/accounts", data),
    removeAccount: (id: string) => request<any>("DELETE", `/bank/accounts/${id}`),
  },
  notifications: {
    getAll: () => request<any[]>("GET", "/notifications"),
    markRead: (id: string) => request<any>("POST", `/notifications/${id}/read`),
  },
  admin: {
    getUsers: () => request<any[]>("GET", "/admin/users"),
    getTransactions: () => request<any>("GET", "/admin/transactions"),
    getStats: () => request<any>("GET", "/admin/stats"),
  },
};
