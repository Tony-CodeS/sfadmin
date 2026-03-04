import { NextResponse } from "next/server";

import type { ApiResponse } from "@/lib/types";

export class ApiRouteError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiResponse<T>>({ data, error: null }, init);
}

export function fail(code: string, message: string, status = 400) {
  return NextResponse.json<ApiResponse<null>>(
    { data: null, error: { code, message } },
    { status }
  );
}
