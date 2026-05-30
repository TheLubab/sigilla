import type { PolicyConfig, PolicyModule } from "../types";

type Orderbook = Extract<PolicyConfig, { kind: "orderbook" }>;

// Orderbook adapter requires owner-supplied BalanceManager + TradeCap, which the
// publish flow can't yet collect. Placeholder until that UX lands.
export const orderbookPolicy: PolicyModule<Orderbook> = {
	kind: "orderbook",
};
