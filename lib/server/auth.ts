import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ApiRouteError } from "@/lib/server/response";
import {
  getAdminUserById,
  upsertAuthUserProfile,
} from "@/lib/server/repositories/users-repository";

export async function getCurrentAdminUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  await upsertAuthUserProfile(user);
  const profile = await getAdminUserById(user.id);

  if (!profile || profile.role !== "admin") {
    return null;
  }

  return profile;
}

export async function requireAdminPageUser() {
  const user = await getCurrentAdminUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireAdminApiUser() {
  const user = await getCurrentAdminUser();

  if (!user) {
    throw new ApiRouteError("FORBIDDEN", "Admin access required.", 403);
  }

  return user;
}
