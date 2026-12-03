import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#f4f6fa" },
        animation: "slide_from_right",
        gestureEnabled: true,
      }}
    />
  );
}
