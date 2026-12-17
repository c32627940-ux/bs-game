import {
  CameraPerspective,
  GangId,
  GraphicsQuality,
  TimeOfDay,
} from '../game/types';

export interface PersistedDesktopSettings {
  selectedGang?: GangId;
  timeOfDay?: TimeOfDay;
  perspective?: CameraPerspective;
  graphicsQuality?: GraphicsQuality;
  sensitivity?: number;
  muted?: boolean;
}

export interface DesktopInfo {
  isDesktop: boolean;
  platform: string;
  version: string;
  isFullscreen: boolean;
}

interface ElectronDesktopBridge {
  isDesktop: boolean;
  platform: string;
  getInfo: () => Promise<DesktopInfo>;
  toggleFullscreen: () => Promise<boolean>;
  setFullscreen: (enabled: boolean) => Promise<boolean>;
  quitApp: () => Promise<void>;
  loadSettings: () => Promise<PersistedDesktopSettings | null>;
  saveSettings: (settings: PersistedDesktopSettings) => Promise<boolean>;
  onFullscreenChanged: (callback: (isFullscreen: boolean) => void) => () => void;
}

interface RustHostReply {
  ok: boolean;
  runtime?: string;
  message?: string;
}

export interface RustEngineResponse {
  ok: boolean;
  message?: string | null;
  snapshot?: Record<string, unknown> | null;
}

declare global {
  interface Window {
    desktopApp?: ElectronDesktopBridge;
    __ZONE6_RUST_NATIVE__?: boolean;
    __ZONE6_RUST_VERSION__?: string;
    __zone6RustInvoke?: (command: Record<string, unknown>) => Promise<RustEngineResponse>;
    __zone6RustHost?: (action: 'toggle_fullscreen' | 'save_disk' | 'quit') => Promise<RustHostReply>;
  }
}

const LOCAL_STORAGE_KEY = 'zone6_atl_settings_v1';
let rustFullscreenState = false;

export function isRustNativeRuntime(): boolean {
  return Boolean(typeof window !== 'undefined' && window.__ZONE6_RUST_NATIVE__);
}

export function isDesktopRuntime(): boolean {
  return Boolean(
    typeof window !== 'undefined' && (window.__ZONE6_RUST_NATIVE__ || window.desktopApp?.isDesktop)
  );
}

export async function invokeRustEngine(
  command: Record<string, unknown>
): Promise<RustEngineResponse | null> {
  if (typeof window === 'undefined' || !window.__zone6RustInvoke) return null;
  try {
    return await window.__zone6RustInvoke(command);
  } catch {
    return null;
  }
}

export async function syncRustPlayerState(state: {
  gang: GangId;
  cash: number;
  rep: number;
  hp: number;
  armor: number;
  kills: number;
}): Promise<void> {
  if (!isRustNativeRuntime()) return;
  await invokeRustEngine({
    cmd: 'sync_player_state',
    gang: state.gang,
    cash: Math.max(0, Math.floor(state.cash)),
    rep: Math.max(0, Math.floor(state.rep)),
    hp: state.hp,
    armor: state.armor,
    kills: Math.max(0, Math.floor(state.kills)),
  });
}

export async function flushRustDiskSave(): Promise<void> {
  if (typeof window === 'undefined' || !window.__zone6RustHost) return;
  try {
    await window.__zone6RustHost('save_disk');
  } catch {
    // Ignore native disk save errors
  }
}

type VendorFullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type VendorFullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

function getWebFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as VendorFullscreenDoc;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export async function getDesktopInfo(): Promise<DesktopInfo> {
  if (isRustNativeRuntime()) {
    return {
      isDesktop: true,
      platform: 'rust-native',
      version: window.__ZONE6_RUST_VERSION__ ?? '1.0.0',
      isFullscreen: rustFullscreenState,
    };
  }
  if (typeof window !== 'undefined' && window.desktopApp) {
    try {
      return await window.desktopApp.getInfo();
    } catch {
      // Fallback below
    }
  }
  return {
    isDesktop: false,
    platform: 'web',
    version: '1.0.0',
    isFullscreen: Boolean(getWebFullscreenElement()),
  };
}

export async function toggleAppFullscreen(): Promise<boolean> {
  if (typeof window !== 'undefined' && window.__zone6RustHost) {
    await window.__zone6RustHost('toggle_fullscreen');
    rustFullscreenState = !rustFullscreenState;
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    return rustFullscreenState;
  }
  if (typeof window !== 'undefined' && window.desktopApp) {
    const next = await window.desktopApp.toggleFullscreen();
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    return next;
  }
  if (typeof document === 'undefined') return false;
  const doc = document as VendorFullscreenDoc;
  try {
    if (getWebFullscreenElement()) {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
      return false;
    }
    const target = (document.getElementById('root') ?? document.documentElement) as VendorFullscreenEl;
    if (target.requestFullscreen) {
      await target.requestFullscreen({ navigationUI: 'hide' }).catch(() => target.requestFullscreen());
    } else if (target.webkitRequestFullscreen) {
      await target.webkitRequestFullscreen();
    }
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    return Boolean(getWebFullscreenElement());
  } catch {
    return Boolean(getWebFullscreenElement());
  }
}

export function subscribeFullscreenChange(
  callback: (isFullscreen: boolean) => void
): () => void {
  if (typeof window !== 'undefined' && window.desktopApp) {
    return window.desktopApp.onFullscreenChanged((fs) => {
      callback(fs);
      window.dispatchEvent(new Event('resize'));
    });
  }
  if (typeof document === 'undefined') return () => {};
  const onChange = () => {
    callback(Boolean(getWebFullscreenElement()));
    window.dispatchEvent(new Event('resize'));
  };
  document.addEventListener('fullscreenchange', onChange);
  document.addEventListener('webkitfullscreenchange', onChange);
  return () => {
    document.removeEventListener('fullscreenchange', onChange);
    document.removeEventListener('webkitfullscreenchange', onChange);
  };
}

export async function quitDesktopApp(): Promise<void> {
  if (typeof window !== 'undefined' && window.__zone6RustHost) {
    await window.__zone6RustHost('quit');
    return;
  }
  if (typeof window !== 'undefined' && window.desktopApp) {
    await window.desktopApp.quitApp();
  }
}

export async function loadPersistedSettings(): Promise<PersistedDesktopSettings | null> {
  if (typeof window !== 'undefined' && window.desktopApp) {
    try {
      return await window.desktopApp.loadSettings();
    } catch {
      return null;
    }
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedDesktopSettings) : null;
  } catch {
    return null;
  }
}

export async function savePersistedSettings(
  settings: PersistedDesktopSettings
): Promise<void> {
  if (isRustNativeRuntime()) {
    void flushRustDiskSave();
  }
  if (typeof window !== 'undefined' && window.desktopApp) {
    try {
      await window.desktopApp.saveSettings(settings);
      return;
    } catch {
      // Ignore write error
    }
  }
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota error
  }
}
