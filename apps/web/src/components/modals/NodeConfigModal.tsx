'use client';

import { useState, useTransition } from 'react';
import { CircleNotchIcon, CopyIcon, TrashIcon } from '@phosphor-icons/react/dist/ssr';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';

import { cn } from '@/lib/utils';
import { formatSui, LOW_GAS_MIST, useHotWalletGas } from '@/lib/gas';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { updateAgencyNode, deleteAgencyNode } from '@/server/actions/agencyNodes';
import { useIssueCap } from '@/canvas/mutations/useIssueCap';
import { useProvisionWallet } from '@/canvas/mutations/useProvisionWallet';
import { useRevokeAgentCap } from '@/canvas/mutations/useRevokeAgentCap';
import { useTopUpGas } from '@/canvas/mutations/useTopUpGas';
import type { AgencyLiveNode, AgencyLivePermit } from '@/server/queries/getAgencyLive';
import { LLM_MODELS } from '@sigil/db/models';
import type {
  LlmAgentNodeConfig,
  StrategyAgentNodeConfig,
  McpServerNodeConfig,
  CronNodeConfig,
  ManualNodeConfig,
  OracleNodeConfig,
  WebhookNodeConfig,
} from '@sigil/db';

// ─── Shared field primitives ──────────────────────────────────────────────────

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-bold uppercase tracking-widest text-base-500">
        {label}
      </label>
      {children}
    </div>
  );
}

function SelectField({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-lg border border-base-200 bg-base-50 px-3 text-sm text-base-900 focus:border-primary-400 focus:outline-none"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.disabled ? `${o.label} (coming soon)` : o.label}
        </option>
      ))}
    </select>
  );
}

// ─── Agent config forms ───────────────────────────────────────────────────────

// Derived from the shared @sigil/db source so the picker can't drift from the
// worker's model map. Tier is shown so users know which need paid credits.
const MODEL_OPTIONS = LLM_MODELS.map((m) => ({
  value: m.id,
  label: `${m.label} (${m.tier})`,
}));

// grid-maker and rebalance are not yet implemented in the worker
// (apps/worker/src/handlers/strategyAgent.ts throws for both). Keep them
// visible but unselectable until those handlers land.
const STRATEGIES = [
  { value: 'dca', label: 'DCA, Dollar cost average' },
  { value: 'grid-maker', label: 'Grid Maker, place bids/asks', disabled: true },
  { value: 'rebalance', label: 'Rebalance, target portfolio weights' },
];

// Read-only wallet display: address + gas balance + manual top-up. Only
// rendered once a wallet exists; provisioning now happens inside ActivationControl.
function WalletInfo({ hotWallet }: { hotWallet: string }) {
  const topUp = useTopUpGas();
  const [topUpBusy, setTopUpBusy] = useState(false);

  const {
    data: gasMist,
    isLoading: gasLoading,
    isError: gasError,
    refetch: refetchGas,
  } = useHotWalletGas(hotWallet);
  const lowGas = gasMist !== undefined && gasMist < LOW_GAS_MIST;

  const handleCopy = () => {
    navigator.clipboard.writeText(hotWallet).then(
      () => toast.success('Copied'),
      () => toast.error('Copy failed')
    );
  };

  const handleTopUp = async () => {
    setTopUpBusy(true);
    try {
      await topUp({ hotWalletAddress: hotWallet });
      void refetchGas();
    } catch {
      // toast already shown by the hook
    } finally {
      setTopUpBusy(false);
    }
  };

  return (
    <FieldRow label="Hot wallet">
      <div className="flex flex-col gap-2 rounded-xl border border-base-200 bg-base-100 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-base-700">
            {hotWallet}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded p-1 opacity-60 transition-opacity hover:opacity-100"
            title="Copy address"
          >
            <CopyIcon className="h-3.5 w-3.5" weight="bold" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-base-200 pt-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-base-500">
            Gas balance
          </span>
          <span
            className={cn(
              'font-mono text-[11px]',
              gasError ? 'text-base-400' : lowGas ? 'text-danger-600' : 'text-base-700'
            )}
          >
            {gasLoading
              ? '…'
              : gasError || gasMist === undefined
                ? '—'
                : `${formatSui(gasMist)} SUI`}
          </span>
        </div>
        {lowGas && (
          <p className="text-[11px] leading-relaxed text-danger-600">
            Low gas, the agent may run out of SUI to sign transactions. Top up below.
          </p>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={topUpBusy}
          onClick={handleTopUp}
          icon={
            topUpBusy ? (
              <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />
            ) : undefined
          }
        >
          {topUpBusy ? 'Topping up…' : 'Top up gas (+0.2 SUI)'}
        </Button>
      </div>
    </FieldRow>
  );
}

function AgentFields({
  hotWallet,
  permitId,
  onPermitId,
  permits,
}: {
  hotWallet: string;
  permitId: string;
  onPermitId: (v: string) => void;
  permits: AgencyLivePermit[];
}) {
  return (
    <>
      <FieldRow label="Permit">
        <SelectField
          value={permitId}
          onChange={onPermitId}
          options={[
            { value: '', label: 'Select a permit…' },
            ...permits
              .filter((p) => {
                const exp = Number(p.expiresAtMs);
                return !(exp > 0 && exp < Date.now());
              })
              .map((p) => ({
                value: p.permitId,
                label: p.name?.trim()
                  ? p.name
                  : `${p.permitId.slice(0, 8)}…${p.permitId.slice(-4)}`,
              })),
          ]}
        />
      </FieldRow>
      {hotWallet && <WalletInfo hotWallet={hotWallet} />}
    </>
  );
}

// ─── Trigger agent selector ───────────────────────────────────────────────────

function AgentSelector({
  agentNodeId,
  onChange,
  agentNodes,
}: {
  agentNodeId: string;
  onChange: (v: string) => void;
  agentNodes: AgencyLiveNode[];
}) {
  return (
    <FieldRow label="Fires agent">
      <SelectField
        value={agentNodeId}
        onChange={onChange}
        options={[
          { value: '', label: 'Select an agent…' },
          ...agentNodes.map((n) => ({ value: n.id, label: n.label })),
        ]}
      />
    </FieldRow>
  );
}

// ─── Activation ───────────────────────────────────────────────────────────────

// One-click activation: provisions an encrypted hot wallet (if the agent doesn't
// have one yet) and issues its PermitCap in a single owner-signed transaction.
// Gated on a selected permit + an indexed owner cap.
function ActivationControl({
  nodeId,
  agencyId,
  ownerCapId,
  permitId,
  hotWallet,
  capIssued,
  currentConfig,
  onHotWallet,
  onDone,
}: {
  nodeId: string;
  agencyId: string;
  ownerCapId: string | null;
  permitId: string;
  hotWallet: string;
  capIssued?: boolean;
  currentConfig: LlmAgentNodeConfig | StrategyAgentNodeConfig | McpServerNodeConfig;
  onHotWallet: (v: string) => void;
  onDone: () => void;
}) {
  const provision = useProvisionWallet();
  const issueCap = useIssueCap();
  const revokeCap = useRevokeAgentCap();
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const permitCapId = currentConfig.permitCapId ?? '';

  const handleRevoke = async () => {
    if (!ownerCapId || !permitId || !permitCapId || revoking) return;
    setRevoking(true);
    try {
      await revokeCap({ agentNodeId: nodeId, agencyId, permitId, ownerCapId, permitCapId });
      onDone();
    } catch {
      // toast already shown by the hook
    } finally {
      setRevoking(false);
    }
  };

  if (capIssued) {
    return (
      <div className="flex flex-col gap-2.5 rounded-xl border border-base-300 px-3 py-3">
        <p className="text-xs">PermitCap issued, agent is active.</p>
        {confirmRevoke && (
          <p className="text-[11px] leading-relaxed text-danger-700">
            Revoking kills this agent’s PermitCap on-chain, deletes the triggers that fire it, and
            deactivates the node. This can’t be undone, you’d re-activate from scratch.
          </p>
        )}
        {!permitCapId ? (
          <p className="text-[11px] leading-relaxed text-base-500">
            Cap id not indexed yet, revoke is unavailable until it appears.
          </p>
        ) : confirmRevoke ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleRevoke}
              disabled={revoking}
              className={cn(
                'flex items-center gap-1.5 rounded-lg bg-danger-600 px-3 py-1.5 text-xs font-medium text-white transition-colors',
                'hover:bg-danger-700 disabled:opacity-40 disabled:pointer-events-none'
              )}
            >
              {revoking ? (
                <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />
              ) : null}
              {revoking ? 'Revoking…' : 'Confirm revoke'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmRevoke(false)}
              disabled={revoking}
              className="rounded-lg px-3 py-1.5 text-xs text-base-500 transition-colors hover:bg-base-100 disabled:opacity-40"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmRevoke(true)}
            className="cursor-pointer w-full self-start rounded-lg border border-danger-500 px-3 py-1.5 text-xs bg-danger-100 text-danger-600 transition-colors hover:bg-danger-50"
          >
            Revoke PermitCap
          </button>
        )}
      </div>
    );
  }

  const hasWallet = !!hotWallet && hotWallet.startsWith('0x') && hotWallet.length > 10;
  const prereqs = [
    { ok: !!permitId, label: 'Select a permit' },
    { ok: !!ownerCapId, label: 'Owner cap indexed' },
  ];
  const ready = prereqs.every((p) => p.ok) && !busy;

  const handle = async () => {
    if (!ready || !ownerCapId) return;
    setBusy(true);
    try {
      let addr = hotWallet;
      if (!hasWallet) {
        addr = await provision({ agentNodeId: nodeId, agencyId });
        onHotWallet(addr);
      }
      // Merge the address into currentConfig so the issue write doesn't clobber
      // the hotWalletAddress that provisioning just stamped server-side.
      await issueCap({
        nodeId,
        agencyId,
        permitId,
        ownerCapId,
        hotWalletAddress: addr,
        currentConfig: { ...currentConfig, hotWalletAddress: addr },
      });
      onDone();
    } catch {
      // toast already shown by the hooks
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-base-200 bg-base-100 px-3 py-3">
      <p className="text-[11px] leading-relaxed text-base-500">
        {hasWallet
          ? 'Issues a PermitCap to the agent’s hot wallet in one on-chain transaction. The Move contract then enforces the permit’s rules on every agent call.'
          : 'Provisions an encrypted hot wallet and issues its PermitCap in a single on-chain transaction. The agent goes live immediately.'}
      </p>
      {!prereqs.every((p) => p.ok) && (
        <ul className="flex flex-col gap-1">
          {prereqs.map((p) => (
            <li
              key={p.label}
              className={cn(
                'flex items-center gap-1.5 text-[11px]',
                p.ok ? 'text-primary-600' : 'text-base-500'
              )}
            >
              <span aria-hidden className={p.ok ? 'text-primary-500' : 'text-base-300'}>
                {p.ok ? '✓' : '○'}
              </span>
              {p.label}
            </li>
          ))}
        </ul>
      )}
      <Button
        type="button"
        size="sm"
        variant="primary"
        disabled={!ready}
        onClick={handle}
        icon={
          busy ? <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" /> : undefined
        }
      >
        {busy
          ? 'Activating…'
          : hasWallet
            ? 'Issue PermitCap & activate'
            : 'Provision wallet & activate'}
      </Button>
    </div>
  );
}

// ─── Per-kind form bodies ─────────────────────────────────────────────────────

function LlmAgentForm({
  config,
  onChange,
  permits,
}: {
  config: LlmAgentNodeConfig;
  onChange: (c: LlmAgentNodeConfig) => void;
  permits: AgencyLivePermit[];
}) {
  return (
    <>
      <FieldRow label="Model">
        <SelectField
          value={config.model}
          onChange={(v) => onChange({ ...config, model: v as LlmAgentNodeConfig['model'] })}
          options={MODEL_OPTIONS}
        />
      </FieldRow>
      <FieldRow label="System prompt">
        <textarea
          value={config.systemPrompt}
          onChange={(e) => onChange({ ...config, systemPrompt: e.target.value })}
          rows={3}
          className="w-full resize-none rounded-lg border border-base-200 bg-base-50 px-3 py-2 text-xs text-base-900 focus:border-primary-400 focus:outline-none"
        />
      </FieldRow>
      <AgentFields
        hotWallet={config.hotWalletAddress ?? ''}
        permitId={config.permitId ?? ''}
        onPermitId={(v) => onChange({ ...config, permitId: v })}
        permits={permits}
      />
    </>
  );
}

function StrategyAgentForm({
  config,
  onChange,
  permits,
}: {
  config: StrategyAgentNodeConfig;
  onChange: (c: StrategyAgentNodeConfig) => void;
  permits: AgencyLivePermit[];
}) {
  return (
    <>
      <FieldRow label="Strategy">
        <SelectField
          value={config.strategy}
          onChange={(v) =>
            onChange({ ...config, strategy: v as StrategyAgentNodeConfig['strategy'] })
          }
          options={STRATEGIES}
        />
      </FieldRow>
      {config.strategy === 'dca' && (
        <>
          <FieldRow label="Pair">
            <Input
              value={config.dca.pair}
              onChange={(e) =>
                onChange({ ...config, dca: { ...config.dca, pair: e.target.value } })
              }
            />
          </FieldRow>
          <FieldRow label="Per tick amount">
            <Input
              type="number"
              value={config.dca.perTickAmount}
              onChange={(e) =>
                onChange({
                  ...config,
                  dca: { ...config.dca, perTickAmount: Number(e.target.value) },
                })
              }
            />
          </FieldRow>
        </>
      )}
      {config.strategy === 'grid-maker' && (
        <>
          <FieldRow label="Pair">
            <Input
              value={config.grid.pair}
              onChange={(e) =>
                onChange({ ...config, grid: { ...config.grid, pair: e.target.value } })
              }
            />
          </FieldRow>
          <FieldRow label="Grid count">
            <Input
              type="number"
              value={config.grid.gridCount}
              onChange={(e) =>
                onChange({ ...config, grid: { ...config.grid, gridCount: Number(e.target.value) } })
              }
            />
          </FieldRow>
          <FieldRow label="Step %">
            <Input
              type="number"
              step="0.1"
              value={config.grid.stepPercent}
              onChange={(e) =>
                onChange({
                  ...config,
                  grid: { ...config.grid, stepPercent: Number(e.target.value) },
                })
              }
            />
          </FieldRow>
        </>
      )}
      {config.strategy === 'rebalance' && (() => {
        const rebalance = config.rebalance || { weights: [], driftThresholdPct: 5 };
        const weights = rebalance.weights || [];
        const coinA = weights[0]?.coin ?? 'SUI';
        const pctA = weights[0]?.pct ?? 50;
        const coinB = weights[1]?.coin ?? 'DBUSDC';
        const pctB = weights[1]?.pct ?? 50;
        const driftThresholdPct = rebalance.driftThresholdPct ?? 5;

        return (
          <>
            <FieldRow label="Asset 1 Symbol">
              <Input
                value={coinA}
                onChange={(e) => {
                  const newSym = e.target.value.toUpperCase();
                  onChange({
                    ...config,
                    rebalance: {
                      ...rebalance,
                      weights: [
                        { coin: newSym, pct: pctA },
                        { coin: coinB, pct: pctB },
                      ],
                    },
                  });
                }}
              />
            </FieldRow>
            <FieldRow label="Asset 1 Target %">
              <Input
                type="number"
                value={pctA}
                onChange={(e) => {
                  const newPct = Number(e.target.value);
                  onChange({
                    ...config,
                    rebalance: {
                      ...rebalance,
                      weights: [
                        { coin: coinA, pct: newPct },
                        { coin: coinB, pct: Math.max(0, 100 - newPct) },
                      ],
                    },
                  });
                }}
              />
            </FieldRow>
            <FieldRow label="Asset 2 Symbol">
              <Input
                value={coinB}
                onChange={(e) => {
                  const newSym = e.target.value.toUpperCase();
                  onChange({
                    ...config,
                    rebalance: {
                      ...rebalance,
                      weights: [
                        { coin: coinA, pct: pctA },
                        { coin: newSym, pct: pctB },
                      ],
                    },
                  });
                }}
              />
            </FieldRow>
            <FieldRow label="Asset 2 Target %">
              <Input
                type="number"
                value={pctB}
                onChange={(e) => {
                  const newPct = Number(e.target.value);
                  onChange({
                    ...config,
                    rebalance: {
                      ...rebalance,
                      weights: [
                        { coin: coinA, pct: Math.max(0, 100 - newPct) },
                        { coin: coinB, pct: newPct },
                      ],
                    },
                  });
                }}
              />
            </FieldRow>
            <FieldRow label="Drift threshold %">
              <Input
                type="number"
                step="0.1"
                value={driftThresholdPct}
                onChange={(e) =>
                  onChange({
                    ...config,
                    rebalance: {
                      ...rebalance,
                      driftThresholdPct: Number(e.target.value),
                    },
                  })
                }
              />
            </FieldRow>
          </>
        );
      })()}
      <AgentFields
        hotWallet={config.hotWalletAddress ?? ''}
        permitId={config.permitId ?? ''}
        onPermitId={(v) => onChange({ ...config, permitId: v })}
        permits={permits}
      />
    </>
  );
}

function McpServerForm({
  config,
  onChange,
  permits,
}: {
  config: McpServerNodeConfig;
  onChange: (c: McpServerNodeConfig) => void;
  permits: AgencyLivePermit[];
}) {
  return (
    <>
      <FieldRow label="Endpoint URL">
        <Input
          value={config.endpoint ?? ''}
          onChange={(e) => onChange({ ...config, endpoint: e.target.value })}
          placeholder="https://…"
        />
      </FieldRow>
      <AgentFields
        hotWallet={config.hotWalletAddress ?? ''}
        permitId={config.permitId ?? ''}
        onPermitId={(v) => onChange({ ...config, permitId: v })}
        permits={permits}
      />
    </>
  );
}

function CronForm({
  config,
  onChange,
  agentNodes,
}: {
  config: CronNodeConfig;
  onChange: (c: CronNodeConfig) => void;
  agentNodes: AgencyLiveNode[];
}) {
  return (
    <>
      <div className="flex gap-2">
        <FieldRow label="Every">
          <Input
            type="number"
            min="1"
            value={config.every}
            onChange={(e) => onChange({ ...config, every: Number(e.target.value) })}
          />
        </FieldRow>
        <FieldRow label="Unit">
          <SelectField
            value={config.unit}
            onChange={(v) => onChange({ ...config, unit: v as CronNodeConfig['unit'] })}
            options={[
              { value: 'minute', label: 'Minute(s)' },
              { value: 'hour', label: 'Hour(s)' },
              { value: 'day', label: 'Day(s)' },
            ]}
          />
        </FieldRow>
      </div>
      <AgentSelector
        agentNodeId={config.agentNodeId ?? ''}
        onChange={(v) => onChange({ ...config, agentNodeId: v })}
        agentNodes={agentNodes}
      />
    </>
  );
}

function ManualForm({
  config,
  onChange,
  agentNodes,
}: {
  config: ManualNodeConfig;
  onChange: (c: ManualNodeConfig) => void;
  agentNodes: AgencyLiveNode[];
}) {
  return (
    <AgentSelector
      agentNodeId={config.agentNodeId ?? ''}
      onChange={(v) => onChange({ ...config, agentNodeId: v })}
      agentNodes={agentNodes}
    />
  );
}

function OracleForm({
  config,
  onChange,
  agentNodes,
}: {
  config: OracleNodeConfig;
  onChange: (c: OracleNodeConfig) => void;
  agentNodes: AgencyLiveNode[];
}) {
  const PAIRS = ['SUI/USD', 'DEEP/USD', 'BTC/USD', 'ETH/USD'].map((v) => ({ value: v, label: v }));
  const COMPARATORS = [
    { value: 'above', label: 'Above >' },
    { value: 'below', label: 'Below <' },
    { value: 'crosses', label: 'Crosses ↕' },
  ];
  return (
    <>
      <div className="flex gap-2">
        <FieldRow label="Pair">
          <SelectField
            value={config.pair}
            onChange={(v) => onChange({ ...config, pair: v as OracleNodeConfig['pair'] })}
            options={PAIRS}
          />
        </FieldRow>
        <FieldRow label="Condition">
          <SelectField
            value={config.comparator}
            onChange={(v) =>
              onChange({ ...config, comparator: v as OracleNodeConfig['comparator'] })
            }
            options={COMPARATORS}
          />
        </FieldRow>
      </div>
      <FieldRow label="Threshold (USD)">
        <Input
          type="number"
          step="0.01"
          value={config.threshold}
          onChange={(e) => onChange({ ...config, threshold: Number(e.target.value) })}
        />
      </FieldRow>
      <AgentSelector
        agentNodeId={config.agentNodeId ?? ''}
        onChange={(v) => onChange({ ...config, agentNodeId: v })}
        agentNodes={agentNodes}
      />
    </>
  );
}

function WebhookForm({
  config,
  onChange,
  agentNodes,
}: {
  config: WebhookNodeConfig;
  onChange: (c: WebhookNodeConfig) => void;
  agentNodes: AgencyLiveNode[];
}) {
  return (
    <>
      <FieldRow label="Endpoint URL">
        <Input
          value={config.endpoint ?? ''}
          onChange={(e) => onChange({ ...config, endpoint: e.target.value })}
          placeholder="https://…"
        />
      </FieldRow>
      <AgentSelector
        agentNodeId={config.agentNodeId ?? ''}
        onChange={(v) => onChange({ ...config, agentNodeId: v })}
        agentNodes={agentNodes}
      />
    </>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

const KIND_LABELS: Record<string, string> = {
  'llm-agent': 'LLM Agent',
  'strategy-agent': 'Strategy Agent',
  'mcp-server': 'MCP Server',
  cron: 'Cron',
  manual: 'Manual',
  oracle: 'Price Oracle',
  webhook: 'Webhook',
};

const AGENT_KINDS = new Set(['llm-agent', 'strategy-agent', 'mcp-server']);

export function NodeConfigModal({
  open,
  onClose,
  node,
  agencyId,
  ownerCapId,
  permits,
  agentNodes,
}: {
  open: boolean;
  onClose: () => void;
  node: AgencyLiveNode;
  agencyId: string;
  ownerCapId: string | null;
  permits: AgencyLivePermit[];
  agentNodes: AgencyLiveNode[];
}) {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState(node.label);
  const [config, setConfig] = useState(node.config);
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isAgent = AGENT_KINDS.has(node.kind);
  const agentConfig = isAgent
    ? (config as LlmAgentNodeConfig | StrategyAgentNodeConfig | McpServerNodeConfig)
    : null;
  const hasOrphanRisk =
    !!agentConfig && (!!agentConfig.hotWalletAddress || !!agentConfig.capIssued);

  // An agent can't be saved until it's fully provisioned + activated. Activation
  // itself persists the config, so this isn't a chicken-and-egg: you activate to
  // commit the first time, then Save handles later edits. Triggers save freely.
  const saveBlocked = isAgent && !(agentConfig?.hotWalletAddress && agentConfig?.capIssued);

  const handleSave = () => {
    startTransition(async () => {
      await updateAgencyNode(node.id, { label, config });
      queryClient.invalidateQueries({ queryKey: ['agency-live', agencyId] });
      toast.success('Saved');
      onClose();
    });
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteAgencyNode(node.id);
      queryClient.invalidateQueries({ queryKey: ['agency-live', agencyId] });
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && !isPending && !deleting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{KIND_LABELS[node.kind] ?? node.kind}</DialogTitle>
          <DialogDescription>
            {isAgent
              ? 'Form fields are saved when you click Save. Wallet and PermitCap actions below apply immediately and on-chain.'
              : 'Form fields are saved when you click Save.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col gap-4 py-1">
          <FieldRow label="Label">
            <Input value={label} onChange={(e) => setLabel(e.target.value)} />
          </FieldRow>

          {node.kind === 'llm-agent' && (
            <LlmAgentForm
              config={config as LlmAgentNodeConfig}
              onChange={(c) => setConfig(c)}
              permits={permits}
            />
          )}
          {node.kind === 'strategy-agent' && (
            <StrategyAgentForm
              config={config as StrategyAgentNodeConfig}
              onChange={(c) => setConfig(c)}
              permits={permits}
            />
          )}
          {node.kind === 'mcp-server' && (
            <McpServerForm
              config={config as McpServerNodeConfig}
              onChange={(c) => setConfig(c)}
              permits={permits}
            />
          )}
          {node.kind === 'cron' && (
            <CronForm
              config={config as CronNodeConfig}
              onChange={(c) => setConfig(c)}
              agentNodes={agentNodes}
            />
          )}
          {node.kind === 'manual' && (
            <ManualForm
              config={config as ManualNodeConfig}
              onChange={(c) => setConfig(c)}
              agentNodes={agentNodes}
            />
          )}
          {node.kind === 'oracle' && (
            <OracleForm
              config={config as OracleNodeConfig}
              onChange={(c) => setConfig(c)}
              agentNodes={agentNodes}
            />
          )}
          {node.kind === 'webhook' && (
            <WebhookForm
              config={config as WebhookNodeConfig}
              onChange={(c) => setConfig(c)}
              agentNodes={agentNodes}
            />
          )}

          {isAgent && agentConfig && (
            <ActivationControl
              nodeId={node.id}
              agencyId={agencyId}
              ownerCapId={ownerCapId}
              permitId={agentConfig.permitId ?? ''}
              hotWallet={agentConfig.hotWalletAddress ?? ''}
              capIssued={agentConfig.capIssued}
              currentConfig={agentConfig}
              onHotWallet={(v) => setConfig({ ...agentConfig, hotWalletAddress: v })}
              onDone={onClose}
            />
          )}

          {saveBlocked && (
            <p className="text-[11px] leading-relaxed text-base-500">
              Save unlocks once the agent is activated, activating provisions the wallet, issues the
              PermitCap, and commits this configuration in one step.
            </p>
          )}

          {confirmDelete && hasOrphanRisk && (
            <div className="rounded-xl border border-danger-200 bg-danger-50 px-3 py-2.5 text-[11px] leading-relaxed text-danger-700">
              This agent has a provisioned hot wallet
              {agentConfig?.capIssued ? ' and an issued PermitCap' : ''}. Deleting this node does
              not revoke the cap or sweep the wallet, do that first, or those assets are orphaned.
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting || isPending}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg bg-danger-600 px-3 py-2 text-xs font-medium text-white transition-colors',
                  'hover:bg-danger-700 disabled:opacity-40 disabled:pointer-events-none'
                )}
              >
                {deleting ? (
                  <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <TrashIcon className="h-3.5 w-3.5" weight="bold" />
                )}
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="rounded-lg px-3 py-2 text-xs text-base-500 transition-colors hover:bg-base-100 disabled:opacity-40"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={deleting || isPending}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-danger-600 transition-colors',
                'hover:bg-danger-50 disabled:opacity-40 disabled:pointer-events-none'
              )}
            >
              <TrashIcon className="h-3.5 w-3.5" weight="bold" />
              Delete
            </button>
          )}
          <div className="flex gap-2">
            <DialogClose
              render={
                <Button variant="outline" size="sm" disabled={isPending || deleting}>
                  Cancel
                </Button>
              }
            />
            <Button
              size="sm"
              variant="primary"
              disabled={isPending || deleting || saveBlocked}
              onClick={handleSave}
              title={
                saveBlocked
                  ? 'Activate the agent first, activation provisions the wallet, issues the cap, and saves this config.'
                  : undefined
              }
              icon={
                isPending ? (
                  <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />
                ) : undefined
              }
            >
              {isPending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
