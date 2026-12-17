use serde::{Deserialize, Serialize};
use crate::types::VehicleStyle;

#[derive(Debug, Clone, Serialize)]
pub struct VehicleSpec {
    pub style: VehicleStyle,
    pub display_name: &'static str,
    pub max_speed_mps: f32,
    pub reverse_speed_mps: f32,
    pub accel_mps2: f32,
    pub brake_mps2: f32,
    pub steer_rate_rad: f32,
    pub drift_grip: f32,
    pub max_hp: f32,
}

pub fn vehicle_spec(style: VehicleStyle) -> VehicleSpec {
    match style {
        VehicleStyle::Charger => VehicleSpec {
            style,
            display_name: "SRT Hellcat Charger",
            max_speed_mps: 32.0,
            reverse_speed_mps: 10.5,
            accel_mps2: 18.5,
            brake_mps2: 26.0,
            steer_rate_rad: 2.35,
            drift_grip: 0.88,
            max_hp: 420.0,
        },
        VehicleStyle::Trackhawk => VehicleSpec {
            style,
            display_name: "Trackhawk SUV",
            max_speed_mps: 29.5,
            reverse_speed_mps: 9.8,
            accel_mps2: 17.0,
            brake_mps2: 24.5,
            steer_rate_rad: 2.2,
            drift_grip: 0.92,
            max_hp: 520.0,
        },
        VehicleStyle::Impala => VehicleSpec {
            style,
            display_name: "Zone 6 Classic Box Chevy",
            max_speed_mps: 25.0,
            reverse_speed_mps: 8.5,
            accel_mps2: 13.0,
            brake_mps2: 20.0,
            steer_rate_rad: 2.05,
            drift_grip: 0.84,
            max_hp: 380.0,
        },
        VehicleStyle::Pickup => VehicleSpec {
            style,
            display_name: "Southside Heavy Pickup",
            max_speed_mps: 24.0,
            reverse_speed_mps: 8.0,
            accel_mps2: 12.2,
            brake_mps2: 19.5,
            steer_rate_rad: 1.9,
            drift_grip: 0.9,
            max_hp: 580.0,
        },
        VehicleStyle::ApdCruiser => VehicleSpec {
            style,
            display_name: "APD Interceptor Cruiser",
            max_speed_mps: 31.0,
            reverse_speed_mps: 10.0,
            accel_mps2: 17.8,
            brake_mps2: 27.0,
            steer_rate_rad: 2.4,
            drift_grip: 0.94,
            max_hp: 480.0,
        },
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VehicleEntity {
    pub id: String,
    pub style: VehicleStyle,
    pub x: f32,
    pub z: f32,
    pub yaw: f32,
    pub speed: f32,
    pub steer_angle: f32,
    pub wheel_spin: f32,
    pub hp: f32,
    pub player_driving: bool,
    pub has_npc_driver: bool,
    pub headlights_on: bool,
    pub sirens_on: bool,
}

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct DriveInput {
    pub throttle: f32,
    pub brake: f32,
    pub steer: f32,
    pub handbrake: bool,
}

impl VehicleEntity {
    pub fn spawn(id: &str, style: VehicleStyle, x: f32, z: f32, yaw: f32, has_npc_driver: bool) -> Self {
        let spec = vehicle_spec(style);
        Self {
            id: id.into(),
            style,
            x,
            z,
            yaw,
            speed: 0.0,
            steer_angle: 0.0,
            wheel_spin: 0.0,
            hp: spec.max_hp,
            player_driving: false,
            has_npc_driver,
            headlights_on: true,
            sirens_on: false,
        }
    }

    pub fn carjack(&mut self) -> bool {
        let was_occupied = self.has_npc_driver;
        self.has_npc_driver = false;
        self.player_driving = true;
        self.speed *= 0.25;
        was_occupied
    }

    pub fn exit_driver(&mut self) {
        self.player_driving = false;
    }

    pub fn step_physics(&mut self, dt: f32, input: DriveInput, min_x: f32, max_x: f32, min_z: f32, max_z: f32) {
        let spec = vehicle_spec(self.style);

        if input.throttle > 0.01 {
            self.speed += spec.accel_mps2 * input.throttle * dt;
        } else if input.brake > 0.01 {
            if self.speed > 0.5 {
                self.speed = (self.speed - spec.brake_mps2 * input.brake * dt).max(0.0);
            } else {
                self.speed -= spec.accel_mps2 * 0.58 * input.brake * dt;
            }
        } else {
            let drag = if input.handbrake { 18.0 } else { 4.8 };
            if self.speed > 0.0 {
                self.speed = (self.speed - drag * dt).max(0.0);
            } else if self.speed < 0.0 {
                self.speed = (self.speed + drag * dt).min(0.0);
            }
        }

        if input.handbrake {
            self.speed *= (1.0 - dt * 2.2).max(0.0);
        }

        self.speed = self.speed.clamp(-spec.reverse_speed_mps, spec.max_speed_mps);

        let target_steer = input.steer.clamp(-1.0, 1.0) * 0.56;
        self.steer_angle += (target_steer - self.steer_angle) * (dt * 9.5).min(1.0);

        let speed_factor = (self.speed.abs() / 6.0).min(1.0);
        let dir_sign = if self.speed >= 0.0 { 1.0 } else { -1.0 };
        let drift_boost = if input.handbrake { 1.38 } else { 1.0 };
        self.yaw -= self.steer_angle * spec.steer_rate_rad * speed_factor * dir_sign * drift_boost * dt;

        let forward_x = -self.yaw.sin();
        let forward_z = -self.yaw.cos();
        self.x = (self.x + forward_x * self.speed * dt).clamp(min_x + 2.2, max_x - 2.2);
        self.z = (self.z + forward_z * self.speed * dt).clamp(min_z + 2.2, max_z - 2.2);
        self.wheel_spin += (self.speed * dt) / 0.36;
    }
}
