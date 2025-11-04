import { SQLDatabase } from "encore.dev/storage/sqldb";

export const db = new SQLDatabase("tickets", {
  migrations: "./migrations",
});

export type TicketStatus = "RESERVED" | "SOLD" | "CANCELLED" | "USED";

export interface TicketType {
  id: number;
  event_id: number;
  name: string;
  description: string | null;
  price: number;
  quantity: number;
  quantity_available: number;
  max_per_order: number;
  sale_start: Date | null;
  sale_end: Date | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Ticket {
  id: number;
  ticket_type_id: number;
  order_id: number | null;
  user_id: number | null;
  ticket_code: string;
  status: TicketStatus;
  purchased_price: number;
  purchased_at: Date | null;
  used_at: Date | null;
  created_at: Date;
  updated_at: Date;
}
