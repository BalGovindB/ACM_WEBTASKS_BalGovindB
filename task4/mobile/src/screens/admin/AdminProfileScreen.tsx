import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { apiFetch } from "../../api/client";
import { FeedbackBanner } from "../../components/FeedbackBanner";
import { useAuth } from "../../context/AuthContext";
import { Restaurant } from "../../types";

export function AdminProfileScreen() {
  const { token } = useAuth();
  const [hasProfile, setHasProfile] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        const data = await apiFetch<{ restaurant: Restaurant | null }>(
          "/restaurants/mine/profile",
          { token }
        );
        if (data.restaurant) {
          setHasProfile(true);
          setName(data.restaurant.name);
          setDescription(data.restaurant.description);
          setLocation(data.restaurant.location);
          setContactPhone(data.restaurant.contact_phone);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load profile");
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  async function saveProfile() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await apiFetch("/restaurants/mine/profile", {
        method: hasProfile ? "PUT" : "POST",
        token,
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          location: location.trim(),
          contactPhone: contactPhone.trim(),
        }),
      });
      setHasProfile(true);
      setSuccess("Restaurant profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>
        {hasProfile ? "Edit Restaurant Profile" : "Register Restaurant Profile"}
      </Text>
      <FeedbackBanner loading={loading} error={error} success={success} />

      <Text style={styles.label}>Restaurant Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g., Amrita Spice Kitchen"
        placeholderTextColor="#64748B"
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={styles.input}
        value={description}
        onChangeText={setDescription}
        placeholder="Cuisine and specialties"
        placeholderTextColor="#64748B"
      />

      <Text style={styles.label}>Location</Text>
      <TextInput
        style={styles.input}
        value={location}
        onChangeText={setLocation}
        placeholder="Campus block or address"
        placeholderTextColor="#64748B"
      />

      <Text style={styles.label}>Contact Phone</Text>
      <TextInput
        style={styles.input}
        value={contactPhone}
        onChangeText={setContactPhone}
        keyboardType="phone-pad"
        placeholder="+91 9876543210"
        placeholderTextColor="#64748B"
      />

      <Pressable style={styles.primaryBtn} onPress={saveProfile} disabled={loading}>
        <Text style={styles.primaryBtnText}>
          {hasProfile ? "Save Changes" : "Create Restaurant"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  heading: { color: "#F8FAFC", fontSize: 20, fontWeight: "700", marginBottom: 14 },
  label: { color: "#CBD5E1", fontSize: 13, marginBottom: 6 },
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
  },
  primaryBtnText: { color: "#0B1120", fontWeight: "700", fontSize: 16 },
});
