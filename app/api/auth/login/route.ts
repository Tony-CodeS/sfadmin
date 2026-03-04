import type { NextRequest } from "next/server";

import { NextResponse } from "next/server";

import { createSupabaseRouteHandlerClient } from "@/lib/supabase/route-handler";
import {
  getAdminUserById,
  upsertAuthUserProfile,
} from "@/lib/server/repositories/users-repository";
import { ApiRouteError, fail } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    if (!body.email?.trim()) {
      throw new ApiRouteError("VALIDATION_ERROR", "Email is required.");
    }

    if (!body.password?.trim()) {
      throw new ApiRouteError("VALIDATION_ERROR", "Password is required.");
    }

    const { supabase, applyCookies } = createSupabaseRouteHandlerClient(request);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: body.email.trim().toLowerCase(),
      password: body.password,
    });

    if (error || !data.user) {
      throw new ApiRouteError(
        "AUTH_ERROR",
        error?.message ?? "Unable to sign in.",
        401
      );
    }

    await upsertAuthUserProfile(data.user);
    const profile = await getAdminUserById(data.user.id);

    if (!profile || profile.role !== "admin") {
      await supabase.auth.signOut();
      return applyCookies(
        fail("FORBIDDEN", "This account does not have admin access.", 403)
      );
    }

    return applyCookies(
      NextResponse.json({
        data: {
          user: {
            id: profile.id,
            email: profile.email,
            fullName: profile.fullName,
          },
        },
        error: null,
      })
    );
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail(
      "BAD_REQUEST",
      error instanceof Error ? error.message : "Unable to sign in.",
      400
    );
  }
}
