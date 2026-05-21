import { Navbar } from "@/components/Navbar";
import { NodePalette } from "@/canvas/ui/NodePalette";
import { Canvas } from "@/canvas/ui/Canvas";
import { ActivityPanel } from "@/canvas/ui/ActivityPanel";
import { Inspector } from "@/canvas/ui/Inspector";

export default function Page() {
	return (
		<div className="flex h-screen flex-col bg-bg">
			<Navbar />
			<div className="flex min-h-0 flex-1">
				<NodePalette />
				<main className="flex min-h-0 flex-1 flex-col">
					<div className="min-h-0 flex-1">
						<Canvas />
					</div>
					<ActivityPanel />
				</main>
				<Inspector />
			</div>
		</div>
	);
}
