import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/tokens";
import { authConfig } from "@/lib/auth/config";

export async function proxy(req: NextRequest) {
	const isAuthenticated = !!(await verifyToken(req.cookies.get(authConfig.sessionCookie)?.value));

	const path = req.nextUrl.pathname;
	const isAuthRoute = path === "/app/auth" || path.startsWith("/app/auth/");

	if (path.startsWith("/app") && !isAuthRoute) {
		if (!isAuthenticated) {
			return NextResponse.redirect(new URL("/app/auth", req.url));
		}
	}
	if (isAuthRoute) {
		if (isAuthenticated) {
			return NextResponse.redirect(new URL("/app", req.url));
		}
	}

	return NextResponse.next();
}

export const config = {
	matcher: ["/app/:path*"],
};
