# `permit`

A shared object attached to one `Agency`. Carries adapter configs and a
revocation list. Mints `PermitCap`s for agents.

## Types

| Type | What it is |
| --- | --- |
| `Permit` | Shared. `agency_id`, `expires_at`, `revoked: VecSet<ID>`. |
| `PermitCap` | Owned cap given to an agent. |
| `AdapterKey<W>` | Dynamic-field key for an adapter's config slot. |

## Functions

### Construction

- `new(agency, owner_cap, expires_at, ctx) → Permit` — `expires_at == 0`
  means no expiry. Caller shares.

### Cap lifecycle (owner)

- `mint_cap(permit, owner_cap, ctx) → PermitCap`
- `revoke(permit, owner_cap, permit_cap_id)` — idempotent.
- `set_expiry(permit, owner_cap, expires_at)`

### Adapter slots (owner)

- `register_adapter<W: drop, Config: store>(permit, owner_cap, witness, config)`
- `unregister_adapter<W: drop, Config: store>(permit, owner_cap, witness) → Config`

### For adapter modules

- `config<W, Config>(permit, witness) → &Config`
- `config_mut<W, Config>(permit, witness) → &mut Config`
- `has_adapter<W>(permit) → bool`

### Assertions (every adapter must call)

- `assert_active(permit, cap, clock)` — binding + not revoked + not expired.
- `assert_agency(permit, agency)` — used when the call also touches the agency.
- `assert_owner(permit, owner_cap)`

### Views

- `agency_id(permit) → ID`, `permit_id(cap) → ID`, `expires_at(permit) → u64`,
  `is_revoked(permit, cap_id) → bool`

## Errors

| Code | When |
| --- | --- |
| `EAgencyMismatch` (0) | Cap not for this agency / permit |
| `EPermitMismatch` (1) | `PermitCap` not for this permit |
| `ERevoked` (2) | This `PermitCap` is on the revoke list |
| `EExpired` (3) | `expires_at` reached |
| `EAdapterMissing` (4) | Adapter slot not registered |
| `EAdapterAlreadyRegistered` (5) | Slot already taken |

## Events

`PermitCreated`, `PermitCapMinted`, `PermitCapRevoked`, `PermitExpiryUpdated`.
