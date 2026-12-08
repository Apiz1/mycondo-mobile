export type Invoice = {
  id: number;
  period: string;
  amount: string;
  due_date: string;
  status: string;
  unit?: { id: number };
};

export type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
};

export type ComplaintComment = {
  id: number;
  body: string;
  author?: { id: number; name: string; role: string };
  created_at: string;
};

export type Complaint = {
  id: number;
  category: string;
  title: string;
  description: string;
  status: string;
  has_photo: boolean;
  comments?: ComplaintComment[];
  resolved_at: string | null;
  created_at: string;
};

export type NotificationType =
  | "announcement.posted"
  | "booking.approved"
  | "booking.rejected"
  | "booking.cancelled"
  | "complaint.status_changed"
  | "invoice.overdue"
  | "payment.approved"
  | "payment.rejected";

// Named AppNotification because TypeScript already has a built-in
// type called Notification (from the browser), and ours must not clash with it.
export type AppNotification = {
  id: string;
  type: NotificationType | null;
  title: string | null;
  message: string | null;
  data: {
    announcement_id?: number;
    booking_id?: number;
    complaint_id?: number;
    invoice_id?: number;
    payment_id?: number;
    status?: string;
  };
  read_at: string | null;
  created_at: string;
};

export type Visitor = {
  id: number;
  name: string;
  vehicle_plate: string | null;
  visit_date: string; // "YYYY-MM-DD"
  status: string;
  expired: boolean;
  code?: string; // only residents receive this
  unit?: { id: number; label: string };
  checked_in_at: string | null;
  checked_out_at: string | null;
};

export type Facility = {
  id: number;
  name: string;
  open_time: string; // "HH:MM"
  close_time: string; // "HH:MM"
  max_duration_minutes: number;
  needs_approval: boolean;
  is_active: boolean;
};

export type FacilityAvailability = {
  facility_id: number;
  date: string; // "YYYY-MM-DD"
  open_time: string;
  close_time: string;
  booked: { start_at: string; end_at: string; status: string }[]; // times are "HH:MM"
};

export type Booking = {
  id: number;
  facility?: Facility;
  start_at: string; // full ISO timestamp
  end_at: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  purpose: string | null;
  review_note: string | null;
};
