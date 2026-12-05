import type { User } from '../../generated/prisma/client.js';

export interface UserView {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: User['role'];
}

export function toUserView(user: User): UserView {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
