"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { NewAgencyModal } from "@/components/modals/NewAgencyModal";

export function CreateAgencyButton({ variant }: { variant?: "empty" }) {
	const [open, setOpen] = useState(false);

	const button =
		variant === "empty" ? (
			<Button
				onClick={() => setOpen(true)}
				variant="primary"
				icon={<HugeiconsIcon icon={PlusSignIcon} className="h-5 w-5" strokeWidth={2.5} />}
			>
				Create your first agency
			</Button>
		) : (
			<Button
				onClick={() => setOpen(true)}
				variant="primary"
				icon={<HugeiconsIcon icon={PlusSignIcon} className="h-5 w-5" strokeWidth={2.5} />}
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
