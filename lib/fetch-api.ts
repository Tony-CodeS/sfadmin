"use client";

import type { ApiResponse } from "@/lib/types";

export async function fetchApi<T>(input: RequestInfo | URL, init?: RequestInit) {
  const response = await fetch(input, init);
  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || payload.error) {
    throw new Error(payload.error?.message ?? "Request failed.");
  }

  if (payload.data === null) {
    throw new Error("Empty response.");
  }

  return payload.data;
}
