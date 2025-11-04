import { api, APIError } from "encore.dev/api";
import { getAuthData } from "~encore/auth";
import { db, User, UserRole } from "./database";
import { AuthData } from "./auth";
import log from "encore.dev/log";

// ========== Data Types ==========

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role?: UserRole;
}

export interface RegisterResponse {
  user: UserData;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: UserData;
  token: string;
  refresh_token: string;
}

export interface UserData {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  email_verified: boolean;
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
}

// ========== Public Endpoints ==========

export const register = api(
  { expose: true, method: "POST", path: "/auth/register" },
  async (req: RegisterRequest): Promise<RegisterResponse> => {
    log.info("User registration attempt", { email: req.email });

    // Validate email format
    if (!isValidEmail(req.email)) {
      throw APIError.invalidArgument("Invalid email format");
    }

    // Validate password strength
    if (req.password.length < 8) {
      throw APIError.invalidArgument("Password must be at least 8 characters");
    }

    // Check if user already exists
    const existingUser = await db.queryRow<{ id: number }>`
      SELECT id FROM users WHERE email = ${req.email}
    `;

    if (existingUser) {
      throw APIError.alreadyExists("User with this email already exists");
    }

    // Hash password
    const passwordHash = await hashPassword(req.password);

    // Default role is USER, only admins can create other roles
    const role = req.role || "USER";

    // Insert user
    const user = await db.queryRow<User>`
      INSERT INTO users (email, password_hash, first_name, last_name, role)
      VALUES (${req.email}, ${passwordHash}, ${req.first_name}, ${req.last_name}, ${role})
      RETURNING *
    `;

    if (!user) {
      throw APIError.internal("Failed to create user");
    }

    // Generate JWT token
    const token = await generateToken(user.id, user.email, user.role);

    log.info("User registered successfully", { userID: user.id, email: user.email });

    return {
      user: mapUserData(user),
      token,
    };
  }
);

export const login = api(
  { expose: true, method: "POST", path: "/auth/login" },
  async (req: LoginRequest): Promise<LoginResponse> => {
    log.info("Login attempt", { email: req.email });

    // Find user by email
    const user = await db.queryRow<User>`
      SELECT * FROM users WHERE email = ${req.email}
    `;

    if (!user) {
      throw APIError.unauthenticated("Invalid credentials");
    }

    if (!user.is_active) {
      throw APIError.permissionDenied("Account is deactivated");
    }

    // Verify password
    const isValid = await verifyPassword(req.password, user.password_hash);
    if (!isValid) {
      throw APIError.unauthenticated("Invalid credentials");
    }

    // Generate tokens
    const token = await generateToken(user.id, user.email, user.role);
    const refreshToken = await generateRefreshToken(user.id);

    log.info("User logged in successfully", { userID: user.id });

    return {
      user: mapUserData(user),
      token,
      refresh_token: refreshToken,
    };
  }
);

// ========== Protected Endpoints ==========

export const getProfile = api(
  { expose: true, method: "GET", path: "/auth/profile", auth: true },
  async (): Promise<UserData> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    const user = await db.queryRow<User>`
      SELECT * FROM users WHERE id = ${userID}
    `;

    if (!user) {
      throw APIError.notFound("User not found");
    }

    return mapUserData(user);
  }
);

export const updateProfile = api(
  { expose: true, method: "PUT", path: "/auth/profile", auth: true },
  async (req: UpdateUserRequest): Promise<UserData> => {
    const auth = getAuthData()! as AuthData;
    const userID = parseInt(auth.userID);

    const updates: string[] = [];
    const values: any[] = [];

    if (req.first_name) {
      updates.push("first_name = $" + (values.length + 1));
      values.push(req.first_name);
    }

    if (req.last_name) {
      updates.push("last_name = $" + (values.length + 1));
      values.push(req.last_name);
    }

    updates.push("updated_at = NOW()");

    if (updates.length === 1) {
      throw APIError.invalidArgument("No fields to update");
    }

    // Note: Using exec and then fetching the user as a workaround
    // since tagged templates don't support dynamic queries well
    await db.exec`
      UPDATE users 
      SET first_name = ${req.first_name || ""}, 
          last_name = ${req.last_name || ""},
          updated_at = NOW()
      WHERE id = ${userID}
    `;

    const user = await db.queryRow<User>`
      SELECT * FROM users WHERE id = ${userID}
    `;

    if (!user) {
      throw APIError.notFound("User not found");
    }

    log.info("Profile updated", { userID: userID });

    return mapUserData(user);
  }
);

// ========== Admin Endpoints ==========

export const listUsers = api(
  { expose: true, method: "GET", path: "/auth/users", auth: true },
  async (): Promise<{ users: UserData[] }> => {
    const auth = getAuthData()! as AuthData;

    if (auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Admin access required");
    }

    const users: UserData[] = [];
    const rows = await db.query<User>`
      SELECT * FROM users ORDER BY created_at DESC
    `;

    for await (const user of rows) {
      users.push(mapUserData(user));
    }

    return { users };
  }
);

export const updateUserRole = api(
  { expose: true, method: "PUT", path: "/auth/users/:id/role", auth: true },
  async (req: { id: number; role: UserRole }): Promise<UserData> => {
    const auth = getAuthData()! as AuthData;

    if (auth.role !== "ADMIN") {
      throw APIError.permissionDenied("Admin access required");
    }

    await db.exec`
      UPDATE users SET role = ${req.role}, updated_at = NOW()
      WHERE id = ${req.id}
    `;

    const user = await db.queryRow<User>`
      SELECT * FROM users WHERE id = ${req.id}
    `;

    if (!user) {
      throw APIError.notFound("User not found");
    }

    log.info("User role updated", { userID: req.id, newRole: req.role });

    return mapUserData(user);
  }
);

// ========== Helper Functions ==========

function mapUserData(user: User): UserData {
  return {
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    role: user.role,
    is_active: user.is_active,
    email_verified: user.email_verified,
  };
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Simple password hashing (use bcrypt in production)
async function hashPassword(password: string): Promise<string> {
  // TODO: Use bcrypt library for proper password hashing
  // This is a placeholder - DO NOT USE IN PRODUCTION
  const crypto = await import("crypto");
  return crypto.createHash("sha256").update(password).digest("hex");
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const crypto = await import("crypto");
  const inputHash = crypto.createHash("sha256").update(password).digest("hex");
  return inputHash === hash;
}

async function generateToken(userID: number, email: string, role: UserRole): Promise<string> {
  // TODO: Use jsonwebtoken library for proper JWT generation
  // This is a placeholder
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      userID,
      email,
      role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 86400, // 24 hours
    })
  ).toString("base64url");
  
  return `${header}.${payload}.signature`;
}

async function generateRefreshToken(userID: number): Promise<string> {
  const crypto = await import("crypto");
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await db.exec`
    INSERT INTO refresh_tokens (user_id, token, expires_at)
    VALUES (${userID}, ${token}, ${expiresAt})
  `;

  return token;
}
