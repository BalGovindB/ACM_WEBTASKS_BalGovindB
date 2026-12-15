import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { FeedbackBanner } from "../components/FeedbackBanner";
import { useAuth } from "../context/AuthContext";
import { UserRole } from "../types";

export function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<UserRole>("customer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password, role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>ACM TASK 4 · FOOD ORDERING APP</Text>
      <Text style={styles.title}>{mode === "login" ? "Welcome Back" : "Create Account"}</Text>

      <View style={styles.modeRow}>
        <Pressable
          style={[styles.tabBtn, mode === "login" && styles.tabActive]}
          onPress={() => setMode("login")}
        >
          <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>Sign In</Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, mode === "register" && styles.tabActive]}
          onPress={() => setMode("register")}
        >
          <Text style={[styles.tabText, mode === "register" && styles.tabTextActive]}>Sign Up</Text>
        </Pressable>
      </View>

      <FeedbackBanner loading={loading} error={error} />

      {mode === "register" ? (
        <>
          <Text style={styles.label}>Account Role</Text>
          <View style={styles.modeRow}>
            <Pressable
              style={[styles.tabBtn, role === "customer" && styles.tabActive]}
              onPress={() => setRole("customer")}
            >
              <Text style={[styles.tabText, role === "customer" && styles.tabTextActive]}>
                Customer
              </Text>
            </Pressable>
            <Pressable
              style={[styles.tabBtn, role === "restaurant_admin" && styles.tabActive]}
              onPress={() => setRole("restaurant_admin")}
            >
              <Text style={[styles.tabText, role === "restaurant_admin" && styles.tabTextActive]}>
                Restaurant Admin
              </Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            placeholderTextColor="#64748B"
          />
        </>
      ) : null}

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="you@example.com"
        placeholderTextColor="#64748B"
      />

      <Text style={styles.label}>Password</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="Minimum 6 characters"
        placeholderTextColor="#64748B"
      />

      <Pressable style={styles.primaryBtn} onPress={handleSubmit} disabled={loading}>
        <Text style={styles.primaryBtnText}>
          {mode === "login" ? "Sign In" : "Create Account"}
        </Text>
      </Pressable>

      <View style={styles.hintBox}>
        <Text style={styles.hintTitle}>Demo Accounts (after running npm run db:seed)</Text>
        <Text style={styles.hintText}>Customer: customer@acm.local / demo1234</Text>
        <Text style={styles.hintText}>Admin: admin@acm.local / demo1234</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, justifyContent: "center", backgroundColor: "#0B1120" },
  eyebrow: { color: "#38BDF8", fontSize: 12, fontWeight: "700", marginBottom: 4 },
  title: { color: "#F8FAFC", fontSize: 28, fontWeight: "700", marginBottom: 18 },
  modeRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
    backgroundColor: "#111827",
  },
  tabActive: { backgroundColor: "#38BDF8", borderColor: "#38BDF8" },
  tabText: { color: "#94A3B8", fontWeight: "600" },
  tabTextActive: { color: "#0B1120" },
  label: { color: "#CBD5E1", fontSize: 14, marginBottom: 6, fontWeight: "500" },
  input: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#F8FAFC",
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: "#38BDF8",
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#0B1120", fontWeight: "700", fontSize: 16 },
  hintBox: {
    marginTop: 22,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    gap: 4,
  },
  hintTitle: { color: "#F8FAFC", fontWeight: "600", fontSize: 13 },
  hintText: { color: "#94A3B8", fontSize: 12 },
});
