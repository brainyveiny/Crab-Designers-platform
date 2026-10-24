import "server-only";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { getVentures } from "@/lib/server/ventures";
import type { User, Venture } from "@/types";

export interface ShellContext {
  currentUser: User;
  ventures: Venture[];
  isAuthenticated: boolean;
  isCreator: boolean;
}

/**
 * Standardized server-side context resolver for Next.js App Router pages.
 * Resolves verified authenticated session and user profile.
 * Unauthenticated requests on protected routes are strictly redirected to /login.
 */
export async function getShellContext(): Promise<ShellContext> {
  let session;
  try {
    session = await verifySession();
  } catch {
    // Strictly redirect unauthenticated visitors to login
    redirect("/login");
  }

  const currentUser: User = {
    id: session.profile.id,
    name: session.profile.fullName || "User",
    email: session.profile.email,
    role: session.profile.role,
    status: "active",
    avatarUrl: null,
    timezone: session.profile.timezone || "UTC",
    preferences: {
      theme: "dark",
      reduceTransparency: false,
      reduceMotion: false,
      sidebarCollapsed: false,
      defaultVisibility: "company",
      notificationsEnabled: false,
    },
    createdAt: "",
    updatedAt: "",
  };

  const isCreator = session.profile.role === "creator";

  let ventures: Venture[] = [];
  try {
    ventures = await getVentures();
  } catch {
    ventures = [];
  }

  return {
    currentUser,
    ventures,
    isAuthenticated: true,
    isCreator,
  };
}
