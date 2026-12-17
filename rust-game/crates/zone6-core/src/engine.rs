use serde::{Deserialize, Serialize};
use crate::economy::{PlayerInventory, PurchaseOutcome, SaveProfile};
use crate::npcs::NpcEntity;
use crate::police_prison::{CrimeKind, PoliceSystem, PrisonState};
use crate::types::{BlackMarketGearId, GamePhase, GangId, Vec3, VehicleStyle, WeaponId};
use crate::vehicles::{DriveInput, VehicleEntity};
use crate::weapons::BallisticShot;
use crate::world::AtlantaWorld;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Zone6Engine {
    pub phase: GamePhase,
    pub player_gang: GangId,
    pub player_pos: Vec3,
    pub player_yaw: f32,
    pub inventory: PlayerInventory,
    pub police: PoliceSystem,
    pub prison: PrisonState,
    pub world: AtlantaWorld,
    pub vehicles: Vec<VehicleEntity>,
    pub npcs: Vec<NpcEntity>,
    pub active_vehicle_id: Option<String>,
    pub total_kills: u32,
    pub arrests: u32,
    pub cars_jacked: u32,
    pub territories_captured: u32,
    pub passive_income_timer: f32,
    pub tick_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "cmd", rename_all = "snake_case")]
pub enum EngineCommand {
    GetSnapshot,
    SelectGang { gang: GangId },
    Tick {
        dt: f32,
        player_x: f32,
        player_y: f32,
        player_z: f32,
        player_yaw: f32,
        police_los: bool,
    },
    BuyWeapon { weapon_id: WeaponId, at_hideout: bool },
    BuyGear { gear_id: BlackMarketGearId, at_hideout: bool },
    TriggerPull { aiming: bool, moving: bool },
    TriggerRelease { aiming: bool, moving: bool },
    Reload,
    RecordCrime { crime: CrimeKind, x: f32, z: f32 },
    ArrestPlayer,
    PayBail,
    Carjack { vehicle_id: String },
    StepVehicle { vehicle_id: String, dt: f32, input: DriveInput },
    SyncPlayerState {
        gang: GangId,
        cash: u32,
        rep: u32,
        hp: f32,
        armor: f32,
        kills: u32,
    },
    ExportSave,
    ImportSave { profile: SaveProfile },
}

#[derive(Debug, Clone, Serialize)]
pub struct EngineSnapshot {
    pub engine_runtime: &'static str,
    pub phase: GamePhase,
    pub player_gang: GangId,
    pub district: String,
    pub cash: u32,
    pub rep: u32,
    pub hp: f32,
    pub armor: f32,
    pub owned_weapons: Vec<WeaponId>,
    pub wanted_stars: u8,
    pub police_status: crate::types::PoliceStatus,
    pub in_prison: bool,
    pub prison_seconds: f32,
    pub bail_cost: u32,
    pub hangout_npc_count: usize,
    pub vehicle_count: usize,
    pub territories_owned: usize,
    pub tick_count: u64,
}

#[derive(Debug, Clone, Serialize)]
pub struct EngineResponse {
    pub ok: bool,
    pub message: Option<String>,
    pub shot: Option<BallisticShot>,
    pub purchase: Option<PurchaseOutcome>,
    pub snapshot: Option<EngineSnapshot>,
    pub save_profile: Option<SaveProfile>,
}

impl Zone6Engine {
    pub fn new(gang: GangId) -> Self {
        let world = AtlantaWorld::build_zone6();

        let mut npcs: Vec<NpcEntity> = world
            .hangout_seats
            .iter()
            .enumerate()
            .map(|(idx, seat)| NpcEntity::from_hangout_seat(seat.clone(), idx))
            .collect();

        for (gi, g) in GangId::ALL.iter().enumerate() {
            let hideout = &world.hideouts[gi];
            for k in 0..3 {
                let offset = (k as f32 - 1.0) * 5.0;
                npcs.push(NpcEntity::spawn_block_guard(
                    &format!("guard_{gi}_{k}"),
                    *g,
                    hideout.center.x + offset,
                    hideout.center.z + 14.0,
                    k,
                ));
            }
        }

        let vehicles = vec![
            VehicleEntity::spawn("veh_hellcat_grape", VehicleStyle::Charger, 68.0, 32.0, 0.0, false),
            VehicleEntity::spawn("veh_trackhawk_piru", VehicleStyle::Trackhawk, -68.0, -32.0, 3.14, false),
            VehicleEntity::spawn("veh_impala_midtown", VehicleStyle::Impala, -12.0, -78.0, 1.57, true),
            VehicleEntity::spawn("veh_pickup_south", VehicleStyle::Pickup, 14.0, 82.0, -1.57, true),
            VehicleEntity::spawn("veh_apd_1", VehicleStyle::ApdCruiser, -8.0, -24.0, 0.0, true),
        ];

        Self {
            phase: GamePhase::GangSelect,
            player_gang: gang,
            player_pos: Vec3::new(0.0, 0.0, 0.0),
            player_yaw: 0.0,
            inventory: PlayerInventory::default(),
            police: PoliceSystem::default(),
            prison: PrisonState::default(),
            world,
            vehicles,
            npcs,
            active_vehicle_id: None,
            total_kills: 0,
            arrests: 0,
            cars_jacked: 0,
            territories_captured: 0,
            passive_income_timer: 15.0,
            tick_count: 0,
        }
    }

    pub fn snapshot(&self) -> EngineSnapshot {
        let territories_owned = self
            .world
            .territories
            .iter()
            .filter(|t| t.owner == Some(self.player_gang))
            .count();
        EngineSnapshot {
            engine_runtime: "Zone6-Rust-Core/1.0",
            phase: self.phase,
            player_gang: self.player_gang,
            district: self.world.district_at(self.player_pos.x, self.player_pos.z).to_string(),
            cash: self.inventory.cash,
            rep: self.inventory.rep,
            hp: self.inventory.hp,
            armor: self.inventory.armor,
            owned_weapons: self.inventory.weapons.iter().map(|w| w.id).collect(),
            wanted_stars: self.police.wanted_stars,
            police_status: self.police.status,
            in_prison: self.prison.active,
            prison_seconds: self.prison.sentence_remaining,
            bail_cost: if self.prison.active {
                self.prison.bail_amount
            } else {
                self.police.bail_cost()
            },
            hangout_npc_count: self.npcs.len(),
            vehicle_count: self.vehicles.len(),
            territories_owned,
            tick_count: self.tick_count,
        }
    }

    pub fn export_save(&self) -> SaveProfile {
        SaveProfile {
            version: 1,
            gang: self.player_gang,
            inventory: self.inventory.clone(),
            total_kills: self.total_kills,
            arrests: self.arrests,
            cars_jacked: self.cars_jacked,
            territories_captured: self.territories_captured,
        }
    }

    pub fn import_save(&mut self, profile: SaveProfile) {
        self.player_gang = profile.gang;
        self.inventory = profile.inventory;
        self.total_kills = profile.total_kills;
        self.arrests = profile.arrests;
        self.cars_jacked = profile.cars_jacked;
        self.territories_captured = profile.territories_captured;
    }

    pub fn tick(&mut self, dt: f32, police_los: bool) {
        let clamped_dt = dt.clamp(0.0, 0.1);
        self.tick_count += 1;

        for w in &mut self.inventory.weapons {
            w.tick(clamped_dt);
        }

        if self.prison.active {
            if self.prison.tick(clamped_dt) {
                self.phase = GamePhase::Playing;
            }
            return;
        }

        self.police.tick(clamped_dt, police_los, self.player_pos);

        let bonus = self
            .world
            .tick_territories(clamped_dt, self.player_pos.x, self.player_pos.z, self.player_gang);
        if bonus > 0 {
            self.inventory.cash += bonus;
            self.territories_captured += 1;
        }

        self.passive_income_timer -= clamped_dt;
        if self.passive_income_timer <= 0.0 {
            self.passive_income_timer = 15.0;
            self.inventory.cash += self.world.passive_income_for(self.player_gang);
        }

        for npc in &mut self.npcs {
            npc.tick(clamped_dt);
        }
    }

    pub fn alert_nearby_npcs(&mut self, origin_x: f32, origin_z: f32, radius: f32) {
        let r_sq = radius * radius;
        for npc in &mut self.npcs {
            let dx = npc.x - origin_x;
            let dz = npc.z - origin_z;
            if dx * dx + dz * dz <= r_sq {
                npc.alert_combat(16.0);
            }
        }
    }

    pub fn dispatch(&mut self, cmd: EngineCommand) -> EngineResponse {
        match cmd {
            EngineCommand::GetSnapshot => EngineResponse {
                ok: true,
                message: None,
                shot: None,
                purchase: None,
                snapshot: Some(self.snapshot()),
                save_profile: None,
            },
            EngineCommand::SelectGang { gang } => {
                self.player_gang = gang;
                self.phase = GamePhase::Playing;
                EngineResponse {
                    ok: true,
                    message: Some(format!("Joined {} in Zone 6.", gang.display_name())),
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::Tick {
                dt,
                player_x,
                player_y,
                player_z,
                player_yaw,
                police_los,
            } => {
                self.player_pos = Vec3::new(player_x, player_y, player_z);
                self.player_yaw = player_yaw;
                self.tick(dt, police_los);
                EngineResponse {
                    ok: true,
                    message: None,
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::BuyWeapon { weapon_id, at_hideout } => {
                let res = self.inventory.buy_black_market_weapon(weapon_id, at_hideout);
                EngineResponse {
                    ok: res.ok,
                    message: Some(res.message.clone()),
                    shot: None,
                    purchase: Some(res),
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::BuyGear { gear_id, at_hideout } => {
                let res = self.inventory.buy_black_market_gear(gear_id, at_hideout);
                EngineResponse {
                    ok: res.ok,
                    message: Some(res.message.clone()),
                    shot: None,
                    purchase: Some(res),
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::TriggerPull { aiming, moving } => {
                let shot = self
                    .inventory
                    .equipped_weapon_mut()
                    .and_then(|w| w.on_trigger_pull(aiming, moving));
                if shot.is_some() {
                    let pos = self.player_pos;
                    self.police.record_crime(CrimeKind::DischargingFirearm, pos);
                    self.alert_nearby_npcs(pos.x, pos.z, 34.0);
                }
                EngineResponse {
                    ok: shot.is_some(),
                    message: None,
                    shot,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::TriggerRelease { aiming, moving } => {
                let shot = self
                    .inventory
                    .equipped_weapon_mut()
                    .and_then(|w| w.on_trigger_release(aiming, moving));
                if shot.is_some() {
                    let pos = self.player_pos;
                    self.alert_nearby_npcs(pos.x, pos.z, 34.0);
                }
                EngineResponse {
                    ok: shot.is_some(),
                    message: None,
                    shot,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::Reload => {
                let started = self
                    .inventory
                    .equipped_weapon_mut()
                    .map(|w| w.start_reload())
                    .unwrap_or(false);
                EngineResponse {
                    ok: started,
                    message: None,
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::RecordCrime { crime, x, z } => {
                self.police.record_crime(crime, Vec3::new(x, 0.0, z));
                EngineResponse {
                    ok: true,
                    message: None,
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::ArrestPlayer => {
                self.arrests += 1;
                self.prison.book_inmate(&mut self.police, self.arrests);
                self.phase = GamePhase::Prison;
                EngineResponse {
                    ok: true,
                    message: Some(format!("Booked into Fulton County Jail as {}", self.prison.inmate_number)),
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::PayBail => {
                if !self.prison.active {
                    return EngineResponse {
                        ok: false,
                        message: Some("Not currently booked in jail.".into()),
                        shot: None,
                        purchase: None,
                        snapshot: Some(self.snapshot()),
                        save_profile: None,
                    };
                }
                if self.inventory.cash < self.prison.bail_amount {
                    return EngineResponse {
                        ok: false,
                        message: Some(format!("Need ${} to post bail.", self.prison.bail_amount)),
                        shot: None,
                        purchase: None,
                        snapshot: Some(self.snapshot()),
                        save_profile: None,
                    };
                }
                let paid = self.prison.bail_amount;
                self.inventory.cash -= paid;
                self.prison.release();
                self.phase = GamePhase::Playing;
                EngineResponse {
                    ok: true,
                    message: Some(format!("Posted ${paid} bail — released back to Zone 6.")),
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::Carjack { vehicle_id } => {
                if let Some(veh) = self.vehicles.iter_mut().find(|v| v.id == vehicle_id) {
                    let vx = veh.x;
                    let vz = veh.z;
                    let had_driver = veh.carjack();
                    self.active_vehicle_id = Some(vehicle_id);
                    if had_driver {
                        self.cars_jacked += 1;
                        self.police.record_crime(CrimeKind::Carjacking, Vec3::new(vx, 0.0, vz));
                    }
                    EngineResponse {
                        ok: true,
                        message: Some(if had_driver {
                            "Carjacked ride — APD notified!".into()
                        } else {
                            "Entered parked whip.".into()
                        }),
                        shot: None,
                        purchase: None,
                        snapshot: Some(self.snapshot()),
                        save_profile: None,
                    }
                } else {
                    EngineResponse {
                        ok: false,
                        message: Some("Vehicle not found.".into()),
                        shot: None,
                        purchase: None,
                        snapshot: None,
                        save_profile: None,
                    }
                }
            }
            EngineCommand::StepVehicle { vehicle_id, dt, input } => {
                let (min_x, max_x, min_z, max_z) = (
                    self.world.min_x,
                    self.world.max_x,
                    self.world.min_z,
                    self.world.max_z,
                );
                if let Some(veh) = self.vehicles.iter_mut().find(|v| v.id == vehicle_id) {
                    veh.step_physics(dt.clamp(0.0, 0.1), input, min_x, max_x, min_z, max_z);
                    self.player_pos.x = veh.x;
                    self.player_pos.z = veh.z;
                }
                EngineResponse {
                    ok: true,
                    message: None,
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::SyncPlayerState {
                gang,
                cash,
                rep,
                hp,
                armor,
                kills,
            } => {
                self.player_gang = gang;
                self.inventory.cash = cash;
                self.inventory.rep = rep;
                self.inventory.hp = hp;
                self.inventory.armor = armor;
                self.total_kills = kills;
                EngineResponse {
                    ok: true,
                    message: None,
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
            EngineCommand::ExportSave => EngineResponse {
                ok: true,
                message: Some("Exported Rust SaveProfile.".into()),
                shot: None,
                purchase: None,
                snapshot: Some(self.snapshot()),
                save_profile: Some(self.export_save()),
            },
            EngineCommand::ImportSave { profile } => {
                self.import_save(profile);
                EngineResponse {
                    ok: true,
                    message: Some("Loaded Rust SaveProfile.".into()),
                    shot: None,
                    purchase: None,
                    snapshot: Some(self.snapshot()),
                    save_profile: None,
                }
            }
        }
    }
}
