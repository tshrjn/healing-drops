import { BRAND } from "./brand";

/**
 * What another site shows for a link to a page here. A page that gives any of it replaces everything that the layout above it gave, the
 * picture too, so a page takes all of it from here. Next adds the address of the site to the paths, from the setting of the site.
 */
export const shareTags = (path: string, picture = { url: "/opengraph-image", alt: `${BRAND.name}: ${BRAND.tagline}` }) => ({ siteName: BRAND.name, url: path, images: [{ ...picture, width: 1200, height: 630, type: "image/png" }] });
