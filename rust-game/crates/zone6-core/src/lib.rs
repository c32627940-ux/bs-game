pub mod economy;
pub mod engine;
pub mod npcs;
pub mod police_prison;
pub mod types;
pub mod vehicles;
pub mod weapons;
pub mod world;

pub use economy::{BlackMarketGearSpec, PlayerInventory, PurchaseOutcome, SaveProfile};
pub use engine::{EngineCommand, EngineResponse, EngineSnapshot, Zone6Engine};
pub use npcs::{NpcAnimMode, NpcEntity, NpcRole};
pub use police_prison::{CrimeKind, PoliceSystem, PrisonState};
pub use types::*;
pub use vehicles::{DriveInput, VehicleEntity, VehicleSpec};
pub use weapons::{compute_ballistic_damage, weapon_spec, BallisticShot, WeaponSlotState, WeaponSpec};
pub use world::{AtlantaWorld, HangoutSeat, HideoutInfo, TerritoryZone};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unarmed_spawn_and_binary_arp_fires_pull_and_release() {
        let mut engine = Zone6Engine::new(GangId::Westend);
        assert!(engine.inventory.weapons.is_empty(), "player spawns unarmed");

        engine.inventory.cash = 3000;
        let buy = engine.dispatch(EngineCommand::BuyWeapon {
            weapon_id: WeaponId::Arp,
            at_hideout: false,
        });
        assert!(buy.ok);

        let pull = engine.dispatch(EngineCommand::TriggerPull {
            aiming: true,
            moving: false,
        });
        assert!(pull.shot.as_ref().is_some_and(|s| !s.was_binary_release));

        let release = engine.dispatch(EngineCommand::TriggerRelease {
            aiming: true,
            moving: false,
        });
        assert!(release.shot.as_ref().is_some_and(|s| s.was_binary_release));
        assert_eq!(engine.inventory.weapons[0].ammo_in_mag, 38);
    }

    #[test]
    fn hangout_npc_wakes_up_instantly_for_combat() {
        let mut engine = Zone6Engine::new(GangId::Westend);
        let seated_idx = engine
            .npcs
            .iter()
            .position(|n| n.is_seated && n.seat.is_some())
            .expect("expected seated turf chillers");
        let (sx, sz) = (engine.npcs[seated_idx].x, engine.npcs[seated_idx].z);
        assert!(!engine.npcs[seated_idx].weapon_drawn);

        engine.alert_nearby_npcs(sx, sz, 10.0);
        assert!(!engine.npcs[seated_idx].is_seated);
        assert!(engine.npcs[seated_idx].weapon_drawn);
    }

    #[test]
    fn realistic_police_arrest_and_fulton_county_bail() {
        let mut engine = Zone6Engine::new(GangId::Eastside);
        engine.inventory.cash = 5000;
        engine.dispatch(EngineCommand::RecordCrime {
            crime: CrimeKind::Carjacking,
            x: 10.0,
            z: 10.0,
        });
        assert!(engine.police.wanted_stars >= 1);

        let arrest = engine.dispatch(EngineCommand::ArrestPlayer);
        assert!(arrest.ok);
        assert!(engine.prison.active);

        let bail = engine.dispatch(EngineCommand::PayBail);
        assert!(bail.ok);
        assert!(!engine.prison.active);
        assert_eq!(engine.phase, GamePhase::Playing);
    }
}
