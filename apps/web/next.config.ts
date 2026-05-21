import type { NextConfig } from "next";

const config: NextConfig = {
	reactStrictMode: true,
	transpilePackages: ["@sigil/sdk"],
	experimental: {
		optimizePackageImports: ["@hugeicons/core-free-icons"],
	},
};

export default config;
