"use client";

import { usePhotoUrl } from "@/lib/photos";

/** a photo of a bake, from wherever it's kept; nothing at all until it loads */
export function BakePhoto({ photo, alt, className = "" }: { photo?: string; alt: string; className?: string }) {
  const url = usePhotoUrl(photo);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element -- signed storage urls and data: urls, not static assets
  return <img src={url} alt={alt} className={`object-cover ${className}`} draggable={false} />;
}
