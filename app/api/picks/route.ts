import type { NextRequest } from "next/server";

import { requireAdminApiUser } from "@/lib/server/auth";
import {
  createPick,
  listPicks,
  parsePickInput,
} from "@/lib/server/repositories/picks-repository";
import { ApiRouteError, fail, ok } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdminApiUser();
    return ok({ items: await listPicks() });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to load tips.", 400);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminApiUser();
    const input = parsePickInput(await request.json());
    return ok({ item: await createPick(input) }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to create tip.", 400);
  }
}
