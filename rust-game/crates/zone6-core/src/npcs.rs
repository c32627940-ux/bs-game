use serde::{Deserialize, Serialize};
use crate::types::{ChillHabit, FactionId, GangId, HangoutSeatKind, WeaponId};
use crate::world::HangoutSeat;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum NpcRole {
    BlockGuard,
    Patrol,
    TurfChiller,
    Civilian,
    ApdOfficer,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum NpcAnimMode {
    Armed,
    Holstered,
    Chill,
    StudioMic,
    Panic,
    Reloading,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NpcEntity {
    pub id: String,
    pub name: String,
    pub faction: FactionId,
    pub role: NpcRole,
    pub weapon_id: WeaponId,
    pub x: f32,
    pub z: f32,
    pub yaw: f32,
    pub hp: f32,
    pub max_hp: f32,
    pub alive: bool,
    pub alert_timer: f32,
    pub panic_timer: f32,
    pub seat: Option<HangoutSeat>,
    pub is_seated: bool,
    pub chill_habit: ChillHabit,
    pub chill_phase: f32,
    pub weapon_drawn: bool,
    pub anim_mode: NpcAnimMode,
    pub emit_smoke_puff: bool,
}

impl NpcEntity {
    pub fn from_hangout_seat(seat: HangoutSeat, idx: usize) -> Self {
        let name = match seat.kind {
            HangoutSeatKind::StudioBooth => "Lil Grape (In Booth)".to_string(),
            HangoutSeatKind::StudioChair => "Metro (Producer)".to_string(),
            _ => format!("{} Homie #{}", seat.gang.display_name(), idx + 1),
        };
        let weapon_id = match idx % 3 {
            0 => WeaponId::GlockSwitch,
            1 => WeaponId::Draco,
            _ => WeaponId::Arp,
        };
        let is_seated = seat.kind != HangoutSeatKind::StudioBooth;
        let anim_mode = if seat.kind == HangoutSeatKind::StudioBooth {
            NpcAnimMode::StudioMic
        } else {
            NpcAnimMode::Chill
        };
        Self {
            id: format!("chiller_{}", seat.id),
            name,
            faction: FactionId::from(seat.gang),
            role: NpcRole::TurfChiller,
            weapon_id,
            x: seat.x,
            z: seat.z,
            yaw: seat.yaw,
            hp: 100.0,
            max_hp: 100.0,
            alive: true,
            alert_timer: 0.0,
            panic_timer: 0.0,
            chill_habit: seat.preferred_habit,
            chill_phase: (idx as f32 * 1.73) % 9.0,
            is_seated,
            seat: Some(seat),
            weapon_drawn: false,
            anim_mode,
            emit_smoke_puff: false,
        }
    }

    pub fn spawn_block_guard(id: &str, gang: GangId, x: f32, z: f32, idx: usize) -> Self {
        let habit = match idx % 3 {
            0 => ChillHabit::Both,
            1 => ChillHabit::Smoke,
            _ => ChillHabit::Lean,
        };
        Self {
            id: id.into(),
            name: format!("{} Guard #{}", gang.display_name(), idx + 1),
            faction: FactionId::from(gang),
            role: NpcRole::BlockGuard,
            weapon_id: if idx % 2 == 0 { WeaponId::Arp } else { WeaponId::GlockSwitch },
            x,
            z,
            yaw: 0.0,
            hp: 100.0,
            max_hp: 100.0,
            alive: true,
            alert_timer: 0.0,
            panic_timer: 0.0,
            seat: None,
            is_seated: false,
            chill_habit: habit,
            chill_phase: (idx as f32 * 1.3) % 9.0,
            weapon_drawn: false,
            anim_mode: NpcAnimMode::Chill,
            emit_smoke_puff: false,
        }
    }

    /// Alerts NPC (e.g. nearby gunshots or attack). Seated chillers immediately stand up and draw their weapon!
    pub fn alert_combat(&mut self, duration_s: f32) {
        if !self.alive {
            return;
        }
        if self.role == NpcRole::Civilian {
            self.panic_timer = self.panic_timer.max(duration_s);
            self.anim_mode = NpcAnimMode::Panic;
            self.weapon_drawn = false;
            return;
        }
        self.alert_timer = self.alert_timer.max(duration_s);
        if self.is_seated {
            self.is_seated = false;
            if let Some(seat) = &self.seat {
                self.x = seat.stand_x;
                self.z = seat.stand_z;
            }
        }
        self.weapon_drawn = true;
        self.anim_mode = NpcAnimMode::Armed;
    }

    pub fn tick(&mut self, dt: f32) {
        self.emit_smoke_puff = false;
        if !self.alive {
            return;
        }

        if self.alert_timer > 0.0 {
            self.alert_timer = (self.alert_timer - dt).max(0.0);
        }
        if self.panic_timer > 0.0 {
            self.panic_timer = (self.panic_timer - dt).max(0.0);
        }

        let in_combat = self.alert_timer > 0.0;
        if self.role == NpcRole::TurfChiller && !in_combat {
            if let Some(seat) = self.seat.clone() {
                self.x = seat.x;
                self.z = seat.z;
                self.yaw = seat.yaw;
                self.is_seated = seat.kind != HangoutSeatKind::StudioBooth;
                self.weapon_drawn = false;
                self.anim_mode = if seat.kind == HangoutSeatKind::StudioBooth {
                    NpcAnimMode::StudioMic
                } else {
                    NpcAnimMode::Chill
                };
                let prev = self.chill_phase;
                self.chill_phase = (self.chill_phase + dt) % 9.0;
                // Exhale smoke cloud immediately after the blunt puff window (2.95s)
                if matches!(self.chill_habit, ChillHabit::Smoke | ChillHabit::Both)
                    && prev < 2.95
                    && self.chill_phase >= 2.95
                {
                    self.emit_smoke_puff = true;
                }
            }
        } else if in_combat {
            self.weapon_drawn = true;
            self.anim_mode = NpcAnimMode::Armed;
        }
    }
}
