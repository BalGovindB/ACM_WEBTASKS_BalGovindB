import React, { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { apiFetch } from "../../api/client";
import { FeedbackBanner } from "../../components/FeedbackBanner";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

interface CartScreenProps {
  onOrderPlaced: () => void;
}

export function CartScreen({ onOrderPlaced }: CartScreenProps) {
  const { token } = useAuth();
  const { restaurant, items, totalAmount, updateQuantity, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function placeOrder() {
    if (!restaurant || items.length === 0) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await apiFetch("/orders", {
        method: "POST",
        token,
        body: JSON.stringify({
          restaurantId: restaurant.id,
          items: items.map((entry) => ({
            menuItemId: entry.menuItem.id,
            quantity: entry.quantity,
          })),
        }),
      });
      clearCart();
      setSuccess("Order placed successfully!");
      onOrderPlaced();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place order");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <FeedbackBanner loading={loading} error={error} success={success} />

      {!restaurant || items.length === 0 ? (
        <Text style={styles.empty}>Your cart is empty. Browse a restaurant to add items.</Text>
      ) : (
        <>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.restLabel}>Ordering from</Text>
              <Text style={styles.restName}>{restaurant.name}</Text>
            </View>
            <Pressable style={styles.clearBtn} onPress={clearCart}>
              <Text style={styles.clearText}>Clear Cart</Text>
            </Pressable>
          </View>

          <FlatList
            data={items}
            keyExtractor={(entry) => String(entry.menuItem.id)}
            renderItem={({ item }) => {
              const subtotal = Number(item.menuItem.price) * item.quantity;
              return (
                <View style={styles.card}>
                  <View style={styles.row}>
                    <Text style={styles.title}>{item.menuItem.name}</Text>
                    <Text style={styles.subtotal}>Rs. {subtotal.toFixed(2)}</Text>
                  </View>
                  <Text style={styles.meta}>
                    Rs. {Number(item.menuItem.price).toFixed(2)} each
                  </Text>
                  <View style={styles.qtyRow}>
                    <Pressable
                      style={styles.qtyBtn}
                      onPress={() => updateQuantity(item.menuItem.id, -1)}
                    >
                      <Text style={styles.qtyBtnText}>-</Text>
                    </Pressable>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <Pressable
                      style={styles.qtyBtn}
                      onPress={() => updateQuantity(item.menuItem.id, 1)}
                    >
                      <Text style={styles.qtyBtnText}>+</Text>
                    </Pressable>
                    <Pressable
                      style={styles.removeBtn}
                      onPress={() => updateQuantity(item.menuItem.id, -item.quantity)}
                    >
                      <Text style={styles.removeText}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }}
          />

          <View style={styles.footer}>
            <View style={styles.row}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>Rs. {totalAmount.toFixed(2)}</Text>
            </View>
            <Pressable style={styles.placeBtn} onPress={placeOrder} disabled={loading}>
              <Text style={styles.placeBtnText}>Place Order</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  empty: { color: "#94A3B8", fontSize: 15, textAlign: "center", marginTop: 40 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  restLabel: { color: "#94A3B8", fontSize: 12 },
  restName: { color: "#F8FAFC", fontSize: 18, fontWeight: "700" },
  clearBtn: { padding: 8, borderRadius: 8, borderWidth: 1, borderColor: "#EF4444" },
  clearText: { color: "#FCA5A5", fontSize: 12, fontWeight: "600" },
  card: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    gap: 6,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: "#F8FAFC", fontSize: 16, fontWeight: "700" },
  subtotal: { color: "#38BDF8", fontWeight: "700" },
  meta: { color: "#94A3B8", fontSize: 13 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnText: { color: "#F8FAFC", fontSize: 18, fontWeight: "700" },
  qtyText: { color: "#F8FAFC", fontSize: 15, fontWeight: "700" },
  removeBtn: { marginLeft: "auto", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: "#EF4444" },
  removeText: { color: "#FCA5A5", fontSize: 12, fontWeight: "600" },
  footer: {
    borderTopWidth: 1,
    borderTopColor: "#334155",
    paddingTop: 14,
    gap: 12,
  },
  totalLabel: { color: "#CBD5E1", fontSize: 16, fontWeight: "600" },
  totalValue: { color: "#10B981", fontSize: 20, fontWeight: "700" },
  placeBtn: { backgroundColor: "#38BDF8", paddingVertical: 14, borderRadius: 10, alignItems: "center" },
  placeBtnText: { color: "#0B1120", fontSize: 16, fontWeight: "700" },
});
