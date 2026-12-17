#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::borrow::Cow;
use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use rust_embed::RustEmbed;
use serde::{Deserialize, Serialize};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::{Fullscreen, WindowBuilder},
};
use wry::{
    http::{header::CONTENT_TYPE, Response, StatusCode},
    WebViewBuilder,
};
use zone6_core::{EngineCommand, GangId, SaveProfile, Zone6Engine};

#[derive(RustEmbed)]
#[folder = "../../../offline-game/"]
struct GameAssets;

#[derive(Debug)]
enum UserEvent {
    EvalJs(String),
    ToggleFullscreen,
    Quit,
}

#[derive(Debug, Deserialize)]
struct IpcEnvelope {
    #[serde(default)]
    req_id: u64,
    #[serde(default)]
    host: Option<String>,
    #[serde(default)]
    command: Option<EngineCommand>,
}

#[derive(Debug, Serialize)]
struct HostReply {
    ok: bool,
    runtime: &'static str,
    message: String,
}

fn save_file_path() -> PathBuf {
    let base = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".local/share")))
        .unwrap_or_else(|| PathBuf::from("."));
    base.join("Zone6ATLTrenches").join("rust_save.json")
}

fn load_save_from_disk() -> Option<SaveProfile> {
    let path = save_file_path();
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str::<SaveProfile>(&raw).ok()
}

fn write_save_to_disk(profile: &SaveProfile) -> Result<(), String> {
    let path = save_file_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(profile).map_err(|e| e.to_string())?;
    fs::write(path, json).map_err(|e| e.to_string())
}

const INIT_BRIDGE_SCRIPT: &str = r#"
(function() {
  window.__ZONE6_RUST_NATIVE__ = true;
  window.__ZONE6_RUST_VERSION__ = "1.0.0";
  const pending = new Map();
  let nextReqId = 1;

  window.__zone6RustDeliver = function(reqId, payload) {
    const resolver = pending.get(reqId);
    if (resolver) {
      pending.delete(reqId);
      resolver(payload);
    }
  };

  window.__zone6RustInvoke = function(command) {
    return new Promise(function(resolve) {
      const reqId = nextReqId++;
      pending.set(reqId, resolve);
      if (window.ipc && typeof window.ipc.postMessage === "function") {
        window.ipc.postMessage(JSON.stringify({ req_id: reqId, command: command }));
      } else {
        pending.delete(reqId);
        resolve({ ok: false, message: "IPC unavailable" });
      }
    });
  };

  window.__zone6RustHost = function(action) {
    return new Promise(function(resolve) {
      const reqId = nextReqId++;
      pending.set(reqId, resolve);
      if (window.ipc && typeof window.ipc.postMessage === "function") {
        window.ipc.postMessage(JSON.stringify({ req_id: reqId, host: action }));
      } else {
        pending.delete(reqId);
        resolve({ ok: false });
      }
    });
  };

  window.addEventListener("keydown", function(e) {
    if (e.key === "F11") {
      e.preventDefault();
      window.__zone6RustHost("toggle_fullscreen");
    }
  });
})();
"#;

fn main() -> wry::Result<()> {
    let mut initial_engine = Zone6Engine::new(GangId::Westend);
    if let Some(saved) = load_save_from_disk() {
        initial_engine.import_save(saved);
    }
    let engine = Arc::new(Mutex::new(initial_engine));

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let window = WindowBuilder::new()
        .with_title("Zone 6: ATL Trenches (Rust Native Edition)")
        .with_inner_size(LogicalSize::new(1440.0, 900.0))
        .with_min_inner_size(LogicalSize::new(960.0, 600.0))
        .build(&event_loop)
        .expect("Failed to create native OS window");

    let ipc_engine = Arc::clone(&engine);
    let ipc_proxy = proxy.clone();

    let builder = WebViewBuilder::new()
        .with_initialization_script(INIT_BRIDGE_SCRIPT)
        .with_custom_protocol("zone6".into(), move |_webview_id, request| {
            let raw_path = request.uri().path().trim_start_matches('/');
            let asset_path = if raw_path.is_empty() { "index.html" } else { raw_path };

            if let Some(asset) = GameAssets::get(asset_path) {
                let mime = mime_guess::from_path(asset_path).first_or_octet_stream();
                Response::builder()
                    .status(StatusCode::OK)
                    .header(CONTENT_TYPE, mime.as_ref())
                    .body(Cow::Owned(asset.data.into_owned()))
                    .unwrap()
            } else if let Some(index) = GameAssets::get("index.html") {
                Response::builder()
                    .status(StatusCode::OK)
                    .header(CONTENT_TYPE, "text/html; charset=utf-8")
                    .body(Cow::Owned(index.data.into_owned()))
                    .unwrap()
            } else {
                Response::builder()
                    .status(StatusCode::NOT_FOUND)
                    .header(CONTENT_TYPE, "text/plain")
                    .body(Cow::Borrowed(b"Asset not found. Run npm run build:offline before cargo build." as &[u8]))
                    .unwrap()
            }
        })
        .with_ipc_handler(move |request| {
            let body = request.body();
            let Ok(env) = serde_json::from_str::<IpcEnvelope>(body) else {
                return;
            };

            if let Some(host_action) = env.host.as_deref() {
                match host_action {
                    "toggle_fullscreen" => {
                        let _ = ipc_proxy.send_event(UserEvent::ToggleFullscreen);
                        let reply = serde_json::to_string(&HostReply {
                            ok: true,
                            runtime: "Zone6-Rust-Desktop",
                            message: "Toggled fullscreen".into(),
                        })
                        .unwrap_or_else(|_| "{}".into());
                        let _ = ipc_proxy.send_event(UserEvent::EvalJs(format!(
                            "window.__zone6RustDeliver({}, {});",
                            env.req_id, reply
                        )));
                    }
                    "save_disk" => {
                        let save_res = {
                            let guard = ipc_engine.lock().unwrap();
                            write_save_to_disk(&guard.export_save())
                        };
                        let reply = serde_json::to_string(&HostReply {
                            ok: save_res.is_ok(),
                            runtime: "Zone6-Rust-Desktop",
                            message: save_res.err().unwrap_or_else(|| "Saved to native disk.".into()),
                        })
                        .unwrap_or_else(|_| "{}".into());
                        let _ = ipc_proxy.send_event(UserEvent::EvalJs(format!(
                            "window.__zone6RustDeliver({}, {});",
                            env.req_id, reply
                        )));
                    }
                    "quit" => {
                        let _ = ipc_proxy.send_event(UserEvent::Quit);
                    }
                    _ => {}
                }
                return;
            }

            if let Some(cmd) = env.command {
                let response_json = {
                    let mut guard = ipc_engine.lock().unwrap();
                    let resp = guard.dispatch(cmd);
                    serde_json::to_string(&resp).unwrap_or_else(|_| "{\"ok\":false}".into())
                };
                let _ = ipc_proxy.send_event(UserEvent::EvalJs(format!(
                    "window.__zone6RustDeliver({}, {});",
                    env.req_id, response_json
                )));
            }
        })
        .with_url("zone6://localhost/index.html");

    #[cfg(not(target_os = "linux"))]
    let webview = builder.build(&window)?;

    #[cfg(target_os = "linux")]
    let webview = {
        use tao::platform::unix::WindowExtUnix;
        use wry::WebViewBuilderExtUnix;
        builder.build_gtk(window.default_vbox().unwrap())?
    };

    let close_engine = Arc::clone(&engine);
    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;

        match event {
            Event::UserEvent(UserEvent::EvalJs(script)) => {
                let _ = webview.evaluate_script(&script);
            }
            Event::UserEvent(UserEvent::ToggleFullscreen) => {
                if window.fullscreen().is_some() {
                    window.set_fullscreen(None);
                } else {
                    window.set_fullscreen(Some(Fullscreen::Borderless(None)));
                }
            }
            Event::UserEvent(UserEvent::Quit) => {
                if let Ok(guard) = close_engine.lock() {
                    let _ = write_save_to_disk(&guard.export_save());
                }
                *control_flow = ControlFlow::Exit;
            }
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                if let Ok(guard) = close_engine.lock() {
                    let _ = write_save_to_disk(&guard.export_save());
                }
                *control_flow = ControlFlow::Exit;
            }
            _ => {}
        }
    });
}
