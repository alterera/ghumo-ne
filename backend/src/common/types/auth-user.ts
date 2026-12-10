import type { UserRole } from '../../generated/prisma/enums.js';

/** The authenticated principal attached to `request.user` by JwtStrategy. */
export interface AuthUser {
  id: string;
  phone: string;
  role: UserRole;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
    /** Sent by the website's servers with the shared INTERNAL_API_SECRET. */
    internalCaller?: boolean;
    /** req.ip is the real visitor's IP forwarded by the website. */
    clientIpForwarded?: boolean;
  }
}
