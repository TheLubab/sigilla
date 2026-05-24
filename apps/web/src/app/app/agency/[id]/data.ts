import { db } from "@/lib/db";

export async function getCanvas(id: string, userId: string) {
	return await db.query.agencyCanvases.findFirst({
		where: {
			id: id,
			userId,
		},
	});
}

export type CanvasRow = Awaited<ReturnType<typeof getCanvas>>;
