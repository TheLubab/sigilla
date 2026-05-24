import type { NextConfig } from "next";
import "./src/env.ts"

const config: NextConfig = {
	reactStrictMode: true,
	transpilePackages: ["@sigil/sdk", "@sigil/db"],
	experimental: {
		optimizePackageImports: ["@hugeicons/core-free-icons"],
	},
};

export default config;
