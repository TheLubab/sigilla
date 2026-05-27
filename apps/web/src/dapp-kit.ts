import { GRPC_URLS, network } from '@/config';
import { createDAppKit, } from '@mysten/dapp-kit-react';
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { sigil } from '@sigil/sdk';

export const dAppKit = createDAppKit({
	networks: [network],
	createClient: (network) => new SuiGrpcClient({ network, baseUrl: GRPC_URLS[network] }).$extend(sigil()),
});

// Register types for hook type inference
declare module '@mysten/dapp-kit-react' {
	interface Register {
		dAppKit: typeof dAppKit;
	}
}

