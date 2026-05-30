'use client';

import { memo, useState } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  CancelCircleIcon,
  Loading03Icon,
  Shield02Icon,
  SquareLock01Icon,
} from '@hugeicons/core-free-icons';
import Image from 'next/image';
import bg from '@/assets/images/bg5.jpg';

import { LabeledHandle } from '@/canvas/ui/shared/LabeledHandle';
import { StatusDot } from '@/components/ui/status';
import Shield from '@/components/ui/shield';
import { cn } from '@/lib/utils';
import type { AgencyLivePermit } from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import { useRevoke } from '@/canvas/mutations/permit-ops';

export interface PermitNodeV2Data extends Record<string, unknown> {
  kind: 'permit';
  permit: AgencyLivePermit;
  agencyId: string;
  ownerCapId: string | null;
}

export type PermitNodeV2Type = Node<PermitNodeV2Data, 'permit-v2'>;

function shortId(id: string) {
  return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

function formatExpiry(ms: number) {
  if (ms === 0) return 'Never';
  return new Date(ms).toLocaleString();
}

function PermitNodeV2Impl({ data, selected }: NodeProps<PermitNodeV2Type>) {
  const permit = data.permit;
  const expiresAtMs = Number(permit.expiresAtMs);
  const expired = expiresAtMs > 0 && expiresAtMs < Date.now();
  const anyRevoked = permit.caps.some((c) => c.isRevoked);
  const revoked = anyRevoked || expired;

  const spendingCount = Object.keys(permit.policies.coinAdapter?.coins ?? {}).length;
  const quickswapPoolCount = Object.keys(permit.policies.deepbookSwap?.pools ?? {}).length;
  const quickswapCoinCount = Object.keys(permit.policies.deepbookSwap?.coinBudgets ?? {}).length;
  const hasPolicies = spendingCount + quickswapPoolCount + quickswapCoinCount > 0;

  const revoke = useRevoke();
  const [busy, setBusy] = useState(false);
  const canRevoke = !revoked && !!data.ownerCapId && !busy;

  const handleRevoke = async () => {
    if (!canRevoke || !data.ownerCapId) return;
    setBusy(true);
    try {
      await revoke({
        permitId: permit.permitId,
        ownerCapId: data.ownerCapId,
        agencyId: data.agencyId,
      });
    } catch {
      // toast already shown by usePermitMutation
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={cn(
        'aspect-square relative w-48 p-2 bg-base-50 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.15)] rounded-3xl transition-all duration-150',
        selected && 'ring-2 ring-accent ring-offset-2'
      )}
    >
      <div className="absolute top-0 -translate-y-full h-6 px-2 -left-2 flex gap-1 justify-center items-center">
        <HugeiconsIcon icon={Shield02Icon} className="h-4 w-4" />
        <h3 className="truncate font-medium">Permit</h3>
      </div>

      <div
        className="rounded-2xl h-full w-full flex flex-col z-50 relative bg-base-50 px-3 py-2"
        style={{ boxShadow: '0 3px 7px 0 rgb(0 0 0 / 13%), 0 0.6px 1.8px 0 rgb(0 0 0 / 11%)' }}
      >
        <div className="flex items-center justify-between">
          <span className="truncate text-xxs text-node-muted font-mono">
            {shortId(permit.permitId)}
          </span>
          <StatusDot
            variant={revoked ? 'neutral' : 'success'}
            state={revoked ? 'static' : 'pulse'}
          />
        </div>

        <div className="flex items-center justify-center my-2">
          <Shield className="w-16" variant={revoked ? 'red' : 'blue'}>
            <HugeiconsIcon
              icon={SquareLock01Icon}
              className="h-5 w-5 text-base-50/90"
              strokeWidth={2}
            />
          </Shield>
        </div>

        <div className="text-xxs space-y-1 mb-2">
          <div className="flex justify-between opacity-70">
            <span>Expires</span>
            <span>{formatExpiry(expiresAtMs)}</span>
          </div>
          {hasPolicies && (
            <div className="flex justify-between opacity-70">
              <span>Policies</span>
              <span>
                {spendingCount > 0 && `${spendingCount} spend`}
                {spendingCount > 0 && quickswapPoolCount + quickswapCoinCount > 0 && ' · '}
                {quickswapPoolCount + quickswapCoinCount > 0 &&
                  `${quickswapPoolCount + quickswapCoinCount} swap`}
              </span>
            </div>
          )}
        </div>

        {revoked ? (
          <div className="mt-auto flex w-full items-center justify-center gap-1.5 py-1 text-xxs font-medium">
            <HugeiconsIcon icon={CancelCircleIcon} className="size-3.5" strokeWidth={2.5} />
            {expired && !anyRevoked ? 'Expired' : 'Revoked'}
          </div>
        ) : (
          <button
            type="button"
            disabled={!canRevoke}
            onClick={handleRevoke}
            title={
              !data.ownerCapId
                ? 'Owner cap not yet indexed — try again in a moment'
                : 'Kill switch — sets expiry to the past. Irreversible.'
            }
            className="mt-auto mx-auto flex px-3 cursor-pointer rounded-full items-center justify-center gap-1.5 bg-red-500 py-1 text-xxs font-medium text-base-50 hover:bg-red-600 disabled:opacity-35 disabled:pointer-events-none"
          >
            {busy && (
              <HugeiconsIcon
                icon={Loading03Icon}
                className="size-3.5 animate-spin"
                strokeWidth={2.5}
              />
            )}
            {busy ? 'Revoking…' : 'Revoke'}
          </button>
        )}
      </div>

      <Image
        alt="background abstract"
        src={bg}
        placeholder="blur"
        fill
        sizes="300px"
        className="z-10 opacity-70 object-cover rounded-3xl absolute inset-0"
      />

      <LabeledHandle type="target" position={Position.Top} label="agency" tone="accent" />
      <LabeledHandle type="source" position={Position.Bottom} label="cap" tone="accent" />
    </div>
  );
}

export default memo(PermitNodeV2Impl);
