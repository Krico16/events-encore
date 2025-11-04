import { api, APIError } from "encore.dev/api";
import { getAuthData } from "~encore/auth";
import { AuthData } from "../auth/auth";
import { db, TicketType, Ticket, TicketStatus } from "./database";
import log from "encore.dev/log";

// ========== Data Types ==========

export interface CreateTicketTypeRequest {
  event_id: number;
  name: string;
  description?: string;
  price: number;
  quantity: number;
  max_per_order?: number;
  sale_start?: string;
  sale_end?: string;
}

export interface UpdateTicketTypeRequest {
  name?: string;
  description?: string;
  price?: number;
  quantity?: number;
  max_per_order?: number;
  sale_start?: string;
  sale_end?: string;
  is_active?: boolean;
}

export interface TicketTypeResponse {
  id: number;
  event_id: number;
  name: string;
  description: string | null;
  price: number;
  quantity: number;
  quantity_available: number;
  max_per_order: number;
  sale_start: string | null;
  sale_end: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TicketResponse {
  id: number;
  ticket_type_id: number;
  order_id: number | null;
  user_id: number | null;
  ticket_code: string;
  status: TicketStatus;
  purchased_price: number;
  purchased_at: string | null;
  used_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReserveTicketsRequest {
  ticket_type_id: number;
  quantity: number;
}

export interface ReserveTicketsResponse {
  reserved_tickets: string[];
  expires_at: string;
}

// ========== Public Endpoints ==========

export const getTicketTypesByEvent = api(
  { expose: true, method: "GET", path: "/tickets/types/event/:event_id" },
  async (req: { event_id: number }): Promise<{ ticket_types: TicketTypeResponse[] }> => {
    const ticketTypes: TicketTypeResponse[] = [];
    
    const rows = await db.query<TicketType>`
      SELECT * FROM ticket_types
      WHERE event_id = ${req.event_id} AND is_active = true
      ORDER BY price ASC
    `;

    for await (const ticketType of rows) {
      // Check if sales are active
      const now = new Date();
      let isAvailable = ticketType.is_active && ticketType.quantity_available > 0;

      if (ticketType.sale_start && new Date(ticketType.sale_start) > now) {
        isAvailable = false;
      }

      if (ticketType.sale_end && new Date(ticketType.sale_end) < now) {
        isAvailable = false;
      }

      ticketTypes.push(mapTicketTypeResponse(ticketType));
    }

    return { ticket_types: ticketTypes };
  }
);

export const getTicketType = api(
  { expose: true, method: "GET", path: "/tickets/types/:id" },
  async (req: { id: number }): Promise<TicketTypeResponse> => {
    const ticketType = await db.queryRow<TicketType>`
      SELECT * FROM ticket_types WHERE id = ${req.id}
    `;

    if (!ticketType) {
      throw APIError.notFound("Ticket type not found");
    }

    return mapTicketTypeResponse(ticketType);
  }
);

// ========== Protected Endpoints (Organizer) ==========

export const createTicketType = api(
  { expose: true, method: "POST", path: "/tickets/types", auth: true },
  async (req: CreateTicketTypeRequest): Promise<TicketTypeResponse> => {
    const auth = getAuthData()! as AuthData;

    if (auth.role !== "ORGANIZER" && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Only organizers can create ticket types");
    }

    if (req.price < 0) {
      throw APIError.invalidArgument("Price cannot be negative");
    }

    if (req.quantity <= 0) {
      throw APIError.invalidArgument("Quantity must be greater than 0");
    }

    const saleStart = req.sale_start ? new Date(req.sale_start) : null;
    const saleEnd = req.sale_end ? new Date(req.sale_end) : null;

    const ticketType = await db.queryRow<TicketType>`
      INSERT INTO ticket_types (
        event_id, name, description, price, quantity, quantity_available, max_per_order,
        sale_start, sale_end
      )
      VALUES (
        ${req.event_id}, ${req.name}, ${req.description || null}, ${req.price},
        ${req.quantity}, ${req.quantity}, ${req.max_per_order || 10},
        ${saleStart}, ${saleEnd}
      )
      RETURNING *
    `;

    if (!ticketType) {
      throw APIError.internal("Failed to create ticket type");
    }

    log.info("Ticket type created", { ticketTypeID: ticketType.id, eventID: req.event_id });

    return mapTicketTypeResponse(ticketType);
  }
);

export const updateTicketType = api(
  { expose: true, method: "PUT", path: "/tickets/types/:id", auth: true },
  async (req: { id: number } & UpdateTicketTypeRequest): Promise<TicketTypeResponse> => {
    const auth = getAuthData()! as AuthData;

    if (auth.role !== "ORGANIZER" && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Only organizers can update ticket types");
    }

    const existingTicketType = await db.queryRow<TicketType>`
      SELECT * FROM ticket_types WHERE id = ${req.id}
    `;

    if (!existingTicketType) {
      throw APIError.notFound("Ticket type not found");
    }

    // Update fields if provided
    if (req.name !== undefined) {
      await db.exec`UPDATE ticket_types SET name = ${req.name} WHERE id = ${req.id}`;
    }
    if (req.description !== undefined) {
      await db.exec`UPDATE ticket_types SET description = ${req.description} WHERE id = ${req.id}`;
    }
    if (req.price !== undefined) {
      if (req.price < 0) {
        throw APIError.invalidArgument("Price cannot be negative");
      }
      await db.exec`UPDATE ticket_types SET price = ${req.price} WHERE id = ${req.id}`;
    }
    if (req.quantity !== undefined) {
      // Update both quantity and quantity_available
      const diff = req.quantity - existingTicketType.quantity;
      const newAvailable = existingTicketType.quantity_available + diff;
      
      await db.exec`
        UPDATE ticket_types 
        SET quantity = ${req.quantity}, quantity_available = ${newAvailable}
        WHERE id = ${req.id}
      `;
    }
    if (req.max_per_order !== undefined) {
      await db.exec`UPDATE ticket_types SET max_per_order = ${req.max_per_order} WHERE id = ${req.id}`;
    }
    if (req.sale_start !== undefined) {
      const saleStart = new Date(req.sale_start);
      await db.exec`UPDATE ticket_types SET sale_start = ${saleStart} WHERE id = ${req.id}`;
    }
    if (req.sale_end !== undefined) {
      const saleEnd = new Date(req.sale_end);
      await db.exec`UPDATE ticket_types SET sale_end = ${saleEnd} WHERE id = ${req.id}`;
    }
    if (req.is_active !== undefined) {
      await db.exec`UPDATE ticket_types SET is_active = ${req.is_active} WHERE id = ${req.id}`;
    }

    await db.exec`UPDATE ticket_types SET updated_at = NOW() WHERE id = ${req.id}`;

    const updatedTicketType = await db.queryRow<TicketType>`
      SELECT * FROM ticket_types WHERE id = ${req.id}
    `;

    if (!updatedTicketType) {
      throw APIError.internal("Failed to update ticket type");
    }

    log.info("Ticket type updated", { ticketTypeID: req.id });

    return mapTicketTypeResponse(updatedTicketType);
  }
);

export const deleteTicketType = api(
  { expose: true, method: "DELETE", path: "/tickets/types/:id", auth: true },
  async (req: { id: number }): Promise<{ success: boolean }> => {
    const auth = getAuthData()! as AuthData;

    if (auth.role !== "ORGANIZER" && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Only organizers can delete ticket types");
    }

    // Check if there are sold tickets
    const soldTickets = await db.queryRow<{ count: number }>`
      SELECT COUNT(*) as count
      FROM tickets
      WHERE ticket_type_id = ${req.id} AND status = 'SOLD'
    `;

    if (soldTickets && soldTickets.count > 0) {
      throw APIError.failedPrecondition("Cannot delete ticket type with sold tickets");
    }

    await db.exec`DELETE FROM ticket_types WHERE id = ${req.id}`;

    log.info("Ticket type deleted", { ticketTypeID: req.id });

    return { success: true };
  }
);

// ========== Ticket Reservation (for orders) ==========

export const reserveTickets = api(
  { expose: true, method: "POST", path: "/tickets/reserve", auth: true },
  async (req: ReserveTicketsRequest): Promise<ReserveTicketsResponse> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    // Get ticket type
    const ticketType = await db.queryRow<TicketType>`
      SELECT * FROM ticket_types WHERE id = ${req.ticket_type_id}
    `;

    if (!ticketType) {
      throw APIError.notFound("Ticket type not found");
    }

    if (!ticketType.is_active) {
      throw APIError.failedPrecondition("Ticket type is not active");
    }

    if (req.quantity > ticketType.max_per_order) {
      throw APIError.invalidArgument(`Maximum ${ticketType.max_per_order} tickets per order`);
    }

    if (req.quantity > ticketType.quantity_available) {
      throw APIError.resourceExhausted("Not enough tickets available");
    }

    // Check sale period
    const now = new Date();
    if (ticketType.sale_start && new Date(ticketType.sale_start) > now) {
      throw APIError.failedPrecondition("Ticket sales have not started yet");
    }

    if (ticketType.sale_end && new Date(ticketType.sale_end) < now) {
      throw APIError.failedPrecondition("Ticket sales have ended");
    }

    // Reserve tickets (create RESERVED tickets)
    const reservedCodes: string[] = [];
    
    for (let i = 0; i < req.quantity; i++) {
      const ticketCode = generateTicketCode();
      
      await db.exec`
        INSERT INTO tickets (ticket_type_id, user_id, ticket_code, status, purchased_price)
        VALUES (${req.ticket_type_id}, ${userID}, ${ticketCode}, 'RESERVED', ${ticketType.price})
      `;

      reservedCodes.push(ticketCode);
    }

    // Update available quantity
    await db.exec`
      UPDATE ticket_types 
      SET quantity_available = quantity_available - ${req.quantity}
      WHERE id = ${req.ticket_type_id}
    `;

    // Reservation expires in 15 minutes
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    log.info("Tickets reserved", { 
      ticketTypeID: req.ticket_type_id, 
      quantity: req.quantity,
      userID 
    });

    return {
      reserved_tickets: reservedCodes,
      expires_at: expiresAt.toISOString(),
    };
  }
);

export const getMyTickets = api(
  { expose: true, method: "GET", path: "/tickets/my", auth: true },
  async (): Promise<{ tickets: TicketResponse[] }> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    const tickets: TicketResponse[] = [];
    const rows = await db.query<Ticket>`
      SELECT * FROM tickets
      WHERE user_id = ${userID} AND status IN ('SOLD', 'USED')
      ORDER BY created_at DESC
    `;

    for await (const ticket of rows) {
      tickets.push(mapTicketResponse(ticket));
    }

    return { tickets };
  }
);

export const getTicketByCode = api(
  { expose: true, method: "GET", path: "/tickets/code/:code", auth: true },
  async (req: { code: string }): Promise<TicketResponse> => {
    const ticket = await db.queryRow<Ticket>`
      SELECT * FROM tickets WHERE ticket_code = ${req.code}
    `;

    if (!ticket) {
      throw APIError.notFound("Ticket not found");
    }

    return mapTicketResponse(ticket);
  }
);

export const validateTicket = api(
  { expose: true, method: "POST", path: "/tickets/validate/:code", auth: true },
  async (req: { code: string }): Promise<{ valid: boolean; message: string }> => {
    const auth = getAuthData()! as AuthData;

    if (auth.role !== "ORGANIZER" && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Only organizers can validate tickets");
    }

    const ticket = await db.queryRow<Ticket>`
      SELECT * FROM tickets WHERE ticket_code = ${req.code}
    `;

    if (!ticket) {
      return { valid: false, message: "Ticket not found" };
    }

    if (ticket.status === "CANCELLED") {
      return { valid: false, message: "Ticket has been cancelled" };
    }

    if (ticket.status === "RESERVED") {
      return { valid: false, message: "Ticket is not paid" };
    }

    if (ticket.status === "USED") {
      return { valid: false, message: "Ticket has already been used" };
    }

    if (ticket.status === "SOLD") {
      // Mark as used
      await db.exec`
        UPDATE tickets 
        SET status = 'USED', used_at = NOW(), updated_at = NOW()
        WHERE id = ${ticket.id}
      `;

      log.info("Ticket validated and marked as used", { ticketID: ticket.id, code: req.code });

      return { valid: true, message: "Ticket is valid and has been marked as used" };
    }

    return { valid: false, message: "Invalid ticket status" };
  }
);

// ========== Helper Functions ==========

function mapTicketTypeResponse(ticketType: TicketType): TicketTypeResponse {
  return {
    id: ticketType.id,
    event_id: ticketType.event_id,
    name: ticketType.name,
    description: ticketType.description,
    price: Number(ticketType.price),
    quantity: ticketType.quantity,
    quantity_available: ticketType.quantity_available,
    max_per_order: ticketType.max_per_order,
    sale_start: ticketType.sale_start ? ticketType.sale_start.toISOString() : null,
    sale_end: ticketType.sale_end ? ticketType.sale_end.toISOString() : null,
    is_active: ticketType.is_active,
    created_at: ticketType.created_at.toISOString(),
    updated_at: ticketType.updated_at.toISOString(),
  };
}

function mapTicketResponse(ticket: Ticket): TicketResponse {
  return {
    id: ticket.id,
    ticket_type_id: ticket.ticket_type_id,
    order_id: ticket.order_id,
    user_id: ticket.user_id,
    ticket_code: ticket.ticket_code,
    status: ticket.status,
    purchased_price: Number(ticket.purchased_price),
    purchased_at: ticket.purchased_at ? ticket.purchased_at.toISOString() : null,
    used_at: ticket.used_at ? ticket.used_at.toISOString() : null,
    created_at: ticket.created_at.toISOString(),
    updated_at: ticket.updated_at.toISOString(),
  };
}

function generateTicketCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 12; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
