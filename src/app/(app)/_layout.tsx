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
    >
      <Stack.Screen
        name="complaints/new"
        options={{ title: "New complaint" }}
      />
      <Stack.Screen name="complaints/[id]" options={{ title: "Complaint" }} />
      <Stack.Screen name="bookings/new" options={{ title: "New booking" }} />
    </Stack>
  );
}
