import { PollingList } from "@/components/PollingList";
import { StyleSheet, Text, View } from "react-native";

type Booking = {
  id: number;
  status?: string;
  start_at?: string;
  end_at?: string;
  purpose?: string | null;
  facility?: { name?: string } | null;
};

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
          <Text style={styles.listLabel}>YOUR BOOKINGS</Text>
        </View>
      }
      renderItem={(booking) => {
        const status = statusStyle(booking.status);
        return (
          <View key={booking.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.facility} numberOfLines={1}>
                {booking.facility?.name || "Facility booking"}
              </Text>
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
              <View style={styles.purposeBox}>
                <Text style={styles.purposeLabel}>PURPOSE</Text>
                <Text style={styles.purpose} numberOfLines={2}>
                  {booking.purpose}
                </Text>
              </View>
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
  facility: { flex: 1, color: "#1e293b", fontSize: 16, fontWeight: "600" },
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
  purposeBox: {
    borderTopWidth: 1,
    borderTopColor: "#edf0f4",
    marginTop: 14,
    paddingTop: 11,
  },
  purposeLabel: {
    color: "#8a95a5",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  purpose: { color: "#667388", fontSize: 12, lineHeight: 18, marginTop: 4 },
});
