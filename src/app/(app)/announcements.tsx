import { PollingList } from "@/components/PollingList";
import { StyleSheet, Text, View } from "react-native";

type Announcement = {
  id: number;
  title?: string;
  body?: string;
  is_pinned?: boolean;
  created_at?: string;
  author?: { name?: string };
};

const formatDate = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

export default function Announcements() {
  return (
    <PollingList<Announcement>
      path="/announcements"
      empty="There are no announcements at the moment. Check back later for community updates."
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.eyebrow}>YOUR COMMUNITY</Text>
          <Text style={styles.title}>Announcements</Text>
          <Text style={styles.subtitle}>
            Updates and notices from your management team.
          </Text>
          <Text style={styles.listLabel}>LATEST UPDATES</Text>
        </View>
      }
      renderItem={(announcement) => (
        <View key={announcement.id} style={styles.card}>
          {announcement.is_pinned && (
            <View style={styles.pinned}>
              <Text style={styles.pinMark}>•</Text>
              <Text style={styles.pinnedText}>PINNED</Text>
            </View>
          )}
          <Text style={styles.cardTitle}>
            {announcement.title || "Community update"}
          </Text>
          <Text style={styles.body}>{announcement.body || ""}</Text>
          <View style={styles.footer}>
            <Text style={styles.author}>
              {announcement.author?.name || "Management"}
            </Text>
            {!!announcement.created_at && (
              <Text style={styles.date}>
                {formatDate(announcement.created_at)}
              </Text>
            )}
          </View>
        </View>
      )}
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
    padding: 16,
    marginBottom: 11,
  },
  pinned: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    backgroundColor: "#f0f2ff",
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginBottom: 11,
  },
  pinMark: {
    color: "#4f46e5",
    fontSize: 12,
    lineHeight: 12,
    fontWeight: "700",
  },
  pinnedText: {
    color: "#4f46e5",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  cardTitle: {
    color: "#1e293b",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  body: { color: "#627086", fontSize: 13, lineHeight: 20, marginTop: 7 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#edf0f4",
    marginTop: 14,
    paddingTop: 11,
  },
  author: { color: "#64748b", fontSize: 11, fontWeight: "500" },
  date: { color: "#96a0af", fontSize: 11 },
});
