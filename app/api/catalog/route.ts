import { requireAdminApiUser } from "@/lib/server/auth";
import { ApiRouteError, fail, ok } from "@/lib/server/response";
import { getTipCatalog } from "@/lib/server/repositories/catalog-repository";
import type { SportKey } from "@/lib/types";

export const dynamic = "force-dynamic";

function normalizeSport(value: string | null): SportKey {
  if (value === "football" || value === "basketball" || value === "tennis") {
    return value;
  }

  return "football";
}

function normalizeDate(value: string | null) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  return new Date().toISOString().slice(0, 10);
}

export async function GET(request: Request) {
  try {
    await requireAdminApiUser();
    const { searchParams } = new URL(request.url);

    return ok(
      await getTipCatalog({
        sport: normalizeSport(searchParams.get("sport")),
        date: normalizeDate(searchParams.get("date")),
      })
    );
  } catch (error) {
    if (error instanceof ApiRouteError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("BAD_REQUEST", "Unable to load tip catalog.", 400);
  }
}
