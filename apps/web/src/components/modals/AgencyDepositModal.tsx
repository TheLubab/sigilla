'use client';

import { useState } from 'react';
import { Transaction, type TransactionObjectArgument } from '@mysten/sui/transactions';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { XIcon, CircleNotchIcon, PlusIcon } from '@phosphor-icons/react/dist/ssr';
import toast from 'react-hot-toast';

import type { CoinKey } from '@sigil/config';

import { networkConfig } from '@/config';
import { useSigilClient } from '@/hooks/useSigilClient';
import { dAppKit } from '@/dapp-kit';
import { makeCoinCache, parseAmount, type ResolvedCoin } from '@/lib/coins/helpers';
import { fetchOwnedCoins } from '@/lib/chain-data/fetch';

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

interface DepositRow {
  coinKey: CoinKey;
  amount: string;
}

interface ParsedDeposit {
  coinKey: CoinKey;
  coin: ResolvedCoin;
  amountRaw: bigint;
}

function buildDepositTx(args: {
  sigil: ReturnType<typeof useSigilClient>['sigil'];
  agencyId: string;
  deposits: ParsedDeposit[];
  ownedByType: Map<string, string[]>;
}): Transaction {
  const { sigil, agencyId, deposits, ownedByType } = args;
  const tx = new Transaction();
  const agencyObj = tx.object(agencyId);

  const mergedByType = new Map<string, TransactionObjectArgument>();

  for (const d of deposits) {
    let source: TransactionObjectArgument;

    if (d.coinKey === 'SUI') {
      source = tx.gas;
    } else if (mergedByType.has(d.coin.type)) {
      source = mergedByType.get(d.coin.type)!;
    } else {
      const ids = ownedByType.get(d.coin.type)!;
      source = tx.object(ids[0]!);
      if (ids.length > 1) {
        tx.mergeCoins(
          source,
          ids.slice(1).map((id) => tx.object(id))
        );
      }
      mergedByType.set(d.coin.type, source);
    }

    const coin = tx.splitCoins(source, [d.amountRaw])[0]!;

    tx.add(
      sigil.call.agency.depositCoin({
        arguments: { agency: agencyObj, coin },
        typeArguments: [d.coin.type],
      })
    );
  }

  return tx;
}

export function AgencyDepositModal({
  open,
  onClose,
  agencyId,
}: {
  open: boolean;
  onClose: () => void;
  agencyId: string;
}) {
  const client = useSigilClient();
  const account = useCurrentAccount();
  const [deposits, setDeposits] = useState<DepositRow[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const taken = new Set(deposits.map((d) => d.coinKey));
  const canAdd = ALL_COINS.some((k) => !taken.has(k));

  const addDeposit = () => {
    const firstFree = ALL_COINS.find((k) => !taken.has(k));
    if (!firstFree) return;
    setDeposits([...deposits, { coinKey: firstFree, amount: '' }]);
  };

  const handleSubmit = async () => {
    if (!account) {
      toast.error('Connect a wallet first');
      return;
    }
    if (deposits.length === 0) {
      toast.error('Please add at least one deposit');
      return;
    }

    setSubmitting(true);
    try {
      const { useCoin } = makeCoinCache();
      const parsed: ParsedDeposit[] = deposits.map((d) => {
        const coin = useCoin(d.coinKey);
        return { coinKey: d.coinKey, coin, amountRaw: parseAmount(d.coinKey, coin, d.amount) };
      });

      const owned = await fetchOwnedCoins(client, account.address, parsed);
      if (!owned.ok) throw new Error(owned.error);

      const tx = buildDepositTx({
        sigil: client.sigil,
        agencyId,
        deposits: parsed,
        ownedByType: owned.data,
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

      toast.success('Deposit successful');

      setDeposits([]);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to deposit funds');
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Deposit Funds</DialogTitle>
          <DialogDescription>
            Add additional assets to this agency. You can deposit multiple coin types in a single
            transaction.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 mt-4">
          <div className="text-xxs font-bold uppercase tracking-widest">Deposits</div>
          {deposits.length === 0 ? (
            <p className="rounded-xl bg-base-100 px-3 py-2 text-xs">
              Select a coin and enter an amount to deposit.
            </p>
          ) : (
            deposits.map((row, i) => (
              <DepositInput
                key={row.coinKey}
                row={row}
                taken={taken}
                disabled={submitting}
                onChange={(p) =>
                  setDeposits(deposits.map((d, idx) => (idx === i ? { ...d, ...p } : d)))
                }
                onRemove={() => setDeposits(deposits.filter((_, idx) => idx !== i))}
              />
            ))
          )}
          {canAdd && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addDeposit}
              disabled={submitting}
              icon={<PlusIcon className="h-3 w-3" weight="bold" />}
              className="justify-center text-xs"
            >
              Add deposit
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
            disabled={submitting || !account || deposits.length === 0}
            icon={
              submitting && (
                <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />
              )
            }
          >
            {submitting ? 'Depositing…' : 'Confirm Deposit'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DepositInput({
  row,
  taken,
  disabled,
  onChange,
  onRemove,
}: {
  row: DepositRow;
  taken: Set<CoinKey>;
  disabled: boolean;
  onChange: (patch: Partial<DepositRow>) => void;
  onRemove: () => void;
}) {
  const options = ALL_COINS.filter((k) => k === row.coinKey || !taken.has(k));
  return (
    <div className="flex items-center gap-1.5 rounded-xl bg-base-100 px-2.5 py-1.5">
      <Select
        value={row.coinKey}
        disabled={disabled}
        onValueChange={(v) => onChange({ coinKey: v as CoinKey })}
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
      ></Button>
    </div>
  );
}
