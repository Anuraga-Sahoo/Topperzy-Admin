import { NextResponse } from "next/server";

// Paths that need authorization
const PROTECTED_PREFIXES = ["/students", "/toppers", "/upload", "/settings", "/admin"];

export async function middleware(request) {
  const token = request.cookies.get("topperzy_admin_token")?.value;
  const { pathname } = request.nextUrl;

  // Check if it is a protected path
  const isRoot = pathname === "/";
  const isProtected = isRoot || PROTECTED_PREFIXES.some(prefix => pathname.startsWith(prefix)) || 
                      (pathname.startsWith("/api") && !pathname.startsWith("/api/auth"));

  // Check if it is the login path
  const isLoginPath = pathname.startsWith("/login");

  const secret = process.env.JWT_SECRET || "topperzy_admin_jwt_secret_key_change_me_in_production";

  if (isProtected) {
    if (!token) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized: Please log in." }, { status: 401 });
      }
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const isValid = await verifyJWT(token, secret);
    if (!isValid) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized: Invalid or expired session." }, { status: 401 });
      }
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete("topperzy_admin_token");
      return response;
    }
  }

  if (isLoginPath && token) {
    const isValid = await verifyJWT(token, secret);
    if (isValid) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

// Custom JWT verification using Edge-compatible Web Crypto API
async function verifyJWT(token, secret) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;

    const [headerB64, payloadB64, signatureB64] = parts;

    // Decode and parse payload to check expiration
    const payloadJson = atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(payloadJson);

    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return false; // Token has expired
    }

    // Verify signature
    const encoder = new TextEncoder();
    const data = encoder.encode(`${headerB64}.${payloadB64}`);
    const keyData = encoder.encode(secret);

    // Import HMAC Key
    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    // Decode Signature from Base64Url
    const rawSignature = Uint8Array.from(
      atob(signatureB64.replace(/-/g, "+").replace(/_/g, "/")),
      (c) => c.charCodeAt(0)
    );

    // Perform signature check
    return await crypto.subtle.verify("HMAC", key, rawSignature, data);
  } catch (err) {
    console.error("JWT verification failed in edge middleware:", err.message);
    return false;
  }
}

export const config = {
  // Apply middleware to everything except static assets/next internals
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|avatar-default.png|.*\\.png|.*\\.jpg|.*\\.svg|.*\\.css).*)",
  ],
};
