import { api, APIError, Query } from "encore.dev/api";
import { getAuthData } from "~encore/auth";
import { AuthData } from "../auth/auth";
import { db, Event, EventStatus, EventCategory } from "./database";
import log from "encore.dev/log";

// ========== Data Types ==========

export interface CreateEventRequest {
  title: string;
  description: string;
  category: EventCategory;
  venue_name: string;
  venue_address: string;
  venue_city: string;
  venue_country: string;
  start_date: string; // ISO 8601 format
  end_date: string; // ISO 8601 format
  capacity: number;
  image_url?: string;
}

export interface UpdateEventRequest {
  title?: string;
  description?: string;
  category?: EventCategory;
  venue_name?: string;
  venue_address?: string;
  venue_city?: string;
  venue_country?: string;
  start_date?: string;
  end_date?: string;
  capacity?: number;
  image_url?: string;
  status?: EventStatus;
}

export interface EventResponse {
  id: number;
  organizer_id: number;
  title: string;
  description: string;
  category: EventCategory;
  venue_name: string;
  venue_address: string;
  venue_city: string;
  venue_country: string;
  start_date: string;
  end_date: string;
  capacity: number;
  status: EventStatus;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListEventsQuery {
  status?: Query<EventStatus>;
  category?: Query<EventCategory>;
  city?: Query<string>;
  limit?: Query<number>;
  offset?: Query<number>;
}

// ========== Public Endpoints ==========

export const listEvents = api(
  { expose: true, method: "GET", path: "/events" },
  async (query: ListEventsQuery): Promise<{ events: EventResponse[]; total: number }> => {
    const limit = query.limit || 20;
    const offset = query.offset || 0;

    let whereConditions: string[] = [];
    
    if (query.status) {
      whereConditions.push(`status = '${query.status}'`);
    } else {
      // By default, only show published events
      whereConditions.push("status = 'PUBLISHED'");
    }

    if (query.category) {
      whereConditions.push(`category = '${query.category}'`);
    }

    if (query.city) {
      whereConditions.push(`venue_city ILIKE '%${query.city}%'`);
    }

    const events: EventResponse[] = [];
    
    // Get events
    const rows = await db.query<Event>`
      SELECT * FROM events
      WHERE ${whereConditions.length > 0 ? whereConditions.join(" AND ") : "TRUE"}
      ORDER BY start_date ASC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    for await (const event of rows) {
      events.push(mapEventResponse(event));
    }

    // Get total count
    const countResult = await db.queryRow<{ count: number }>`
      SELECT COUNT(*) as count FROM events
      WHERE ${whereConditions.length > 0 ? whereConditions.join(" AND ") : "TRUE"}
    `;

    return {
      events,
      total: countResult?.count || 0,
    };
  }
);

export const getEvent = api(
  { expose: true, method: "GET", path: "/events/:id" },
  async (req: { id: number }): Promise<EventResponse> => {
    const event = await db.queryRow<Event>`
      SELECT * FROM events WHERE id = ${req.id}
    `;

    if (!event) {
      throw APIError.notFound("Event not found");
    }

    return mapEventResponse(event);
  }
);

// ========== Protected Endpoints (Organizer/Admin) ==========

export const createEvent = api(
  { expose: true, method: "POST", path: "/events", auth: true },
  async (req: CreateEventRequest): Promise<EventResponse> => {
    const auth = getAuthData()! as AuthData;

    // Only organizers and admins can create events
    if (auth.role !== "ORGANIZER" && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Only organizers can create events");
    }

    // Validate dates
    const startDate = new Date(req.start_date);
    const endDate = new Date(req.end_date);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw APIError.invalidArgument("Invalid date format");
    }

    if (endDate <= startDate) {
      throw APIError.invalidArgument("End date must be after start date");
    }

    if (req.capacity <= 0) {
      throw APIError.invalidArgument("Capacity must be greater than 0");
    }

    const organizerId = parseInt(auth.userID);

    const event = await db.queryRow<Event>`
      INSERT INTO events (
        organizer_id, title, description, category,
        venue_name, venue_address, venue_city, venue_country,
        start_date, end_date, capacity, image_url
      )
      VALUES (
        ${organizerId}, ${req.title}, ${req.description}, ${req.category},
        ${req.venue_name}, ${req.venue_address}, ${req.venue_city}, ${req.venue_country},
        ${startDate}, ${endDate}, ${req.capacity}, ${req.image_url || null}
      )
      RETURNING *
    `;

    if (!event) {
      throw APIError.internal("Failed to create event");
    }

    log.info("Event created", { eventID: event.id, organizerID: organizerId });

    return mapEventResponse(event);
  }
);

export const updateEvent = api(
  { expose: true, method: "PUT", path: "/events/:id", auth: true },
  async (req: { id: number } & UpdateEventRequest): Promise<EventResponse> => {
    const auth = getAuthData()! as AuthData;
    const organizerId = parseInt(auth.userID);

    // Check if event exists and user has permission
    const existingEvent = await db.queryRow<Event>`
      SELECT * FROM events WHERE id = ${req.id}
    `;

    if (!existingEvent) {
      throw APIError.notFound("Event not found");
    }

    if (existingEvent.organizer_id !== organizerId && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("You don't have permission to update this event");
    }

    // Build update query dynamically
    const updates: string[] = [];
    
    if (req.title !== undefined) {
      await db.exec`UPDATE events SET title = ${req.title} WHERE id = ${req.id}`;
    }
    if (req.description !== undefined) {
      await db.exec`UPDATE events SET description = ${req.description} WHERE id = ${req.id}`;
    }
    if (req.category !== undefined) {
      await db.exec`UPDATE events SET category = ${req.category} WHERE id = ${req.id}`;
    }
    if (req.venue_name !== undefined) {
      await db.exec`UPDATE events SET venue_name = ${req.venue_name} WHERE id = ${req.id}`;
    }
    if (req.venue_address !== undefined) {
      await db.exec`UPDATE events SET venue_address = ${req.venue_address} WHERE id = ${req.id}`;
    }
    if (req.venue_city !== undefined) {
      await db.exec`UPDATE events SET venue_city = ${req.venue_city} WHERE id = ${req.id}`;
    }
    if (req.venue_country !== undefined) {
      await db.exec`UPDATE events SET venue_country = ${req.venue_country} WHERE id = ${req.id}`;
    }
    if (req.capacity !== undefined) {
      await db.exec`UPDATE events SET capacity = ${req.capacity} WHERE id = ${req.id}`;
    }
    if (req.status !== undefined) {
      await db.exec`UPDATE events SET status = ${req.status} WHERE id = ${req.id}`;
    }
    if (req.image_url !== undefined) {
      await db.exec`UPDATE events SET image_url = ${req.image_url} WHERE id = ${req.id}`;
    }
    if (req.start_date !== undefined) {
      const startDate = new Date(req.start_date);
      await db.exec`UPDATE events SET start_date = ${startDate} WHERE id = ${req.id}`;
    }
    if (req.end_date !== undefined) {
      const endDate = new Date(req.end_date);
      await db.exec`UPDATE events SET end_date = ${endDate} WHERE id = ${req.id}`;
    }

    // Update timestamp
    await db.exec`UPDATE events SET updated_at = NOW() WHERE id = ${req.id}`;

    // Fetch updated event
    const updatedEvent = await db.queryRow<Event>`
      SELECT * FROM events WHERE id = ${req.id}
    `;

    if (!updatedEvent) {
      throw APIError.internal("Failed to update event");
    }

    log.info("Event updated", { eventID: req.id });

    return mapEventResponse(updatedEvent);
  }
);

export const deleteEvent = api(
  { expose: true, method: "DELETE", path: "/events/:id", auth: true },
  async (req: { id: number }): Promise<{ success: boolean }> => {
    const auth = getAuthData()! as AuthData;
    const organizerId = parseInt(auth.userID);

    // Check if event exists and user has permission
    const existingEvent = await db.queryRow<Event>`
      SELECT * FROM events WHERE id = ${req.id}
    `;

    if (!existingEvent) {
      throw APIError.notFound("Event not found");
    }

    if (existingEvent.organizer_id !== organizerId && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("You don't have permission to delete this event");
    }

    await db.exec`DELETE FROM events WHERE id = ${req.id}`;

    log.info("Event deleted", { eventID: req.id });

    return { success: true };
  }
);

export const getMyEvents = api(
  { expose: true, method: "GET", path: "/events/my", auth: true },
  async (): Promise<{ events: EventResponse[] }> => {
    const auth = getAuthData()! as AuthData;
    const organizerId = parseInt(auth.userID);

    if (auth.role !== "ORGANIZER" && auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Only organizers can view their events");
    }

    const events: EventResponse[] = [];
    const rows = await db.query<Event>`
      SELECT * FROM events 
      WHERE organizer_id = ${organizerId}
      ORDER BY created_at DESC
    `;

    for await (const event of rows) {
      events.push(mapEventResponse(event));
    }

    return { events };
  }
);

// ========== Helper Functions ==========

function mapEventResponse(event: Event): EventResponse {
  return {
    id: event.id,
    organizer_id: event.organizer_id,
    title: event.title,
    description: event.description,
    category: event.category,
    venue_name: event.venue_name,
    venue_address: event.venue_address,
    venue_city: event.venue_city,
    venue_country: event.venue_country,
    start_date: event.start_date.toISOString(),
    end_date: event.end_date.toISOString(),
    capacity: event.capacity,
    status: event.status,
    image_url: event.image_url,
    created_at: event.created_at.toISOString(),
    updated_at: event.updated_at.toISOString(),
  };
}
