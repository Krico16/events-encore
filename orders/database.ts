import { SQLDatabase } from "encore.dev/storage/sqldb";

export const db = new SQLDatabase("orders", {
  migrations: "./migrations",
});

export type OrderStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "REFUNDED";
export type PaymentMethod = "CREDIT_CARD" | "DEBIT_CARD" | "PAYPAL" | "BANK_TRANSFER";

export interface Order {
  id: number;
  user_id: number;
  event_id: number;
  order_number: string;
  status: OrderStatus;
  total_amount: number;
  payment_method: PaymentMethod | null;
  payment_reference: string | null;
  buyer_email: string;
  buyer_first_name: string;
  buyer_last_name: string;
  created_at: Date;
  updated_at: Date;
  confirmed_at: Date | null;
  cancelled_at: Date | null;
}

export interface OrderItem {
  id: number;
  order_id: number;
  ticket_type_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: Date;
}
