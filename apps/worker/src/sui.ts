import { SuiJsonRpcClient, getJsonRpcFullnodeUrl } from "@mysten/sui/jsonRpc";
import { sigil } from "@sigil/sdk";
import { env } from "./env";

export const suiClient = new SuiJsonRpcClient({
	network: env.SUI_NETWORK,
	url: getJsonRpcFullnodeUrl(env.SUI_NETWORK),
}).$extend(sigil());
