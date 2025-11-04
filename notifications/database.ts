import { SQLDatabase } from "encore.dev/storage/sqldb";

export const db = new SQLDatabase("notifications", {
  migrations: "./migrations",
});

export type NotificationType =
  | "ORDER_CREATED"
  | "ORDER_CONFIRMED"
  | "ORDER_CANCELLED"
  | "EVENT_REMINDER"
  | "TICKET_PURCHASED"
  | "EVENT_PUBLISHED";

export type NotificationStatus = "PENDING" | "SENT" | "FAILED";

export interface Notification {
  id: number;
  user_id: number;
  type: NotificationType;
  status: NotificationStatus;
  recipient_email: string;
  subject: string;
  body: string;
  metadata: any;
  sent_at: Date | null;
  failed_at: Date | null;
  error_message: string | null;
  created_at: Date;
}
