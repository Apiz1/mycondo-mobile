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
