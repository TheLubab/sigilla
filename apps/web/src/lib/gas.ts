'use client';

import { useQuery } from '@tanstack/react-query';

import { useSigilClient } from '@/hooks/useSigilClient';

// Below this the wallet likely can't fund many agent ticks — surface a hint.
export const LOW_GAS_MIST = 50_000_000n; // 0.05 SUI

// Format a MIST balance as SUI with up to 4 decimals, trailing zeros trimmed.
export function formatSui(mist: bigint): string {
  const whole = mist / 1_000_000_000n;
  const frac = (mist % 1_000_000_000n).toString().padStart(9, '0').slice(0, 4).replace(/0+$/, '');
  return frac ? `${whole}.${frac}` : `${whole}`;
}

// Polls the SUI gas balance of a hot wallet. Keyed on the address so the canvas
// node badge and the config modal share one cache entry / one network poll.
export function useHotWalletGas(address: string | null | undefined) {
  const client = useSigilClient();
  return useQuery({
    queryKey: ['hot-wallet-gas', address],
    enabled: !!address,
    refetchInterval: 15_000,
    queryFn: async () => {
      const res = await client.core.getBalance({ owner: address! });
      return BigInt(res.balance.balance);
    },
  });
}
