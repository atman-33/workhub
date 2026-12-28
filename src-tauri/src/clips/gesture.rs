//! Pure double-tap state machine for the clips popup. Timestamps are injected
//! so the logic is unit-testable without live keyboard input.
//!
//! The gesture is a *bare* modifier tapped twice — press, release, press,
//! release — with no other key pressed anywhere in between. That restriction
//! is what makes Ctrl usable as a trigger at all: without it, two quick
//! `Ctrl+C` presses would look exactly like the gesture. It also fires on the
//! **second release** rather than the second press (which is what the ink
//! overlay does with Alt), so holding the modifier down to type a real
//! shortcut never triggers the popup.

/// Max gap between the first release and the second press. Fixed rather
/// than the system double-click time: 500 ms let two unrelated Ctrl taps
/// (press, think, release, press again) open the popup by accident.
pub const GAP_MS: u64 = 300;

/// Max hold time of either tap. A press held longer than this was a
/// shortcut or menu access, not half of the gesture — and that now applies
/// to the first tap too, which previously armed the machine no matter how
/// long it had been held.
pub const MAX_HOLD_MS: u64 = 200;

/// Key transitions fed in from the raw-input listener.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TapInput {
    ModifierDown,
    ModifierUp,
    /// Any non-modifier key press — poisons the current gesture attempt.
    OtherDown,
}

#[derive(Debug)]
pub struct TapMachine {
    /// Max gap between the first release and the second press.
    gap_ms: u64,
    /// Max hold time of either tap.
    max_hold_ms: u64,
    /// When the first tap's release landed.
    last_release: u64,
    modifier_held: bool,
    /// A first complete tap is on record and a second one is expected.
    armed: bool,
    /// Another key was pressed during the current attempt.
    poisoned: bool,
    /// When the current hold started (either tap).
    press_at: Option<u64>,
    /// When the (candidate) second tap was pressed.
    second_press: Option<u64>,
}

impl TapMachine {
    pub fn new(gap_ms: u64, max_hold_ms: u64) -> Self {
        Self {
            gap_ms,
            max_hold_ms,
            last_release: 0,
            modifier_held: false,
            armed: false,
            poisoned: false,
            press_at: None,
            second_press: None,
        }
    }

    /// Returns true when the double tap just completed.
    pub fn on_key(&mut self, input: TapInput, now_ms: u64) -> bool {
        match input {
            TapInput::ModifierDown => {
                if self.modifier_held {
                    // Key auto-repeat while holding — ignore.
                    return false;
                }
                self.modifier_held = true;
                self.poisoned = false;
                self.press_at = Some(now_ms);
                self.second_press = if self.armed && self.gap_ok(now_ms) {
                    Some(now_ms)
                } else {
                    self.armed = false;
                    None
                };
                false
            }
            TapInput::ModifierUp => {
                self.modifier_held = false;
                let hold_ms = self
                    .press_at
                    .take()
                    .map(|pressed_at| now_ms.wrapping_sub(pressed_at));
                if self.poisoned {
                    self.reset();
                    return false;
                }
                let hold_ok = hold_ms.is_none_or(|hold| hold <= self.max_hold_ms);
                if self.second_press.take().is_some() {
                    if hold_ok {
                        self.reset();
                        return true;
                    }
                    // Held too long: not a tap, and it must not re-arm either.
                    self.reset();
                    return false;
                }
                if hold_ok {
                    // A complete first tap (or an unmatched release, whose
                    // hold is unknown): (re)arm from here.
                    self.armed = true;
                    self.last_release = now_ms;
                } else {
                    self.reset();
                }
                false
            }
            TapInput::OtherDown => {
                // Poisons both a modifier currently held down (Ctrl+C) and a
                // pending arm (tap Ctrl, then type something else).
                self.poisoned = self.modifier_held;
                self.armed = false;
                self.second_press = None;
                false
            }
        }
    }

    fn gap_ok(&self, now_ms: u64) -> bool {
        now_ms.wrapping_sub(self.last_release) <= self.gap_ms
    }

    fn reset(&mut self) {
        self.armed = false;
        self.poisoned = false;
        self.press_at = None;
        self.second_press = None;
    }
}

#[cfg(test)]
mod tests {
    use super::TapInput::*;
    use super::*;

    fn machine() -> TapMachine {
        TapMachine::new(GAP_MS, MAX_HOLD_MS)
    }

    #[test]
    fn bare_double_tap_fires_on_the_second_release() {
        let mut m = machine();
        assert!(!m.on_key(ModifierDown, 0));
        assert!(!m.on_key(ModifierUp, 50));
        assert!(!m.on_key(ModifierDown, 200));
        assert!(m.on_key(ModifierUp, 250));
    }

    #[test]
    fn slow_second_tap_does_not_fire() {
        let mut m = machine();
        m.on_key(ModifierDown, 0);
        m.on_key(ModifierUp, 50);
        assert!(!m.on_key(ModifierDown, 50 + GAP_MS + 1));
        assert!(!m.on_key(ModifierUp, 50 + GAP_MS + 50));
        // ...but that release re-arms, so a prompt third tap fires.
        assert!(!m.on_key(ModifierDown, 50 + GAP_MS + 100));
        assert!(m.on_key(ModifierUp, 50 + GAP_MS + 150));
    }

    #[test]
    fn holding_the_second_tap_too_long_does_not_fire() {
        let mut m = machine();
        m.on_key(ModifierDown, 0);
        m.on_key(ModifierUp, 50);
        m.on_key(ModifierDown, 100);
        assert!(!m.on_key(ModifierUp, 100 + MAX_HOLD_MS + 1));
    }

    #[test]
    fn holding_the_first_tap_too_long_does_not_arm() {
        // The loose case this tightening targets: a long Ctrl hold (a
        // shortcut that never got its second key, say) followed by one
        // quick tap must not read as a double tap.
        let mut m = machine();
        m.on_key(ModifierDown, 0);
        assert!(!m.on_key(ModifierUp, MAX_HOLD_MS + 1));
        m.on_key(ModifierDown, MAX_HOLD_MS + 51);
        assert!(!m.on_key(ModifierUp, MAX_HOLD_MS + 101));
        // That quick tap was a valid first tap, so the next one completes it.
        m.on_key(ModifierDown, MAX_HOLD_MS + 151);
        assert!(m.on_key(ModifierUp, MAX_HOLD_MS + 201));
    }

    #[test]
    fn taps_at_exact_limits_still_fire() {
        let mut m = machine();
        m.on_key(ModifierDown, 0);
        assert!(!m.on_key(ModifierUp, MAX_HOLD_MS));
        m.on_key(ModifierDown, MAX_HOLD_MS + GAP_MS);
        assert!(m.on_key(ModifierUp, MAX_HOLD_MS + GAP_MS + MAX_HOLD_MS));
    }

    #[test]
    fn repeated_shortcut_presses_never_fire() {
        // Ctrl+C twice in a row is the false-positive this guards against.
        let mut m = machine();
        for i in 0..2 {
            let base = i * 200;
            m.on_key(ModifierDown, base);
            m.on_key(OtherDown, base + 10);
            assert!(!m.on_key(ModifierUp, base + 40));
        }
    }

    #[test]
    fn typing_between_taps_cancels_the_gesture() {
        let mut m = machine();
        m.on_key(ModifierDown, 0);
        m.on_key(ModifierUp, 50);
        m.on_key(OtherDown, 80); // typed a letter
        m.on_key(ModifierDown, 120);
        assert!(!m.on_key(ModifierUp, 150));
    }

    #[test]
    fn auto_repeat_while_holding_is_ignored() {
        let mut m = machine();
        m.on_key(ModifierDown, 0);
        m.on_key(ModifierUp, 50);
        m.on_key(ModifierDown, 100);
        assert!(!m.on_key(ModifierDown, 130)); // auto-repeat
        assert!(!m.on_key(ModifierDown, 160));
        assert!(m.on_key(ModifierUp, 200));
    }

    #[test]
    fn firing_resets_so_a_third_tap_does_not_refire() {
        let mut m = machine();
        m.on_key(ModifierDown, 0);
        m.on_key(ModifierUp, 50);
        m.on_key(ModifierDown, 100);
        assert!(m.on_key(ModifierUp, 150));
        // The firing release must not double as the next gesture's first tap.
        m.on_key(ModifierDown, 200);
        assert!(!m.on_key(ModifierUp, 250));
    }
}
