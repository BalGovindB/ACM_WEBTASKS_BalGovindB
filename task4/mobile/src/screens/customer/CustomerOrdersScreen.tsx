import React, { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { apiFetch } from "../../api/client";
import { FeedbackBanner } from "../../components/FeedbackBanner";
import { useAuth } from "../../context/AuthContext";
import { Order } from "../../types";

const STAGES = ["Pending", "Accepted", "Preparing", "Ready for Pickup", "Delivered"];

export function CustomerOrdersScreen() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"all" | "current" | "past">("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadOrders() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ orders: Order[] }>("/orders/my", { token });
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const visibleOrders = orders.filter((order) => {
    const isPast = order.status === "Delivered" || order.status === "Rejected";
    if (filter === "current") return !isPast;
    if (filter === "past") return isPast;
    return true;
  });

  return (
    <View style={styles.container}>
      <View style={styles.headRow}>
        <Text style={styles.heading}>Your Orders</Text>
        <Pressable style={styles.refreshBtn} onPress={loadOrders}>
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      <View style={styles.filterRow}>
        {(["all", "current", "past"] as const).map((tab) => (
          <Pressable
            key={tab}
            style={[styles.filterChip, filter === tab && styles.filterActive]}
            onPress={() => setFilter(tab)}
          >
            <Text style={[styles.filterText, filter === tab && styles.filterTextActive]}>
              {tab === "all" ? "All" : tab === "current" ? "Current" : "Previous"}
            </Text>
          </Pressable>
        ))}
      </View>

      <FeedbackBanner loading={loading} error={error} />

      <FlatList
        data={visibleOrders}
        keyExtractor={(o) => String(o.id)}
        ListEmptyComponent={<Text style={styles.meta}>No orders match this view.</Text>}
        renderItem={({ item }) => {
          const activeIndex = STAGES.indexOf(item.status);
          return (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.title}>
                  Order #{item.id} · {item.restaurant_name}
                </Text>
                <Text style={[styles.status, item.status === "Rejected" && styles.rejected]}>
                  {item.status}
                </Text>
              </View>

              {item.status !== "Rejected" ? (
                <View style={styles.trackerRow}>
                  {STAGES.map((stage, idx) => (
                    <View
                      key={stage}
                      style={[
                        styles.stageBar,
                        idx <= activeIndex && styles.stageBarDone,
                      ]}
                    />
                  ))}
                </View>
              ) : null}

              {item.items.map((line) => (
                <Text key={line.id} style={styles.lineItem}>
                  {line.quantity}x {line.item_name_snapshot} — Rs. {Number(line.subtotal).toFixed(2)}
                </Text>
              ))}

              <View style={[styles.row, styles.totalRow]}>
                <Text style={styles.meta}>{new Date(item.created_at).toLocaleString()}</Text>
                <Text style={styles.total}>Total: Rs. {Number(item.total_amount).toFixed(2)}</Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  headRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  heading: { color: "#F8FAFC", fontSize: 20, fontWeight: "700" },
  refreshBtn: { backgroundColor: "#1E293B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  refreshText: { color: "#38BDF8", fontWeight: "600" },
  filterRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "#334155",
    backgroundColor: "#111827",
  },
  filterActive: { backgroundColor: "#38BDF8", borderColor: "#38BDF8" },
  filterText: { color: "#94A3B8", fontSize: 12, fontWeight: "600" },
  filterTextActive: { color: "#0B1120" },
  card: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    gap: 6,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { color: "#F8FAFC", fontSize: 15, fontWeight: "700", flex: 1 },
  status: { color: "#38BDF8", fontWeight: "700", fontSize: 13 },
  rejected: { color: "#EF4444" },
  trackerRow: { flexDirection: "row", gap: 4, marginVertical: 4 },
  stageBar: { flex: 1, height: 5, borderRadius: 4, backgroundColor: "#1E293B" },
  stageBarDone: { backgroundColor: "#10B981" },
  lineItem: { color: "#CBD5E1", fontSize: 13 },
  totalRow: { marginTop: 6, borderTopWidth: 1, borderTopColor: "#1E293B", paddingTop: 8 },
  meta: { color: "#94A3B8", fontSize: 12 },
  total: { color: "#F8FAFC", fontWeight: "700" },
});
