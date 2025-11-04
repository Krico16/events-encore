import { Header, Gateway } from "encore.dev/api";
import { authHandler } from "encore.dev/auth";
import { db, UserRole } from "./database";

interface AuthParams {
  authorization: Header<"Authorization">;
}

export interface AuthData {
  userID: string;
  email: string;
  role: UserRole;
}

export const auth = authHandler<AuthParams, AuthData>(async (params) => {
  const token = params.authorization;

  if (!token || !token.startsWith("Bearer ")) {
    throw new Error("invalid authorization header");
  }

  const jwtToken = token.slice(7); // Remove "Bearer " prefix

  try {
    // Verify JWT token and extract user data
    const decoded = await verifyToken(jwtToken);
    
    // Fetch user from database to ensure they still exist and are active
    const user = await db.queryRow<{
      id: number;
      email: string;
      role: UserRole;
      is_active: boolean;
    }>`
      SELECT id, email, role, is_active
      FROM users
      WHERE id = ${decoded.userID}
    `;

    if (!user || !user.is_active) {
      throw new Error("user not found or inactive");
    }

    return {
      userID: user.id.toString(),
      email: user.email,
      role: user.role,
    };
  } catch (err) {
    throw new Error("invalid token");
  }
});

export const gateway = new Gateway({
  authHandler: auth,
});

// Simple JWT verification (you should use a proper JWT library in production)
async function verifyToken(token: string): Promise<{ userID: number }> {
  // TODO: Implement proper JWT verification with jsonwebtoken library
  // For now, this is a placeholder
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      throw new Error("invalid token format");
    }
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    return { userID: payload.userID };
  } catch {
    throw new Error("invalid token");
  }
}
