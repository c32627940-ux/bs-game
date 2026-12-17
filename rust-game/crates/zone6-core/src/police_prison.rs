use serde::{Deserialize, Serialize};
use crate::types::{PoliceStatus, PrisonRegime, Vec3};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CrimeKind {
    DischargingFirearm,
    Carjacking,
    AssaultCivilian,
    AssaultOfficer,
    Homicide,
    EvadingArrest,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PoliceSystem {
    pub heat: f32,
    pub wanted_stars: u8,
    pub status: PoliceStatus,
    pub sight_timer: f32,
    pub evade_cooldown: f32,
    pub last_known_pos: Vec3,
    pub charges_shots: u32,
    pub charges_carjacks: u32,
    pub charges_cop_assaults: u32,
    pub charges_homicides: u32,
}

impl Default for PoliceSystem {
    fn default() -> Self {
        Self {
            heat: 0.0,
            wanted_stars: 0,
            status: PoliceStatus::Clear,
            sight_timer: 0.0,
            evade_cooldown: 0.0,
            last_known_pos: Vec3::default(),
            charges_shots: 0,
            charges_carjacks: 0,
            charges_cop_assaults: 0,
            charges_homicides: 0,
        }
    }
}

impl PoliceSystem {
    pub fn record_crime(&mut self, crime: CrimeKind, location: Vec3) {
        let delta = match crime {
            CrimeKind::DischargingFirearm => {
                self.charges_shots += 1;
                14.0
            }
            CrimeKind::Carjacking => {
                self.charges_carjacks += 1;
                32.0
            }
            CrimeKind::AssaultCivilian => 26.0,
            CrimeKind::AssaultOfficer => {
                self.charges_cop_assaults += 1;
                55.0
            }
            CrimeKind::Homicide => {
                self.charges_homicides += 1;
                48.0
            }
            CrimeKind::EvadingArrest => 22.0,
        };
        self.heat = (self.heat + delta).min(250.0);
        self.last_known_pos = location;
        self.sight_timer = self.sight_timer.max(5.5);
        self.recompute_stars();
        if self.wanted_stars >= 1 {
            self.status = PoliceStatus::Pursuit;
            self.evade_cooldown = 16.0 + self.wanted_stars as f32 * 5.0;
        }
    }

    pub fn recompute_stars(&mut self) {
        self.wanted_stars = if self.heat >= 190.0 {
            5
        } else if self.heat >= 135.0 {
            4
        } else if self.heat >= 85.0 {
            3
        } else if self.heat >= 42.0 {
            2
        } else if self.heat >= 15.0 {
            1
        } else {
            0
        };
    }

    /// Returns whether APD officers are authorized to use lethal force (realistic escalation).
    pub fn lethal_force_authorized(&self, player_armed: bool, player_surrendering: bool) -> bool {
        if player_surrendering {
            return false;
        }
        match self.wanted_stars {
            0 => false,
            1 => self.charges_cop_assaults > 0,
            2 => player_armed || self.charges_cop_assaults > 0,
            _ => true,
        }
    }

    pub fn tick(&mut self, dt: f32, has_police_los: bool, player_pos: Vec3) {
        if self.wanted_stars == 0 {
            self.status = PoliceStatus::Clear;
            self.heat = (self.heat - dt * 1.5).max(0.0);
            return;
        }

        if has_police_los {
            self.last_known_pos = player_pos;
            self.sight_timer = 4.5;
            self.status = PoliceStatus::Pursuit;
            self.evade_cooldown = 14.0 + self.wanted_stars as f32 * 4.5;
        } else {
            self.sight_timer = (self.sight_timer - dt).max(0.0);
            if self.sight_timer <= 0.0 {
                self.status = PoliceStatus::Searching;
                self.evade_cooldown = (self.evade_cooldown - dt).max(0.0);
                if self.evade_cooldown <= 0.0 {
                    self.clear_warrant();
                    self.status = PoliceStatus::Evaded;
                }
            }
        }
    }

    pub fn bail_cost(&self) -> u32 {
        let base = 350 + self.wanted_stars as u32 * 280;
        base + self.charges_cop_assaults * 450 + self.charges_homicides * 300 + self.charges_carjacks * 150
    }

    pub fn sentence_seconds(&self) -> f32 {
        (35.0
            + self.wanted_stars as f32 * 22.0
            + self.charges_cop_assaults as f32 * 18.0
            + self.charges_homicides as f32 * 15.0)
            .min(180.0)
    }

    pub fn clear_warrant(&mut self) {
        self.heat = 0.0;
        self.wanted_stars = 0;
        self.sight_timer = 0.0;
        self.evade_cooldown = 0.0;
        self.charges_shots = 0;
        self.charges_carjacks = 0;
        self.charges_cop_assaults = 0;
        self.charges_homicides = 0;
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PrisonState {
    pub active: bool,
    pub inmate_number: String,
    pub sentence_remaining: f32,
    pub bail_amount: u32,
    pub regime: PrisonRegime,
    pub regime_timer: f32,
    pub has_shank: bool,
    pub infractions: u32,
}

impl Default for PrisonState {
    fn default() -> Self {
        Self {
            active: false,
            inmate_number: "FULTON-0404".into(),
            sentence_remaining: 0.0,
            bail_amount: 0,
            regime: PrisonRegime::Cellblock,
            regime_timer: 25.0,
            has_shank: false,
            infractions: 0,
        }
    }
}

impl PrisonState {
    pub fn book_inmate(&mut self, police: &mut PoliceSystem, inmate_seed: u32) {
        self.active = true;
        self.inmate_number = format!("FULTON-{:04}", 1000 + (inmate_seed * 73) % 8999);
        self.sentence_remaining = police.sentence_seconds();
        self.bail_amount = police.bail_cost();
        self.regime = PrisonRegime::Cellblock;
        self.regime_timer = 22.0;
        self.has_shank = false;
        self.infractions = 0;
        police.clear_warrant();
        police.status = PoliceStatus::Arrested;
    }

    /// Ticks Fulton County Jail sentence & schedule. Returns `true` when inmate is paroled/released!
    pub fn tick(&mut self, dt: f32) -> bool {
        if !self.active {
            return false;
        }
        self.sentence_remaining = (self.sentence_remaining - dt).max(0.0);
        self.regime_timer -= dt;
        if self.regime_timer <= 0.0 {
            self.regime = match self.regime {
                PrisonRegime::Cellblock => PrisonRegime::YardTime,
                PrisonRegime::YardTime => PrisonRegime::ChowHall,
                PrisonRegime::ChowHall => PrisonRegime::Cellblock,
                PrisonRegime::Lockdown => PrisonRegime::Cellblock,
            };
            self.regime_timer = 25.0;
        }
        if self.sentence_remaining <= 0.0 {
            self.release();
            return true;
        }
        false
    }

    pub fn add_infraction(&mut self) {
        self.infractions += 1;
        self.sentence_remaining += 20.0;
        self.regime = PrisonRegime::Lockdown;
        self.regime_timer = 18.0;
    }

    pub fn release(&mut self) {
        self.active = false;
        self.sentence_remaining = 0.0;
        self.has_shank = false;
    }
}
