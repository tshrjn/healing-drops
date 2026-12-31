/** Why a reader can report a comment. The first one is shown to moderators before all others. */
export const UNSAFE = "Unsafe medical advice";
export const REASONS = [UNSAFE, "Someone's personal or health details", "Abuse or harassment", "Advertising or spam", "Misquotes the paper", "Something else"] as const;
