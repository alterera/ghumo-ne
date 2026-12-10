"use client";

import { createContext, use } from "react";
import type { MenuUser } from "./UserMenu";

const SessionContext = createContext<Promise<MenuUser | null>>(Promise.resolve(null));

/**
 * Makes the signed-in user available to client components (header, booking form) without
 * blocking the page: the promise is created on the server and resolved inside Suspense.
 */
export function SessionProvider({ value, children }: { value: Promise<MenuUser | null>; children: React.ReactNode }) {
  return <SessionContext value={value}>{children}</SessionContext>;
}

/** Suspends until the session is known; wrap callers in <Suspense>. */
export function useSessionUser(): MenuUser | null {
  return use(use(SessionContext));
}
