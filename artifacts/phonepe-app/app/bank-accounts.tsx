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

const POPULAR_BANKS = [
  "SBI", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Bank",
  "PNB", "Bank of Baroda", "Canara Bank", "Union Bank", "YES Bank",
];

export default function BankAccountsScreen() {
  const insets = useSafeAreaInsets();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [form, setForm] = useState({
    bankName: "", accountNumber: "", ifscCode: "", accountHolderName: "",
  });

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const loadAccounts = async () => {
    try {
      const data = await api.bank.getAccounts();
      setAccounts(data);
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAccounts(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAccounts();
    setRefreshing(false);
  };

  const handleAdd = async () => {
    if (!form.bankName || !form.accountNumber || !form.ifscCode || !form.accountHolderName) {
      Alert.alert("Required", "Please fill all fields");
      return;
    }

    setAddLoading(true);
    try {
      await api.bank.addAccount(form);
      await loadAccounts();
      setShowAddModal(false);
      setForm({ bankName: "", accountNumber: "", ifscCode: "", accountHolderName: "" });
    } catch (error: any) {
      Alert.alert("Failed", error.message || "Failed to add account");
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemove = (id: string) => {
    Alert.alert("Remove Account", "Are you sure you want to remove this bank account?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove", style: "destructive",
        onPress: async () => {
          try {
            await api.bank.removeAccount(id);
            await loadAccounts();
          } catch {}
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Bank Accounts</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)}>
          <Ionicons name="add-circle" size={28} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={accounts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="business-outline" size={40} color={Colors.primary} />
              </View>
              <Text style={styles.emptyText}>No bank accounts linked</Text>
              <Text style={styles.emptySubtext}>Add a bank account to add money to your wallet</Text>
              <TouchableOpacity style={styles.addFirstBtn} onPress={() => setShowAddModal(true)}>
                <Ionicons name="add" size={18} color="white" />
                <Text style={styles.addFirstText}>Add Bank Account</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.bankCard}>
              <View style={styles.bankIcon}>
                <Ionicons name="business" size={24} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.bankTop}>
                  <Text style={styles.bankName}>{item.bankName}</Text>
                  {item.isDefault && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>Default</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.accountHolder}>{item.accountHolderName}</Text>
                <Text style={styles.accountNum}>
                  ****{item.accountNumber.slice(-4)} • {item.ifscCode}
                </Text>
              </View>
              <TouchableOpacity onPress={() => handleRemove(item.id)} style={styles.removeBtn}>
                <Ionicons name="trash-outline" size={20} color={Colors.error} />
              </TouchableOpacity>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        />
      )}

      <Modal visible={showAddModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={[styles.modal, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Bank Account</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalForm}>
                <Text style={styles.popularTitle}>Popular Banks</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.popularRow}>
                    {POPULAR_BANKS.slice(0, 5).map((bank) => (
                      <TouchableOpacity
                        key={bank}
                        style={[styles.popularBank, form.bankName === bank && styles.popularBankSelected]}
                        onPress={() => setForm({ ...form, bankName: bank })}
                      >
                        <Text style={[styles.popularBankText, form.bankName === bank && styles.popularBankTextSelected]}>
                          {bank}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                {[
                  { key: "bankName", label: "Bank Name", placeholder: "e.g. HDFC Bank" },
                  { key: "accountNumber", label: "Account Number", placeholder: "Enter account number", keyboard: "numeric" },
                  { key: "ifscCode", label: "IFSC Code", placeholder: "e.g. HDFC0001234", auto: "characters" },
                  { key: "accountHolderName", label: "Account Holder Name", placeholder: "As per bank records", auto: "words" },
                ].map((field) => (
                  <View key={field.key} style={styles.formField}>
                    <Text style={styles.formLabel}>{field.label}</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder={field.placeholder}
                      placeholderTextColor={Colors.textTertiary}
                      value={(form as any)[field.key]}
                      onChangeText={(v) => setForm({ ...form, [field.key]: v })}
                      keyboardType={field.keyboard === "numeric" ? "numeric" : "default"}
                      autoCapitalize={field.auto === "words" ? "words" : field.auto === "characters" ? "characters" : "none"}
                    />
                  </View>
                ))}

                <TouchableOpacity
                  style={[styles.addBtn, addLoading && styles.addBtnDisabled]}
                  onPress={handleAdd}
                  disabled={addLoading}
                >
                  {addLoading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text style={styles.addBtnText}>Add Account</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8,
    backgroundColor: "white", borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  list: { padding: 16, paddingBottom: 40 },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: `${Colors.primary}10`, alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  emptyText: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: Colors.text },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center", paddingHorizontal: 40, lineHeight: 20 },
  addFirstBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.primary, borderRadius: 14,
    paddingHorizontal: 20, paddingVertical: 12, marginTop: 8,
  },
  addFirstText: { color: "white", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  bankCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "white", borderRadius: 16, padding: 16,
  },
  bankIcon: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: `${Colors.primary}10`, alignItems: "center", justifyContent: "center",
  },
  bankTop: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  bankName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: Colors.text },
  accountHolder: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginBottom: 2 },
  accountNum: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textTertiary },
  defaultBadge: { backgroundColor: `${Colors.success}15`, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  defaultText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: Colors.success },
  removeBtn: { padding: 8 },
  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  modal: {
    backgroundColor: "white", borderTopLeftRadius: 28, borderTopRightRadius: 28,
    maxHeight: "90%", paddingHorizontal: 24,
  },
  modalHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 20,
  },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  modalForm: { gap: 16, paddingBottom: 16 },
  popularTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  popularRow: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  popularBank: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  popularBankSelected: { borderColor: Colors.primary, backgroundColor: `${Colors.primary}08` },
  popularBankText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  popularBankTextSelected: { color: Colors.primary },
  formField: { gap: 6 },
  formLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  formInput: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: 12,
    padding: 14, fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.text,
  },
  addBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 18, alignItems: "center" },
  addBtnDisabled: { opacity: 0.6 },
  addBtnText: { color: "white", fontFamily: "Inter_600SemiBold", fontSize: 16 },
});
