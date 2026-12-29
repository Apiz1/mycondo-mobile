import { useAuth } from "@/auth/AuthProvider";
import { useUnreadCount } from "@/hooks/useUnreadCount";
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
    href: "/profile" as const,
    title: "Profile",
    detail: "Your name, email and password",
    icon: "☺",
  },
  {
    href: "/notifications" as const,
    title: "Notifications",
    detail: "Updates about your home",
    icon: "◉",
  },
  {
    href: "/visitors" as const,
    title: "Visitor passes",
    detail: "Manage upcoming visitors",
    icon: "↗",
  },
  {
    href: "/announcements" as const,
    title: "Announcements",
    detail: "News from your community",
    icon: "≡",
  },
];

export default function More() {
  const { logout } = useAuth();
  const { count: unreadCount } = useUnreadCount();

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
          <View style={styles.brandMark}>
            <Text style={styles.brandLetter}>M</Text>
          </View>
          <View style={styles.headingCopy}>
            <Text style={styles.eyebrow}>MYCONDO</Text>
            <Text style={styles.title}>More</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>COMMUNITY</Text>
        <View style={styles.menu}>
          {MENU_ITEMS.map((item, index) => (
            <Link key={item.href} href={item.href} asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  item.href === "/notifications"
                    ? `Notifications, ${unreadCount} unread`
                    : item.title
                }
                style={({ pressed }) => [
                  styles.menuItem,
                  index < MENU_ITEMS.length - 1 && styles.menuItemBorder,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.iconTile}>
                  <Text style={styles.menuIcon}>{item.icon}</Text>
                </View>
                <View style={styles.menuText}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemDetail}>{item.detail}</Text>
                </View>
                <View style={styles.trailing}>
                  {item.href === "/notifications" && unreadCount > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </Text>
                    </View>
                  )}
                  <Text style={styles.chevron} accessibilityElementsHidden>
                    ›
                  </Text>
                </View>
              </Pressable>
            </Link>
          ))}
        </View>

        <View style={styles.accountSection}>
          <Text style={styles.sectionLabel}>ACCOUNT</Text>
          <Pressable
            accessibilityRole="button"
            onPress={confirmLogout}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.logoutIcon}>
              <Text style={styles.logoutIconText}>↪</Text>
            </View>
            <View style={styles.menuText}>
              <Text style={styles.logoutText}>Log out</Text>
              <Text style={styles.itemDetail}>Sign out of your account</Text>
            </View>
            <Text style={styles.chevron} accessibilityElementsHidden>
              ›
            </Text>
          </Pressable>
        </View>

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
    paddingTop: 20,
    paddingBottom: 26,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingVertical: 8,
    marginBottom: 34,
  },
  brandMark: {
    height: 46,
    width: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "#4f46e5",
  },
  brandLetter: { color: "#fff", fontSize: 19, fontWeight: "700" },
  headingCopy: { gap: 2 },
  eyebrow: {
    color: "#7b8798",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  title: {
    color: "#172033",
    fontSize: 27,
    lineHeight: 32,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  sectionLabel: {
    color: "#778397",
    fontSize: 10,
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
    minHeight: 78,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: "#edf0f4" },
  iconTile: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#f0f2ff",
    marginRight: 13,
  },
  menuIcon: { color: "#4f46e5", fontSize: 19, fontWeight: "600" },
  menuText: { flex: 1, gap: 4 },
  itemTitle: { color: "#1e293b", fontSize: 15, fontWeight: "600" },
  itemDetail: { color: "#8490a1", fontSize: 12 },
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 8,
  },
  badge: {
    minWidth: 21,
    height: 21,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: "#e34850",
  },
  badgeText: { color: "#fff", fontSize: 10, lineHeight: 13, fontWeight: "700" },
  chevron: { color: "#a0aaba", fontSize: 24, lineHeight: 27, marginLeft: 10 },
  accountSection: { marginTop: 28 },
  logoutButton: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#f1d8d6",
    backgroundColor: "#fff",
  },
  logoutIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#fff1f0",
    marginRight: 13,
  },
  logoutIconText: { color: "#b42318", fontSize: 20, fontWeight: "600" },
  logoutText: { color: "#a62b25", fontSize: 15, fontWeight: "600" },
  pressed: { opacity: 0.72 },
  footer: {
    color: "#a0aaba",
    fontSize: 11,
    textAlign: "center",
    marginTop: "auto",
    paddingTop: 32,
  },
});
