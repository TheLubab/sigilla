'use client';

import { type ReactNode, useState } from 'react';
import { Transaction } from '@mysten/sui/transactions';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { useQueryClient } from '@tanstack/react-query';
import { CircleNotchIcon } from '@phosphor-icons/react/dist/ssr';
import toast from 'react-hot-toast';

import { cn } from '@/lib/utils';
import { useSigilClient } from '@/hooks/useSigilClient';
import { dAppKit } from '@/dapp-kit';
import {
  POLICY_MODULES,
  type PolicyBuildCtx,
  type PolicyConfig,
  type PolicyKind,
} from '@/components/permit/policies';
import { makeCoinCache } from '@/lib/coins/helpers';
import { setPermitName } from '@/server/actions/permits';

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
            <div className="mt-0.5 text-[11px] leading-relaxed text-base-500">
              {description}
            </div>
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
        <div className="border-t border-base-200 bg-base-100 px-3 py-3">
          {children}
        </div>
      )}
    </div>
  );
}

// ─── SectionLabel ─────────────────────────────────────────────────────────────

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

export function NewPermitModal({
  open,
  onClose,
  agencyId,
  ownerCapId,
}: {
  open: boolean;
  onClose: () => void;
  agencyId: string;
  ownerCapId: string | null;
}) {
  const client = useSigilClient();
  const account = useCurrentAccount();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [expiresAtMs, setExpiresAtMs] = useState(0);
  const [policies, setPolicies] = useState<PolicyConfig[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const enable = (kind: PolicyKind) => {
    const m = POLICY_MODULES.find((m) => m.kind === kind)!;
    setPolicies([...policies, { id: kind, kind, config: m.defaultConfig() } as PolicyConfig]);
  };
  const disable = (kind: PolicyKind) => setPolicies(policies.filter((p) => p.kind !== kind));
  const patchPolicy = (kind: PolicyKind, config: unknown) =>
    setPolicies(policies.map((p) => (p.kind === kind ? ({ ...p, config } as PolicyConfig) : p)));

  const handleSubmit = async () => {
    if (!account) {
      toast.error('Connect a wallet first');
      return;
    }
    if (!ownerCapId) {
      toast.error('Owner cap not yet indexed — try again in a moment');
      return;
    }
    if (expiresAtMs > 0 && isNaN(expiresAtMs)) {
      toast.error('Expiry date is invalid');
      return;
    }
    for (const p of policies) {
      if (p.kind === 'spending') {
        for (const coin of p.config.coinPolicies) {
          if (coin.perTxMax <= 0) { toast.error(`${coin.coinKey}: per-transaction limit must be greater than 0`); return; }
          for (const w of coin.windows) {
            if (w.max <= 0) { toast.error(`${coin.coinKey}: time window limit must be greater than 0`); return; }
          }
        }
      }
      if (p.kind === 'quickswap') {
        for (const pool of p.config.poolPolicies) {
          if (pool.maxInPerTx <= 0) { toast.error(`${pool.poolKey}: max input per swap must be greater than 0`); return; }
        }
        for (const budget of p.config.coinBudgets) {
          if (budget.perTxMax <= 0) { toast.error(`${budget.coinKey}: per-swap budget must be greater than 0`); return; }
          for (const w of budget.windows) {
            if (w.max <= 0) { toast.error(`${budget.coinKey}: time window limit must be greater than 0`); return; }
          }
        }
        if (p.config.maxDeepFeePerTx <= 0) { toast.error('Max DEEP fee per swap must be greater than 0'); return; }
      }
      if (p.kind === 'orderbook') {
        if (p.config.maxOpenOrders <= 0) { toast.error('Max open orders must be greater than 0'); return; }
        for (const pool of p.config.poolPolicies) {
          if (pool.maxOrderQuantity <= 0) { toast.error(`${pool.poolKey}: max order quantity must be greater than 0`); return; }
        }
      }
    }
    setSubmitting(true);
    try {
      const tx = new Transaction();
      const sigil = client.sigil;
      const agency = tx.object(agencyId);
      const cap = tx.object(ownerCapId);
      const permit = tx.add(
        sigil.call.permit._new({
          arguments: { agency, cap, expiresAt: expiresAtMs },
        })
      );

      const { useCoin } = makeCoinCache();
      const policyCtx: PolicyBuildCtx = {
        tx,
        sigil,
        permit,
        cap,
        resolveCoin: (k) => useCoin(k),
      };
      for (const p of policies) {
        const m = POLICY_MODULES.find((m) => m.kind === p.kind)!;
        m.publish.build?.(p as never, null, policyCtx);
      }

      tx.add(sigil.call.permit.share({ arguments: { permit } }));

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
      const full = await client.core.getTransaction({
        digest,
        include: { effects: true, events: true },
      });

      // Persist the off-chain name against the freshly created permit id. The
      // upsert in setPermitName tolerates the indexer not having written the
      // row yet.
      const trimmedName = name.trim();
      if (trimmedName) {
        const created = (full.Transaction?.events ?? []).find((e) =>
          e.eventType.endsWith('::permit::PermitCreated')
        );
        const permitId = created
          ? String((created.json as { permit_id?: string })?.permit_id ?? '')
          : '';
        if (permitId) {
          try {
            await setPermitName(permitId, agencyId, trimmedName);
          } catch {
            toast.error('Permit created, but saving its name failed');
          }
        }
      }

      toast.success('Permit created');
      queryClient.invalidateQueries({ queryKey: ['agency-live', agencyId] });
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create permit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && !submitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Permit</DialogTitle>
          <DialogDescription>
            Wire the rules an agent must follow. Created in one transaction with all initial
            policies; edits later go straight to chain.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-1">
          {/* Name */}
          <div className="flex flex-col gap-2.5">
            <SectionLabel>Name</SectionLabel>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Trading desk (optional)"
              maxLength={60}
            />
          </div>

          {/* Expiry */}
          <div className="flex flex-col gap-2.5">
            <SectionLabel>Expiry</SectionLabel>
            <ExpiryRow value={expiresAtMs} onChange={setExpiresAtMs} />
          </div>

          {/* Policies */}
          <div className="flex flex-col gap-2.5">
            <SectionLabel>Policies</SectionLabel>
            <div className="flex flex-col gap-2">
              {POLICY_MODULES.filter((m) => m.kind !== "orderbook").map((m) => {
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
            disabled={submitting || !account || !ownerCapId}
            icon={
              submitting && <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />
            }
          >
            {submitting ? 'Creating…' : 'Create Permit'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
