import { createClient, type Session } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { stages } from "../../data";

const table = "velora_workspaces";
const access = "velora-access";
const refresh = "velora-refresh";
const title = z.string().trim().min(1).max(70);
const record = z.object({
  id: z.string().min(1).max(80),
  name: title,
  date: z.iso.date(),
});
const workspace = z.object({
  name: title,
  goal: z.number().positive(),
  demo: z.literal(false),
  deals: z.array(
    record.extend({
      amount: z.number().positive().max(999999999),
      stage: z.enum(stages),
    }),
  ),
  tasks: z.array(record.extend({ done: z.boolean() })),
});
const credentials = z.object({
  action: z.enum(["signin", "signup"]),
  email: z.email().max(254),
  password: z.string().min(1).max(1024),
});
const write = z.object({
  owner: z.uuid(),
  revision: z.number().int().nonnegative(),
  workspace,
});
const cookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/workspace",
};
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
function reply(body: object, status = 200, session?: Session | null) {
  const result = NextResponse.json(body, { status, headers });
  if (session !== undefined) {
    result.cookies.set(access, session?.access_token ?? "", {
      ...cookie,
      maxAge: session ? session.expires_in : 0,
    });
    result.cookies.set(refresh, session?.refresh_token ?? "", {
      ...cookie,
      maxAge: session ? 2592000 : 0,
    });
  }
  return result;
}
const unavailable = () =>
  reply({ message: "Cloud unavailable. Please try again." }, 503);
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    origin !== request.nextUrl.protocol + "//" + request.headers.get("host") ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({ message: "Invalid origin." }, 403);
  const input = await request.json().catch(() => null);
  if (
    !input ||
    !["load", "save", "signin", "signup", "signout"].includes(input.action)
  )
    return reply({ message: "Invalid request." }, 400);
  const token = request.cookies.get(access)?.value;
  const renewal = request.cookies.get(refresh)?.value;
  if (input.action === "load" && !token && !renewal)
    return reply({ owner: null });
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return unavailable();
  try {
    const auth = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    }).auth;
    if (input.action === "signout") {
      if (renewal)
        try {
          const { error } = token
            ? await auth.setSession({
                access_token: token,
                refresh_token: renewal,
              })
            : await auth.refreshSession({ refresh_token: renewal });
          if (!error) await auth.signOut({ scope: "local" });
        } catch {
          /* Clear this device even if the provider is offline. */
        }
      return reply({ owner: null }, 200, null);
    }
    if (input.action === "signup" || input.action === "signin") {
      const parsed = credentials.safeParse(input);
      if (!parsed.success)
        return reply(
          { message: "Enter a valid email address and password." },
          400,
        );
      const { email, password } = parsed.data;
      const signup = input.action === "signup";
      const { data, error } = signup
        ? await auth.signUp({
            email,
            password,
            options: { emailRedirectTo: origin + "/" },
          })
        : await auth.signInWithPassword({ email, password });
      if (error) {
        if (error.status === 429)
          return reply(
            { message: "Too many attempts. Please wait before trying again." },
            429,
          );
        if (error.code === "email_not_confirmed")
          return reply(
            { message: "Confirm your email before signing in." },
            400,
          );
        if (signup && error.code === "weak_password")
          return reply(
            {
              message:
                "Choose a stronger password with letters, numbers and symbols.",
            },
            400,
          );
        return reply(
          {
            message: signup
              ? "Confirmation email unavailable. This shared project may only deliver email to team members. Try an existing account or continue the demo."
              : "Sign-in failed. Check your email and password.",
          },
          400,
        );
      }
      if (!data.session) return reply({ confirmation: true });
      return reply({ signedIn: true }, 200, data.session);
    }
    let updated: Session | undefined;
    let jwt = token;
    let user = jwt ? await auth.getUser(jwt) : null;
    if (!user?.data.user && renewal) {
      const result = await auth.refreshSession({ refresh_token: renewal });
      if (result.error && (!result.error.status || result.error.status >= 500))
        return unavailable();
      if (result.data.session) {
        updated = result.data.session;
        jwt = updated.access_token;
        user = await auth.getUser(jwt);
      }
    }
    if (user?.error && (!user.error.status || user.error.status >= 500))
      return unavailable();
    if (!jwt || !user?.data.user) return reply({ owner: null }, 401, null);
    const { id: owner, email } = user.data.user;
    const db = createClient(url, key, { accessToken: async () => jwt! });
    if (input.action === "load") {
      const { data, error } = await db
        .from(table)
        .select("revision,workspace")
        .eq("owner_id", owner)
        .maybeSingle();
      if (error) return unavailable();
      const parsed = data ? workspace.safeParse(data.workspace) : null;
      if (parsed && !parsed.success)
        return reply(
          {
            message:
              "This workspace needs repair. Your records have been preserved.",
          },
          422,
        );
      return reply(
        {
          owner,
          email,
          revision: data?.revision ?? 0,
          workspace: parsed?.data ?? null,
        },
        200,
        updated,
      );
    }
    const parsed = write.safeParse(input);
    if (!parsed.success)
      return reply(
        { message: "Invalid workspace. Review your edits." },
        400,
        updated,
      );
    if (parsed.data.owner !== owner)
      return reply(
        { message: "Account changed. Reload to continue." },
        409,
        updated,
      );
    const { revision, workspace: payload } = parsed.data;
    const records = db.from(table);
    const op =
      revision === 0
        ? records.insert({ workspace: payload })
        : records
            .update({ workspace: payload, revision: revision + 1 })
            .eq("owner_id", owner)
            .eq("revision", revision);
    const { data, error } = await op.select("revision").maybeSingle();
    if (error && error.code !== "23505")
      return reply(
        {
          message:
            error.code === "23514"
              ? "Workspace limit reached. Export records and reduce the workspace size."
              : "Could not save your changes.",
        },
        503,
        updated,
      );
    if (!data)
      return reply(
        { message: "The cloud copy changed on another device." },
        409,
        updated,
      );
    return reply({ revision: data.revision }, 200, updated);
  } catch {
    return unavailable();
  }
}
