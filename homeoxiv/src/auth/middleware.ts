import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Reads the variables itself, because importing config.ts would pull the database into the middleware.
const on = !!(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
export const authMiddleware = on ? clerkMiddleware() : () => NextResponse.next();
