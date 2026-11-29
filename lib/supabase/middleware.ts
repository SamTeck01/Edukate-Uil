import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decideRoute } from "./routes";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let signedIn = false;
  if (url && anonKey) {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(toSet) {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    // getUser() revalidates the token with Supabase and refreshes the session cookie.
    const { data } = await supabase.auth.getUser();
    signedIn = !!data.user;
    // Suspended accounts are signed out and blocked on every request (A-06).
    if (data.user && request.nextUrl.pathname !== "/login") {
      const { data: prof } = await supabase.from("profiles").select("suspended_at").eq("id", data.user.id).maybeSingle();
      if (prof?.suspended_at) {
        await supabase.auth.signOut();
        const redirect = NextResponse.redirect(new URL("/login?suspended=1", request.url));
        response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
        return redirect;
      }
    }
  }

  const { pathname, search, searchParams } = request.nextUrl;
  const decision = decideRoute(pathname, search, signedIn, searchParams.get("next"));
  if (decision) {
    const target = new URL(decision.redirect, request.url);
    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}
