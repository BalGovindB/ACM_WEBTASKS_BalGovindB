import React from "react";
import { ActivityIndicator, SafeAreaView, StatusBar, StyleSheet, View } from "react-native";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { CartProvider } from "./src/context/CartContext";
import { AuthScreen } from "./src/screens/AuthScreen";
import { AdminTabs } from "./src/screens/admin/AdminTabs";
import { CustomerTabs } from "./src/screens/customer/CustomerTabs";

function RootNavigator() {
  const { user, bootstrapping } = useAuth();

  if (bootstrapping) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  if (!user) return <AuthScreen />;
  if (user.role === "restaurant_admin") return <AdminTabs />;
  return <CustomerTabs />;
}

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0B1120" />
      <AuthProvider>
        <CartProvider>
          <RootNavigator />
        </CartProvider>
      </AuthProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0B1120" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});
