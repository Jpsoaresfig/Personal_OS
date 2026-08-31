import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

import env, { isSupabaseConfigured } from "@/lib/env";

const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isSupabaseConfigured) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  // Public pages (e.g. /login) don't need a session refresh here. Running
  // getUser() with a stale refresh token would trigger a failed refresh
  // (refresh_token_not_found) and spam errors even on the login page. The
  // page itself is responsible for bouncing already-authenticated users.
  if (isPublicPath) {
    return supabaseResponse;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);

    const redirectResponse = NextResponse.redirect(url);

    // A dead refresh token (e.g. a stale or already-rotated session cookie)
    // produces refresh_token_not_found on every getUser() attempt. Clear the
    // Supabase auth cookies in the redirect so the login page starts clean
    // instead of retrying the invalid token and flooding the logs with errors.
    for (const { name } of request.cookies.getAll()) {
      if (name.includes("-auth-token")) {
        redirectResponse.cookies.set(name, "", { maxAge: -1 });
      }
    }

    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|icons|sw.js|.*\\.png$|.*\\.svg$|.*\\.ico$).*)",
  ],
};
