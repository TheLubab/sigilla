'use client';

import { memo } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { MoneySafeIcon } from '@hugeicons/core-free-icons';
import Image from 'next/image';
import bg from '@/assets/images/bg2.jpg';

import { ActionHandle } from '@/canvas/ui/shared/ActionHandle';
import { useAgencyLive } from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import { usePrices } from '@/hooks/usePrices';
import { getCoinByType } from '@/config';
import { cn } from '@/lib/utils';
import { Button } from '../ui/button';

export interface AgencyNodeV2Data extends Record<string, unknown> {
  kind: 'agency';
  agencyId: string;
  onAddPermit: () => void;
  onDeposit: () => void;
  onWithdraw: () => void;
}

export type AgencyNodeV2Type = Node<AgencyNodeV2Data, 'agency-v2'>;

const formatUsd = (raw: string | number) =>
  Number(raw).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });

function AgencyNodeV2Impl({ data, selected }: NodeProps<AgencyNodeV2Type>) {
  const { data: live } = useAgencyLive(data.agencyId);
  const { data: prices } = usePrices();

  const rows = Object.entries(live?.balances ?? {})
    .map(([coinType, raw]) => {
      const [symbol, coin] = getCoinByType(coinType);
      if (!symbol || !coin) return null;
      const amount = Number(raw) / 10 ** coin.decimals;
      const price = prices?.[symbol];
      return { symbol, amount, usd: price != null ? amount * price : null };
    })
    .filter((v): v is { symbol: string; amount: number; usd: number | null } => !!v);

  const totalUsd = rows.reduce((sum, r) => sum + (r.usd ?? 0), 0);
  const totalDisplay = rows.length === 0 ? '—' : formatUsd(totalUsd);

  return (
    <div
      className={cn(
        'relative w-60 text-xs rounded-3xl bg-primary-300 transition-all duration-150',
        selected && 'ring-2 ring-accent ring-offset-2'
      )}
    >
      <div className="absolute top-0 -left-2 -translate-y-full h-6 px-2 flex gap-1 justify-center items-center">
        <HugeiconsIcon icon={MoneySafeIcon} className="h-4 w-4" />
        <h3 className="truncate font-medium">Agency Wallet</h3>
      </div>

      <main className="relative z-50 p-4 h-full flex flex-col justify-between">
        <div className="flex justify-between items-center mb-1 text-xxs uppercase font-semibold tracking-wider">
          <span className="opacity-70">Balance</span>
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
            <span className="opacity-70">Active</span>
          </div>
        </div>

        <div className="text-2xl font-bold tracking-tight">${totalDisplay}</div>

        <ul className="flex flex-col gap-1.5 my-2">
          {rows.map(({ amount, symbol, usd }) => (
            <li
              className="flex justify-between items-center font-medium px-0.5 opacity-70"
              key={symbol}
            >
              <span>
                {amount.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 10,
                })}{' '}
                {symbol}
              </span>
              <span>${usd != null ? formatUsd(usd) : '—'}</span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-2 gap-1.5 mt-auto">
          <Button
            size="sm"
            className="bg-primary-200 hover:bg-primary-200/80"
            onClick={data.onDeposit}
          >
            Deposit
          </Button>
          <Button size="sm" className="bg-base-50/80 hover:bg-base-50" onClick={data.onWithdraw}>
            Withdraw
          </Button>
        </div>
      </main>

      <div className="border-3 border-primary-50 z-20 backdrop-blur-xs bg-base-200/10 overflow-hidden object-cover rounded-3xl absolute inset-0" />
      <Image
        alt="background abstract"
        src={bg}
        placeholder="blur"
        fill
        sizes="300px"
        className="z-10 object-cover rounded-3xl absolute inset-0 -hue-rotate-60"
      />

      <ActionHandle
        type="source"
        position={Position.Bottom}
        label="permits"
        addLabel="permit"
        tone="accent"
        onAdd={data.onAddPermit}
      />
    </div>
  );
}

export default memo(AgencyNodeV2Impl);
