"use client";

import { useRef, useState } from "react";
import { preparePhoto } from "@/lib/photos";
import { BakePhoto } from "./BakePhoto";

/**
 * A polaroid to pin a photo to a bake. Tap it to pick (or, on a phone,
 * take) a picture; it's shrunk and stored before `onChange` hears about it.
 */
export function Polaroid({
  photo,
  onChange,
  userId,
  caption,
  tilt = -3,
  className = "",
}: {
  photo?: string;
  onChange: (photo: string | undefined) => void;
  userId?: string;
  caption?: string;
  tilt?: number;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    try {
      onChange(await preparePhoto(file, userId));
    } catch (e) {
      setError((e as Error).message || "that didn't work");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        className="group block bg-[#fffefa] p-2 pb-7 shadow-object transition-transform duration-300 hover:-translate-y-1 hover:shadow-lifted"
        style={{ transform: `rotate(${tilt}deg)` }}
        aria-label={photo ? "change the photo" : "add a photo"}
      >
        <span className="relative flex aspect-square w-32 items-center justify-center overflow-hidden bg-[#ece6db]">
          {photo ? (
            <BakePhoto photo={photo} alt={caption ?? "the bake"} className="h-full w-full" />
          ) : (
            <span className="font-hand text-[19px] leading-tight text-muted group-hover:text-ink">
              {busy ? "developing…" : "+ a photo"}
            </span>
          )}
          {busy && photo && <span className="absolute inset-0 flex items-center justify-center bg-white/70 font-hand text-[18px]">developing…</span>}
        </span>
        {caption && <span className="mt-1.5 block font-hand text-[16px] leading-none text-ink/70">{caption}</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {photo && !busy && (
        <button type="button" onClick={() => onChange(undefined)} className="mt-2 font-hand text-[17px] text-muted hover:text-ink">
          take it off
        </button>
      )}
      {error && <span className="mt-2 max-w-[10rem] text-center font-hand text-[17px] leading-tight text-cobalt">{error}</span>}
    </div>
  );
}
