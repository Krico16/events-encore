import { api, APIError } from "encore.dev/api";
import { getAuthData } from "~encore/auth";
import { AuthData } from "../auth/auth";
import { db, Order, OrderItem, OrderStatus, PaymentMethod } from "./database";
import { tickets } from "~encore/clients";
import log from "encore.dev/log";

// ========== Data Types ==========

export interface CreateOrderRequest {
  event_id: number;
  items: OrderItemInput[];
  buyer_email: string;
  buyer_first_name: string;
  buyer_last_name: string;
}

export interface OrderItemInput {
  ticket_type_id: number;
  quantity: number;
}

export interface ProcessPaymentRequest {
  order_id: number;
  payment_method: PaymentMethod;
  payment_reference: string;
}

export interface OrderResponse {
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
  items: OrderItemResponse[];
  created_at: string;
  updated_at: string;
  confirmed_at: string | null;
  cancelled_at: string | null;
}

export interface OrderItemResponse {
  id: number;
  ticket_type_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

// ========== Protected Endpoints ==========

export const createOrder = api(
  { expose: true, method: "POST", path: "/orders", auth: true },
  async (req: CreateOrderRequest): Promise<OrderResponse> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    if (req.items.length === 0) {
      throw APIError.invalidArgument("Order must have at least one item");
    }

    // Calculate total and reserve tickets
    let totalAmount = 0;
    const reservations: { ticket_type_id: number; quantity: number; reserved_tickets: string[] }[] = [];

    try {
      for (const item of req.items) {
        // Get ticket type info
        const ticketTypeResponse = await tickets.getTicketType({ id: item.ticket_type_id });
        const ticketPrice = ticketTypeResponse.price;
        const subtotal = ticketPrice * item.quantity;
        totalAmount += subtotal;

        // Reserve tickets
        const reservation = await tickets.reserveTickets({
          ticket_type_id: item.ticket_type_id,
          quantity: item.quantity,
        });

        reservations.push({
          ticket_type_id: item.ticket_type_id,
          quantity: item.quantity,
          reserved_tickets: reservation.reserved_tickets,
        });
      }

      // Generate order number
      const orderNumber = generateOrderNumber();

      // Create order
      const order = await db.queryRow<Order>`
        INSERT INTO orders (
          user_id, event_id, order_number, total_amount,
          buyer_email, buyer_first_name, buyer_last_name
        )
        VALUES (
          ${userID}, ${req.event_id}, ${orderNumber}, ${totalAmount},
          ${req.buyer_email}, ${req.buyer_first_name}, ${req.buyer_last_name}
        )
        RETURNING *
      `;

      if (!order) {
        throw APIError.internal("Failed to create order");
      }

      // Create order items
      const items: OrderItemResponse[] = [];
      
      for (let i = 0; i < req.items.length; i++) {
        const item = req.items[i];
        const ticketTypeResponse = await tickets.getTicketType({ id: item.ticket_type_id });
        const subtotal = ticketTypeResponse.price * item.quantity;

        const orderItem = await db.queryRow<OrderItem>`
          INSERT INTO order_items (order_id, ticket_type_id, quantity, unit_price, subtotal)
          VALUES (${order.id}, ${item.ticket_type_id}, ${item.quantity}, ${ticketTypeResponse.price}, ${subtotal})
          RETURNING *
        `;

        if (orderItem) {
          items.push(mapOrderItemResponse(orderItem));
        }
      }

      log.info("Order created", { orderID: order.id, userID, totalAmount });

      return {
        ...mapOrderResponse(order),
        items,
      };
    } catch (error) {
      // If something fails, we should ideally release the reserved tickets
      // This would be better handled with a background job/cron
      log.error(error as Error, "Failed to create order");
      throw error;
    }
  }
);

export const processPayment = api(
  { expose: true, method: "POST", path: "/orders/:order_id/payment", auth: true },
  async (req: ProcessPaymentRequest): Promise<OrderResponse> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    // Get order
    const order = await db.queryRow<Order>`
      SELECT * FROM orders WHERE id = ${req.order_id}
    `;

    if (!order) {
      throw APIError.notFound("Order not found");
    }

    if (order.user_id !== userID && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("You don't have permission to process this order");
    }

    if (order.status !== "PENDING") {
      throw APIError.failedPrecondition("Order is not in pending status");
    }

    // TODO: Here you would integrate with a real payment processor
    // For now, we'll just mark the order as confirmed

    await db.exec`
      UPDATE orders
      SET status = 'CONFIRMED',
          payment_method = ${req.payment_method},
          payment_reference = ${req.payment_reference},
          confirmed_at = NOW(),
          updated_at = NOW()
      WHERE id = ${req.order_id}
    `;

    // Update tickets to SOLD status
    // Note: This is a simplified version. In production, you'd want to track which
    // tickets belong to which order more explicitly
    
    const updatedOrder = await db.queryRow<Order>`
      SELECT * FROM orders WHERE id = ${req.order_id}
    `;

    if (!updatedOrder) {
      throw APIError.internal("Failed to update order");
    }

    // Get order items
    const items: OrderItemResponse[] = [];
    const itemRows = await db.query<OrderItem>`
      SELECT * FROM order_items WHERE order_id = ${req.order_id}
    `;

    for await (const item of itemRows) {
      items.push(mapOrderItemResponse(item));
    }

    log.info("Payment processed", { orderID: req.order_id, userID });

    return {
      ...mapOrderResponse(updatedOrder),
      items,
    };
  }
);

export const getOrder = api(
  { expose: true, method: "GET", path: "/orders/:id", auth: true },
  async (req: { id: number }): Promise<OrderResponse> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    const order = await db.queryRow<Order>`
      SELECT * FROM orders WHERE id = ${req.id}
    `;

    if (!order) {
      throw APIError.notFound("Order not found");
    }

    if (order.user_id !== userID && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("You don't have permission to view this order");
    }

    // Get order items
    const items: OrderItemResponse[] = [];
    const itemRows = await db.query<OrderItem>`
      SELECT * FROM order_items WHERE order_id = ${req.id}
    `;

    for await (const item of itemRows) {
      items.push(mapOrderItemResponse(item));
    }

    return {
      ...mapOrderResponse(order),
      items,
    };
  }
);

export const getMyOrders = api(
  { expose: true, method: "GET", path: "/orders/my", auth: true },
  async (): Promise<{ orders: OrderResponse[] }> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    const orders: OrderResponse[] = [];
    const orderRows = await db.query<Order>`
      SELECT * FROM orders
      WHERE user_id = ${userID}
      ORDER BY created_at DESC
    `;

    for await (const order of orderRows) {
      // Get items for each order
      const items: OrderItemResponse[] = [];
      const itemRows = await db.query<OrderItem>`
        SELECT * FROM order_items WHERE order_id = ${order.id}
      `;

      for await (const item of itemRows) {
        items.push(mapOrderItemResponse(item));
      }

      orders.push({
        ...mapOrderResponse(order),
        items,
      });
    }

    return { orders };
  }
);

export const cancelOrder = api(
  { expose: true, method: "POST", path: "/orders/:id/cancel", auth: true },
  async (req: { id: number }): Promise<OrderResponse> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    const order = await db.queryRow<Order>`
      SELECT * FROM orders WHERE id = ${req.id}
    `;

    if (!order) {
      throw APIError.notFound("Order not found");
    }

    if (order.user_id !== userID && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("You don't have permission to cancel this order");
    }

    if (order.status !== "PENDING") {
      throw APIError.failedPrecondition("Only pending orders can be cancelled");
    }

    await db.exec`
      UPDATE orders
      SET status = 'CANCELLED',
          cancelled_at = NOW(),
          updated_at = NOW()
      WHERE id = ${req.id}
    `;

    // TODO: Release reserved tickets back to inventory
    // This would typically be done through the tickets service

    const updatedOrder = await db.queryRow<Order>`
      SELECT * FROM orders WHERE id = ${req.id}
    `;

    if (!updatedOrder) {
      throw APIError.internal("Failed to cancel order");
    }

    // Get order items
    const items: OrderItemResponse[] = [];
    const itemRows = await db.query<OrderItem>`
      SELECT * FROM order_items WHERE order_id = ${req.id}
    `;

    for await (const item of itemRows) {
      items.push(mapOrderItemResponse(item));
    }

    log.info("Order cancelled", { orderID: req.id, userID });

    return {
      ...mapOrderResponse(updatedOrder),
      items,
    };
  }
);

export const getOrdersByEvent = api(
  { expose: true, method: "GET", path: "/orders/event/:event_id", auth: true },
  async (req: { event_id: number }): Promise<{ orders: OrderResponse[] }> => {
    const auth = getAuthData()! as AuthData;

    if (auth.role !== "ORGANIZER" && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Only organizers can view event orders");
    }

    const orders: OrderResponse[] = [];
    const orderRows = await db.query<Order>`
      SELECT * FROM orders
      WHERE event_id = ${req.event_id}
      ORDER BY created_at DESC
    `;

    for await (const order of orderRows) {
      // Get items for each order
      const items: OrderItemResponse[] = [];
      const itemRows = await db.query<OrderItem>`
        SELECT * FROM order_items WHERE order_id = ${order.id}
      `;

      for await (const item of itemRows) {
        items.push(mapOrderItemResponse(item));
      }

      orders.push({
        ...mapOrderResponse(order),
        items,
      });
    }

    return { orders };
  }
);

// ========== Helper Functions ==========

function mapOrderResponse(order: Order): OrderResponse {
  return {
    id: order.id,
    user_id: order.user_id,
    event_id: order.event_id,
    order_number: order.order_number,
    status: order.status,
    total_amount: Number(order.total_amount),
    payment_method: order.payment_method,
    payment_reference: order.payment_reference,
    buyer_email: order.buyer_email,
    buyer_first_name: order.buyer_first_name,
    buyer_last_name: order.buyer_last_name,
    items: [],
    created_at: order.created_at.toISOString(),
    updated_at: order.updated_at.toISOString(),
    confirmed_at: order.confirmed_at ? order.confirmed_at.toISOString() : null,
    cancelled_at: order.cancelled_at ? order.cancelled_at.toISOString() : null,
  };
}

function mapOrderItemResponse(item: OrderItem): OrderItemResponse {
  return {
    id: item.id,
    ticket_type_id: item.ticket_type_id,
    quantity: item.quantity,
    unit_price: Number(item.unit_price),
    subtotal: Number(item.subtotal),
    created_at: item.created_at.toISOString(),
  };
}

function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ORD-${timestamp}-${random}`;
}
