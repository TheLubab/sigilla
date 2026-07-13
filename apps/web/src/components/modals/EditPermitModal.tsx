'use client';

import { type ReactNode, useState, useMemo } from 'react';
import { Transaction } from '@mysten/sui/transactions';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { useQueryClient } from '@tanstack/react-query';
import { CircleNotchIcon, CopyIcon } from '@phosphor-icons/react/dist/ssr';
import toast from 'react-hot-toast';
import type { CoinKey } from '@sigil/config';
import type { PermitPolicies } from '@sigil/db';

import { cn } from '@/lib/utils';
import { useSigilClient } from '@/hooks/useSigilClient';
import { dAppKit } from '@/dapp-kit';
import {
  POLICY_MODULES,
  type PolicyBuildCtx,
  type PolicyConfig,
  type PolicyKind,
  type PolicyChainShape,
} from '@/components/permit/policies';
import { makeCoinCache, coinByType } from '@/lib/coins/helpers';
import { setPermitName } from '@/server/actions/permits';
import { getCoinByType, networkConfig } from '@/config';
import type { AgencyLivePermit } from '@/canvas/nodes/Agency/hooks/useAgencyLive';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// ─── Chain → form conversion ──────────────────────────────────────────────────

function rawToHuman(raw: string, decimals: number): number {
  return Number(raw) / Math.pow(10, decimals);
}

function fromChainPolicies(policies: PermitPolicies): PolicyConfig[] {
  const result: PolicyConfig[] = [];

  if (policies.coinAdapter) {
    const coinPolicies = Object.entries(policies.coinAdapter.coins).flatMap(([coinType, data]) => {
      const [key, coin] = getCoinByType(coinType);
      if (!key || !coin) return [];
      return [{
        coinKey: key as CoinKey,
        perTxMax: rawToHuman(data.perTxMax, coin.decimals),
        windows: data.windows.map((w) => ({
          max: rawToHuman(w.max, coin.decimals),
          resetMs: Number(w.resetMs),
        })),
      }];
    });
    result.push({ id: 'spending', kind: 'spending', config: { coinPolicies } });
  }

  if (policies.deepbookSwap) {
    const { useCoin } = makeCoinCache();
    const allPools = Object.keys(networkConfig.pools) as Array<keyof typeof networkConfig.pools>;

    const poolPolicies = Object.entries(policies.deepbookSwap.pools).flatMap(([poolId, data]) => {
      const poolKey = allPools.find(
        (k) => networkConfig.pools[k].id.toLowerCase() === poolId.toLowerCase()
      );
      if (!poolKey) return [];
      const baseDecimals = coinByType(networkConfig.pools[poolKey].base)?.decimals ?? 0;
      return [{ poolKey, maxInPerTx: rawToHuman(data.maxInPerTx, baseDecimals) }];
    });

    const coinBudgets = Object.entries(policies.deepbookSwap.coinBudgets).flatMap(
      ([coinType, data]) => {
        const [key, coin] = getCoinByType(coinType);
        if (!key || !coin) return [];
        return [{
          coinKey: key as CoinKey,
          perTxMax: rawToHuman(data.perTxMax, coin.decimals),
          windows: data.windows.map((w) => ({
            max: rawToHuman(w.max, coin.decimals),
            resetMs: Number(w.resetMs),
          })),
        }];
      }
    );

    const deepDecimals = useCoin('DEEP' as CoinKey).decimals;
    const maxDeepFeePerTx = policies.deepbookSwap.maxDeepFeePerTx
      ? rawToHuman(policies.deepbookSwap.maxDeepFeePerTx, deepDecimals)
      : 1;

    result.push({
      id: 'quickswap',
      kind: 'quickswap',
      config: { poolPolicies, coinBudgets, maxDeepFeePerTx },
    });
  }

  return result;
}

function chainShapeFor(kind: PolicyKind, policies: PermitPolicies): PolicyChainShape | null {
  if (kind === 'spending') {
    if (!policies.coinAdapter) return null;
    return { coinTypes: new Set(Object.keys(policies.coinAdapter.coins)) };
  }
  if (kind === 'quickswap') {
    if (!policies.deepbookSwap) return null;
    return {
      coinTypes: new Set(Object.keys(policies.deepbookSwap.coinBudgets)),
      poolIds: new Set(Object.keys(policies.deepbookSwap.pools)),
    };
  }
  return null;
}

// ─── Expiry row ───────────────────────────────────────────────────────────────

function toLocalIso(ms: number) {
  return new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function ExpiryRow({ value, onChange }: { value: number; onChange: (ms: number) => void }) {
  const enabled = value > 0;
  const [inputStr, setInputStr] = useState(() => (value > 0 ? toLocalIso(value) : ''));

  const handleToggle = () => {
    if (enabled) {
      onChange(0);
      setInputStr('');
    } else {
      const defaultMs = Date.now() + 30 * 24 * 60 * 60 * 1000;
      onChange(defaultMs);
      setInputStr(toLocalIso(defaultMs));
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={handleToggle}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
          enabled ? 'bg-primary-500' : 'bg-base-200'
        )}
      >
        <span
          className={cn(
            'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
            enabled ? 'translate-x-4' : 'translate-x-0'
          )}
        />
      </button>
      {enabled ? (
        <Input
          type="datetime-local"
          value={inputStr}
          onChange={(e) => {
            setInputStr(e.target.value);
            const ms = new Date(e.target.value).getTime();
            if (!isNaN(ms)) onChange(ms);
          }}
          className="flex-1"
        />
      ) : (
        <span className="text-xs text-base-500">No expiry set</span>
      )}
    </div>
  );
}

// ─── Policy card ──────────────────────────────────────────────────────────────

function PolicyCard({
  label,
  description,
  enabled,
  onToggle,
  children,
}: {
  label: string;
  description?: string;
  enabled: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        'border transition-colors',
        enabled ? 'border-base-300' : 'border-base-200'
      )}
    >
      <div className="flex items-center gap-3 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium">{label}</div>
          {description && (
            <div className="mt-0.5 text-[11px] leading-relaxed text-base-500">{description}</div>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={onToggle}
          className={cn(
            'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
            enabled ? 'bg-primary-500' : 'bg-base-200'
          )}
        >
          <span
            className={cn(
              'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
              enabled ? 'translate-x-4' : 'translate-x-0'
            )}
          />
        </button>
      </div>
      {enabled && children && (
        <div className="border-t border-base-200 bg-base-100 px-3 py-3">{children}</div>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-base-500">
        {children}
      </span>
      <div className="h-px flex-1 bg-base-200" />
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export function EditPermitModal({
  open,
  onClose,
  agencyId,
  ownerCapId,
  permit,
}: {
  open: boolean;
  onClose: () => void;
  agencyId: string;
  ownerCapId: string | null;
  permit: AgencyLivePermit;
}) {
  const client = useSigilClient();
  const account = useCurrentAccount();
  const queryClient = useQueryClient();

  const initialExpiry = useMemo(() => Number(permit.expiresAtMs), [permit]);
  const initialPolicies = useMemo(() => fromChainPolicies(permit.policies), [permit]);

  const [name, setName] = useState(permit.name ?? '');
  const [expiresAtMs, setExpiresAtMs] = useState(initialExpiry);
  const [policies, setPolicies] = useState<PolicyConfig[]>(initialPolicies);
  const [submitting, setSubmitting] = useState(false);

  const enable = (kind: PolicyKind) => {
    const m = POLICY_MODULES.find((m) => m.kind === kind)!;
    setPolicies([...policies, { id: kind, kind, config: m.defaultConfig() } as PolicyConfig]);
  };
  const disable = (kind: PolicyKind) => setPolicies(policies.filter((p) => p.kind !== kind));
  const patchPolicy = (kind: PolicyKind, config: unknown) =>
    setPolicies(policies.map((p) => (p.kind === kind ? ({ ...p, config } as PolicyConfig) : p)));

  const handleSubmit = async () => {
    if (!account) { toast.error('Connect a wallet first'); return; }
    if (expiresAtMs > 0 && isNaN(expiresAtMs)) { toast.error('Expiry date is invalid'); return; }

    for (const p of policies) {
      if (p.kind === 'spending') {
        for (const coin of p.config.coinPolicies) {
          if (coin.perTxMax <= 0) { toast.error(`${coin.coinKey}: per-transaction limit must be > 0`); return; }
          for (const w of coin.windows) {
            if (w.max <= 0) { toast.error(`${coin.coinKey}: time window limit must be > 0`); return; }
          }
        }
      }
      if (p.kind === 'quickswap') {
        for (const pool of p.config.poolPolicies) {
          if (pool.maxInPerTx <= 0) { toast.error(`${pool.poolKey}: max input per swap must be > 0`); return; }
        }
        for (const budget of p.config.coinBudgets) {
          if (budget.perTxMax <= 0) { toast.error(`${budget.coinKey}: per-swap budget must be > 0`); return; }
          for (const w of budget.windows) {
            if (w.max <= 0) { toast.error(`${budget.coinKey}: time window limit must be > 0`); return; }
          }
        }
        if (p.config.maxDeepFeePerTx <= 0) { toast.error('Max DEEP fee per swap must be > 0'); return; }
      }
    }

    const nameChanged = name.trim() !== (permit.name ?? '');
    const expiryChanged = expiresAtMs !== initialExpiry;
    const policiesChanged = JSON.stringify(policies) !== JSON.stringify(initialPolicies);

    if (!nameChanged && !expiryChanged && !policiesChanged) {
      toast('No changes to save');
      return;
    }

    setSubmitting(true);
    try {
      // Only sign an on-chain tx when something on-chain actually changed —
      // the name is off-chain, so name-only edits skip the wallet entirely.
      if (expiryChanged || policiesChanged) {
        if (!ownerCapId) {
          toast.error('Owner cap not yet indexed — try again in a moment');
          return;
        }
        const tx = new Transaction();
        const sigil = client.sigil;
        const permitArg = tx.object(permit.permitId);
        const cap = tx.object(ownerCapId);

        if (expiryChanged) {
          tx.add(sigil.call.permit.setExpiry({
            arguments: { permit: permitArg, cap, expiresAt: expiresAtMs },
          }));
        }

        const { useCoin } = makeCoinCache();
        const policyCtx: PolicyBuildCtx = {
          tx, sigil, permit: permitArg, cap,
          resolveCoin: (k) => useCoin(k),
        };

        for (const m of POLICY_MODULES) {
          const current = policies.find((p) => p.kind === m.kind);
          const prev = chainShapeFor(m.kind, permit.policies);

          if (current && m.publish.build) {
            m.publish.build(current as never, prev, policyCtx);
          } else if (!current && prev !== null && m.publish.dropAll) {
            m.publish.dropAll(prev, policyCtx);
          }
        }

        const signed = await dAppKit.signTransaction({ transaction: tx });
        const bytesStr = (signed as any).bytes || (signed as any).transactionBlockBytes;
        const transactionBytes = Uint8Array.from(atob(bytesStr), (c) => c.charCodeAt(0));
        const result = await client.core.executeTransaction({
          transaction: transactionBytes,
          signatures: [signed.signature],
        });
        if (result.FailedTransaction) {
          throw new Error(result.FailedTransaction.status.error?.message ?? 'Transaction failed');
        }
        const digest = result.Transaction.digest;
        await client.core.waitForTransaction({ digest });
        await client.core.getTransaction({ digest, include: { effects: true, events: true } });
      }

      if (nameChanged) {
        await setPermitName(permit.permitId, agencyId, name.trim());
      }

      toast.success('Permit updated');
      queryClient.invalidateQueries({ queryKey: ['agency-live', agencyId] });
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update permit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !submitting) onClose(); }}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Permit</DialogTitle>
          <DialogDescription>
            Modify the rules for this permit. Changes go directly to chain.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-1">
          <div className="flex flex-col gap-2.5">
            <SectionLabel>Permit ID</SectionLabel>
            <div className="flex items-center gap-2 rounded-xl border border-base-200 bg-base-100 px-3 py-2">
              <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-base-700">
                {permit.permitId}
              </code>
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard.writeText(permit.permitId).then(
                    () => toast.success('Copied'),
                    () => toast.error('Copy failed')
                  )
                }
                className="rounded p-1 opacity-60 transition-opacity hover:opacity-100"
                title="Copy permit address"
              >
                <CopyIcon className="h-3.5 w-3.5" weight="bold" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <SectionLabel>Name</SectionLabel>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Trading desk (optional)"
              maxLength={60}
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <SectionLabel>Expiry</SectionLabel>
            <ExpiryRow value={expiresAtMs} onChange={setExpiresAtMs} />
          </div>

          <div className="flex flex-col gap-2.5">
            <SectionLabel>Policies</SectionLabel>
            <div className="flex flex-col gap-2">
              {POLICY_MODULES.filter((m) => m.kind !== "orderbook" || policies.some((p) => p.kind === "orderbook")).map((m) => {
                const policy = policies.find((p) => p.kind === m.kind);
                const Form = m.Form;
                return (
                  <PolicyCard
                    key={m.kind}
                    label={m.label}
                    description={m.description}
                    enabled={!!policy}
                    onToggle={() => (policy ? disable(m.kind) : enable(m.kind))}
                  >
                    {policy && (
                      <Form
                        config={policy.config as never}
                        onChange={(c) => patchPolicy(m.kind, c)}
                      />
                    )}
                  </PolicyCard>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter>
          <DialogClose
            render={
              <Button variant="outline" disabled={submitting}>
                Cancel
              </Button>
            }
          />
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !account}
            icon={submitting && <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />}
          >
            {submitting ? 'Saving…' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
