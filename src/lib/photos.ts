"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./supabase";

/**
 * Bake photos. Phones take 4000px pictures; a plate on screen needs about
 * 1200. Everything is shrunk and re-encoded as JPEG in the browser before it
 * goes anywhere.
 *
 * Where it goes depends on whether you're signed in:
 *   signed in  -> the private "bakes" bucket, stored as "<user id>/<file>.jpg"
 *   signed out -> a small data: url kept with the recipe in this browser
 * Synced photos are read back through short-lived signed urls.
 */

export const BUCKET = "bakes";
const MAX_EDGE = 1200;
const LOCAL_EDGE = 720; // smaller when it has to fit in localStorage

export const isLocalPhoto = (p: string) => p.startsWith("data:");

export async function shrink(file: File, edge = MAX_EDGE, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("that isn't a picture");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("couldn't read that picture");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("couldn't shrink that picture"))), "image/jpeg", quality),
  );
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob();
}

export async function upload(db: SupabaseClient, userId: string, blob: Blob): Promise<string> {
  const path = `${userId}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await db.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

/** turn a picked file into whatever the commit should store */
export async function preparePhoto(file: File, userId?: string): Promise<string> {
  const db = supabase();
  if (db && userId) return upload(db, userId, await shrink(file));
  return blobToDataUrl(await shrink(file, LOCAL_EDGE, 0.75));
}

const signed = new Map<string, { url: string; until: number }>();

/** a url an <img> can use, whatever kind of photo string it's given */
export function usePhotoUrl(photo?: string): string | undefined {
  const direct = photo && (isLocalPhoto(photo) || /^https?:/.test(photo)) ? photo : undefined;
  const cached = photo && !direct ? signed.get(photo) : undefined;
  const [url, setUrl] = useState<string | undefined>(direct ?? (cached && cached.until > Date.now() ? cached.url : undefined));

  useEffect(() => {
    if (!photo) return setUrl(undefined);
    if (direct) return setUrl(direct);
    const hit = signed.get(photo);
    if (hit && hit.until > Date.now()) return setUrl(hit.url);
    const db = supabase();
    if (!db) return setUrl(undefined);
    let live = true;
    db.storage
      .from(BUCKET)
      .createSignedUrl(photo, 60 * 60)
      .then(({ data }) => {
        if (!data?.signedUrl) return;
        signed.set(photo, { url: data.signedUrl, until: Date.now() + 55 * 60 * 1000 });
        if (live) setUrl(data.signedUrl);
      });
    return () => {
      live = false;
    };
  }, [photo, direct]);

  return url;
}
