import type { NextRequest } from "next/server";

import { requireAdminApiUser } from "@/lib/server/auth";
import { ApiRouteError, fail, ok } from "@/lib/server/response";
import {
  createResult,
  listResults,
  parseResultInput,
} from "@/lib/server/repositories/results-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdminApiUser();
    return ok({ items: await listResults() });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to load results.", 400);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminApiUser();
    const input = parseResultInput(await request.json());
    return ok({ item: await createResult(input) }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to create result.", 400);
  }
}
