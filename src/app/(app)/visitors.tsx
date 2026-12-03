// visitors.tsx
import { PollingList } from "@/components/PollingList";
export default function Visitors() {
  // TODO: register-visitor form, show pass code, cancel button
  return <PollingList path="/visitors" empty="No visitor passes." />;
}
