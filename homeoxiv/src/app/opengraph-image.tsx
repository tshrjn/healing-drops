import { BRAND } from "@/lib/brand";
import { shareImage } from "@/lib/share-image";

export { size } from "@/lib/share-image";
export const alt = `${BRAND.name}: ${BRAND.tagline}`, contentType = "image/png", dynamic = "force-dynamic";
export default function Image() { return shareImage({ title: BRAND.tagline, footer: `Part of ${BRAND.parent}. Not medical advice.` }); }
