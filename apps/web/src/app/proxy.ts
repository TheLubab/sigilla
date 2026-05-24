import { NextRequest, NextResponse } from "next/server";

const isAuthenticated = false;

export function proxy(req: NextRequest) {
	const path = req.nextUrl.pathname;

	if (path.startsWith("/app") && !path.startsWith("/app/auth")) {
		if (!isAuthenticated) {
			return NextResponse.redirect(new URL("/app/auth", req.url));
		}
	}

	return NextResponse.next();
}

export const config = {
	matcher: ["/app/:path*"],
};
