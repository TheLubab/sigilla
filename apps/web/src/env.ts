import { createEnv } from '@t3-oss/env-nextjs';
import * as z from 'zod';

export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
    AUTH_SECRET: z.string().min(32),
    // 32 bytes as a 64-char hex string, used by @sigil/custody to encrypt/decrypt hot wallet keys
    CUSTODY_MASTER_KEY: z.string().length(64),
    REDIS_URL: z.url(),
  },
  client: {
    NEXT_PUBLIC_ENV: z.enum(['production', 'development', 'test']),
    NEXT_PUBLIC_NETWORK: z.enum(['mainnet', 'testnet']).default('testnet'),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_NETWORK: process.env.NEXT_PUBLIC_NETWORK,
  },
});
