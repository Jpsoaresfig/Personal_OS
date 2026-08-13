export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Profile = {
  id: string;
  full_name: string;
  first_name: string;
  avatar_url: string | null;
  university: string | null;
  course: string | null;
  city: string | null;
  timezone: string;
  currency: string;
  created_at: string;
  updated_at: string;
};

export type UserPreferences = {
  id: string;
  user_id: string;
  theme: "system" | "light" | "dark";
  language: "pt-BR" | "en";
  first_day_of_week: number;
  date_format: string;
  ai_proactive: boolean;
  ai_suggestions: boolean;
  financial_alerts: boolean;
  academic_alerts: boolean;
  weekly_goal_minutes: number;
  enabled_modules: string[];
  created_at: string;
  updated_at: string;
};

export type AiConversation = {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type AiMessage = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant" | "tool";
  content: string | null;
  data: Json | null;
  created_at: string;
};

export type AiMemory = {
  id: string;
  user_id: string;
  type: "preference" | "fact" | "context" | "goal" | "habit";
  key: string;
  value: string;
  source: string | null;
  importance: number;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Event = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string | null;
  all_day: boolean;
  location: string | null;
  category: string | null;
  color: string | null;
  recurrence_rule: string | null;
  done: boolean;
  created_at: string;
  updated_at: string;
};

export type Reminder = {
  id: string;
  user_id: string;
  entity_type: string;
  entity_id: string | null;
  remind_at: string;
  sent_at: string | null;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  payload: Json | null;
  read_at: string | null;
  created_at: string;
};

export type TaskCategory = {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  icon: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskStatus = "backlog" | "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type Task = {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_at: string | null;
  completed_at: string | null;
  estimated_minutes: number | null;
  color: string | null;
  position: number;
  created_at: string;
  updated_at: string;
};

export type TaskSubtask = {
  id: string;
  task_id: string;
  user_id: string;
  title: string;
  done: boolean;
  position: number;
  created_at: string;
};

export type FinancialCategory = {
  id: string;
  user_id: string;
  name: string;
  type: "expense" | "income";
  color: string | null;
  icon: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type FinancialAccount = {
  id: string;
  user_id: string;
  name: string;
  type: "checking" | "cash" | "savings" | "credit_card";
  balance: number;
  currency: string;
  created_at: string;
  updated_at: string;
};

export type Expense = {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  currency: string;
  description: string | null;
  expense_date: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Income = {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  currency: string;
  description: string | null;
  income_date: string;
  source: string | null;
  created_at: string;
  updated_at: string;
};

export type RecurringBill = {
  id: string;
  user_id: string;
  category_id: string | null;
  name: string;
  amount: number;
  currency: string;
  frequency: "weekly" | "monthly" | "yearly" | "custom";
  day_of_month: number | null;
  active: boolean;
  next_due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type BillStatus = "pending" | "paid" | "overdue";

export type Bill = {
  id: string;
  user_id: string;
  recurring_bill_id: string | null;
  category_id: string | null;
  name: string;
  amount: number;
  currency: string;
  due_date: string;
  status: BillStatus;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Budget = {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  period: "weekly" | "monthly";
  period_start: string;
  created_at: string;
  updated_at: string;
};

export type ScheduleSlot = {
  weekday: number;
  start: string;
  end: string;
  room?: string | null;
};

export type Subject = {
  id: string;
  user_id: string;
  name: string;
  professor: string | null;
  room: string | null;
  credits: number | null;
  semester: string | null;
  color: string | null;
  schedule: Json;
  created_at: string;
  updated_at: string;
};

export type Assignment = {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  description: string | null;
  due_at: string | null;
  status: "pending" | "in_progress" | "submitted" | "graded";
  priority: TaskPriority;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Exam = {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  exam_date: string;
  start_at: string | null;
  location: string | null;
  content: string | null;
  created_at: string;
  updated_at: string;
};

export type StudySession = {
  id: string;
  user_id: string;
  subject_id: string | null;
  topic: string | null;
  duration_minutes: number;
  studied_at: string;
  productivity: number | null;
  notes: string | null;
  created_at: string;
};

export type HomeTask = {
  id: string;
  user_id: string;
  title: string;
  area: string | null;
  frequency: string | null;
  due_at: string | null;
  done: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MaintenanceItem = {
  id: string;
  user_id: string;
  title: string;
  category: string | null;
  last_done: string | null;
  next_due: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ShoppingList = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type ShoppingItem = {
  id: string;
  user_id: string;
  list_id: string;
  name: string;
  quantity: number;
  checked: boolean;
  category: string | null;
  position: number;
  created_at: string;
};

export type Trip = {
  id: string;
  user_id: string;
  destination: string;
  image_url: string | null;
  start_date: string;
  end_date: string;
  departure_time: string | null;
  return_time: string | null;
  status: "planned" | "ongoing" | "completed" | "cancelled";
  budget: number | null;
  currency: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type TripItemType =
  | "flight"
  | "hotel"
  | "activity"
  | "reservation"
  | "document"
  | "other";

export type TripItem = {
  id: string;
  user_id: string;
  trip_id: string;
  type: TripItemType;
  title: string;
  details: string | null;
  cost: number | null;
  currency: string;
  at_time: string | null;
  created_at: string;
};

export type Note = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string | null;
  pinned: boolean;
  created_at: string;
  updated_at: string;
};
