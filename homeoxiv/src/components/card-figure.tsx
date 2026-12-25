"use client";
import { useState, type ReactNode } from "react";

/** The figure on a card. It comes from the server of PubMed Central, and when that does not answer the drawing given as `children` takes its place. */
export function CardFigure({ src, children }: { src: string; children: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return children;
  // The second check is for a picture that failed before this script ran. One that has not been asked for yet is not `complete`.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={(x) => { if (x?.complete && !x.naturalWidth) setFailed(true); }} src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className="w-full rounded-lg border border-rule bg-white object-contain max-sm:h-28 sm:aspect-4/3" />;
}
