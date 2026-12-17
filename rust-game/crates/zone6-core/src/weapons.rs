use serde::{Deserialize, Serialize};
use crate::types::{FireMode, WeaponId};

#[derive(Debug, Clone, Serialize)]
pub struct WeaponSpec {
    pub id: WeaponId,
    pub name: &'static str,
    pub caliber: &'static str,
    pub fire_mode: FireMode,
    pub damage: f32,
    pub headshot_mult: f32,
    pub pellets: u8,
    pub fire_rate_rps: f32,
    pub mag_size: u32,
    pub default_reserve: u32,
    pub reload_seconds: f32,
    pub base_spread: f32,
    pub ads_spread: f32,
    pub recoil_pitch: f32,
    pub effective_range: f32,
    pub black_market_price: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WeaponSlotState {
    pub id: WeaponId,
    pub ammo_in_mag: u32,
    pub reserve_ammo: u32,
    pub reload_timer: f32,
    pub fire_cooldown: f32,
    pub binary_armed_on_release: bool,
    pub extended_drum: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BallisticShot {
    pub weapon_id: WeaponId,
    pub pellets: u8,
    pub damage_per_pellet: f32,
    pub headshot_mult: f32,
    pub spread_rad: f32,
    pub recoil_pitch: f32,
    pub was_binary_release: bool,
}

pub fn weapon_spec(id: WeaponId) -> WeaponSpec {
    match id {
        WeaponId::GlockSwitch => WeaponSpec {
            id,
            name: "Glock 19 w/ Switch",
            caliber: "9x19mm +P",
            fire_mode: FireMode::FullAuto,
            damage: 24.0,
            headshot_mult: 2.35,
            pellets: 1,
            fire_rate_rps: 16.5,
            mag_size: 33,
            default_reserve: 132,
            reload_seconds: 1.55,
            base_spread: 0.036,
            ads_spread: 0.015,
            recoil_pitch: 0.022,
            effective_range: 62.0,
            black_market_price: 850,
        },
        WeaponId::Draco => WeaponSpec {
            id,
            name: "Micro Draco",
            caliber: "7.62x39mm",
            fire_mode: FireMode::FullAuto,
            damage: 34.0,
            headshot_mult: 2.45,
            pellets: 1,
            fire_rate_rps: 9.8,
            mag_size: 30,
            default_reserve: 120,
            reload_seconds: 2.1,
            base_spread: 0.044,
            ads_spread: 0.019,
            recoil_pitch: 0.036,
            effective_range: 92.0,
            black_market_price: 1650,
        },
        WeaponId::Arp => WeaponSpec {
            id,
            name: "AR-P (Binary Trigger)",
            caliber: "5.56 NATO",
            fire_mode: FireMode::BinaryTrigger,
            damage: 32.0,
            headshot_mult: 2.5,
            pellets: 1,
            fire_rate_rps: 14.0,
            mag_size: 40,
            default_reserve: 160,
            reload_seconds: 1.95,
            base_spread: 0.028,
            ads_spread: 0.009,
            recoil_pitch: 0.025,
            effective_range: 115.0,
            black_market_price: 2200,
        },
        WeaponId::PumpShotgun => WeaponSpec {
            id,
            name: "12G Street Sweeper",
            caliber: "12 Gauge 00 Buck",
            fire_mode: FireMode::Pump,
            damage: 18.0,
            headshot_mult: 1.85,
            pellets: 8,
            fire_rate_rps: 1.35,
            mag_size: 8,
            default_reserve: 32,
            reload_seconds: 2.4,
            base_spread: 0.075,
            ads_spread: 0.048,
            recoil_pitch: 0.072,
            effective_range: 34.0,
            black_market_price: 1300,
        },
    }
}

impl WeaponSlotState {
    pub fn new(id: WeaponId) -> Self {
        let spec = weapon_spec(id);
        Self {
            id,
            ammo_in_mag: spec.mag_size,
            reserve_ammo: spec.default_reserve,
            reload_timer: 0.0,
            fire_cooldown: 0.0,
            binary_armed_on_release: false,
            extended_drum: false,
        }
    }

    pub fn mag_capacity(&self) -> u32 {
        let base = weapon_spec(self.id).mag_size;
        if self.extended_drum {
            (base as f32 * 1.65).round() as u32
        } else {
            base
        }
    }

    pub fn tick(&mut self, dt: f32) {
        if self.fire_cooldown > 0.0 {
            self.fire_cooldown = (self.fire_cooldown - dt).max(0.0);
        }
        if self.reload_timer > 0.0 {
            self.reload_timer -= dt;
            if self.reload_timer <= 0.0 {
                self.reload_timer = 0.0;
                let cap = self.mag_capacity();
                let needed = cap.saturating_sub(self.ammo_in_mag);
                let taken = needed.min(self.reserve_ammo);
                self.ammo_in_mag += taken;
                self.reserve_ammo -= taken;
            }
        }
    }

    pub fn start_reload(&mut self) -> bool {
        if self.reload_timer > 0.0 || self.reserve_ammo == 0 || self.ammo_in_mag >= self.mag_capacity() {
            return false;
        }
        self.reload_timer = weapon_spec(self.id).reload_seconds;
        self.binary_armed_on_release = false;
        true
    }

    /// Fires on trigger pull. For `FireMode::BinaryTrigger` (AR-P), also arms a follow-up shot on trigger release.
    pub fn on_trigger_pull(&mut self, aiming: bool, moving: bool) -> Option<BallisticShot> {
        let spec = weapon_spec(self.id);
        if self.reload_timer > 0.0 || self.fire_cooldown > 0.0 || self.ammo_in_mag == 0 {
            return None;
        }
        self.ammo_in_mag -= 1;
        self.fire_cooldown = 1.0 / spec.fire_rate_rps;
        if spec.fire_mode == FireMode::BinaryTrigger && self.ammo_in_mag > 0 {
            self.binary_armed_on_release = true;
        }
        Some(self.build_shot(&spec, aiming, moving, false))
    }

    /// Fires the second round of a Binary Trigger (AR-P) when the player releases the trigger!
    pub fn on_trigger_release(&mut self, aiming: bool, moving: bool) -> Option<BallisticShot> {
        if !self.binary_armed_on_release {
            return None;
        }
        self.binary_armed_on_release = false;
        let spec = weapon_spec(self.id);
        if self.reload_timer > 0.0 || self.ammo_in_mag == 0 {
            return None;
        }
        self.ammo_in_mag -= 1;
        // Release shot cycles snappily on binary trigger
        self.fire_cooldown = (0.55 / spec.fire_rate_rps).max(0.038);
        Some(self.build_shot(&spec, aiming, moving, true))
    }

    fn build_shot(
        &self,
        spec: &WeaponSpec,
        aiming: bool,
        moving: bool,
        was_binary_release: bool,
    ) -> BallisticShot {
        let mut spread = if aiming { spec.ads_spread } else { spec.base_spread };
        if moving {
            spread *= 1.35;
        }
        if was_binary_release {
            spread *= 1.12;
        }
        BallisticShot {
            weapon_id: self.id,
            pellets: spec.pellets,
            damage_per_pellet: spec.damage,
            headshot_mult: spec.headshot_mult,
            spread_rad: spread,
            recoil_pitch: spec.recoil_pitch * if aiming { 0.72 } else { 1.0 },
            was_binary_release,
        }
    }
}

/// Computes realistic range-attenuated ballistic damage for a hit at `distance_m`.
pub fn compute_ballistic_damage(
    weapon_id: WeaponId,
    distance_m: f32,
    is_headshot: bool,
    target_armor: f32,
) -> (f32, f32) {
    let spec = weapon_spec(weapon_id);
    let falloff = if distance_m <= spec.effective_range {
        1.0
    } else {
        let over = (distance_m - spec.effective_range) / spec.effective_range;
        (1.0 - over * 0.55).clamp(0.35, 1.0)
    };
    let mut raw = spec.damage * falloff;
    if is_headshot {
        raw *= spec.headshot_mult;
    }
    if target_armor > 0.0 && !is_headshot {
        let absorbed = (raw * 0.48).min(target_armor);
        let hp_dmg = (raw - absorbed).max(1.0);
        (hp_dmg, absorbed)
    } else {
        (raw, 0.0)
    }
}
