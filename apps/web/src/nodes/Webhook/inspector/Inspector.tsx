"use client";

import type { Node } from "@xyflow/react";
import {
	CopyFieldRow,
	InspectorSection,
} from "@/canvas/ui/inspector/primitives";
import type { WebhookNodeData } from "..";

const DESCRIPTION =
	"Fires when an external system POSTs to the endpoint. Requests must include the signing secret as a header.";

export function Inspector({
	node,
}: {
	node: Node<WebhookNodeData, "webhook">;
}) {
	const { endpoint, signingSecret } = node.data;

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{DESCRIPTION}</p>

			<InspectorSection
				label="Endpoint"
				info="Send a POST request to this URL to fire the trigger. Generated on publish."
			>
				{endpoint ? (
					<CopyFieldRow label="URL" value={endpoint} />
				) : (
					<p className="text-xs italic text-muted/70">Generated on publish.</p>
				)}
			</InspectorSection>

			<InspectorSection
				label="Signing secret"
				info="Include this in the X-Sigil-Signature header (HMAC-SHA256) so we can verify the request. Rotate any time."
			>
				{signingSecret ? (
					<div className="flex flex-col gap-1.5">
						<CopyFieldRow label="Secret" value={signingSecret} />
						<button
							type="button"
							className="self-start text-[10px] text-muted transition-colors hover:text-accent"
						>
							+ rotate secret
						</button>
					</div>
				) : (
					<p className="text-xs italic text-muted/70">Generated on publish.</p>
				)}
			</InspectorSection>
		</div>
	);
}
