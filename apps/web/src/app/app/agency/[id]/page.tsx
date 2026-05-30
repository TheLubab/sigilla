import { notFound } from "next/navigation";
import { getAgencyLive } from "@/server/queries/getAgencyLive";
import { CanvasShell } from "./CanvasShell";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	if (!id || !/^0x[0-9a-f]{1,64}$/i.test(id)) notFound();
	const initial = await getAgencyLive(id);
	if (!initial) notFound();

	return <CanvasShell agencyId={id} initialData={initial} />;
}
