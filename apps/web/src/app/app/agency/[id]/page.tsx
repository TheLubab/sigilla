import { NodePalette } from "@/canvas/ui/NodePalette";
import { Canvas } from "@/canvas/ui/Canvas";
import { ActivityPanel } from "@/canvas/ui/ActivityPanel";
import { Inspector } from "@/canvas/ui/Inspector";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { CanvasProvider } from "@/canvas/useCanvas";
import { getCanvas, type CanvasRow } from "./data";
import { AppNode, nodeRegistry } from "@/canvas/registry";
import { Button } from "@/ui/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { ActionBar } from "@/canvas/ui/ActionBar";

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

	const defaultNodes: AppNode[] = [
		{
			id: "agency",
			type: "agency",
			position: { x: 0, y: 0 },
			deletable: false,
			draggable: false,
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
				<aside className="flex flex-col gap-4 overflow-auto w-64 z-10 bg-base-50 text-base-900 border-r border-base-200 py-5">
					<div className="w-full flex p-2 gap-2 items-center">
						<Button
							variant="sidebar"
							size="icon"
							icon={<HugeiconsIcon className="size-5" icon={ArrowLeft02Icon} />}
							href="/app/agencies"
						>
						</Button>
						<div className="text-xxs font-bold uppercase tracking-widest">
							Components
						</div>
					</div>
					<NodePalette />
				</aside>
				<main className="flex min-h-0 flex-1 flex-col">
					<div className="flex-1 relative">
						<div className="z-20 m-6 absolute top-0 right-0 flex justify-end">
							<ActionBar />
						</div>
						<div className="relative z-10 h-full w-full">
							<Canvas isNew={isNew} canvasId={isValidUUID ? id : null} />
						</div>
					</div>
					<ActivityPanel />
				</main>
				<Inspector />
			</div>
		</CanvasProvider>
	);
}
