"use client";

import { useState } from "react";

export type SharePayload = { title: string; text: string; path: string };

export function useShare({ title, text, path }: SharePayload) {
  const [result, setResult] = useState<string | null>(null);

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
      setResult("복사했어요");
    } catch {
      setResult("복사하지 못했어요");
    }
    setTimeout(() => setResult(null), 2500);
  }

  return { share, result };
}
