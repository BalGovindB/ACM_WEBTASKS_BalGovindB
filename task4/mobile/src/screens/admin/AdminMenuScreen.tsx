import React, { useEffect, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { apiFetch } from "../../api/client";
import { FeedbackBanner } from "../../components/FeedbackBanner";
import { useAuth } from "../../context/AuthContext";
import { Category, MenuItem, Restaurant } from "../../types";

export function AdminMenuScreen() {
  const { token } = useAuth();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editingIsAvailable, setEditingIsAvailable] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{
        restaurant: Restaurant | null;
        categories: Category[];
        menuItems: MenuItem[];
      }>("/restaurants/mine/profile", { token });
      setRestaurant(data.restaurant);
      setCategories(data.categories);
      setMenuItems(data.menuItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load menu");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setEditingItemId(null);
    setEditingIsAvailable(true);
    setName("");
    setDescription("");
    setPrice("");
    setSelectedCategoryId(null);
  }

  async function handleAddCategory() {
    if (!newCategory.trim()) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await apiFetch("/restaurants/mine/categories", {
        method: "POST",
        token,
        body: JSON.stringify({ name: newCategory.trim() }),
      });
      setNewCategory("");
      setSuccess("Category added.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add category");
      setLoading(false);
    }
  }

  async function handleSaveItem() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const body = JSON.stringify({
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        categoryId: selectedCategoryId,
        isAvailable: editingItemId ? editingIsAvailable : true,
      });

      if (editingItemId) {
        await apiFetch(`/restaurants/mine/menu/${editingItemId}`, {
          method: "PUT",
          token,
          body,
        });
        setSuccess("Menu item updated.");
      } else {
        await apiFetch("/restaurants/mine/menu", {
          method: "POST",
          token,
          body,
        });
        setSuccess("Menu item added.");
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save menu item");
      setLoading(false);
    }
  }

  async function toggleAvailability(item: MenuItem) {
    setLoading(true);
    setError(null);
    try {
      await apiFetch(`/restaurants/mine/menu/${item.id}/availability`, {
        method: "PUT",
        token,
        body: JSON.stringify({ isAvailable: !item.is_available }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update stock status");
      setLoading(false);
    }
  }

  function confirmDelete(item: MenuItem) {
    Alert.alert("Delete Item", `Delete "${item.name}" from your menu?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setLoading(true);
          try {
            await apiFetch(`/restaurants/mine/menu/${item.id}`, { method: "DELETE", token });
            setSuccess("Menu item deleted.");
            await loadData();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not delete item");
            setLoading(false);
          }
        },
      },
    ]);
  }

  if (!restaurant && !loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.meta}>
          Create your restaurant profile in the Profile tab before adding menu items.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={menuItems}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View style={styles.formSection}>
          <FeedbackBanner loading={loading} error={error} success={success} />

          <Text style={styles.heading}>Add Category</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              value={newCategory}
              onChangeText={setNewCategory}
              placeholder="e.g., Beverages"
              placeholderTextColor="#64748B"
            />
            <Pressable style={styles.secBtn} onPress={handleAddCategory}>
              <Text style={styles.secBtnText}>Add</Text>
            </Pressable>
          </View>

          <Text style={[styles.heading, { marginTop: 14 }]}>
            {editingItemId ? "Edit Menu Item" : "Add Menu Item"}
          </Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Item name"
            placeholderTextColor="#64748B"
          />
          <TextInput
            style={styles.input}
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            placeholder="Price (Rs.)"
            placeholderTextColor="#64748B"
          />
          <TextInput
            style={styles.input}
            value={description}
            onChangeText={setDescription}
            placeholder="Short description"
            placeholderTextColor="#64748B"
          />

          <View style={styles.catRow}>
            {categories.map((cat) => (
              <Pressable
                key={cat.id}
                style={[styles.chip, selectedCategoryId === cat.id && styles.chipActive]}
                onPress={() =>
                  setSelectedCategoryId(selectedCategoryId === cat.id ? null : cat.id)
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedCategoryId === cat.id && styles.chipTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.row}>
            <Pressable style={[styles.primaryBtn, { flex: 1 }]} onPress={handleSaveItem}>
              <Text style={styles.primaryBtnText}>
                {editingItemId ? "Update Item" : "Add Item"}
              </Text>
            </Pressable>
            {editingItemId ? (
              <Pressable style={styles.secBtn} onPress={resetForm}>
                <Text style={styles.secBtnText}>Cancel</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={[styles.heading, { marginTop: 18 }]}>Current Menu</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.between}>
            <Text style={styles.title}>{item.name}</Text>
            <Text style={styles.price}>Rs. {Number(item.price).toFixed(2)}</Text>
          </View>
          <Text style={styles.meta}>
            {item.category_name || "Uncategorized"} · {item.is_available ? "In Stock" : "Out of Stock"}
          </Text>
          <View style={styles.row}>
            <Pressable style={styles.secBtn} onPress={() => toggleAvailability(item)}>
              <Text style={styles.secBtnText}>
                {item.is_available ? "Mark Out of Stock" : "Mark In Stock"}
              </Text>
            </Pressable>
            <Pressable
              style={styles.secBtn}
              onPress={() => {
                setEditingItemId(item.id);
                setEditingIsAvailable(item.is_available);
                setName(item.name);
                setDescription(item.description);
                setPrice(String(item.price));
                setSelectedCategoryId(item.category_id);
              }}
            >
              <Text style={styles.secBtnText}>Edit</Text>
            </Pressable>
            <Pressable style={styles.delBtn} onPress={() => confirmDelete(item)}>
              <Text style={styles.delText}>Delete</Text>
            </Pressable>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  formSection: { marginBottom: 10 },
  heading: { color: "#F8FAFC", fontSize: 17, fontWeight: "700", marginBottom: 8 },
  input: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: "#F8FAFC",
    marginBottom: 10,
  },
  row: { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "#334155",
  },
  chipActive: { backgroundColor: "#38BDF8", borderColor: "#38BDF8" },
  chipText: { color: "#94A3B8", fontSize: 12 },
  chipTextActive: { color: "#0B1120", fontWeight: "700" },
  primaryBtn: { backgroundColor: "#38BDF8", paddingVertical: 11, borderRadius: 8, alignItems: "center" },
  primaryBtnText: { color: "#0B1120", fontWeight: "700" },
  secBtn: {
    backgroundColor: "#1E293B",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
  secBtnText: { color: "#F8FAFC", fontSize: 12, fontWeight: "600" },
  delBtn: {
    borderWidth: 1,
    borderColor: "#EF4444",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
  delText: { color: "#FCA5A5", fontSize: 12, fontWeight: "600" },
  card: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  title: { color: "#F8FAFC", fontWeight: "700", fontSize: 15 },
  price: { color: "#38BDF8", fontWeight: "700" },
  meta: { color: "#94A3B8", fontSize: 13 },
});
