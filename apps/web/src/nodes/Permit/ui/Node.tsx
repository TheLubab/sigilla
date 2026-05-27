"use client";

import { memo, useMemo } from "react";
import { type Node, Position, useReactFlow, type NodeProps } from "@xyflow/react";

import { cn } from "@/lib/utils";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import { EmptyState } from "./EmptyState";
import { DeployedState } from "./DeployedState";
import { PendingState } from "./PendingState";
import bg from "@/assets/images/bg5.jpg";

import type { PermitNodeData } from "../index";
import type { AppNode } from "@/canvas/registry";
import Image from "next/image";
import Shield from "@/ui/shield";
import { HugeiconsIcon } from "@hugeicons/react";
import { Shield02Icon, SquareLock01Icon } from "@hugeicons/core-free-icons";
import { StatusDot } from "@/ui/status";

type PermitNodeType = Node<PermitNodeData, "permit">;

function PermitNodeImpl({ id, data, selected }: NodeProps<PermitNodeType>) {
	const flow = useReactFlow<AppNode>();

	const upstream = useMemo(() => {
		const incoming = flow.getEdges().find((e) => e.target === id);
		if (!incoming) return null;
		const src = flow.getNode(incoming.source);
		if (!src || src.type !== "agency") return null;
		return src;
	}, [flow, id]);

	const { state } = data;
	const deployed = state === "deployed" && !!data.permit;
	const revoked = state === "revoked" && !!data.permit;
	const deploying = state === "deploying";

	const upstreamOwnerCapId = upstream?.data.agency?.ownerCapId ?? null;

	return (
		<div
			className={cn(
				"aspect-square relative w-48 p-2 bg-base-50 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.15)] rounded-3xl transition-all duration-150",
				selected && "ring-2 ring-accent ring-offset-2",
			)}
		>

			<div className="absolute top-0 -translate-y-full h-6 px-2 -left-2 flex gap-1 justify-center items-center">
				<HugeiconsIcon icon={Shield02Icon} className="h-4 w-4" />
				<h3 className="truncate font-medium">
					Permit
				</h3>
			</div>

			<div className="rounded-2xl h-full w-full flex flex-col z-50 relative bg-base-50 px-3 py-2"
				style={{
					boxShadow: "0 3px 7px 0 rgb(0 0 0 / 13%), 0 0.6px 1.8px 0 rgb(0 0 0 / 11%)"
				}}>

				<div className="flex items-center justify-between ">
					<span className="truncate text-xxs text-node-muted">{data?.label}</span>
					<StatusDot
						variant={deployed ? "success" : revoked ? "neutral" : deploying ? "info" : "neutral"}
						state={deployed ? "pulse" : revoked ? "static" : deploying ? "loading" : "offline"}
					/>
				</div>

				<div className="flex items-center justify-center my-2">
					<Shield className="w-16" variant={revoked ? "red" : (deploying || !deployed) ? "gray" : "blue"}>
						<HugeiconsIcon icon={SquareLock01Icon} className="h-5 w-5 text-base-50/90" strokeWidth={2} />
					</Shield>
				</div>

				<div className="my-auto">
					{deploying ? (
						<PendingState />
					) : (deployed || revoked) && data.permit ? (
						<DeployedState
							nodeId={id}
							permit={data.permit}
							upstreamOwnerCapId={upstreamOwnerCapId}
							revoked={revoked}
						/>
					) : (
						<EmptyState
							errorMessage={data.errorMessage}
							hasUpstreamAgency={!!upstream}
						/>
					)}
				</div>
			</div>

			<Image
				alt="background abstract"
				src={bg}
				placeholder="blur"
				quality={100}
				fill
				sizes="300px"
				className="z-10 opacity-70 object-cover rounded-3xl absolute inset-0"
			/>

			<LabeledHandle
				type="target"
				position={Position.Top}
				label="agency"
				tone={upstream ? "accent" : "muted"}
			/>
			<LabeledHandle
				type="source"
				position={Position.Bottom}
				label="cap"
				tone={deployed ? "accent" : "muted"}
			/>
		</div>
	);
}

export default memo(PermitNodeImpl);
