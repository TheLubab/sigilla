// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// Reusable spending window. A `Window` caps how much may be `spent` over a
/// rolling `reset_ms` interval. A `reset_ms == 0` window is a lifetime cap
/// that never resets.
///
/// Adapters compose one or more windows on top of their own per-tx checks.
/// The typical use is:
///
/// ```
/// assert!(window::try_charge(w, amount, clock.timestamp_ms()), EOverWindow);
/// ```
module sigil::window;

// === Struct ===

public struct Window has store, copy, drop {
    /// Maximum amount that may be spent within one window.
    max: u64,
    /// Amount spent in the current window.
    spent: u64,
    /// Window duration in ms. `0` means lifetime (never resets).
    reset_ms: u64,
    /// Start of the current window, in ms since epoch.
    window_start_ms: u64,
}

// === Constructor ===

public fun new(max: u64, reset_ms: u64): Window {
    Window { max, spent: 0, reset_ms, window_start_ms: 0 }
}

// === Mutation ===

/// Roll forward if `reset_ms` has elapsed, then attempt to charge `amount`.
/// Returns `true` and adds to `spent` on success, `false` on cap exceeded
/// (in which case `spent` is unchanged but the window may have been rolled).
public fun try_charge(w: &mut Window, amount: u64, now: u64): bool {
    roll(w, now);
    if (w.spent + amount > w.max) return false;
    w.spent = w.spent + amount;
    true
}

/// Roll the window forward if its duration has elapsed since `window_start_ms`.
/// Lifetime windows (`reset_ms == 0`) never roll.
fun roll(w: &mut Window, now: u64) {
    if (w.reset_ms == 0) return;
    if (now >= w.window_start_ms + w.reset_ms) {
        let elapsed = now - w.window_start_ms;
        let windows_passed = elapsed / w.reset_ms;
        w.window_start_ms = w.window_start_ms + windows_passed * w.reset_ms;
        w.spent = 0;
    };
}

// === Read-only views ===

public fun max(w: &Window): u64 { w.max }
public fun spent(w: &Window): u64 { w.spent }
public fun reset_ms(w: &Window): u64 { w.reset_ms }
