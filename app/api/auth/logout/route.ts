import type { NextRequest } from "next/server";

import { NextResponse } from "next/server";

import { createSupabaseRouteHandlerClient } from "@/lib/supabase/route-handler";
import { ApiRouteError, fail } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { supabase, applyCookies } = createSupabaseRouteHandlerClient(request);
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new ApiRouteError("AUTH_ERROR", error.message, 400);
    }

    return applyCookies(NextResponse.json({ data: { success: true }, error: null }));
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to sign out.", 400);
  }
}
