'use client';

import { useCallback } from 'react';
import { Transaction } from '@mysten/sui/transactions';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useSigilClient } from '@/hooks/useSigilClient';
import { dAppKit } from '@/dapp-kit';

/**
 * Shared scaffolding for every per-operation mutation: build a tx,
 * sign + await, invalidate the live queries with indexer-latency-aware
 * backoff. Each adapter-specific hook just provides `buildTx` plus an
 * optional `optimisticUpdate`, wallet/error/invalidate boilerplate is
 * the same everywhere.
 *
 * Indexer-latency UX:
 * - `optimisticUpdate` (optional), runs setQueryData immediately on tx
 *   success so the UI doesn't show stale state while we wait for the
 *   indexer to catch up.
 * - After invalidate, refetch with backoff (250ms → 500ms → 1s → 2s)
 *   until either the indexer's `lastCheckpoint` advances past the
 *   pre-mutation baseline OR the budget is spent.
 */
export interface PermitMutationContext {
  tx: Transaction;
  sigil: ReturnType<typeof useSigilClient>['sigil'];
  sender: string;
}

export interface PermitMutationArgs {
  permitId: string;
  /** Optional agency id to refetch alongside the permit (e.g. when balances change). */
  agencyId?: string;
}

export interface MutationHooks<Args> {
  buildTx: (ctx: PermitMutationContext, args: Args) => void;
  /** Optional immediate cache patch. Runs after tx success, before backoff refetch. */
  optimisticUpdate?: (queryClient: QueryClient, args: Args) => void;
}

const BACKOFF_MS = [250, 500, 1000, 2000];

async function refetchWithBackoff(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  baselineCheckpoint: bigint | null
) {
  for (const wait of BACKOFF_MS) {
    await new Promise((r) => setTimeout(r, wait));
    await queryClient.invalidateQueries({ queryKey });
    const next = queryClient.getQueryData(queryKey) as { lastCheckpoint?: string } | undefined;
    const nextCp = next?.lastCheckpoint ? BigInt(next.lastCheckpoint) : null;
    if (baselineCheckpoint != null && nextCp != null && nextCp > baselineCheckpoint) return;
  }
}

export function usePermitMutation<Args extends PermitMutationArgs>(
  hooks: MutationHooks<Args> | ((ctx: PermitMutationContext, args: Args) => void)
) {
  const client = useSigilClient();
  const account = useCurrentAccount();
  const queryClient = useQueryClient();

  const { buildTx, optimisticUpdate } =
    typeof hooks === 'function' ? { buildTx: hooks, optimisticUpdate: undefined } : hooks;

  return useCallback(
    async (args: Args) => {
      if (!account) {
        toast.error('Connect a wallet first');
        return;
      }
      const tx = new Transaction();
      try {
        buildTx({ tx, sigil: client.sigil, sender: account.address }, args);

        // Snapshot the indexer's pre-mutation checkpoint for both queries so
        // the backoff knows when the indexer has caught up.
        const permitKey = ['permit-live', args.permitId];
        const agencyKey = args.agencyId ? ['agency-live', args.agencyId] : null;
        const permitBefore = queryClient.getQueryData(permitKey) as
          | { lastCheckpoint?: string }
          | undefined;
        const agencyBefore = agencyKey
          ? (queryClient.getQueryData(agencyKey) as { lastCheckpoint?: string } | undefined)
          : undefined;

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
        await client.core.getTransaction({ digest, include: { effects: true } });

        optimisticUpdate?.(queryClient, args);

        const permitBaseline = permitBefore?.lastCheckpoint
          ? BigInt(permitBefore.lastCheckpoint)
          : null;
        const agencyBaseline = agencyBefore?.lastCheckpoint
          ? BigInt(agencyBefore.lastCheckpoint)
          : null;

        await Promise.all([
          refetchWithBackoff(queryClient, permitKey, permitBaseline),
          agencyKey
            ? refetchWithBackoff(queryClient, agencyKey, agencyBaseline)
            : Promise.resolve(),
        ]);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [account, client, queryClient, buildTx, optimisticUpdate]
  );
}
