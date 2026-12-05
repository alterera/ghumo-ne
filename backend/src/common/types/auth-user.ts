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
  }
}
