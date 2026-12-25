import { accountsOpen } from "../auth/config";

/** Every setting is optional. What is missing switches its feature off, and nothing fails. */
export const chatEnabled = accountsOpen && !!process.env.ANTHROPIC_API_KEY;
export const CHAT_DAILY_LIMIT = Math.max(1, Number(process.env.CHAT_DAILY_LIMIT) || 20);
export const adminIds = new Set((process.env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean));
