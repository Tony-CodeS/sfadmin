"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <main className="container-shell flex min-h-screen items-center py-10">
      <div className="grid w-full gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <section className="glass-panel rounded-[36px] p-8 lg:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-2 text-xs uppercase tracking-[0.24em] text-[#ffb46f]">
            <ShieldCheck className="h-4 w-4" />
            SportsfusionAdmin
          </div>
          <h1 className="font-heading mt-5 text-4xl font-bold text-white lg:text-5xl">
            Separate admin desk for betting tip operations.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-8 text-slate-400">
            This app is only for admin operators. Log in here to create free or
            paid tips, control draft versus published state, and manage the live
            board that SportsFusion subscribers consume in the main app.
          </p>
        </section>

        <section className="glass-panel rounded-[36px] p-6 sm:p-8">
          <div className="mb-6">
            <div className="font-heading text-2xl font-bold text-white">
              Admin Login
            </div>
            <p className="mt-2 text-sm text-slate-400">
              Use an account with `admin` role in the shared Supabase project.
            </p>
          </div>

          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setError(null);
              setIsSubmitting(true);

              try {
                const response = await fetch("/api/auth/login", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({ email, password }),
                });

                const payload = (await response.json()) as {
                  error?: { message?: string } | null;
                };

                if (!response.ok) {
                  setError(payload.error?.message ?? "Unable to sign in.");
                  return;
                }

                startTransition(() => router.push("/dashboard"));
              } catch {
                setError("Unable to sign in.");
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            <label className="field-block">
              <span className="field-label">Email</span>
              <input
                className="field-input"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@example.com"
                type="email"
                value={email}
              />
            </label>

            <label className="field-block">
              <span className="field-label">Password</span>
              <input
                className="field-input"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="********"
                type="password"
                value={password}
              />
            </label>

            {error ? <div className="form-error">{error}</div> : null}

            <button className="primary-button w-full" disabled={isSubmitting} type="submit">
              <LockKeyhole className="h-4 w-4" />
              {isSubmitting ? "Signing In..." : "Enter Admin Desk"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
