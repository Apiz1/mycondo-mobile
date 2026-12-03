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
