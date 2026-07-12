'use client';

import { useCallback } from 'react';
import { Transaction } from '@mysten/sui/transactions';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useSigilClient } from '@/hooks/useSigilClient';
import { dAppKit } from '@/dapp-kit';
import { updateAgencyNode } from '@/server/actions/agencyNodes';
import { GAS_TOPUP_MIST } from '@/canvas/mutations/useTopUpGas';
import type { LlmAgentNodeConfig, StrategyAgentNodeConfig, McpServerNodeConfig } from '@sigil/db';

export interface IssueCapArgs {
  nodeId: string;
  agencyId: string;
  permitId: string;
  ownerCapId: string;
  hotWalletAddress: string;
  currentConfig: LlmAgentNodeConfig | StrategyAgentNodeConfig | McpServerNodeConfig;
}

export function useIssueCap() {
  const client = useSigilClient();
  const account = useCurrentAccount();
  const queryClient = useQueryClient();

  return useCallback(
    async (args: IssueCapArgs) => {
      if (!account) {
        toast.error('Connect a wallet first');
        return;
      }

      const tx = new Transaction();
      const permitCap = tx.add(
        client.sigil.call.permit.mintCap({
          arguments: { permit: args.permitId, cap: args.ownerCapId },
        })
      );
      // Fund the hot wallet with gas in the same PTB. Without this the agent
      // holds the cap but can't pay gas to use it. See useTopUpGas for the
      // standalone "Top up gas" flow.
      const [gas] = tx.splitCoins(tx.gas, [GAS_TOPUP_MIST]);
      tx.transferObjects([permitCap, gas], args.hotWalletAddress);

      try {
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
        const full = await client.core.getTransaction({
          digest,
          include: { effects: true, events: true },
        });

        // Pull the freshly minted cap's object id from the PermitCapMinted event
        // so the worker can use it without an extra getOwnedObjects round-trip.
        const minted = (full.Transaction?.events ?? []).find((e) =>
          e.eventType.endsWith('::permit::PermitCapMinted')
        );
        const permitCapId = minted
          ? String((minted.json as { permit_cap_id?: string })?.permit_cap_id ?? '')
          : '';
        if (!permitCapId) throw new Error('No PermitCapMinted event in response');

        const updatedConfig = {
          ...args.currentConfig,
          permitId: args.permitId,
          capIssued: true,
          permitCapId,
        };
        await updateAgencyNode(args.nodeId, { config: updatedConfig });

        queryClient.invalidateQueries({ queryKey: ['agency-live', args.agencyId] });
        toast.success('PermitCap issued, agent is live');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [account, client, queryClient]
  );
}
