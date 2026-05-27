"use client";

import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";

export function CreateAgencyButton({ variant }: { variant?: "empty" }) {
	const router = useRouter();
	const handleCreate = () => router.push("/app/agency/create");

	if (variant === "empty") {
		return (
			<button onClick={handleCreate} className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-base-900 px-5 py-3 font-medium duration-200 transition-all hover:bg-accent">
				<HugeiconsIcon icon={PlusSignIcon} className="h-4 w-4" strokeWidth={2.5} />
				Create your first agency
			</button>
		);
	}
	return (
		<button onClick={handleCreate} className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-base-900 px-5 py-3 font-medium text-base-50 duration-200 transition-all hover:bg-accent">
			<HugeiconsIcon icon={PlusSignIcon} className="h-5 w-5" strokeWidth={2.5} />
			Create
		</button>
	);
}
