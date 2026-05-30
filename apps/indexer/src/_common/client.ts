import { GRPC_URLS, network } from './config';
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { sigil } from '@sigil/sdk';

export const createClient = () => new SuiGrpcClient({ network, baseUrl: GRPC_URLS }).$extend(sigil());

export const client = createClient();
