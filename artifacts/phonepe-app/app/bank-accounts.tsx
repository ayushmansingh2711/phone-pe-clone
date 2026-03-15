import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, RefreshControl, ActivityIndicator, Modal,
  TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { api } from "@/lib/api";

const BANKS = [
  "State Bank of India", "HDFC Bank", "ICICI Bank",
  "Axis Bank", "Kotak Mahindra Bank", "Punjab National Bank",
  "Bank of Baroda", "Canara Bank", "Yes Bank", "IndusInd Bank",
];

export default function BankAccountsScreen() {
  const insets = useSafeAreaInsets();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    bankName: BANKS[0],
    accountNumber: "",
    ifscCode: "",
    accountHolderName: "",
  });
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const loadAccounts = async () => {
    try {
      const data = await api.bank.getAccounts();
      setAccounts(data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { loadAccounts(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAccounts();
    setRefreshing(false);
  };

  const handleAddAccount = async () => {
    if (!form.accountNumber.trim() || form.accountNumber.length < 9) {
      Alert.alert("Invalid", "Account number must be at least 9 digits"); return;
    }
    if (!form.ifscCode.trim() || form.ifscCode.length < 11) {
      Alert.alert("Invalid", "IFSC code must be 11 characters"); return;
    }
    if (!form.accountHolderName.trim()) {
      Alert.alert("Invalid", "Enter account holder name"); return;
    }
    setSubmitting(true);
    try {
      await api.bank.addAccount(form);
      await loadAccounts();
      setShowAddModal(false);
      setForm({ bankName: BANKS[0], accountNumber: "", ifscCode: "", accountHolderName: "" });
      Alert.alert("Added", "Bank account added successfully");
    } catch (err: any) {
      Alert.alert("Failed", err.message || "Could not add bank account");
    } finally { setSubmitting(false); }
  };

  const handleDelete = (id: string, bankName: string) => {
    Alert.alert("Remove Account", `Remove ${bankName}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove", style: "destructive",
        onPress: async () => {
          try {
            await api.bank.deleteAccount(id);
            await loadAccounts();
          } catch { Alert.alert("Error", "Could not remove account"); }
        },
      },
    ]);
  };

  const handleSetDefault = async (id: string) => {
    try {
      await api.bank.setDefault(id);
      await loadAccounts();
    } catch {}
  };

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bank Accounts</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)}>
          <Ionicons name="add" size={26} color={Colors.primaryLight} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={accounts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="business-outline" size={56} color={Colors.textTertiary} />
              <Text style={styles.emptyTitle}>No Bank Accounts</Text>
              <Text style={styles.emptySubtitle}>Add a bank account to get started</Text>
              <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
                <Ionicons name="add" size={20} color="white" />
                <Text style={styles.addBtnText}>Add Bank Account</Text>
              </TouchableOpacity>
            </View>
          }
          ListFooterComponent={
            accounts.length > 0 ? (
              <TouchableOpacity style={styles.addMoreBtn} onPress={() => setShowAddModal(true)}>
                <Ionicons name="add-circle-outline" size={22} color={Colors.primaryLight} />
                <Text style={styles.addMoreText}>Add Another Account</Text>
              </TouchableOpacity>
            ) : null
          }
          renderItem={({ item }) => (
            <View style={styles.accountCard}>
              <View style={styles.bankIconBg}>
                <Ionicons name="business" size={24} color={Colors.primaryLight} />
              </View>
              <View style={styles.accountInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.bankName}>{item.bankName}</Text>
                  {item.isDefault && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>Default</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.accNumber}>****{item.accountNumber.slice(-4)}</Text>
                <Text style={styles.holderName}>{item.accountHolderName}</Text>
                <Text style={styles.ifsc}>IFSC: {item.ifscCode}</Text>
              </View>
              <View style={styles.cardActions}>
                {!item.isDefault && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleSetDefault(item.id)}
                  >
                    <Ionicons name="star-outline" size={20} color={Colors.primaryLight} />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleDelete(item.id, item.bankName)}
                >
                  <Ionicons name="trash-outline" size={20} color={Colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={showAddModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAddModal(false)}>
        <KeyboardAvoidingView style={styles.modal} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={26} color="white" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Bank Account</Text>
            <View style={{ width: 26 }} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            <View style={styles.form}>
              <Text style={styles.fieldLabel}>Bank Name</Text>
              <View style={styles.pickerWrapper}>
                {BANKS.map((bank) => (
                  <TouchableOpacity
                    key={bank}
                    style={[styles.bankOption, form.bankName === bank && styles.bankOptionSelected]}
                    onPress={() => setForm({ ...form, bankName: bank })}
                  >
                    <Text style={[styles.bankOptionText, form.bankName === bank && styles.bankOptionTextSelected]}>
                      {bank}
                    </Text>
                    {form.bankName === bank && <Ionicons name="checkmark" size={16} color={Colors.primary} />}
                  </TouchableOpacity>
                ))}
              </View>

              {[
                { label: "Account Number", key: "accountNumber", placeholder: "Enter account number", keyType: "number-pad" as const },
                { label: "IFSC Code", key: "ifscCode", placeholder: "e.g. SBIN0001234", keyType: "default" as const },
                { label: "Account Holder Name", key: "accountHolderName", placeholder: "As per bank records", keyType: "default" as const },
              ].map((field) => (
                <View key={field.key}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder={field.placeholder}
                    placeholderTextColor={Colors.textTertiary}
                    value={(form as any)[field.key]}
                    onChangeText={(v) => setForm({ ...form, [field.key]: field.key === "ifscCode" ? v.toUpperCase() : v })}
                    keyboardType={field.keyType}
                    autoCapitalize={field.key === "ifscCode" ? "characters" : "words"}
                  />
                </View>
              ))}

              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
                onPress={handleAddAccount}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.submitBtnText}>Add Bank Account</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 16,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "white" },
  listContent: { paddingHorizontal: 16, paddingBottom: 40 },
  accountCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 14,
    backgroundColor: Colors.backgroundCard, borderRadius: 16, padding: 16,
  },
  bankIconBg: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: Colors.iconBg, alignItems: "center", justifyContent: "center",
  },
  accountInfo: { flex: 1, gap: 3 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  bankName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "white" },
  defaultBadge: { backgroundColor: `${Colors.success}20`, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  defaultText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: Colors.success },
  accNumber: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  holderName: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  ifsc: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textTertiary },
  cardActions: { flexDirection: "column", gap: 8 },
  actionBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: Colors.backgroundCardLight, alignItems: "center", justifyContent: "center",
  },
  empty: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textTertiary },
  addBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.primary, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12, marginTop: 8,
  },
  addBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "white" },
  addMoreBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 14,
    padding: 14, marginTop: 8, borderStyle: "dashed",
  },
  addMoreText: { color: Colors.primaryLight, fontFamily: "Inter_600SemiBold", fontSize: 15 },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "white" },
  form: { padding: 20, gap: 16 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  pickerWrapper: { gap: 6, marginBottom: 8 },
  bankOption: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: 12, borderRadius: 10,
    backgroundColor: Colors.backgroundCard, borderWidth: 1.5, borderColor: Colors.border,
  },
  bankOptionSelected: { borderColor: Colors.primary, backgroundColor: Colors.iconBg },
  bankOptionText: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  bankOptionTextSelected: { color: "white", fontFamily: "Inter_500Medium" },
  textInput: {
    backgroundColor: Colors.backgroundCard, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 14, padding: 14, fontSize: 15, fontFamily: "Inter_400Regular", color: "white",
  },
  submitBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, padding: 18, alignItems: "center",
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: "white", fontSize: 17, fontFamily: "Inter_600SemiBold" },
});
