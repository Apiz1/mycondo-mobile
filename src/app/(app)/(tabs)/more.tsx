import { useAuth } from "@/auth/AuthProvider";
import { Link } from "expo-router";
import {
    Alert,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

const MENU_ITEMS = [
  {
    href: "/notifications" as const,
    title: "Notifications",
    detail: "Updates about your home",
  },
  {
    href: "/visitors" as const,
    title: "Visitor passes",
    detail: "Manage upcoming visitors",
  },
  {
    href: "/announcements" as const,
    title: "Announcements",
    detail: "News from your community",
  },
];

export default function More() {
  const { logout } = useAuth();

  function confirmLogout() {
    Alert.alert("Log out?", "Are you sure you want to log out of MyCondo?", [
      { text: "Stay signed in", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => void logout() },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>MYCONDO</Text>
          <Text style={styles.title}>More</Text>
          <Text style={styles.subtitle}>Account and community links</Text>
        </View>

        <Text style={styles.sectionLabel}>YOUR COMMUNITY</Text>
        <View style={styles.menu}>
          {MENU_ITEMS.map((item, index) => (
            <Link key={item.href} href={item.href} asChild>
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.menuItem,
                  index < MENU_ITEMS.length - 1 && styles.menuItemBorder,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.menuText}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemDetail}>{item.detail}</Text>
                </View>
                <Text style={styles.chevron} accessibilityElementsHidden>
                  ›
                </Text>
              </Pressable>
            </Link>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={confirmLogout}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
        <Text style={styles.footer}>MyCondo resident app</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f4f6fa" },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 28,
  },
  header: { marginBottom: 32 },
  eyebrow: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  title: {
    color: "#172033",
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  subtitle: { color: "#64748b", fontSize: 15, marginTop: 6 },
  sectionLabel: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: 10,
    marginLeft: 2,
  },
  menu: {
    backgroundColor: "#fff",
    borderColor: "#e2e8f0",
    borderWidth: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  menuItem: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 17,
    paddingVertical: 14,
  },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: "#edf0f4" },
  menuText: { flex: 1, gap: 4 },
  itemTitle: { color: "#1e293b", fontSize: 16, fontWeight: "600" },
  itemDetail: { color: "#778397", fontSize: 13 },
  chevron: {
    color: "#94a3b8",
    fontSize: 26,
    lineHeight: 28,
    marginLeft: 12,
    marginTop: -2,
  },
  logoutButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    marginTop: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fff",
  },
  logoutText: { color: "#b42318", fontSize: 15, fontWeight: "600" },
  pressed: { opacity: 0.72 },
  footer: {
    color: "#9aa5b4",
    fontSize: 12,
    textAlign: "center",
    marginTop: "auto",
    paddingTop: 32,
  },
});
