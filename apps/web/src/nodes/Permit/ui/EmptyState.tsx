"use client";

interface Props {
	hasUpstreamAgency: boolean;
	errorMessage?: string;
}

export function EmptyState({ hasUpstreamAgency, errorMessage }: Props) {
	return (
		<div className="space-y-1.5">
			{errorMessage && (
				<div className="rounded border border-danger/30 bg-danger/5 py-1.5 font-mono text-xxs leading-snug text-danger">
					{errorMessage}
				</div>
			)}
			<div className="rounded border border-dashed border-node-rim bg-bg/60 py-2 text-center text-xxs text-muted">
				{hasUpstreamAgency ? (
					<>
						Wire policies, then{" "}
						<span className="font-semibold text-accent">Publish</span>.
					</>
				) : (
					<>
						Wire an <span className="font-semibold text-node-ink">Agency</span>{" "}
						above to start.
					</>
				)}
			</div>
		</div>
	);
}
