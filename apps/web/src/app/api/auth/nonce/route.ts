import { NextResponse } from "next/server";
import { issueChallenge } from "@/lib/auth/signin";

export async function POST(req: Request) {
	const { suiAddress } = await req.json();
	if (!suiAddress) return NextResponse.json({ error: "Missing address" }, { status: 400 });
	const { message } = await issueChallenge(suiAddress);
	return NextResponse.json({ message });
}
