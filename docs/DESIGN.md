The Sigil package is an on-chain delegation system, that allow other addresses to use and manage your objects and balances on your behalf, but strictly limited to rules and policies you define.

The main object is the `Agency`, a shared object created by the original owner, it takes and holds user's assets on his behalf, the held assets are still indirectly owned by the original owner who retains full control over it as long as he owns the matching `AgencyOwnerCap`.

The owner can create multiple `Permit`s for the agency and give out `PermitCap` for third party addresses, those with a `PermitCap` get the permission to act on the owner's object held in the `Agency` but based on strict rules and limits specified by the owner of `AgencyOwnerCap`.

The `Permit` itself just provides the structure for the policies, but the policies themselves are defined by adapters, such as `coin_adapter` and `deepbook_adapter`, to allow extensible policies while being optional. The split is intentional: `coin_adapter` is the general-purpose one, the owner can set daily or weekly or per tx allowances for any coin type the permit holder can withdraw, while `deepbook_adapter` is much more scoped, it acts as a proxy over the deepbook functions with custom permissions specified by the owner, such as only allow setting limit orders for pool SUI,USDC. New protocols can be added the same way without touching the core.


### Objects Summary

- `Agency`: a shared object holding user's assets.
- `AgencyOwnerCap`: an owned object allowing withrawal of assets from `Agency` and issuing `Permit`s and `PermitCap`s, and modifying their permissions.
- `Permit`: a shared object defining and enforcing the policies that allow using the assets from the agency.
- `PermitCap`: an owned object allowing limited use of the assets in the agency.
- `Adapter`: a config slot inside a `Permit`, registered by the owner, that defines a specific class of policies (coin limits, deepbook scope, etc). Multiple adapters can be active on the same `Permit`.


### Example Flow

A. Setup
  1. User creates and share an `Agency`, gets a `AgencyOwnerCap`.
  2. User creates and share a `Permit` using `AgencyOwnerCap`.
  3. User registers and configs the adapters on the `Permit`. For example, allow Deepbook trades on the SUI/USDC pool, up to 100 SUI per day.
  4. User creates a `PermitCap` and transfer it to an AI agent address.

B. Allowed action
  1. Agent calls `sigil::deepbook_adapter::place_limit_order` to trade 50 SUI for USDC, using `PermitCap`.
  2. The `Permit` adapter verifies the permissions and allow the execution.
  3. Then it takes the SUI from the `Agency` and calls the proper deepbook method to trade it.
  4. The `Agency` receive the new USDC coins from the trade.

C. Rejected action
  1. Agent calls `sigil::deepbook_adapter::place_limit_order` to trade SUI on a pool the owner didn't allow.
  2. The `Permit` adapter verifies the permissions and rejects it since the pool is not in the allowed list.

