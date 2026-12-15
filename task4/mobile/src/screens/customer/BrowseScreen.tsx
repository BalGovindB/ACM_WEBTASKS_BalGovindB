import React, { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { apiFetch } from "../../api/client";
import { FeedbackBanner } from "../../components/FeedbackBanner";
import { useCart } from "../../context/CartContext";
import { MenuItem, Restaurant } from "../../types";

export function BrowseScreen() {
  const { addItem } = useCart();
  const [search, setSearch] = useState("");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadRestaurants(queryText = "") {
    setLoading(true);
    setError(null);
    try {
      const qs = queryText.trim() ? `?search=${encodeURIComponent(queryText.trim())}` : "";
      const data = await apiFetch<{ restaurants: Restaurant[] }>(`/restaurants${qs}`);
      setRestaurants(data.restaurants);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load restaurants");
    } finally {
      setLoading(false);
    }
  }

  async function openRestaurant(rest: Restaurant, itemFilter = "") {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const qs = itemFilter.trim() ? `?search=${encodeURIComponent(itemFilter.trim())}` : "";
      const data = await apiFetch<{ restaurant: Restaurant; menuItems: MenuItem[] }>(
        `/restaurants/${rest.id}${qs}`
      );
      setSelectedRestaurant(data.restaurant);
      setMenuItems(data.menuItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load menu");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRestaurants();
  }, []);

  if (selectedRestaurant) {
    return (
      <View style={styles.container}>
        <Pressable
          style={styles.backBtn}
          onPress={() => {
            setSelectedRestaurant(null);
            setMenuSearch("");
            setSuccess(null);
          }}
        >
          <Text style={styles.backText}>← Back to Restaurants</Text>
        </Pressable>

        <Text style={styles.heading}>{selectedRestaurant.name}</Text>
        <Text style={styles.meta}>
          {selectedRestaurant.location} · {selectedRestaurant.contact_phone}
        </Text>
        <Text style={styles.desc}>{selectedRestaurant.description}</Text>

        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            value={menuSearch}
            onChangeText={setMenuSearch}
            placeholder="Search menu items..."
            placeholderTextColor="#64748B"
          />
          <Pressable
            style={styles.searchBtn}
            onPress={() => openRestaurant(selectedRestaurant, menuSearch)}
          >
            <Text style={styles.searchBtnText}>Filter</Text>
          </Pressable>
        </View>

        <FeedbackBanner loading={loading} error={error} success={success} />

        <FlatList
          data={menuItems}
          keyExtractor={(item) => String(item.id)}
          ListEmptyComponent={<Text style={styles.meta}>No menu items found.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardRow}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.price}>Rs. {Number(item.price).toFixed(2)}</Text>
              </View>
              {item.category_name ? (
                <Text style={styles.badge}>{item.category_name}</Text>
              ) : null}
              <Text style={styles.desc}>{item.description || "Freshly prepared"}</Text>
              <View style={styles.cardRow}>
                <Text style={[styles.stock, !item.is_available && styles.outOfStock]}>
                  {item.is_available ? "In Stock" : "Out of Stock"}
                </Text>
                <Pressable
                  style={[styles.addBtn, !item.is_available && styles.disabledBtn]}
                  disabled={!item.is_available}
                  onPress={() => {
                    addItem(selectedRestaurant, item);
                    setSuccess(`Added ${item.name} to cart.`);
                  }}
                >
                  <Text style={styles.addBtnText}>Add to Cart</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search restaurants or food..."
          placeholderTextColor="#64748B"
        />
        <Pressable style={styles.searchBtn} onPress={() => loadRestaurants(search)}>
          <Text style={styles.searchBtnText}>Search</Text>
        </Pressable>
      </View>

      <FeedbackBanner loading={loading} error={error} />

      <FlatList
        data={restaurants}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={<Text style={styles.meta}>No restaurants available yet.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => openRestaurant(item)}>
            <View style={styles.cardRow}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.badge}>{item.menu_count ?? 0} items</Text>
            </View>
            <Text style={styles.meta}>{item.location}</Text>
            <Text style={styles.desc}>{item.description}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  searchRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  searchInput: {
    flex: 1,
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: "#F8FAFC",
  },
  searchBtn: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRadius: 8,
  },
  searchBtnText: { color: "#F8FAFC", fontWeight: "600" },
  backBtn: { marginBottom: 8 },
  backText: { color: "#38BDF8", fontWeight: "600" },
  heading: { color: "#F8FAFC", fontSize: 22, fontWeight: "700", marginBottom: 4 },
  card: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    gap: 6,
  },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { color: "#F8FAFC", fontSize: 16, fontWeight: "700", flex: 1 },
  price: { color: "#38BDF8", fontWeight: "700", fontSize: 15 },
  badge: { color: "#38BDF8", fontSize: 12, fontWeight: "600" },
  meta: { color: "#94A3B8", fontSize: 13 },
  desc: { color: "#CBD5E1", fontSize: 14, marginBottom: 4 },
  stock: { color: "#10B981", fontSize: 13, fontWeight: "600" },
  outOfStock: { color: "#EF4444" },
  addBtn: { backgroundColor: "#38BDF8", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  disabledBtn: { opacity: 0.4 },
  addBtnText: { color: "#0B1120", fontWeight: "700", fontSize: 13 },
});
