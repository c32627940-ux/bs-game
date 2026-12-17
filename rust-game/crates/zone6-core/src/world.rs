use serde::{Deserialize, Serialize};
use crate::types::{Aabb, ChillHabit, GangId, HangoutSeatKind, Vec3};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HideoutInfo {
    pub id: String,
    pub gang: GangId,
    pub name: String,
    pub center: Vec3,
    pub width: f32,
    pub depth: f32,
    pub has_recording_studio: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HangoutSeat {
    pub id: String,
    pub gang: GangId,
    pub x: f32,
    pub z: f32,
    pub seat_y: f32,
    pub yaw: f32,
    pub stand_x: f32,
    pub stand_z: f32,
    pub kind: HangoutSeatKind,
    pub preferred_habit: ChillHabit,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerritoryZone {
    pub id: String,
    pub name: String,
    pub center_x: f32,
    pub center_z: f32,
    pub radius: f32,
    pub owner: Option<GangId>,
    pub capture_progress: f32,
    pub capturing_gang: Option<GangId>,
    pub contested: bool,
    pub income_per_tick: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AtlantaWorld {
    pub min_x: f32,
    pub max_x: f32,
    pub min_z: f32,
    pub max_z: f32,
    pub hideouts: Vec<HideoutInfo>,
    pub hangout_seats: Vec<HangoutSeat>,
    pub territories: Vec<TerritoryZone>,
    pub colliders: Vec<Aabb>,
}

impl AtlantaWorld {
    pub fn build_zone6() -> Self {
        let hideouts = vec![
            HideoutInfo {
                id: "hideout_eastside".into(),
                gang: GangId::Eastside,
                name: "4th Street Pirus HQ".into(),
                center: Vec3::new(-95.5, 0.0, -44.2),
                width: 19.0,
                depth: 17.0,
                has_recording_studio: false,
            },
            HideoutInfo {
                id: "hideout_westend".into(),
                gang: GangId::Westend,
                name: "Grape Street Crips HQ & Pro Studio".into(),
                center: Vec3::new(94.5, 0.0, 44.2),
                width: 25.0,
                depth: 19.0,
                has_recording_studio: true,
            },
            HideoutInfo {
                id: "hideout_edgewood".into(),
                gang: GangId::Edgewood,
                name: "ATL Slime Industrial Loft".into(),
                center: Vec3::new(-44.0, 0.0, -124.0),
                width: 24.0,
                depth: 23.0,
                has_recording_studio: false,
            },
            HideoutInfo {
                id: "hideout_oldnatl".into(),
                gang: GangId::Oldnatl,
                name: "Hoover 30s Trap Bunker".into(),
                center: Vec3::new(44.0, 0.0, 124.0),
                width: 22.0,
                depth: 20.0,
                has_recording_studio: false,
            },
        ];

        // Mirror all 17 interior lounge, studio booth, producer chair, barstool, cot & porch bench seats
        let hangout_seats = vec![
            // 4th St. Pirus HQ (couch + porch)
            seat("piru_couch_1", GangId::Eastside, -99.1, -37.5, 0.56, -1.57, -98.1, -37.5, HangoutSeatKind::Couch, ChillHabit::Both),
            seat("piru_couch_2", GangId::Eastside, -100.7, -37.5, 0.56, -1.57, -99.7, -37.5, HangoutSeatKind::Couch, ChillHabit::Smoke),
            seat("piru_porch", GangId::Eastside, -84.9, -41.0, 0.49, -1.57, -84.0, -41.0, HangoutSeatKind::PorchBench, ChillHabit::Both),
            // Grape Street Crips HQ (VIP barstools + porch + Pro Studio vocal booth, producer chair & studio velvet couch!)
            seat("grape_bar_1", GangId::Westend, 87.1, 37.1, 0.74, 1.57, 88.0, 37.1, HangoutSeatKind::Barstool, ChillHabit::Lean),
            seat("grape_bar_2", GangId::Westend, 87.1, 39.1, 0.74, 1.57, 88.0, 39.1, HangoutSeatKind::Barstool, ChillHabit::Both),
            seat("grape_porch", GangId::Westend, 80.9, 48.0, 0.49, 1.57, 80.0, 48.0, HangoutSeatKind::PorchBench, ChillHabit::Smoke),
            seat("grape_studio_booth", GangId::Westend, 92.1, 36.2, 0.08, 0.0, 92.1, 36.2, HangoutSeatKind::StudioBooth, ChillHabit::Mic),
            seat("grape_studio_chair", GangId::Westend, 92.1, 40.6, 0.54, std::f32::consts::PI, 92.1, 41.4, HangoutSeatKind::StudioChair, ChillHabit::Both),
            seat("grape_studio_couch_1", GangId::Westend, 96.9, 36.0, 0.54, 0.0, 96.9, 36.9, HangoutSeatKind::Couch, ChillHabit::Both),
            seat("grape_studio_couch_2", GangId::Westend, 95.5, 36.0, 0.54, 0.0, 95.5, 36.9, HangoutSeatKind::Couch, ChillHabit::Lean),
            // ATL Slime Loft (lounge sofa + porch)
            seat("slime_couch_1", GangId::Edgewood, -33.3, -119.8, 0.56, 1.57, -34.2, -119.8, HangoutSeatKind::Couch, ChillHabit::Both),
            seat("slime_couch_2", GangId::Edgewood, -33.3, -117.9, 0.56, 1.57, -34.2, -117.9, HangoutSeatKind::Couch, ChillHabit::Smoke),
            seat("slime_porch", GangId::Edgewood, -39.9, -111.4, 0.49, std::f32::consts::PI, -39.9, -110.5, HangoutSeatKind::PorchBench, ChillHabit::Lean),
            // Hoover 30s Bunker (lounge couch + barracks cot + porch)
            seat("hoover_couch_1", GangId::Oldnatl, 40.9, 119.2, 0.54, 1.57, 40.0, 119.2, HangoutSeatKind::Couch, ChillHabit::Both),
            seat("hoover_couch_2", GangId::Oldnatl, 40.9, 117.9, 0.54, 1.57, 40.0, 117.9, HangoutSeatKind::Couch, ChillHabit::Smoke),
            seat("hoover_cot", GangId::Oldnatl, 52.9, 127.2, 0.52, 1.57, 52.0, 127.2, HangoutSeatKind::Cot, ChillHabit::Lean),
            seat("hoover_porch", GangId::Oldnatl, 47.6, 112.9, 0.49, 0.0, 47.6, 112.0, HangoutSeatKind::PorchBench, ChillHabit::Both),
        ];

        let territories = vec![
            TerritoryZone {
                id: "bouldercrest".into(),
                name: "Bouldercrest Blocks".into(),
                center_x: -78.0,
                center_z: -24.0,
                radius: 36.0,
                owner: Some(GangId::Eastside),
                capture_progress: 100.0,
                capturing_gang: None,
                contested: false,
                income_per_tick: 85,
            },
            TerritoryZone {
                id: "bankhead".into(),
                name: "Grape St. & Bankhead".into(),
                center_x: 78.0,
                center_z: 24.0,
                radius: 36.0,
                owner: Some(GangId::Westend),
                capture_progress: 100.0,
                capturing_gang: None,
                contested: false,
                income_per_tick: 95,
            },
            TerritoryZone {
                id: "edgewood".into(),
                name: "Edgewood Midtown Plaza".into(),
                center_x: -28.0,
                center_z: -102.0,
                radius: 34.0,
                owner: Some(GangId::Edgewood),
                capture_progress: 100.0,
                capturing_gang: None,
                contested: false,
                income_per_tick: 80,
            },
            TerritoryZone {
                id: "oldnatl".into(),
                name: "Old National Strip".into(),
                center_x: 28.0,
                center_z: 102.0,
                radius: 34.0,
                owner: Some(GangId::Oldnatl),
                capture_progress: 100.0,
                capturing_gang: None,
                contested: false,
                income_per_tick: 80,
            },
            TerritoryZone {
                id: "peachtree".into(),
                name: "Peachtree Crossroad".into(),
                center_x: 0.0,
                center_z: 0.0,
                radius: 26.0,
                owner: None,
                capture_progress: 0.0,
                capturing_gang: None,
                contested: false,
                income_per_tick: 115,
            },
        ];

        Self {
            min_x: -214.0,
            max_x: 214.0,
            min_z: -174.0,
            max_z: 174.0,
            hideouts,
            hangout_seats,
            territories,
            colliders: Vec::new(),
        }
    }

    pub fn district_at(&self, x: f32, z: f32) -> &'static str {
        if x < -26.0 && z < 45.0 && z > -95.0 {
            "Bouldercrest Projects"
        } else if x > 26.0 && z > -45.0 && z < 95.0 {
            "Bankhead & Grape St."
        } else if z <= -95.0 {
            "Edgewood Midtown"
        } else if z >= 95.0 {
            "Old National Strip"
        } else {
            "Peachtree Crossroad"
        }
    }

    pub fn resolve_horizontal_collision(&self, mut x: f32, mut z: f32, radius: f32, height: f32) -> (f32, f32) {
        x = x.clamp(self.min_x + radius, self.max_x - radius);
        z = z.clamp(self.min_z + radius, self.max_z - radius);
        for box_c in &self.colliders {
            if !box_c.intersects_cylinder(x, z, radius, height) {
                continue;
            }
            let cx = x.clamp(box_c.min_x, box_c.max_x);
            let cz = z.clamp(box_c.min_z, box_c.max_z);
            let dx = x - cx;
            let dz = z - cz;
            let dist = (dx * dx + dz * dz).sqrt();
            if dist > 0.0001 {
                let push = radius - dist;
                x += (dx / dist) * push;
                z += (dz / dist) * push;
            } else {
                x += radius;
            }
        }
        (x, z)
    }

    /// Updates territory capture state when the player stands inside a zone.
    pub fn tick_territories(&mut self, dt: f32, player_x: f32, player_z: f32, player_gang: GangId) -> u32 {
        let mut bonus_payout = 0;
        for zone in &mut self.territories {
            let dx = player_x - zone.center_x;
            let dz = player_z - zone.center_z;
            let inside = dx * dx + dz * dz <= zone.radius * zone.radius;
            if inside && zone.owner != Some(player_gang) {
                zone.capturing_gang = Some(player_gang);
                zone.contested = true;
                zone.capture_progress = (zone.capture_progress + dt * 11.5).min(100.0);
                if zone.capture_progress >= 100.0 {
                    zone.owner = Some(player_gang);
                    zone.capturing_gang = None;
                    zone.contested = false;
                    bonus_payout += 450;
                }
            } else if zone.contested && !inside {
                zone.contested = false;
                zone.capturing_gang = None;
            }
        }
        bonus_payout
    }

    pub fn passive_income_for(&self, gang: GangId) -> u32 {
        self.territories
            .iter()
            .filter(|t| t.owner == Some(gang))
            .map(|t| t.income_per_tick)
            .sum()
    }
}

#[allow(clippy::too_many_arguments)]
fn seat(
    id: &str,
    gang: GangId,
    x: f32,
    z: f32,
    seat_y: f32,
    yaw: f32,
    stand_x: f32,
    stand_z: f32,
    kind: HangoutSeatKind,
    preferred_habit: ChillHabit,
) -> HangoutSeat {
    HangoutSeat {
        id: id.into(),
        gang,
        x,
        z,
        seat_y,
        yaw,
        stand_x,
        stand_z,
        kind,
        preferred_habit,
    }
}
