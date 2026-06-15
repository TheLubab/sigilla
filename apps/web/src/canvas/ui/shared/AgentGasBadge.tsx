'use client';

import { cn } from '@/lib/utils';
import { formatSui, LOW_GAS_MIST, useHotWalletGas } from '@/lib/gas';

// Compact gas readout for an agent node's hot wallet. Renders nothing until a
// wallet is provisioned. Turns red when the balance dips below LOW_GAS_MIST.
export function AgentGasBadge({ address }: { address?: string | null }) {
  const { data: mist, isLoading, isError } = useHotWalletGas(address);
  if (!address) return null;

  const low = mist !== undefined && mist < LOW_GAS_MIST;
  const value = isLoading ? '…' : isError || mist === undefined ? '—' : `${formatSui(mist)} SUI`;

  return (
    <span className="flex items-center gap-1 font-mono text-xxs" title="Hot wallet gas balance">
      <span className="uppercase tracking-wider text-node-muted">gas</span>
      <span className={cn(low ? 'text-danger-600' : 'text-node-muted')}>{value}</span>
    </span>
  );
}
