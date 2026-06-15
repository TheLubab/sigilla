'use server';

import { db } from '@/lib/db';
import { getFireQueue } from '@/lib/queue';
import { requireSession } from '@/lib/auth/session';
import { isAgentActive } from '@sigil/db';
import { FIRE_JOB_NAME, type FireEvent, type FireSource } from '@sigil/queue';

export async function fireAgent(
  triggerNodeId: string,
  source: FireSource = 'manual'
): Promise<void> {
  await requireSession();

  const trigger = await db.query.agencyNodes.findFirst({
    where: { id: triggerNodeId },
    columns: { id: true, config: true },
  });
  if (!trigger) throw new Error('Trigger node not found');

  const cfg = trigger.config as { agentNodeId?: string };
  const agentNodeId = cfg.agentNodeId;
  if (!agentNodeId) throw new Error('Trigger is not connected to an agent');

  // Don't enqueue work for a disabled agent, it has no live PermitCap, so the
  // run would only fail on-chain.
  const agent = await db.query.agencyNodes.findFirst({
    where: { id: agentNodeId },
    columns: { config: true },
  });
  if (!agent || !isAgentActive(agent.config)) {
    throw new Error('Agent is not active, issue its PermitCap first');
  }

  const event: FireEvent = {
    agentNodeId,
    triggerNodeId,
    source,
    triggeredAt: new Date().toISOString(),
  };

  await getFireQueue().add(FIRE_JOB_NAME, event);
}
