"use client";

import { useState } from "react";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { NewAgencyModal } from "@/components/modals/NewAgencyModal";

export function CreateAgencyButton({ variant }: { variant?: "empty" }) {
	const [open, setOpen] = useState(false);

	const button =
		variant === "empty" ? (
			<Button
				onClick={() => setOpen(true)}
				variant="primary"
				icon={<PlusIcon className="h-5 w-5" weight="bold" />}
			>
				Create your first agency
			</Button>
		) : (
			<Button
				onClick={() => setOpen(true)}
				variant="primary"
				icon={<PlusIcon className="h-5 w-5" weight="bold" />}
			>
				Create
			</Button>
		);

	return (
		<>
			{button}
			<NewAgencyModal open={open} onClose={() => setOpen(false)} />
		</>
	);
}
