import React, { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { apiFetch } from "../../api/client";
import { FeedbackBanner } from "../../components/FeedbackBanner";
import { useAuth } from "../../context/AuthContext";
import { AdminStats, Order, OrderStatus } from "../../types";

const NEXT_ACTIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["Accepted", "Rejected"],
  Accepted: ["Preparing"],
  Preparing: ["Ready for Pickup"],
  "Ready for Pickup": ["Delivered"],
  Delivered: [],
  Rejected: [],
};

export function AdminOrdersScreen() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    totalOrders: 0,
    pendingOrders: 0,
    deliveredRevenue: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadIncoming() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ orders: Order[]; stats: AdminStats }>(
        "/orders/restaurant/incoming",
        { token }
      );
      setOrders(data.orders);
      setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load incoming orders");
    } finally {
      setLoading(false);
    }
  }

  async function advanceOrder(orderId: number, status: OrderStatus) {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: "PUT",
        token,
        body: JSON.stringify({ status }),
      });
      setSuccess(`Order #${orderId} updated to ${status}.`);
      await loadIncoming();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status");
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIncoming();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.totalOrders}</Text>
          <Text style={styles.statLabel}>Total Orders</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.pendingOrders}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>Rs. {stats.deliveredRevenue.toFixed(0)}</Text>
          <Text style={styles.statLabel}>Delivered Rev</Text>
        </View>
      </View>

      <View style={styles.headRow}>
        <Text style={styles.heading}>Incoming &amp; Past Orders</Text>
        <Pressable style={styles.refreshBtn} onPress={loadIncoming}>
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      <FeedbackBanner loading={loading} error={error} success={success} />

      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        ListEmptyComponent={<Text style={styles.meta}>No orders received yet.</Text>}
        renderItem={({ item }) => {
          const actions = NEXT_ACTIONS[item.status] || [];
          return (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.title}>
                  Order #{item.id} · {item.customer_name}
                </Text>
                <Text style={styles.status}>{item.status}</Text>
              </View>
              <Text style={styles.meta}>{item.customer_email}</Text>

              {item.items.map((line) => (
                <Text key={line.id} style={styles.lineItem}>
                  {line.quantity}x {line.item_name_snapshot} (Rs. {Number(line.subtotal).toFixed(2)})
                </Text>
              ))}

              <Text style={styles.total}>Total: Rs. {Number(item.total_amount).toFixed(2)}</Text>

              {actions.length > 0 ? (
                <View style={styles.actionRow}>
                  {actions.map((nextStatus) => (
                    <Pressable
                      key={nextStatus}
                      style={[
                        styles.actionBtn,
                        nextStatus === "Rejected" && styles.rejectBtn,
                      ]}
                      onPress={() => advanceOrder(item.id, nextStatus)}
                    >
                      <Text
                        style={[
                          styles.actionText,
                          nextStatus === "Rejected" && styles.rejectText,
                        ]}
                      >
                        {nextStatus === "Accepted"
                          ? "Accept"
                          : nextStatus === "Rejected"
                            ? "Reject"
                            : nextStatus}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  statCard: {
    flex: 1,
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
  },
  statValue: { color: "#38BDF8", fontSize: 18, fontWeight: "700" },
  statLabel: { color: "#94A3B8", fontSize: 11 },
  headRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  heading: { color: "#F8FAFC", fontSize: 18, fontWeight: "700" },
  refreshBtn: { backgroundColor: "#1E293B", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  refreshText: { color: "#38BDF8", fontWeight: "600" },
  card: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    gap: 6,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: "#F8FAFC", fontWeight: "700", fontSize: 15, flex: 1 },
  status: { color: "#38BDF8", fontWeight: "700", fontSize: 13 },
  meta: { color: "#94A3B8", fontSize: 12 },
  lineItem: { color: "#CBD5E1", fontSize: 13 },
  total: { color: "#10B981", fontWeight: "700", marginTop: 2 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  actionBtn: { backgroundColor: "#38BDF8", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  actionText: { color: "#0B1120", fontWeight: "700", fontSize: 13 },
  rejectBtn: { backgroundColor: "transparent", borderWidth: 1, borderColor: "#EF4444" },
  rejectText: { color: "#FCA5A5" },
});
