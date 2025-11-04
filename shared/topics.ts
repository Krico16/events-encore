import { Topic, Attribute } from "encore.dev/pubsub";

// ========== Event Interfaces ==========

export interface OrderCreatedEvent {
  order_id: Attribute<number>;
  user_id: number;
  event_id: number;
  order_number: string;
  total_amount: number;
  buyer_email: string;
  buyer_first_name: string;
  buyer_last_name: string;
}

export interface OrderConfirmedEvent {
  order_id: Attribute<number>;
  user_id: number;
  event_id: number;
  order_number: string;
  buyer_email: string;
  buyer_first_name: string;
  buyer_last_name: string;
  payment_reference: string;
}

export interface EventCreatedEvent {
  event_id: Attribute<number>;
  organizer_id: number;
  title: string;
  start_date: string;
  venue_city: string;
}

export interface EventPublishedEvent {
  event_id: Attribute<number>;
  title: string;
  start_date: string;
  venue_name: string;
  venue_city: string;
}

export interface TicketPurchasedEvent {
  ticket_id: number;
  user_id: Attribute<number>;
  event_id: number;
  ticket_code: string;
  ticket_type_name: string;
}

// ========== Topics ==========

export const orderCreatedTopic = new Topic<OrderCreatedEvent>("order-created", {
  deliveryGuarantee: "at-least-once",
  orderingAttribute: "order_id",
});

export const orderConfirmedTopic = new Topic<OrderConfirmedEvent>("order-confirmed", {
  deliveryGuarantee: "at-least-once",
  orderingAttribute: "order_id",
});

export const eventCreatedTopic = new Topic<EventCreatedEvent>("event-created", {
  deliveryGuarantee: "at-least-once",
  orderingAttribute: "event_id",
});

export const eventPublishedTopic = new Topic<EventPublishedEvent>("event-published", {
  deliveryGuarantee: "at-least-once",
  orderingAttribute: "event_id",
});

export const ticketPurchasedTopic = new Topic<TicketPurchasedEvent>("ticket-purchased", {
  deliveryGuarantee: "at-least-once",
  orderingAttribute: "user_id",
});
