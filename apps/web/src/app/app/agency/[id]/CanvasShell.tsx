'use client';

import { useState, useTransition } from 'react';
import {
  ArrowLeftIcon,
  PlusIcon,
  BrainIcon,
  ChartLineIcon,
  StackSimpleIcon,
  TimerIcon,
  CursorClickIcon,
  PresentationChartIcon,
  LinkSimpleIcon,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { ActivityPanel } from '@/canvas/ui/ActivityPanel';
import {
  useAgencyLive,
  type AgencyLive,
  type AgencyLivePermit,
} from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import { NewPermitModal } from '@/components/modals/NewPermitModal';
import { EditPermitModal } from '@/components/modals/EditPermitModal';
import { NodeConfigModal } from '@/components/modals/NodeConfigModal';
import type { AgencyLiveNode } from '@/server/queries/getAgencyLive';
import { AgencyDepositModal } from '@/components/modals/AgencyDepositModal';
import { CanvasV2 } from '@/components/wysiwyg/CanvasV2';
import { AgencyWithdrawModal } from '@/components/modals/AgencyWithdrawModal';
import { createAgencyNode } from '@/server/actions/agencyNodes';
import { useQueryClient } from '@tanstack/react-query';
import type { AgencyNodeKind, AgencyNodeConfig } from '@sigil/db';
import { LLM_MODELS } from '@sigil/db/models';
import { cn } from '@/lib/utils';

// ─── Node palette ─────────────────────────────────────────────────────────────

type PaletteItem = {
  kind: AgencyNodeKind;
  label: string;
  blurb: string;
  icon: React.ComponentType<{ className?: string }>;
  // When set, the node renders in the palette but can't be added yet.
  disabled?: boolean;
};

const AGENT_NODES: PaletteItem[] = [
  { kind: 'llm-agent', label: 'LLM Agent', blurb: 'Autonomous AI model', icon: BrainIcon },
  {
    kind: 'strategy-agent',
    label: 'Strategy',
    blurb: 'DCA (Grid / Rebalance soon)',
    icon: ChartLineIcon,
  },
  {
    kind: 'mcp-server',
    label: 'MCP Server',
    blurb: 'Expose permit as tools',
    icon: StackSimpleIcon,
    // No worker runtime yet — dispatch rejects mcp-server fires.
    disabled: true,
  },
];

const TRIGGER_NODES: PaletteItem[] = [
  { kind: 'cron', label: 'Cron', blurb: 'Scheduled interval', icon: TimerIcon },
  { kind: 'manual', label: 'Manual', blurb: 'On-demand fire', icon: CursorClickIcon },
  { kind: 'oracle', label: 'Price Oracle', blurb: 'Price condition', icon: PresentationChartIcon },
  { kind: 'webhook', label: 'Webhook', blurb: 'HTTP trigger', icon: LinkSimpleIcon },
];

function defaultConfig(kind: AgencyNodeKind): AgencyNodeConfig {
  switch (kind) {
    case 'llm-agent':
      return {
        model: LLM_MODELS[0].id,
        systemPrompt: "You are a trading agent. Act under the permit's rules.",
      };
    case 'strategy-agent':
      return {
        strategy: 'dca',
        dca: { pair: 'SUI/DBUSDC', perTickAmount: 10 },
        grid: { pair: 'SUI/DBUSDC', gridCount: 8, stepPercent: 0.5 },
        rebalance: {
          weights: [
            { coin: 'SUI', pct: 60 },
            { coin: 'DBUSDC', pct: 40 },
          ],
          driftThresholdPct: 5,
        },
      };
    case 'mcp-server':
      return {};
    case 'cron':
      return { every: 1, unit: 'hour' };
    case 'manual':
      return {};
    case 'oracle':
      return { pair: 'SUI/USD', comparator: 'below', threshold: 1.5 };
    case 'webhook':
      return {};
  }
}

function NodePaletteSection({
  title,
  items,
  onAdd,
  adding,
}: {
  title: string;
  items: PaletteItem[];
  onAdd: (kind: AgencyNodeKind) => void;
  adding: AgencyNodeKind | null;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 px-2">
        <span className="text-[9px] font-bold uppercase tracking-widest text-base-500">
          {title}
        </span>
        <div className="h-px flex-1 bg-base-200" />
      </div>
      {items.map(({ kind, label, blurb, icon: Icon, disabled }) => (
        <button
          key={kind}
          type="button"
          disabled={disabled || adding === kind}
          title={disabled ? 'Not available yet' : undefined}
          onClick={() => onAdd(kind)}
          className={cn(
            'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
            'hover:bg-base-200 disabled:pointer-events-none',
            disabled ? 'opacity-45' : 'disabled:opacity-50'
          )}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-base-100">
            <Icon className="h-3.5 w-3.5 text-base-600" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-base-800">{label}</span>
              {disabled && (
                <span className="rounded-full bg-base-200 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-base-500">
                  Soon
                </span>
              )}
            </div>
            <div className="text-[10px] text-base-500">{blurb}</div>
          </div>
          {!disabled && (
            <PlusIcon className="ml-auto h-3.5 w-3.5 shrink-0 text-base-400" />
          )}
        </button>
      ))}
    </div>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────

export function CanvasShell({
  agencyId,
  initialData,
}: {
  agencyId: string;
  initialData: AgencyLive;
}) {
  const { data: live } = useAgencyLive(agencyId, { initialData });
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [permitModalOpen, setPermitModalOpen] = useState(false);
  const [editingPermit, setEditingPermit] = useState<AgencyLivePermit | null>(null);
  const [editingNode, setEditingNode] = useState<AgencyLiveNode | null>(null);
  const [addingKind, setAddingKind] = useState<AgencyNodeKind | null>(null);

  const handleAddNode = (kind: AgencyNodeKind) => {
    const item = [...AGENT_NODES, ...TRIGGER_NODES].find((n) => n.kind === kind);
    if (item?.disabled) return;
    setAddingKind(kind);
    const label = item?.label ?? kind;
    const config = defaultConfig(kind);
    startTransition(async () => {
      const id = await createAgencyNode(agencyId, kind, label, config);
      queryClient.invalidateQueries({ queryKey: ['agency-live', agencyId] });
      setAddingKind(null);
      setEditingNode({ id, kind, label, config });
    });
  };

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="flex flex-col gap-4 overflow-auto w-64 z-10 bg-base-50 text-base-900 border-r border-base-200 py-5">
        <div className="w-full flex p-2 gap-2 items-center">
          <Button
            variant="sidebar"
            size="icon"
            icon={<ArrowLeftIcon className="size-5" />}
            href="/app/agencies"
          />
          <div className="text-xxs font-bold uppercase tracking-widest">Agency</div>
        </div>

        <div className="flex flex-col gap-4 px-2">
          <NodePaletteSection
            title="Agents"
            items={AGENT_NODES}
            onAdd={handleAddNode}
            adding={isPending ? addingKind : null}
          />
          <NodePaletteSection
            title="Triggers"
            items={TRIGGER_NODES}
            onAdd={handleAddNode}
            adding={isPending ? addingKind : null}
          />
        </div>
      </aside>

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 relative min-h-0">
          <div className="absolute inset-0 z-10">
            <CanvasV2
              agencyId={agencyId}
              initialData={live ?? undefined}
              onAddPermit={() => setPermitModalOpen(true)}
              onDeposit={() => setDepositModalOpen(true)}
              onWithdraw={() => setWithdrawModalOpen(true)}
              onEditPermit={(p) => setEditingPermit(p)}
              onEditNode={(n) => setEditingNode(n)}
            />
          </div>
        </div>
        <ActivityPanel canvasId={agencyId} />
      </main>

      <AgencyDepositModal
        open={depositModalOpen}
        onClose={() => setDepositModalOpen(false)}
        agencyId={agencyId}
      />
      <AgencyWithdrawModal
        open={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
        agencyId={agencyId}
        ownerCapId={live?.ownerCapId ?? null}
        balances={live?.balances ?? {}}
      />
      <NewPermitModal
        open={permitModalOpen}
        onClose={() => setPermitModalOpen(false)}
        agencyId={agencyId}
        ownerCapId={live?.ownerCapId ?? null}
      />
      {editingPermit && (
        <EditPermitModal
          key={editingPermit.permitId}
          open={!!editingPermit}
          onClose={() => setEditingPermit(null)}
          agencyId={agencyId}
          ownerCapId={live?.ownerCapId ?? null}
          permit={editingPermit}
        />
      )}

      {editingNode && (
        <NodeConfigModal
          key={editingNode.id}
          open={!!editingNode}
          onClose={() => setEditingNode(null)}
          node={editingNode}
          agencyId={agencyId}
          ownerCapId={live?.ownerCapId ?? null}
          permits={live?.permits ?? []}
          agentNodes={(live?.nodes ?? []).filter((n) =>
            ['llm-agent', 'strategy-agent', 'mcp-server'].includes(n.kind)
          )}
        />
      )}
    </div>
  );
}
