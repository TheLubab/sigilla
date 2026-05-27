import type { SuiCodegenConfig } from "@mysten/codegen";

const config: SuiCodegenConfig = {
  output: "./src/generated",
  prune: true,
  // `sui move summary` is run manually in contracts/sigil/ before codegen.
  generateSummaries: false,
  packages: [
    {
      package: "@local-pkg/sigil",
      path: "../../contracts/sigil",
    },
  ],
};

export default config;
