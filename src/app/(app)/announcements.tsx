// announcements.tsx
import { PollingList } from "@/components/PollingList";
export default function Announcements() {
  return <PollingList path="/announcements" empty="No announcements." />;
}
