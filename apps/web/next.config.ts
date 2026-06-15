import type { NextConfig } from "next";
import dotenv from 'dotenv'
import path from 'path'


const config = async () => {
	dotenv.config({ path: path.resolve(__dirname, '../../.env') })

	await import("./src/env.ts");

	return {
		reactStrictMode: true,
		transpilePackages: ["@sigil/sdk", "@sigil/db", "@sigil/queue"],
		experimental: {
			optimizePackageImports: ["@phosphor-icons/react"],
		}
	} as NextConfig;
};

export default config;
