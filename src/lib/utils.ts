import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createClientId() {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `audit-${timestamp}-${randomPart}`;
}

export function getRenderablePhotoUrl(photoUrl?: string | null): string {
  const clean = (photoUrl || "").trim();
  if (!clean) return "";
  if (clean.startsWith("data:")) return clean;

  const fileMatch = clean.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1200`;
  }

  const idMatch = clean.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([^&#]+)/i);
  if (idMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w1200`;
  }

  return clean;
}
