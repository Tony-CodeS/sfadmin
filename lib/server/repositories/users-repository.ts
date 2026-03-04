import type { User } from "@supabase/supabase-js";

import type { AdminUser } from "@/lib/types";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

type UserRow = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
  last_active_at: string;
};

function deriveNameFromEmail(email: string) {
  return email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function mapUserRow(row: UserRow): AdminUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
  };
}

export async function upsertAuthUserProfile(authUser: User) {
  const client = getSupabaseAdminClient();
  const email = authUser.email?.trim().toLowerCase() ?? "unknown@sportsfusion.io";
  const fullName =
    typeof authUser.user_metadata.full_name === "string" &&
    authUser.user_metadata.full_name.trim()
      ? authUser.user_metadata.full_name.trim()
      : deriveNameFromEmail(email);

  const { data, error } = await client
    .from("users")
    .upsert(
      {
        id: authUser.id,
        email,
        full_name: fullName,
        last_active_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapUserRow(data as UserRow);
}

export async function getAdminUserById(userId: string) {
  const client = getSupabaseAdminClient();
  const { data, error } = await client
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapUserRow(data as UserRow) : null;
}
