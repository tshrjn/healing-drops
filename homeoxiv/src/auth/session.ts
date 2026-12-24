import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { accountsOpen, clerkEnabled } from "./config";

export type SessionUser = { id: string; profile: () => Promise<{ name: string | null; imageUrl: string | null }> };

/** The signed-in person, from the session alone. Nothing a request says about who it is from is ever used. */
export async function sessionUser(): Promise<SessionUser | null> {
  if (!accountsOpen) return null;
  if (clerkEnabled) {
    const { userId } = await auth();
    return userId ? { id: userId, profile: async () => { const u = await currentUser(); return { name: u?.fullName ?? u?.username ?? null, imageUrl: u?.imageUrl ?? null }; } } : null;
  }
  const name = (await cookies()).get("dev_user")?.value;
  return name ? { id: `dev_${name}`, profile: async () => ({ name, imageUrl: null }) } : null;
}
