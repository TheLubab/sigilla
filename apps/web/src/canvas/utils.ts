import { AppNode } from "./registry";

export const filterNodeByType =
	<T extends AppNode["type"]>(t: T) =>
		(n: AppNode): n is Extract<AppNode, { type: T }> =>
			n.type === t;
