import { useUnreadCount } from "@/hooks/useUnreadCount";
import { Tabs } from "expo-router";
import { Text } from "react-native";

const TAB_ICONS: Record<string, string> = {
  index: "⌂",
  invoices: "▤",
  bookings: "▦",
  complaints: "◷",
  more: "•••",
};

export default function TabsLayout() {
  const { count: unreadCount } = useUnreadCount();
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: "#ffffff" },
        headerShadowVisible: false,
        headerTitleStyle: { color: "#172033", fontSize: 17, fontWeight: "700" },
        tabBarActiveTintColor: "#4f46e5",
        tabBarInactiveTintColor: "#7b8798",
        tabBarStyle: {
          height: 66,
          paddingTop: 7,
          paddingBottom: 8,
          backgroundColor: "#ffffff",
          borderTopColor: "#e7eaf0",
          borderTopWidth: 1,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginTop: 2 },
        tabBarIcon: ({ color, focused }) => (
          <Text
            accessible={false}
            style={{
              color,
              fontSize: route.name === "more" ? 18 : 21,
              fontWeight: focused ? "700" : "500",
              lineHeight: 23,
            }}
          >
            {TAB_ICONS[route.name] ?? "·"}
          </Text>
        ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="invoices" options={{ title: "Invoices" }} />
      <Tabs.Screen name="bookings" options={{ title: "Bookings" }} />
      <Tabs.Screen name="complaints" options={{ title: "Complaints" }} />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
        }}
      />
    </Tabs>
  );
}
