import { NodePalette } from "@/canvas/ui/NodePalette";
import { Canvas } from "@/canvas/ui/Canvas";
import { ActivityPanel } from "@/canvas/ui/ActivityPanel";
import { Inspector } from "@/canvas/ui/Inspector";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { CanvasProvider } from "@/canvas/useCanvas";
import { getCanvas, type CanvasRow } from "./data";
import { nodeRegistry } from "@/canvas/registry";

export default async function Page({ params }: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const isValidUUID =
		/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
	const isNew = id === "create";
	if (!isNew && !isValidUUID) notFound();

	let canvas: CanvasRow | null = null;
	if (!isNew) {
		const user = await requireSession();
		canvas = await getCanvas(id, user.id)
		if (!canvas) notFound();
	}

	const defaultNodes = [
		{
			id: "agency",
			type: "agency",
			position: { x: 0, y: 0 },
			data: {
				...nodeRegistry["agency"].defaultData(),
				label: "My Agency",
				state: "new",
			},
		},
	]

	return (
		<CanvasProvider
			init={{
				nodes: canvas?.graph.nodes ?? defaultNodes,
				edges: canvas?.graph.edges ?? [],
			}}
		>
			<div className="flex min-h-0 flex-1">

				<NodePalette />
				<main className="flex min-h-0 flex-1 flex-col">
					<div className="min-h-0 flex-1">
						<Canvas isNew={isNew} canvasId={isValidUUID ? id : null} />
					</div>
					<ActivityPanel />
				</main>
				<Inspector />
			</div>
		</CanvasProvider>
	);
}
