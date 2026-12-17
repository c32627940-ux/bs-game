use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GangId {
    Eastside,
    Westend,
    Edgewood,
    Oldnatl,
}

impl GangId {
    pub const ALL: [GangId; 4] = [
        GangId::Eastside,
        GangId::Westend,
        GangId::Edgewood,
        GangId::Oldnatl,
    ];

    pub fn display_name(self) -> &'static str {
        match self {
            GangId::Eastside => "4th Street Pirus",
            GangId::Westend => "Grape Street Crips",
            GangId::Edgewood => "ATL Slime",
            GangId::Oldnatl => "Hoover 30s",
        }
    }

    pub fn district_name(self) -> &'static str {
        match self {
            GangId::Eastside => "Bouldercrest Projects (Zone 6 East)",
            GangId::Westend => "Bankhead & Grape St. (Westend)",
            GangId::Edgewood => "Edgewood Industrial Loft (Midtown)",
            GangId::Oldnatl => "Old National Strip (Southside)",
        }
    }

    pub fn accent_hex(self) -> &'static str {
        match self {
            GangId::Eastside => "#dc2626",
            GangId::Westend => "#9333ea",
            GangId::Edgewood => "#65a30d",
            GangId::Oldnatl => "#ea580c",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FactionId {
    Eastside,
    Westend,
    Edgewood,
    Oldnatl,
    Apd,
    Civilian,
}

impl From<GangId> for FactionId {
    fn from(g: GangId) -> Self {
        match g {
            GangId::Eastside => FactionId::Eastside,
            GangId::Westend => FactionId::Westend,
            GangId::Edgewood => FactionId::Edgewood,
            GangId::Oldnatl => FactionId::Oldnatl,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum WeaponId {
    GlockSwitch,
    Draco,
    Arp,
    PumpShotgun,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FireMode {
    Semi,
    FullAuto,
    BinaryTrigger,
    Pump,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BlackMarketGearId {
    KevlarVest,
    AmmoCrate,
    BinaryTriggerKit,
    ExtendedDrum,
    Medkit,
    DoubleCupLean,
    BackwoodPack,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VehicleStyle {
    Charger,
    Trackhawk,
    Impala,
    Pickup,
    ApdCruiser,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum HangoutSeatKind {
    Couch,
    Barstool,
    StudioChair,
    StudioBooth,
    PorchBench,
    Cot,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ChillHabit {
    None,
    Smoke,
    Lean,
    Both,
    Mic,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PoliceStatus {
    Clear,
    Dispatching,
    Pursuit,
    Searching,
    Evaded,
    Arrested,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PrisonRegime {
    Cellblock,
    YardTime,
    ChowHall,
    Lockdown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GamePhase {
    GangSelect,
    Playing,
    Prison,
    Wasted,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
pub struct Vec3 {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}

impl Vec3 {
    pub const fn new(x: f32, y: f32, z: f32) -> Self {
        Self { x, y, z }
    }

    pub fn dist_xz(self, other: Vec3) -> f32 {
        let dx = self.x - other.x;
        let dz = self.z - other.z;
        (dx * dx + dz * dz).sqrt()
    }

    pub fn dist_sq_xz(self, other: Vec3) -> f32 {
        let dx = self.x - other.x;
        let dz = self.z - other.z;
        dx * dx + dz * dz
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Aabb {
    pub min_x: f32,
    pub max_x: f32,
    pub min_y: f32,
    pub max_y: f32,
    pub min_z: f32,
    pub max_z: f32,
}

impl Aabb {
    pub const fn from_center(cx: f32, cy: f32, cz: f32, w: f32, h: f32, d: f32) -> Self {
        Self {
            min_x: cx - w * 0.5,
            max_x: cx + w * 0.5,
            min_y: cy - h * 0.5,
            max_y: cy + h * 0.5,
            min_z: cz - d * 0.5,
            max_z: cz + d * 0.5,
        }
    }

    pub fn intersects_cylinder(&self, x: f32, z: f32, radius: f32, height: f32) -> bool {
        if self.min_y > height || self.max_y < 0.05 {
            return false;
        }
        let closest_x = x.clamp(self.min_x, self.max_x);
        let closest_z = z.clamp(self.min_z, self.max_z);
        let dx = x - closest_x;
        let dz = z - closest_z;
        dx * dx + dz * dz < radius * radius
    }
}
