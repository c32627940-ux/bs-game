use serde::{Deserialize, Serialize};
use crate::types::{BlackMarketGearId, GangId, WeaponId};
use crate::weapons::{weapon_spec, WeaponSlotState};

#[derive(Debug, Clone, Serialize)]
pub struct BlackMarketGearSpec {
    pub id: BlackMarketGearId,
    pub name: &'static str,
    pub description: &'static str,
    pub price: u32,
}

pub fn gear_spec(id: BlackMarketGearId) -> BlackMarketGearSpec {
    match id {
        BlackMarketGearId::KevlarVest => BlackMarketGearSpec {
            id,
            name: "Level IIIA Kevlar Vest",
            description: "Restores +100 ballistic body armor.",
            price: 420,
        },
        BlackMarketGearId::AmmoCrate => BlackMarketGearSpec {
            id,
            name: "Street Ammo Crate",
            description: "Refills reserve mags across all owned firearms.",
            price: 260,
        },
        BlackMarketGearId::BinaryTriggerKit => BlackMarketGearSpec {
            id,
            name: "AR-P Binary Trigger Kit",
            description: "Fires on both trigger pull and trigger release.",
            price: 680,
        },
        BlackMarketGearId::ExtendedDrum => BlackMarketGearSpec {
            id,
            name: "Extended Drum Magazine",
            description: "Increases magazine capacity by 65% on equipped weapon.",
            price: 540,
        },
        BlackMarketGearId::Medkit => BlackMarketGearSpec {
            id,
            name: "Trauma Medkit",
            description: "Restores player health to 100 HP.",
            price: 180,
        },
        BlackMarketGearId::DoubleCupLean => BlackMarketGearSpec {
            id,
            name: "Double-Cup Lean Pint",
            description: "Calms recoil sway and restores +25 HP.",
            price: 120,
        },
        BlackMarketGearId::BackwoodPack => BlackMarketGearSpec {
            id,
            name: "Honey Berry Backwoods",
            description: "Boosts street rep & chill morale on the block.",
            price: 75,
        },
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerInventory {
    pub cash: u32,
    pub rep: u32,
    pub hp: f32,
    pub armor: f32,
    /// Player spawns UNARMED (empty Vec) and acquires guns via the Burner Phone Black Market app!
    pub weapons: Vec<WeaponSlotState>,
    pub equipped_index: Option<usize>,
    pub has_binary_kit: bool,
    pub lean_cups: u32,
    pub backwoods: u32,
}

impl Default for PlayerInventory {
    fn default() -> Self {
        Self {
            cash: 1200,
            rep: 0,
            hp: 100.0,
            armor: 25.0,
            weapons: Vec::new(),
            equipped_index: None,
            has_binary_kit: false,
            lean_cups: 1,
            backwoods: 2,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PurchaseOutcome {
    pub ok: bool,
    pub message: String,
    pub cash_remaining: u32,
}

impl PlayerInventory {
    pub fn equipped_weapon_mut(&mut self) -> Option<&mut WeaponSlotState> {
        let idx = self.equipped_index?;
        self.weapons.get_mut(idx)
    }

    pub fn buy_black_market_weapon(&mut self, id: WeaponId, hideout_discount: bool) -> PurchaseOutcome {
        let spec = weapon_spec(id);
        let cost = if hideout_discount {
            (spec.black_market_price as f32 * 0.75).round() as u32
        } else {
            spec.black_market_price
        };

        if let Some(existing) = self.weapons.iter_mut().find(|w| w.id == id) {
            let ammo_cost = 180;
            if self.cash < ammo_cost {
                return PurchaseOutcome {
                    ok: false,
                    message: format!("Need ${ammo_cost} for {} ammo refill.", spec.name),
                    cash_remaining: self.cash,
                };
            }
            self.cash -= ammo_cost;
            existing.reserve_ammo += spec.mag_size * 3;
            return PurchaseOutcome {
                ok: true,
                message: format!("Restocked {} ammo (-${ammo_cost}).", spec.name),
                cash_remaining: self.cash,
            };
        }

        if self.cash < cost {
            return PurchaseOutcome {
                ok: false,
                message: format!("Need ${cost} to cop {} off the Black Market.", spec.name),
                cash_remaining: self.cash,
            };
        }

        self.cash -= cost;
        self.weapons.push(WeaponSlotState::new(id));
        self.equipped_index = Some(self.weapons.len() - 1);
        PurchaseOutcome {
            ok: true,
            message: format!("Copped {} (-${cost}). Delivered straight to inventory.", spec.name),
            cash_remaining: self.cash,
        }
    }

    pub fn buy_black_market_gear(&mut self, id: BlackMarketGearId, hideout_discount: bool) -> PurchaseOutcome {
        let spec = gear_spec(id);
        let cost = if hideout_discount {
            (spec.price as f32 * 0.75).round() as u32
        } else {
            spec.price
        };
        if self.cash < cost {
            return PurchaseOutcome {
                ok: false,
                message: format!("Need ${cost} for {}.", spec.name),
                cash_remaining: self.cash,
            };
        }
        self.cash -= cost;
        match id {
            BlackMarketGearId::KevlarVest => self.armor = 100.0,
            BlackMarketGearId::AmmoCrate => {
                for w in &mut self.weapons {
                    w.reserve_ammo += weapon_spec(w.id).mag_size * 3;
                }
            }
            BlackMarketGearId::BinaryTriggerKit => self.has_binary_kit = true,
            BlackMarketGearId::ExtendedDrum => {
                if let Some(w) = self.equipped_weapon_mut() {
                    w.extended_drum = true;
                    w.ammo_in_mag = w.mag_capacity();
                }
            }
            BlackMarketGearId::Medkit => self.hp = 100.0,
            BlackMarketGearId::DoubleCupLean => {
                self.lean_cups += 1;
                self.hp = (self.hp + 25.0).min(100.0);
            }
            BlackMarketGearId::BackwoodPack => {
                self.backwoods += 3;
                self.rep += 15;
            }
        }
        PurchaseOutcome {
            ok: true,
            message: format!("Purchased {} (-${cost}).", spec.name),
            cash_remaining: self.cash,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SaveProfile {
    pub version: u32,
    pub gang: GangId,
    pub inventory: PlayerInventory,
    pub total_kills: u32,
    pub arrests: u32,
    pub cars_jacked: u32,
    pub territories_captured: u32,
}

impl Default for SaveProfile {
    fn default() -> Self {
        Self {
            version: 1,
            gang: GangId::Westend,
            inventory: PlayerInventory::default(),
            total_kills: 0,
            arrests: 0,
            cars_jacked: 0,
            territories_captured: 0,
        }
    }
}
