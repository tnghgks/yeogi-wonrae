"use client";

import { useState } from "react";

export type SharePayload = { title: string; text: string; path: string };

export function ShareButton({ title, text, path }: SharePayload) {
  const [label, setLabel] = useState("한 줄 공유");

  async function share() {
    const url = new URL(path, location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setLabel("복사했어요");
    } catch {
      setLabel("복사하지 못했어요");
    }
    setTimeout(() => setLabel("한 줄 공유"), 2500);
  }

  return (
    <button type="button" className="needs-js" onClick={share} aria-live="polite">
      {label}
    </button>
  );
}
