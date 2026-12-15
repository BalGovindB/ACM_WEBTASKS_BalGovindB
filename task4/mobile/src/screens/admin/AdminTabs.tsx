import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { AdminMenuScreen } from "./AdminMenuScreen";
import { AdminOrdersScreen } from "./AdminOrdersScreen";
import { AdminProfileScreen } from "./AdminProfileScreen";

export function AdminTabs() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<"orders" | "menu" | "profile">("orders");

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={styles.role}>RESTAURANT ADMIN</Text>
          <Text style={styles.name}>{user?.name}</Text>
        </View>
        <Pressable style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        {tab === "orders" ? <AdminOrdersScreen /> : null}
        {tab === "menu" ? <AdminMenuScreen /> : null}
        {tab === "profile" ? <AdminProfileScreen /> : null}
      </View>

      <View style={styles.tabBar}>
        <Pressable style={styles.tab} onPress={() => setTab("orders")}>
          <Text style={[styles.tabLabel, tab === "orders" && styles.active]}>Orders</Text>
        </Pressable>
        <Pressable style={styles.tab} onPress={() => setTab("menu")}>
          <Text style={[styles.tabLabel, tab === "menu" && styles.active]}>Menu</Text>
        </Pressable>
        <Pressable style={styles.tab} onPress={() => setTab("profile")}>
          <Text style={[styles.tabLabel, tab === "profile" && styles.active]}>Profile</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0B1120" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
  },
  role: { color: "#10B981", fontSize: 11, fontWeight: "700" },
  name: { color: "#F8FAFC", fontSize: 17, fontWeight: "700" },
  logoutBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: "#1E293B" },
  logoutText: { color: "#CBD5E1", fontWeight: "600", fontSize: 13 },
  content: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#334155",
    backgroundColor: "#111827",
  },
  tab: { flex: 1, paddingVertical: 14, alignItems: "center" },
  tabLabel: { color: "#94A3B8", fontWeight: "600" },
  active: { color: "#38BDF8" },
});
