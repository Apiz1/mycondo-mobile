import { useAuth } from "@/auth/AuthProvider";
import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const SHORTCUTS = [
  {
    href: "/invoices" as const,
    title: "Invoices",
    detail: "View fees and payments",
    mark: "$",
  },
  {
    href: "/bookings" as const,
    title: "Bookings",
    detail: "Check your facility bookings",
    mark: "B",
  },
  {
    href: "/complaints" as const,
    title: "Complaints",
    detail: "Follow up on a request",
    mark: "C",
  },
];

export default function Home() {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.welcome}>
        <Text style={styles.eyebrow}>MYCONDO</Text>
        <Text style={styles.greeting}>Good to see you,</Text>
        <Text style={styles.name}>{firstName}</Text>
        <Text style={styles.role}>
          {user?.role
            ? `${user.role.charAt(0).toUpperCase()}${user.role.slice(1)} account`
            : "Your home, at a glance"}
        </Text>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Your home</Text>
        <Text style={styles.sectionHint}>Quick access</Text>
      </View>

      <View style={styles.cards}>
        {SHORTCUTS.map((item) => (
          <Link key={item.href} href={item.href} asChild>
            <Pressable
              style={({ pressed }) => [
                styles.linkReset,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.mark}>
                    <Text style={styles.markText}>{item.mark}</Text>
                  </View>
                  <Text style={styles.arrow}>↗</Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDetail}>{item.detail}</Text>
              </View>
            </Pressable>
          </Link>
        ))}
      </View>

      <View style={styles.note}>
        <Text style={styles.noteTitle}>Need a hand?</Text>
        <Text style={styles.noteText}>
          Send a complaint to let the management team know about an issue.
        </Text>
        <Link href="/complaints" style={styles.noteLink}>
          Go to complaints <Text>→</Text>
        </Link>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f4f6fa" },
  content: { padding: 20, paddingBottom: 32 },
  welcome: {
    backgroundColor: "#eef2ff",
    borderRadius: 20,
    padding: 22,
    marginBottom: 28,
  },
  eyebrow: {
    color: "#5b5bd6",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
    marginBottom: 22,
  },
  greeting: { color: "#475569", fontSize: 17 },
  name: {
    color: "#172033",
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginTop: 2,
  },
  role: {
    color: "#64748b",
    fontSize: 13,
    marginTop: 10,
    textTransform: "capitalize",
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: { color: "#172033", fontSize: 19, fontWeight: "700" },
  sectionHint: { color: "#8490a1", fontSize: 12 },
  cards: { gap: 11 },
  linkReset: { borderRadius: 15 },
  pressed: { opacity: 0.78 },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 15,
    padding: 16,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  mark: {
    height: 36,
    width: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#f0f2ff",
  },
  markText: { color: "#4f46e5", fontSize: 16, fontWeight: "700" },
  arrow: { color: "#94a3b8", fontSize: 18 },
  cardTitle: { color: "#1e293b", fontSize: 16, fontWeight: "600" },
  cardDetail: { color: "#7a8798", fontSize: 13, marginTop: 4 },
  note: {
    backgroundColor: "#fff",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 17,
    marginTop: 22,
  },
  noteTitle: { color: "#1e293b", fontSize: 15, fontWeight: "700" },
  noteText: { color: "#64748b", fontSize: 13, lineHeight: 19, marginTop: 5 },
  noteLink: {
    color: "#4f46e5",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 12,
  },
});
