import { BRAND } from "@/lib/brand";
import { rss } from "@/lib/rss";

export const GET = () => rss({ title: `${BRAND.name}: new papers`, path: "/" });
