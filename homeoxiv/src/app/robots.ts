import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/search", "/export", "/sign-in", "/sign-up", "/reset-password", "/library", "/notifications", "/moderation", "/u/"] }, sitemap: `${BRAND.url}/sitemap.xml` };
}
