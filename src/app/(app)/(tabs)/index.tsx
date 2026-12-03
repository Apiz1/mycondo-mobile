import { useAuth } from "@/auth/AuthProvider";
import { Pressable, Text, View } from "react-native";

export default function Home() {
  const { user, logout } = useAuth();

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 12,
      }}
    >
      <Text style={{ fontSize: 20 }}>Hello, {user?.name}</Text>
      <Text>Role: {user?.role}</Text>
      <Pressable onPress={logout}>
        <Text style={{ color: "#2563eb" }}>Log out</Text>
      </Pressable>
    </View>
  );
}
