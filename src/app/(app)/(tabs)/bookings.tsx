import { PollingList } from "@/components/PollingList";
import { ApiError, api } from "@/lib/api";
import type { Booking } from "@/lib/types";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

const formatDateTime = (value?: string) => {
  if (!value) return "Time not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-MY", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatTime = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString("en-MY", { hour: "numeric", minute: "2-digit" });
};

const statusStyle = (status?: string) => {
  switch (status) {
    case "approved":
      return { background: "#eaf7ef", color: "#267348", label: "Approved" };
    case "rejected":
      return { background: "#fff0ef", color: "#b42318", label: "Declined" };
    case "cancelled":
      return { background: "#eef1f5", color: "#596579", label: "Cancelled" };
    default:
      return { background: "#fff5df", color: "#946200", label: "Pending" };
  }
};

export default function Bookings() {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function confirmCancel(booking: Booking, refresh: () => Promise<void>) {
    Alert.alert(
      "Cancel booking?",
      `Cancel your booking for ${booking.facility?.name ?? "this facility"}?`,
      [
        { text: "Keep booking", style: "cancel" },
        {
          text: "Cancel booking",
          style: "destructive",
          onPress: () => void cancel(booking, refresh),
        },
      ],
    );
  }

  async function cancel(booking: Booking, refresh: () => Promise<void>) {
    setBusyId(booking.id);
    setError(null);
    try {
      await api(`/bookings/${booking.id}/cancel`, { method: "POST" });
      await refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not cancel this booking.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PollingList<Booking>
      path="/bookings"
      empty="No bookings yet. Your facility reservations will appear here."
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.eyebrow}>FACILITIES</Text>
          <Text style={styles.title}>Bookings</Text>
          <Text style={styles.subtitle}>
            Your upcoming reservations and booking history.
          </Text>
          <Pressable
            onPress={() => router.push("/bookings/new")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.newButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.newButtonPlus}>＋</Text>
            <Text style={styles.newButtonText}>New booking</Text>
          </Pressable>
          {!!error && (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
          )}
          <Text style={styles.listLabel}>YOUR BOOKINGS</Text>
        </View>
      }
      renderItem={(booking, refresh) => {
        const status = statusStyle(booking.status);
        const canCancel =
          (booking.status === "pending" || booking.status === "approved") &&
          new Date(booking.start_at) > new Date();
        return (
          <View key={booking.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.facilityCopy}>
                <Text style={styles.facility} numberOfLines={1}>
                  {booking.facility?.name || "Facility booking"}
                </Text>
                <Text style={styles.bookingNumber}>Booking #{booking.id}</Text>
              </View>
              <View
                style={[styles.badge, { backgroundColor: status.background }]}
              >
                <Text style={[styles.badgeText, { color: status.color }]}>
                  {status.label}
                </Text>
              </View>
            </View>

            <View style={styles.dateBox}>
              <View style={styles.dateMarker} />
              <View style={styles.dateCopy}>
                <Text style={styles.date}>
                  {formatDateTime(booking.start_at)}
                </Text>
                {!!booking.end_at && (
                  <Text style={styles.timeRange}>
                    Until {formatTime(booking.end_at)}
                  </Text>
                )}
              </View>
            </View>

            {!!booking.purpose && (
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>PURPOSE</Text>
                <Text style={styles.infoText} numberOfLines={2}>
                  {booking.purpose}
                </Text>
              </View>
            )}
            {booking.status === "rejected" && !!booking.review_note && (
              <View style={styles.reviewBox}>
                <Text style={styles.infoLabel}>REASON</Text>
                <Text style={styles.infoText}>{booking.review_note}</Text>
              </View>
            )}
            {canCancel && (
              <Pressable
                onPress={() => confirmCancel(booking, refresh)}
                disabled={busyId === booking.id}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.pressed,
                  busyId === booking.id && styles.disabled,
                ]}
              >
                {busyId === booking.id ? (
                  <ActivityIndicator size="small" color="#b42318" />
                ) : (
                  <Text style={styles.cancelText}>Cancel booking</Text>
                )}
              </Pressable>
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 18, paddingBottom: 17 },
  eyebrow: {
    color: "#737f93",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  title: {
    color: "#172033",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: { color: "#69768a", fontSize: 14, lineHeight: 20, marginTop: 9 },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    minHeight: 42,
    gap: 5,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#4f46e5",
    marginTop: 17,
  },
  newButtonPlus: { color: "#fff", fontSize: 17, lineHeight: 20 },
  newButtonText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  errorText: {
    color: "#b42318",
    backgroundColor: "#fff0ef",
    borderRadius: 9,
    padding: 10,
    fontSize: 12,
    marginTop: 12,
  },
  listLabel: {
    color: "#778397",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 25,
    marginBottom: 10,
  },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  facilityCopy: { flex: 1 },
  facility: { color: "#1e293b", fontSize: 16, fontWeight: "600" },
  bookingNumber: { color: "#97a1b0", fontSize: 10, marginTop: 3 },
  badge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 10, fontWeight: "700" },
  dateBox: { flexDirection: "row", alignItems: "flex-start", marginTop: 15 },
  dateMarker: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4f46e5",
    marginTop: 5,
    marginRight: 10,
  },
  dateCopy: { flex: 1 },
  date: { color: "#344054", fontSize: 13, lineHeight: 19, fontWeight: "500" },
  timeRange: { color: "#7a8798", fontSize: 12, marginTop: 3 },
  infoBox: {
    borderTopWidth: 1,
    borderTopColor: "#edf0f4",
    marginTop: 14,
    paddingTop: 11,
  },
  reviewBox: {
    borderTopWidth: 1,
    borderTopColor: "#f4dfdd",
    marginTop: 12,
    paddingTop: 11,
  },
  infoLabel: {
    color: "#8a95a5",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  infoText: { color: "#667388", fontSize: 12, lineHeight: 18, marginTop: 4 },
  cancelButton: {
    alignSelf: "flex-start",
    minHeight: 35,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#f1d8d6",
    backgroundColor: "#fff8f7",
    marginTop: 13,
  },
  cancelText: { color: "#b42318", fontSize: 12, fontWeight: "600" },
  pressed: { opacity: 0.76 },
  disabled: { opacity: 0.6 },
});
