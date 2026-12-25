"use client";
import { useState } from "react";
import Image from "next/image";

const mediaUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL;
const HOSTS = ["res.cloudinary.com", ...(mediaUrl?.startsWith("https://") ? [new URL(mediaUrl).hostname] : [])];
/** Only the picture stores named in next.config.ts may be resized by the site. */
const canResize = (src: string) => { try { const { protocol, hostname } = new URL(src); return protocol === "https:" && HOSTS.includes(hostname); } catch { return false; } };

/** An uploaded picture, sent in the size and format the screen needs. Falls back to the original when that fails. */
export default function Picture({ src, alt, width, height, sizes, first = false, className, onError }: {
  src: string; alt: string; width: number; height: number; sizes?: string; first?: boolean; className?: string; onError?: () => void }) {
  const [original, setOriginal] = useState("");
  if (original !== src && canResize(src)) return <Image src={src} alt={alt} width={width} height={height} sizes={sizes} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} className={className} onError={() => setOriginal(src)} />;
  // eslint-disable-next-line @next/next/no-img-element -- pictures from other places, and files not uploaded yet
  return <img src={src} alt={alt} width={width} height={height} loading={first ? "eager" : "lazy"} decoding="async" className={className} onError={onError} />;
}
