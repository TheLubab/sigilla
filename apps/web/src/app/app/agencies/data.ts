import { db } from "@/lib/db";

export async function getCanvases(userId: string) {
	return db.query.agencyCanvases.findMany({
		where: { userId },
		with: { agency: true },
	});
}

export type CanvasWithAgency = Awaited<ReturnType<typeof getCanvases>>[number];
