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
