import { SQLDatabase } from "encore.dev/storage/sqldb";

export const db = new SQLDatabase("events", {
  migrations: "./migrations",
});

export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";
export type EventCategory = "CONFERENCE" | "CONCERT" | "WORKSHOP" | "SPORTS" | "THEATER" | "OTHER";

export interface Event {
  id: number;
  organizer_id: number;
  title: string;
  description: string;
  category: EventCategory;
  venue_name: string;
  venue_address: string;
  venue_city: string;
  venue_country: string;
  start_date: Date;
  end_date: Date;
  capacity: number;
  status: EventStatus;
  image_url: string | null;
  created_at: Date;
  updated_at: Date;
}
