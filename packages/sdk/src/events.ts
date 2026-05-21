/**
 * Typed shapes of the on-chain events Sigil emits. Used by the indexer /
 * activity panel to interpret raw event JSON from the Sui RPC.
 *
 * Each `kind` is the fully qualified Move type minus the package prefix —
 * so `events.ts` consumers can pattern-match without hardcoding the
 * package ID. The matcher is provided by `eventKindMatchers(pkgs)`.
 */
import type { SigilPackages } from "./config.js";

export interface SwapExecuted {
  permit_id: string;
  permit_cap_id: string;
  pool_id: string;
  base_type: string;
  quote_type: string;
  is_base_to_quote: boolean;
  amount_in: string;
  amount_unfilled: string;
  amount_out: string;
  deep_paid: string;
  min_out: string;
}

export interface LimitOrderPlaced {
  permit_id: string;
  permit_cap_id: string;
  pool_id: string;
  order_id: string;
  client_order_id: string;
  is_bid: boolean;
  price: string;
  quantity: string;
  order_type: number;
  pay_with_deep: boolean;
  inserted: boolean;
}

export interface MarketOrderPlaced {
  permit_id: string;
  permit_cap_id: string;
  pool_id: string;
  client_order_id: string;
  is_bid: boolean;
  quantity: string;
  pay_with_deep: boolean;
}

export interface OrderCanceled {
  permit_id: string;
  permit_cap_id: string;
  pool_id: string;
  order_id: string;
}

export interface PermitCapMinted {
  permit_id: string;
  permit_cap_id: string;
}

export interface PermitCapRevoked {
  permit_id: string;
  permit_cap_id: string;
}

export interface CoinTaken {
  permit_id: string;
  permit_cap_id: string;
  adapter: string;
  coin_type: string;
  amount: string;
}

/**
 * Map of human-readable event keys to the fully qualified Move type strings
 * for this package deployment. Use as `type === matchers.swapExecuted` etc.
 */
export function eventKindMatchers(pkgs: SigilPackages) {
  const swap = `${pkgs.sigil}::deepbook_swap_adapter`;
  const orders = `${pkgs.sigil}::deepbook_orders_adapter`;
  const coin = `${pkgs.sigil}::coin_adapter`;
  const permit = `${pkgs.sigil}::permit`;
  return {
    swapExecuted: `${swap}::SwapExecuted`,
    limitOrderPlaced: `${orders}::LimitOrderPlaced`,
    marketOrderPlaced: `${orders}::MarketOrderPlaced`,
    orderCanceled: `${orders}::OrderCanceled`,
    coinTaken: `${coin}::CoinTaken`,
    permitCapMinted: `${permit}::PermitCapMinted`,
    permitCapRevoked: `${permit}::PermitCapRevoked`,
  } as const;
}
