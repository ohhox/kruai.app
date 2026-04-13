import { NextResponse, type NextRequest } from "next/server";
import { isTokenValid } from "@/lib/jwt";

// Middleware เช็คแค่ exp claim (ไม่ verify signature) เพื่อ redirect token หมดอายุ/malformed
// Signature verification ทำใน requireAuth() → supabase.auth.getUser() ที่ API routes + RSC
// Trade-off: token ปลอมที่มี exp ถูกต้องจะผ่าน middleware ได้ แต่ถูก reject ที่ data layer
const protectedPaths = ["/dashboard", "/generate", "/jobs", "/templates", "/admin"];

export async function middleware(request: NextRequest) {
  // Skip auth check for callback — tokens arrive via URL hash
  if (request.nextUrl.pathname === "/auth/callback") {
    return NextResponse.next();
  }

  const isProtected = protectedPaths.some((p) =>
    request.nextUrl.pathname.startsWith(p)
  );

  if (isProtected) {
    const token = request.cookies.get("sb-access-token")?.value;
    if (!token || !isTokenValid(token)) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
