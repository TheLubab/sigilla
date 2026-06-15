'use server';

import { db } from '@/lib/db';
import type {
  AgencyBalances,
  AgencyObjects,
  AgencyNodeKind,
  AgencyNodeConfig,
  PermitPolicies,
} from '@sigil/db';

export interface AgencyLivePermit {
  permitId: string;
  name: string | null;
  expiresAtMs: string;
  policies: PermitPolicies;
  caps: { capId: string; isRevoked: boolean }[];
  lastCheckpoint: string;
}

export interface AgencyLiveNode {
  id: string;
  kind: AgencyNodeKind;
  label: string;
  config: AgencyNodeConfig;
}

export interface AgencyLive {
  agencyId: string;
  capOwnerAddress: string;
  ownerCapId: string | null;
  balances: AgencyBalances;
  objects: AgencyObjects;
  lastCheckpoint: string;
  permits: AgencyLivePermit[];
  nodes: AgencyLiveNode[];
}

export async function getAgencyLive(agencyId: string): Promise<AgencyLive | null> {
  const row = await db.query.indexedAgencies.findFirst({
    where: { suiId: agencyId },
    columns: {
      suiId: true,
      capOwnerAddress: true,
      ownerCapId: true,
      balances: true,
      objects: true,
      lastCheckpoint: true,
    },
    with: {
      permits: {
        columns: { suiId: true, name: true, expiresAtMs: true, policies: true, lastCheckpoint: true },
        with: {
          caps: { columns: { capId: true, isRevoked: true } },
        },
      },
      nodes: {
        columns: { id: true, kind: true, label: true, config: true },
      },
    },
  });
  if (!row) return null;
  return {
    agencyId: row.suiId,
    capOwnerAddress: row.capOwnerAddress,
    ownerCapId: row.ownerCapId,
    balances: row.balances ?? {},
    objects: row.objects ?? {},
    lastCheckpoint: row.lastCheckpoint.toString(),
    permits: row.permits.map((p) => ({
      permitId: p.suiId,
      name: p.name ?? null,
      expiresAtMs: p.expiresAtMs.toString(),
      policies: p.policies ?? {},
      caps: p.caps,
      lastCheckpoint: p.lastCheckpoint.toString(),
    })),
    nodes: row.nodes.map((n) => ({
      id: n.id,
      kind: n.kind,
      label: n.label,
      config: n.config,
    })),
  };
}
