'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight02Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import type { MyAgency } from './data';
import { useAgencyLive } from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import { usePrices } from '@/hooks/usePrices';
import { getCoinByType } from '@/config';
import { StatusBadge } from '@/components/ui/status';

function shortId(id: string) {
  return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

export function AgencyCard({ agency }: { agency: MyAgency }) {
  const { data: live, isLoading: liveLoading } = useAgencyLive(agency.suiId);
  const { data: prices, isLoading: pricesLoading } = usePrices();

  const balances = useMemo(() => {
    const source = live?.balances ?? agency.balances ?? {};
    return Object.entries(source)
      .map(([coinType, raw]) => {
        const [symbol, coin] = getCoinByType(coinType);
        if (!symbol || !coin) return null;
        const amount = Number(raw) / 10 ** coin.decimals;
        const price = prices?.[symbol];
        return {
          symbol,
          amount,
          usd: price != null ? amount * price : null,
        };
      })
      .filter((v): v is { symbol: string; amount: number; usd: number | null } => !!v);
  }, [live, agency.balances, prices]);

  const totalUsd = useMemo(() => balances.reduce((sum, r) => sum + (r.usd ?? 0), 0), [balances]);

  const totalDisplay =
    totalUsd > 0
      ? `$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`
      : '—';

  return (
    <Link
      href={`/app/agency/${agency.suiId}`}
      className={cn(
        'group flex min-w-xs flex-col rounded-4xl border border-transparent bg-base-50 p-8 pb-6',
        'transition-colors duration-150 hover:border-base-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="truncate text-lg font-semibold leading-tight tracking-tight">
            {agency.name || 'Agency'}
          </h3>
          <p className="mt-1 font-mono text-xs opacity-60">{shortId(agency.suiId)}</p>
        </div>
        <StatusBadge className="uppercase" variant="success" state="static">
          active
        </StatusBadge>
      </div>

      <div className="mt-6 mb-10">
        <div className="text-2xl font-bold tracking-tight tabular-nums">
          {pricesLoading || (liveLoading && balances.length === 0) ? '—' : totalDisplay}
        </div>

        {balances.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {balances.map((b) => (
              <li
                key={b.symbol}
                className="font-mono bg-base-100 tabular-nums opacity-70 py-0.5 px-1 rounded-full text-xs font-medium"
              >
                {b.amount.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 10,
                })}{' '}
                {b.symbol}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-auto flex items-center justify-end">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-base-900 text-base-50 group-hover:bg-base-800">
          <HugeiconsIcon icon={ArrowRight02Icon} className="h-7 w-7" />
        </span>
      </div>
    </Link>
  );
}
