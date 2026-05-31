'use client';

import { useState } from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { ActivityPanel } from '@/canvas/ui/ActivityPanel';
import { useAgencyLive, type AgencyLive, type AgencyLivePermit } from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import { NewPermitModal } from '@/components/modals/NewPermitModal';
import { EditPermitModal } from '@/components/modals/EditPermitModal';
import { AgencyDepositModal } from '@/components/modals/AgencyDepositModal';
import { CanvasV2 } from '@/components/wysiwyg/CanvasV2';
import { AgencyWithdrawModal } from '@/components/modals/AgencyWithdrawModal';

/**
 * WYSIWYG canvas shell. No CanvasProvider, no store, no publish button —
 * just the live view of the on-chain Agency. Modals for create flows
 * are mounted here so they can read/write React Query around the canvas.
 */
export function CanvasShell({
  agencyId,
  initialData,
}: {
  agencyId: string;
  initialData: AgencyLive;
}) {
  const { data: live } = useAgencyLive(agencyId, { initialData });

  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [permitModalOpen, setPermitModalOpen] = useState(false);
  const [editingPermit, setEditingPermit] = useState<AgencyLivePermit | null>(null);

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
    </div>
  );
}
