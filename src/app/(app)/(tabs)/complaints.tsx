import { PollingList } from "@/components/PollingList";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Complaint = {
  id: number;
  title?: string;
  category?: string;
  status?: string;
  description?: string;
  created_at?: string;
};

const statusColor = (status?: string) => {
  switch (status) {
    case "resolved":
      return { background: "#eaf7ef", text: "#267348" };
    case "closed":
      return { background: "#eef1f5", text: "#596579" };
    case "in_progress":
      return { background: "#fff5df", text: "#946200" };
    default:
      return { background: "#eef2ff", text: "#4f46e5" };
  }
};

const label = (value?: string) =>
  value
    ?.replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Open";

export default function Complaints() {
  const router = useRouter();

  return (
    <PollingList<Complaint>
      path="/complaints"
      empty="No complaints have been filed."
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}>
              <Text style={styles.eyebrow}>YOUR COMMUNITY</Text>
              <Text style={styles.title}>Complaints</Text>
            </View>
            <Pressable
              onPress={() => router.push("/complaints/new")}
              style={({ pressed }) => [
                styles.newButton,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <Text style={styles.plus}>＋</Text>
              <Text style={styles.newButtonText}>New</Text>
            </Pressable>
          </View>
          <Text style={styles.subtitle}>
            Report an issue or check on a request you’ve already sent.
          </Text>
          <Text style={styles.listLabel}>RECENT REQUESTS</Text>
        </View>
      }
      renderItem={(complaint) => {
        const tone = statusColor(complaint.status);
        return (
          <Pressable
            key={complaint.id}
            onPress={() =>
              router.push({
                pathname: "/complaints/[id]",
                params: { id: String(complaint.id) },
              })
            }
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <View style={styles.cardTop}>
              <Text style={styles.category}>{label(complaint.category)}</Text>
              <View
                style={[styles.badge, { backgroundColor: tone.background }]}
              >
                <Text style={[styles.badgeText, { color: tone.text }]}>
                  {label(complaint.status)}
                </Text>
              </View>
            </View>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {complaint.title || "Untitled complaint"}
            </Text>
            {!!complaint.description && (
              <Text style={styles.description} numberOfLines={2}>
                {complaint.description}
              </Text>
            )}
            <View style={styles.cardBottom}>
              <Text style={styles.date}>
                {complaint.created_at
                  ? new Date(complaint.created_at).toLocaleDateString("en-MY", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "View request"}
              </Text>
              <Text style={styles.arrow}>›</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 18, paddingBottom: 17 },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headingCopy: { gap: 5 },
  eyebrow: {
    color: "#737f93",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  title: {
    color: "#172033",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: { color: "#69768a", fontSize: 14, lineHeight: 20, marginTop: 12 },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#4f46e5",
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 11,
  },
  plus: { color: "#fff", fontSize: 17, lineHeight: 18, fontWeight: "500" },
  newButtonText: { color: "#fff", fontSize: 13, fontWeight: "600" },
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
    gap: 8,
  },
  category: {
    color: "#737f93",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  badge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
  cardTitle: {
    color: "#1e293b",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
    marginTop: 10,
  },
  description: { color: "#718096", fontSize: 13, lineHeight: 19, marginTop: 5 },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
  },
  date: { color: "#96a0af", fontSize: 11 },
  arrow: { color: "#8995a6", fontSize: 21, lineHeight: 22 },
  pressed: { opacity: 0.76 },
});
