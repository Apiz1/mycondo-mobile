// notifications.tsx
import { PollingList } from "@/components/PollingList";
export default function Notifications() {
  // TODO: unread styling, tap to PATCH /notifications/{id}/read, "mark all read" button
  return <PollingList path="/notifications" empty="No notifications." />;
}
