import type { NextRequest } from "next/server";

import { requireAdminApiUser } from "@/lib/server/auth";
import { ApiRouteError, fail, ok } from "@/lib/server/response";
import {
  deleteResult,
  parseResultInput,
  updateResult,
} from "@/lib/server/repositories/results-repository";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApiUser();
    const { id } = await params;
    const input = parseResultInput(await request.json());
    const item = await updateResult(id, input);

    if (!item) {
      return fail("NOT_FOUND", "Result not found.", 404);
    }

    return ok({ item });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to update result.", 400);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApiUser();
    const { id } = await params;
    const item = await deleteResult(id);

    if (!item) {
      return fail("NOT_FOUND", "Result not found.", 404);
    }

    return ok({ item });
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to delete result.", 400);
  }
}
