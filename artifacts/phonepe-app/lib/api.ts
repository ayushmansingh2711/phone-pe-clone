import AsyncStorage from "@react-native-async-storage/async-storage";

const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "";
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");
const BASE_URL = domain
  ? `https://${domain}/api`
  : configuredApiUrl || "/api";
const LOCAL_DEMO_MODE = !domain && !configuredApiUrl;

type DemoUser = {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  upiId: string;
  avatarUrl: string | null;
  isProfileComplete: boolean;
  isAdmin: boolean;
  hasPin: boolean;
  createdAt: string;
};

const DEMO_USER_KEY = "demo_user";
const DEMO_OTP_KEY = "demo_otp";
const DEMO_BALANCE_KEY = "demo_balance";
const DEMO_TRANSACTIONS_KEY = "demo_transactions";
const DEMO_BANK_ACCOUNTS_KEY = "demo_bank_accounts";

async function getDemoUser(): Promise<DemoUser | null> {
  const value = await AsyncStorage.getItem(DEMO_USER_KEY);
  return value ? JSON.parse(value) as DemoUser : null;
}

async function getDemoTransactions(): Promise<any[]> {
  const value = await AsyncStorage.getItem(DEMO_TRANSACTIONS_KEY);
  return value ? JSON.parse(value) as any[] : [];
}

async function getDemoBankAccounts(): Promise<any[]> {
  const value = await AsyncStorage.getItem(DEMO_BANK_ACCOUNTS_KEY);
  return value ? JSON.parse(value) as any[] : [];
}

async function demoRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  const payload = (body ?? {}) as Record<string, string>;

  if (method === "POST" && path === "/auth/send-otp") {
    const phone = (payload.phone ?? "").replace(/\D/g, "");
    if (!/^\d{10}$/.test(phone)) throw new Error("Enter a valid 10-digit phone number");
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    await AsyncStorage.setItem(DEMO_OTP_KEY, JSON.stringify({ phone, otp, expiresAt: Date.now() + 5 * 60_000 }));
    return { success: true, message: "Demo OTP generated", otp } as T;
  }

  if (method === "POST" && path === "/auth/verify-otp") {
    const savedOtp = await AsyncStorage.getItem(DEMO_OTP_KEY);
    const pending = savedOtp ? JSON.parse(savedOtp) as { phone: string; otp: string; expiresAt: number } : null;
    if (!pending || pending.phone !== payload.phone || pending.otp !== payload.otp || pending.expiresAt < Date.now()) {
      throw new Error("Invalid or expired OTP. Request a new code and try again.");
    }
    await AsyncStorage.removeItem(DEMO_OTP_KEY);
    let user = await getDemoUser();
    const isNewUser = !user || user.phone !== payload.phone;
    if (isNewUser) {
      user = {
        id: `demo-${payload.phone}`,
        phone: payload.phone,
        name: null,
        email: null,
        upiId: `${payload.phone}@phonepay`,
        avatarUrl: null,
        isProfileComplete: false,
        isAdmin: false,
        hasPin: false,
        createdAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
    }
    const token = `demo-token-${payload.phone}`;
    await AsyncStorage.setItem("auth_token", token);
    return { token, user, isNewUser } as T;
  }

  if (method === "POST" && path === "/auth/logout") {
    await AsyncStorage.removeItem("auth_token");
    return { success: true, message: "Logged out" } as T;
  }

  if (path === "/users/me" && method === "GET") {
    const user = await getDemoUser();
    if (!user) throw new Error("Please sign in to continue");
    return user as T;
  }

  if (path === "/users/me" && method === "PUT") {
    const user = await getDemoUser();
    if (!user) throw new Error("Please sign in to continue");
    const updated = { ...user, name: payload.name ?? user.name, email: payload.email ?? user.email, isProfileComplete: true };
    await AsyncStorage.setItem(DEMO_USER_KEY, JSON.stringify(updated));
    return updated as T;
  }

  if (path === "/users/setup-pin" && method === "POST") {
    const user = await getDemoUser();
    if (!user) throw new Error("Please sign in to continue");
    if (!/^\d{4}$/.test(payload.pin ?? "")) throw new Error("PIN must be 4 digits");
    const updated = { ...user, hasPin: true };
    await AsyncStorage.setItem(DEMO_USER_KEY, JSON.stringify(updated));
    await AsyncStorage.setItem("demo_pin", payload.pin);
    return { success: true } as T;
  }

  if (path === "/users/verify-pin" && method === "POST") {
    if (await AsyncStorage.getItem("demo_pin") !== payload.pin) throw new Error("Invalid PIN");
    return { success: true } as T;
  }

  if (path === "/wallet/balance" && method === "GET") {
    const savedBalance = await AsyncStorage.getItem(DEMO_BALANCE_KEY);
    return { balance: savedBalance ? Number(savedBalance) : 1000, currency: "INR", lastUpdated: new Date().toISOString() } as T;
  }

  if (path === "/wallet/add-money" && method === "POST") {
    if (!(await AsyncStorage.getItem("auth_token"))) throw new Error("Please sign in to continue");
    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
      throw new Error("Enter an amount between ₹1 and ₹1,00,000");
    }
    const user = await getDemoUser();
    if (!user) throw new Error("Please sign in to continue");

    const savedBalance = await AsyncStorage.getItem(DEMO_BALANCE_KEY);
    const balance = savedBalance ? Number(savedBalance) : 1000;
    const newBalance = balance + amount;
    const now = new Date().toISOString();
    const sources: Record<string, { name: string; last4: string }> = {
      sbi: { name: "State Bank of India", last4: "4821" },
      hdfc: { name: "HDFC Bank", last4: "7392" },
      icici: { name: "ICICI Bank", last4: "1056" },
    };
    const source = sources[payload.bankAccountId || ""];
    await AsyncStorage.setItem(DEMO_BALANCE_KEY, String(newBalance));
    const transactions = await getDemoTransactions();
    await AsyncStorage.setItem(DEMO_TRANSACTIONS_KEY, JSON.stringify([{
      id: `demo-credit-${Date.now()}`,
      type: "wallet_credit",
      status: "success",
      amount,
      note: source ? `Demo top-up from ${source.name} ····${source.last4}` : "Demo wallet top-up",
      senderName: source?.name || "Demo bank",
      recipientName: user.name,
      recipientPhone: user.phone,
      recipientUpiId: user.upiId,
      createdAt: now,
    }, ...transactions]));
    return { balance: newBalance, currency: "INR", lastUpdated: now } as T;
  }

  if (path === "/payments/send" && method === "POST") {
    const user = await getDemoUser();
    if (!user || !(await AsyncStorage.getItem("auth_token"))) throw new Error("Please sign in to continue");
    const amount = Number(payload.amount);
    const recipientUpiId = payload.recipientUpiId;
    if (!recipientUpiId) throw new Error("Recipient UPI ID is required");
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a valid payment amount");
    if (recipientUpiId === user.upiId) throw new Error("You can't send money to your own UPI ID");

    const savedBalance = await AsyncStorage.getItem(DEMO_BALANCE_KEY);
    const balance = savedBalance ? Number(savedBalance) : 1000;
    if (amount > balance) throw new Error("Insufficient balance");

    // Demo transfers never move real money. Mirror the app's server simulation
    // with a small failure rate and persist successful debits on this device.
    const success = Math.random() > 0.05;
    const transactionId = `demo-txn-${Date.now()}`;
    const transaction = {
      id: transactionId,
      type: "sent",
      amount,
      status: success ? "success" : "failed",
      note: payload.note || null,
      senderName: user.name,
      senderPhone: user.phone,
      senderUpiId: user.upiId,
      recipientName: payload.recipientName || null,
      recipientPhone: payload.recipientPhone || null,
      recipientUpiId,
      createdAt: new Date().toISOString(),
    };
    const transactions = await getDemoTransactions();
    await AsyncStorage.setItem(DEMO_TRANSACTIONS_KEY, JSON.stringify([transaction, ...transactions]));
    if (success) await AsyncStorage.setItem(DEMO_BALANCE_KEY, String(balance - amount));
    return { success, message: success ? "Payment successful" : "Payment failed", transactionId, transaction } as T;
  }

  if ((path === "/transactions" || path.startsWith("/transactions?")) && method === "GET") {
    const transactions = await getDemoTransactions();
    const query = path.includes("?") ? path.split("?")[1] : "";
    const params = new URLSearchParams(query);
    const type = params.get("type");
    const filtered = type && type !== "all" ? transactions.filter((tx) => tx.type === type) : transactions;
    return { transactions: filtered, total: filtered.length, page: Number(params.get("page") || 1), limit: Number(params.get("limit") || 20) } as T;
  }

  if (path.startsWith("/transactions/") && method === "GET") {
    const transactionId = path.slice("/transactions/".length).split("?")[0];
    const transaction = (await getDemoTransactions()).find((tx) => tx.id === transactionId);
    if (!transaction) throw new Error("Transaction not found");
    return transaction as T;
  }

  if (path === "/notifications" && method === "GET") {
    return [] as T;
  }

  if (path === "/bank/accounts" && method === "GET") {
    return await getDemoBankAccounts() as T;
  }

  if (path === "/bank/accounts" && method === "POST") {
    const accountNumber = (payload.accountNumber || "").replace(/\D/g, "");
    if (accountNumber.length < 9) throw new Error("Account number must be at least 9 digits");
    const accounts = await getDemoBankAccounts();
    const account = {
      id: `demo-bank-${Date.now()}`,
      bankName: payload.bankName,
      accountNumber: `******${accountNumber.slice(-4)}`,
      accountLast4: accountNumber.slice(-4),
      ifscCode: payload.ifscCode,
      accountHolderName: payload.accountHolderName,
      isDefault: accounts.length === 0,
      createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(DEMO_BANK_ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
    return account as T;
  }

  if (path.startsWith("/bank/accounts/") && method === "DELETE") {
    const accountId = path.slice("/bank/accounts/".length);
    const accounts = await getDemoBankAccounts();
    const remaining = accounts.filter((account) => account.id !== accountId);
    if (remaining.length && !remaining.some((account) => account.isDefault)) remaining[0].isDefault = true;
    await AsyncStorage.setItem(DEMO_BANK_ACCOUNTS_KEY, JSON.stringify(remaining));
    return { success: true } as T;
  }

  if (path.startsWith("/bank/accounts/") && path.endsWith("/default") && method === "POST") {
    const accountId = path.slice("/bank/accounts/".length, -"/default".length);
    const accounts = await getDemoBankAccounts();
    if (!accounts.some((account) => account.id === accountId)) throw new Error("Bank account not found");
    const updated = accounts.map((account) => ({ ...account, isDefault: account.id === accountId }));
    await AsyncStorage.setItem(DEMO_BANK_ACCOUNTS_KEY, JSON.stringify(updated));
    return { success: true } as T;
  }

  throw new Error("This feature needs the app API server. Configure EXPO_PUBLIC_DOMAIN to use it.");
}

async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem("auth_token");
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  requiresAuth = true
): Promise<T> {
  // Without a configured API domain, use device-local demo data so the app's
  // sign-up flow works when previewed locally without PostgreSQL.
  if (LOCAL_DEMO_MODE) return demoRequest<T>(method, path, body);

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
      recipientName?: string;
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
    deleteAccount: (id: string) => request<any>("DELETE", `/bank/accounts/${id}`),
    setDefault: (id: string) => request<any>("POST", `/bank/accounts/${id}/default`),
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
