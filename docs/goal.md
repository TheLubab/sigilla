What is **Sigil**.

- [70% done] *Move package*: The Sui-Native infrastructure for delegated on-chain action. Including the agency, permit, coin adapter, deepbook adapter, events, revocation, expiry...

- [0% done] *MCP server*: a self-hostable server (docker), for creating link hot wallets gated by the permit move package, that can be controlled by any LLM safely. It's very important to demonstrate how the *Move package* makes that completely safe, even in case of wallet leak.
 
- [0% done] [optional] *Intent engine*: chat → suggested PTB → human-readable preview → confirm. Integrates with the MCP server and the Move package.

- [0% done] *Web app*: The UI for orchestrating all the blocks. Create vault, mint permit, view activity log, revoke.

- [10% done] *Documentation*: Reference and documentation of the Move package and the MCP server.
