import type { PolicyKindModule } from "../types";
import { defaultCoinConfig, SpendingForm } from "./form";
import { spendingPolicy } from "./publish";

export const spendingModule: PolicyKindModule<"spending"> = {
	kind: "spending",
	label: "Spending",
	description: "Cap how much the agent can withdraw directly from the vault.",
	defaultConfig: defaultCoinConfig,
	Form: SpendingForm,
	publish: spendingPolicy,
};
