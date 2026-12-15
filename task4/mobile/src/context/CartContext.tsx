import React, { createContext, useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import { useAuth } from "./AuthContext";
import { CartItem, MenuItem, Restaurant } from "../types";

interface CartContextValue {
  restaurant: Restaurant | null;
  items: CartItem[];
  totalAmount: number;
  totalCount: number;
  addItem: (restaurant: Restaurant, menuItem: MenuItem) => void;
  updateQuantity: (menuItemId: number, delta: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems([]);
    setRestaurant(null);
  }, [user?.id]);

  function insertOrIncrement(targetRestaurant: Restaurant, menuItem: MenuItem) {
    setRestaurant(targetRestaurant);
    setItems((prev) => {
      const existing = prev.find((entry) => entry.menuItem.id === menuItem.id);
      if (existing) {
        return prev.map((entry) =>
          entry.menuItem.id === menuItem.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [...prev, { menuItem, quantity: 1 }];
    });
  }

  function addItem(targetRestaurant: Restaurant, menuItem: MenuItem) {
    if (!menuItem.is_available) {
      Alert.alert("Out of Stock", `${menuItem.name} is currently unavailable.`);
      return;
    }

    if (restaurant && restaurant.id !== targetRestaurant.id && items.length > 0) {
      Alert.alert(
        "Replace Cart?",
        `Your cart currently has items from ${restaurant.name}. Clear it and add ${menuItem.name} from ${targetRestaurant.name}?`,
        [
          { text: "Keep Current", style: "cancel" },
          {
            text: "Clear & Add",
            style: "destructive",
            onPress: () => {
              setRestaurant(targetRestaurant);
              setItems([{ menuItem, quantity: 1 }]);
            },
          },
        ]
      );
      return;
    }

    insertOrIncrement(targetRestaurant, menuItem);
  }

  function updateQuantity(menuItemId: number, delta: number) {
    setItems((prev) => {
      const next = prev
        .map((entry) =>
          entry.menuItem.id === menuItemId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0);
      if (next.length === 0) setRestaurant(null);
      return next;
    });
  }

  function clearCart() {
    setItems([]);
    setRestaurant(null);
  }

  const totalAmount = items.reduce(
    (sum, entry) => sum + Number(entry.menuItem.price) * entry.quantity,
    0
  );
  const totalCount = items.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        restaurant,
        items,
        totalAmount: Number(totalAmount.toFixed(2)),
        totalCount,
        addItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
