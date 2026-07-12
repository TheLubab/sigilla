'use client';

import { useState, useMemo } from 'react';
import { Transaction } from '@mysten/sui/transactions';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { XIcon, CircleNotchIcon, PlusIcon } from '@phosphor-icons/react/dist/ssr';
import toast from 'react-hot-toast';

import type { CoinKey } from '@sigil/config';

import { networkConfig, getCoinByType } from '@/config';
import { useSigilClient } from '@/hooks/useSigilClient';
import { dAppKit } from '@/dapp-kit';
import { makeCoinCache, parseAmount, type ResolvedCoin } from '@/lib/coins/helpers';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const ALL_COINS = Object.keys(networkConfig.coinTypes) as CoinKey[];

interface WithdrawRow {
  coinKey: CoinKey;
  amount: string;
}

interface ParsedWithdraw {
  coinKey: CoinKey;
  coin: ResolvedCoin;
  amountRaw: bigint;
}

function buildWithdrawTx(args: {
  sigil: ReturnType<typeof useSigilClient>['sigil'];
  agencyId: string;
  ownerCapId: string;
  recipient: string;
  withdrawals: ParsedWithdraw[];
}): Transaction {
  const { sigil, agencyId, ownerCapId, recipient, withdrawals } = args;
  const tx = new Transaction();
  const agencyObj = tx.object(agencyId);
  const capObj = tx.object(ownerCapId);

  for (const w of withdrawals) {
    const withdrawnCoin = tx.add(
      sigil.call.agency.withdrawCoinAsOwner({
        arguments: {
          agency: agencyObj,
          cap: capObj,
          amount: w.amountRaw,
        },
        typeArguments: [w.coin.type],
      })
    );
    tx.transferObjects([withdrawnCoin], recipient);
  }

  return tx;
}

export function AgencyWithdrawModal({
  open,
  onClose,
  agencyId,
  ownerCapId,
  balances = {}, // Default to empty object
}: {
  open: boolean;
  onClose: () => void;
  agencyId: string;
  ownerCapId: string | null;
  balances?: Record<string, string>; // Pass this in from parent
}) {
  const client = useSigilClient();
  const account = useCurrentAccount();
  const [withdrawals, setWithdrawals] = useState<WithdrawRow[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // 1. Calculate which coins actually have a > 0 balance
  const availableBalances = useMemo(() => {
    const result = new Map<CoinKey, bigint>();
    for (const coinKey of ALL_COINS) {
      const coinType = networkConfig.coinTypes[coinKey as keyof typeof networkConfig.coinTypes];
      const raw = balances[coinType];
      if (raw && BigInt(raw) > 0n) {
        result.set(coinKey, BigInt(raw));
      }
    }
    return result;
  }, [balances]);

  const availableCoinKeys = Array.from(availableBalances.keys());
  const taken = new Set(withdrawals.map((w) => w.coinKey));
  const canAdd = availableCoinKeys.some((k) => !taken.has(k));

  const addWithdrawal = () => {
    // Only pick from available coins
    const firstFree = availableCoinKeys.find((k) => !taken.has(k));
    if (!firstFree) return;
    setWithdrawals([...withdrawals, { coinKey: firstFree, amount: '' }]);
  };

  const handleSubmit = async () => {
    if (!account) {
      toast.error('Connect a wallet first');
      return;
    }
    if (withdrawals.length === 0) {
      toast.error('Please add at least one withdrawal');
      return;
    }
    if (!ownerCapId) {
      toast.error('Owner cap not yet indexed — try again in a moment');
      return;
    }

    setSubmitting(true);
    try {
      const { useCoin } = makeCoinCache();
      const parsed: ParsedWithdraw[] = withdrawals.map((w) => {
        const coin = useCoin(w.coinKey);
        return {
          coinKey: w.coinKey,
          coin,
          amountRaw: parseAmount(w.coinKey, coin, w.amount),
        };
      });

      const tx = buildWithdrawTx({
        sigil: client.sigil,
        agencyId,
        ownerCapId,
        recipient: account.address,
        withdrawals: parsed,
      });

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
      await client.core.getTransaction({
        digest,
        include: { effects: true },
      });

      toast.success('Withdrawal successful');

      setWithdrawals([]);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to withdraw funds');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && !submitting) {
          setWithdrawals([]); // reset state on close
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Withdraw Funds</DialogTitle>
          <DialogDescription>
            Withdraw assets from this agency to your wallet. You can withdraw multiple coin types in
            a single transaction.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 mt-4">
          <div className="text-xxs font-bold uppercase tracking-widest">Withdrawals</div>

          {availableCoinKeys.length === 0 ? (
            <p className="rounded-xl bg-base-100 px-3 py-2 text-xs opacity-70">
              This agency has no funds available to withdraw.
            </p>
          ) : withdrawals.length === 0 ? (
            <p className="rounded-xl bg-base-100 px-3 py-2 text-xs opacity-70">
              Select an asset below to begin withdrawing.
            </p>
          ) : (
            withdrawals.map((row, i) => (
              <WithdrawInput
                key={row.coinKey}
                row={row}
                taken={taken}
                availableBalances={availableBalances}
                disabled={submitting}
                onChange={(p) =>
                  setWithdrawals(withdrawals.map((w, idx) => (idx === i ? { ...w, ...p } : w)))
                }
                onRemove={() => setWithdrawals(withdrawals.filter((_, idx) => idx !== i))}
              />
            ))
          )}

          {canAdd && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addWithdrawal}
              disabled={submitting || availableCoinKeys.length === 0}
              icon={<PlusIcon className="h-3 w-3" weight="bold" />}
              className="justify-center text-xs mt-1"
            >
              Add withdrawal
            </Button>
          )}
        </div>

        <DialogFooter className="mt-6">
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
            disabled={submitting || !account || withdrawals.length === 0}
            icon={
              submitting && (
                <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />
              )
            }
          >
            {submitting ? 'Withdrawing…' : 'Confirm Withdrawal'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WithdrawInput({
  row,
  taken,
  availableBalances,
  disabled,
  onChange,
  onRemove,
}: {
  row: WithdrawRow;
  taken: Set<CoinKey>;
  availableBalances: Map<CoinKey, bigint>;
  disabled: boolean;
  onChange: (patch: Partial<WithdrawRow>) => void;
  onRemove: () => void;
}) {
  // Only show options that are either currently selected or not yet taken
  const options = Array.from(availableBalances.keys()).filter(
    (k) => k === row.coinKey || !taken.has(k)
  );

  // 2. Format the max balance to display underneath the input
  const coinType = networkConfig.coinTypes[row.coinKey as keyof typeof networkConfig.coinTypes];
  const [, coin] = getCoinByType(coinType) || [null, null];
  const maxRaw = availableBalances.get(row.coinKey);

  let balanceDisplay = '';
  let maxFormatted = '';

  if (maxRaw !== undefined && coin) {
    const formatted = Number(maxRaw) / 10 ** coin.decimals;
    balanceDisplay = formatted.toLocaleString('en-US', { maximumFractionDigits: coin.decimals });
    maxFormatted = formatted.toString();
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-base-100 px-2.5 py-2">
      <div className="flex items-center gap-1.5">
        <Select
          value={row.coinKey}
          disabled={disabled}
          onValueChange={(v) => onChange({ coinKey: v as CoinKey, amount: '' })}
        >
          <SelectTrigger size="sm" className="w-auto border-0 bg-transparent text-xs shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((k) => (
              <SelectItem key={k} value={k}>
                {k}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          inputMode="decimal"
          placeholder="0.00"
          value={row.amount}
          disabled={disabled}
          onChange={(e) => onChange({ amount: e.target.value })}
          className="min-w-0 flex-1 border-0 bg-transparent text-right font-mono text-xs shadow-none focus-visible:ring-0"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onRemove}
          disabled={disabled}
          className="h-6 w-6 border-0 bg-transparent opacity-60 hover:opacity-100"
          icon={<XIcon className="h-3 w-3" weight="bold" />}
        />
      </div>

      {/* 3. Clickable MAX balance helper */}
      {maxRaw !== undefined && (
        <div className="flex justify-end pr-9">
          <button
            type="button"
            onClick={() => onChange({ amount: maxFormatted })}
            className="text-xxs opacity-60 hover:opacity-100 hover:text-accent transition-all cursor-pointer font-medium"
          >
            Balance: {balanceDisplay}
          </button>
        </div>
      )}
    </div>
  );
}
