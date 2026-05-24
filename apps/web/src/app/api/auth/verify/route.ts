import { NextResponse } from "next/server";
import { verifyAndCreateSession } from "@/lib/auth/signin";

export async function POST(req: Request) {
	try {
		const user = await verifyAndCreateSession(await req.json());
		return NextResponse.json({ user });
	} catch {
		return NextResponse.json({ error: "Verification failed" }, { status: 401 });
	}
}
