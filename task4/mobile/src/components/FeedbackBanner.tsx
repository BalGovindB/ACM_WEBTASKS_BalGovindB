import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

interface FeedbackBannerProps {
  loading?: boolean;
  error?: string | null;
  success?: string | null;
}

export function FeedbackBanner({ loading, error, success }: FeedbackBannerProps) {
  return (
    <View style={styles.wrap}>
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color="#38BDF8" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : null}
      {error ? (
        <View style={[styles.box, styles.errorBox]}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
      {success ? (
        <View style={[styles.box, styles.successBox]}>
          <Text style={styles.successText}>{success}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, marginBottom: 10 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  loadingText: { color: "#94A3B8", fontSize: 13 },
  box: { padding: 10, borderRadius: 8, borderWidth: 1 },
  errorBox: { backgroundColor: "#2A1215", borderColor: "#EF4444" },
  errorText: { color: "#FCA5A5", fontSize: 13 },
  successBox: { backgroundColor: "#0F2922", borderColor: "#10B981" },
  successText: { color: "#6EE7B7", fontSize: 13 },
});
