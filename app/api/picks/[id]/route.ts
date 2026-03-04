import type { NextRequest } from "next/server";

import { requireAdminApiUser } from "@/lib/server/auth";
import {
  deletePick,
  parsePickInput,
  updatePick,
} from "@/lib/server/repositories/picks-repository";
import { ApiRouteError, fail, ok } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApiUser();
    const { id } = await params;
    const input = parsePickInput(await request.json());
    const item = await updatePick(id, input);

    if (!item) {
      return fail("NOT_FOUND", "Tip not found.", 404);
    }

    return ok({ item });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to update tip.", 400);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApiUser();
    const { id } = await params;
    const item = await deletePick(id);

    if (!item) {
      return fail("NOT_FOUND", "Tip not found.", 404);
    }

    return ok({ item });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to delete tip.", 400);
  }
}
