import { Subscription } from "encore.dev/pubsub";
import {
  orderCreatedTopic,
  orderConfirmedTopic,
  eventPublishedTopic,
  ticketPurchasedTopic,
  OrderCreatedEvent,
  OrderConfirmedEvent,
  EventPublishedEvent,
  TicketPurchasedEvent,
} from "../shared/topics";
import { db, NotificationType } from "./database";
import log from "encore.dev/log";

// ========== Subscriptions ==========

const _ = new Subscription(orderCreatedTopic, "send-order-created-email", {
  handler: async (event: OrderCreatedEvent) => {
    log.info("Processing order created event", { orderID: event.order_id });

    const subject = `Order Confirmation - ${event.order_number}`;
    const body = `
      Dear ${event.buyer_first_name} ${event.buyer_last_name},
      
      Thank you for your order! Your order number is ${event.order_number}.
      
      Order Details:
      - Order Number: ${event.order_number}
      - Total Amount: $${event.total_amount}
      
      Please complete the payment to confirm your tickets.
      
      Best regards,
      Event Ticketing Team
    `;

    await createNotification({
      user_id: event.user_id,
      type: "ORDER_CREATED",
      recipient_email: event.buyer_email,
      subject,
      body,
      metadata: { order_id: event.order_id, order_number: event.order_number },
    });

    await sendEmail(event.buyer_email, subject, body);
  },
});

const _2 = new Subscription(orderConfirmedTopic, "send-order-confirmed-email", {
  handler: async (event: OrderConfirmedEvent) => {
    log.info("Processing order confirmed event", { orderID: event.order_id });

    const subject = `Payment Confirmed - ${event.order_number}`;
    const body = `
      Dear ${event.buyer_first_name} ${event.buyer_last_name},
      
      Your payment has been confirmed!
      
      Order Number: ${event.order_number}
      Payment Reference: ${event.payment_reference}
      
      Your tickets have been sent to your email. You can also view them in your account.
      
      Best regards,
      Event Ticketing Team
    `;

    await createNotification({
      user_id: event.user_id,
      type: "ORDER_CONFIRMED",
      recipient_email: event.buyer_email,
      subject,
      body,
      metadata: {
        order_id: event.order_id,
        order_number: event.order_number,
        payment_reference: event.payment_reference,
      },
    });

    await sendEmail(event.buyer_email, subject, body);
  },
});

const _3 = new Subscription(eventPublishedTopic, "notify-event-published", {
  handler: async (event: EventPublishedEvent) => {
    log.info("Processing event published", { eventID: event.event_id });

    // In a real application, you would notify subscribers interested in this city/category
    // For now, we'll just log it
    log.info("New event published", {
      eventID: event.event_id,
      title: event.title,
      city: event.venue_city,
    });
  },
});

const _4 = new Subscription(ticketPurchasedTopic, "send-ticket-email", {
  handler: async (event: TicketPurchasedEvent) => {
    log.info("Processing ticket purchased event", { ticketID: event.ticket_id });

    // In production, this would fetch user email and send actual ticket with QR code
    log.info("Ticket purchased, would send email with ticket", {
      ticketID: event.ticket_id,
      userID: event.user_id,
      ticketCode: event.ticket_code,
    });
  },
});

// ========== Helper Functions ==========

interface CreateNotificationParams {
  user_id: number;
  type: NotificationType;
  recipient_email: string;
  subject: string;
  body: string;
  metadata: any;
}

async function createNotification(params: CreateNotificationParams): Promise<void> {
  try {
    await db.exec`
      INSERT INTO notifications (user_id, type, recipient_email, subject, body, metadata, status)
      VALUES (
        ${params.user_id},
        ${params.type},
        ${params.recipient_email},
        ${params.subject},
        ${params.body},
        ${JSON.stringify(params.metadata)},
        'SENT'
      )
    `;
  } catch (error) {
    log.error(error as Error, "Failed to create notification record");
  }
}

async function sendEmail(to: string, subject: string, body: string): Promise<void> {
  // TODO: Integrate with actual email service (SendGrid, AWS SES, etc.)
  // For now, we'll just log the email
  log.info("Sending email", { to, subject });
  
  // Simulate email sending
  // In production, you would use something like:
  // await emailService.send({ to, subject, html: body });
  
  log.info("Email sent successfully", { to });
}
