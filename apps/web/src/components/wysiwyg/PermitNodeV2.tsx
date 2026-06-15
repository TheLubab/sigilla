'use client';

import { memo, useState } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import {
  XCircleIcon,
  CircleNotchIcon,
  ShieldIcon,
  PencilSimpleIcon,
} from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import bg from '@/assets/images/bg5.jpg';

import { LabeledHandle } from '@/canvas/ui/shared/LabeledHandle';
import { StatusDot } from '@/components/ui/status';
import { cn } from '@/lib/utils';
import { getCoinByType, networkConfig } from '@/config';
import type { PermitPolicies } from '@sigil/db';
import type { AgencyLivePermit } from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import { useRevoke } from '@/canvas/mutations/permit-ops';

export interface PermitNodeV2Data extends Record<string, unknown> {
  kind: 'permit';
  permit: AgencyLivePermit;
  agencyId: string;
  ownerCapId: string | null;
  onEdit: (() => void) | null;
}

export type PermitNodeV2Type = Node<PermitNodeV2Data, 'permit-v2'>;

function shortId(id: string) {
  return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

function formatExpiry(ms: number) {
  if (ms === 0) return 'Never';
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: '2-digit',
  });
}

function fmtAmt(raw: string, decimals: number): string {
  const n = Number(raw) / Math.pow(10, decimals);
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}k`;
  return String(+n.toFixed(2));
}

function periodLabel(resetMs: number): string {
  if (resetMs >= 604_800_000) return 'wk';
  if (resetMs >= 86_400_000) return 'day';
  return 'hr';
}

interface SpendRow {
  symbol: string;
  perTx: string;
  windows: string[];
}
interface SwapRow {
  pair: string;
  maxIn: string;
}
interface SwapBudgetRow {
  symbol: string;
  windows: string[];
}

function deriveSpendRows(policies: PermitPolicies): SpendRow[] {
  return Object.entries(policies.coinAdapter?.coins ?? {}).flatMap(([coinType, data]) => {
    const [key, coin] = getCoinByType(coinType);
    if (!key || !coin) return [];
    return [
      {
        symbol: key,
        perTx: fmtAmt(data.perTxMax, coin.decimals),
        windows: data.windows.map(
          (w) => `${fmtAmt(w.max, coin.decimals)}/${periodLabel(Number(w.resetMs))}`
        ),
      },
    ];
  });
}

function deriveSwapRows(policies: PermitPolicies): SwapRow[] {
  return Object.entries(policies.deepbookSwap?.pools ?? {}).flatMap(([poolId, data]) => {
    const entry = Object.entries(networkConfig.pools).find(
      ([, p]) => p.id.toLowerCase() === poolId.toLowerCase()
    );
    if (!entry) return [];
    const [key, pool] = entry;
    const [, base] = getCoinByType(pool.base);
    return [{ pair: key.replace('_', '/'), maxIn: fmtAmt(data.maxInPerTx, base?.decimals ?? 0) }];
  });
}

function deriveSwapBudgetRows(policies: PermitPolicies): SwapBudgetRow[] {
  return Object.entries(policies.deepbookSwap?.coinBudgets ?? {}).flatMap(([coinType, data]) => {
    if (data.windows.length === 0) return [];
    const [key, coin] = getCoinByType(coinType);
    if (!key || !coin) return [];
    return [
      {
        symbol: key,
        windows: data.windows.map(
          (w) => `${fmtAmt(w.max, coin.decimals)}/${periodLabel(Number(w.resetMs))}`
        ),
      },
    ];
  });
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 pt-1.5">
      <span className="text-[8px] font-bold uppercase tracking-widest text-node-muted">
        {children}
      </span>
      <div className="h-px flex-1 bg-base-100" />
    </div>
  );
}

function PolicyRow({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 leading-snug">
      <span className="shrink-0 font-mono font-medium">{left}</span>
      <span className="truncate text-right text-node-muted">{right}</span>
    </div>
  );
}

function PermitNodeV2Impl({ data, selected }: NodeProps<PermitNodeV2Type>) {
  const permit = data.permit;
  const expiresAtMs = Number(permit.expiresAtMs);
  const expired = expiresAtMs > 0 && expiresAtMs < Date.now();
  const anyRevoked = permit.caps.some((c) => c.isRevoked);
  const revoked = anyRevoked || expired;

  const spendRows = deriveSpendRows(permit.policies);
  const swapRows = deriveSwapRows(permit.policies);
  const swapBudgetRows = deriveSwapBudgetRows(permit.policies);
  const hasDeepFee = !!permit.policies.deepbookSwap?.maxDeepFeePerTx;
  const deepFee = hasDeepFee ? fmtAmt(permit.policies.deepbookSwap!.maxDeepFeePerTx!, 6) : null;

  const revoke = useRevoke();
  const [busy, setBusy] = useState(false);
  const canRevoke = !revoked && !!data.ownerCapId && !busy;
  const canEdit = !revoked && !!data.ownerCapId && !!data.onEdit && !busy;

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
        'group relative w-52 p-2 bg-base-50 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.15)] rounded-3xl transition-all duration-150 hover:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.22)]'
      )}
    >
      <div className="absolute top-0 -translate-y-full h-6 px-2 -left-2 flex gap-1 justify-center items-center">
        <ShieldIcon className="h-4 w-4" />
        <h3 className="truncate font-medium">Permit</h3>
      </div>

      <div
        className="rounded-2xl h-full w-full flex flex-col z-50 relative bg-base-50 border border-base-900/5 px-3 py-2.5 gap-0.5"
        style={{ boxShadow: '0 3px 7px 0 rgb(0 0 0 / 13%), 0 0.6px 1.8px 0 rgb(0 0 0 / 11%)' }}
      >
        <div className="flex items-center justify-between mb-0.5">
          <span
            className={cn(
              'truncate text-xxs text-node-muted',
              !permit.name?.trim() && 'font-mono'
            )}
            title={permit.name?.trim() ? permit.permitId : undefined}
          >
            {permit.name?.trim() || shortId(permit.permitId)}
          </span>
          <div className="flex items-center gap-1">
            {canEdit && (
              <button
                type="button"
                onClick={data.onEdit!}
                title="Edit permit policies"
                className="cursor-pointer rounded p-0.5 text-node-muted opacity-0 transition-all hover:text-base-700 group-hover:opacity-100"
              >
                <PencilSimpleIcon className="size-3" weight="bold" />
              </button>
            )}
            <StatusDot
              variant={revoked ? 'neutral' : 'success'}
              state={revoked ? 'static' : 'pulse'}
            />
          </div>
        </div>

        {spendRows.length > 0 && (
          <div className="text-xxs flex flex-col gap-0.5">
            <SectionHeader>Spend</SectionHeader>
            {spendRows.map((row) => (
              <PolicyRow
                key={row.symbol}
                left={row.symbol}
                right={[`${row.perTx}/tx`, ...row.windows].join(' · ')}
              />
            ))}
          </div>
        )}

        {(swapRows.length > 0 || swapBudgetRows.length > 0) && (
          <div className="text-xxs flex flex-col gap-0.5">
            <SectionHeader>Swap</SectionHeader>
            {swapRows.map((row) => (
              <PolicyRow key={row.pair} left={row.pair} right={`${row.maxIn}/tx`} />
            ))}
            {swapBudgetRows.map((row) => (
              <PolicyRow key={row.symbol} left={row.symbol} right={row.windows.join(' · ')} />
            ))}
            {deepFee && <PolicyRow left="DEEP fee" right={`≤ ${deepFee}/tx`} />}
          </div>
        )}

        <div className="text-xxs flex flex-col gap-0.5">
          <SectionHeader>Permit</SectionHeader>
          <PolicyRow left="Expires" right={formatExpiry(expiresAtMs)} />
          <PolicyRow left="Caps" right={`${permit.caps.length} issued`} />
        </div>

        <div className="pt-1.5">
          {revoked ? (
            <div className="flex w-full items-center justify-center gap-1.5 py-1 text-xxs font-medium">
              <XCircleIcon className="size-3.5" weight="bold" />
              {expired && !anyRevoked ? 'Expired' : 'Revoked'}
            </div>
          ) : (
            <button
              type="button"
              disabled={!canRevoke}
              onClick={handleRevoke}
              title={
                !data.ownerCapId
                  ? 'Owner cap not yet indexed, try again in a moment'
                  : 'Kill switch, sets expiry to the past. Irreversible.'
              }
              className="w-full cursor-pointer rounded-full flex items-center justify-center gap-1.5 bg-red-500 py-1 text-xxs font-medium text-base-50 hover:bg-red-600 disabled:opacity-35 disabled:pointer-events-none"
            >
              {busy && <CircleNotchIcon className="size-3.5 animate-spin" weight="bold" />}
              {busy ? 'Revoking…' : 'Revoke'}
            </button>
          )}
        </div>
      </div>

      <Image
        alt="background abstract"
        src={bg}
        placeholder="blur"
        fill
        sizes="300px"
        className="z-10 opacity-70 object-cover rounded-3xl absolute inset-0"
      />

      <LabeledHandle
        id="agency"
        type="target"
        position={Position.Top}
        label="agency"
        tone="accent"
      />
      <LabeledHandle id="cap" type="source" position={Position.Bottom} label="cap" tone="accent" />
    </div>
  );
}

export default memo(PermitNodeV2Impl);
