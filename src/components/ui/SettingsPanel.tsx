import { useEffect, useState } from 'react';
import { sound } from '../../game/audio';
import { input } from '../../game/input';
import { Text } from '../../game/locale';
import {
  formatKeyCode,
  resetSettingsToDefaults,
  setKeyBinding,
  settings,
  subscribeSettings,
  updateSettings,
  type CameraDistancePreset,
  type GraphicsQuality,
  type KeyAction,
} from '../../game/settings';
import { closeSubscreen } from '../../game/state';

const KEY_ROWS: Array<{ action: KeyAction; label: keyof typeof Text.settings }> = [
  { action: 'forward', label: 'keyForward' },
  { action: 'backward', label: 'keyBackward' },
  { action: 'left', label: 'keyLeft' },
  { action: 'right', label: 'keyRight' },
  { action: 'rock', label: 'keyRock' },
  { action: 'toggleTarget', label: 'keyToggleTarget' },
  { action: 'closestTarget', label: 'keyClosestTarget' },
  { action: 'boost', label: 'keyBoost' },
  { action: 'climbUp', label: 'keyClimbUp' },
  { action: 'climbDown', label: 'keyClimbDown' },
  { action: 'pause', label: 'keyPause' },
];

export function SettingsPanel() {
  const [, setTick] = useState(0);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [listeningAction, setListeningAction] = useState<KeyAction | null>(null);
  const [isFs, setIsFs] = useState(() => Boolean(typeof document !== 'undefined' && document.fullscreenElement));

  useEffect(() => {
    const u1 = subscribeSettings(() => setTick((n) => n + 1));
    const u2 = sound.subscribe(() => setMuted(sound.isMuted()));
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      u1();
      u2();
      document.removeEventListener('fullscreenchange', onFs);
      input.capturingKey = false;
    };
  }, []);

  useEffect(() => {
    if (!listeningAction) {
      input.capturingKey = false;
      return;
    }
    input.capturingKey = true;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code !== 'Escape' || listeningAction === 'pause') {
        setKeyBinding(listeningAction, e.code);
        sound.playButtonClick();
      }
      setListeningAction(null);
      input.capturingKey = false;
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      input.capturingKey = false;
    };
  }, [listeningAction]);

  const toggleFullscreen = () => {
    sound.playButtonClick();
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-md sm:p-5">
      <div className="np-panel animate-np-in flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sky-200/20 bg-gradient-to-r from-red-900/40 via-slate-900/60 to-emerald-900/40 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/50 bg-amber-500/20 text-2xl shadow-inner">
              ⚙️
            </span>
            <div>
              <h2 className="font-festive text-2xl font-bold text-amber-300 sm:text-3xl">{Text.settings.title}</h2>
              <p className="text-xs text-sky-100/80 sm:text-sm">{Text.settings.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButtonClick();
              closeSubscreen();
            }}
            className="np-btn-glass rounded-xl px-3.5 py-2 font-festive text-sm font-bold text-white transition hover:brightness-110"
          >
            ✕ {Text.settings.back}
          </button>
        </div>

        {/* Scrollable Content Grid */}
        <div className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          {/* AUDIO MIX CARD */}
          <div className="np-card rounded-2xl p-4">
            <div className="mb-3 flex items-center gap-2 font-festive text-base font-bold text-amber-300">
              <span>🔊</span>
              <span>{Text.settings.audioHeading}</span>
            </div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between rounded-xl bg-slate-950/45 px-3 py-2">
                <span className="text-sm font-bold text-slate-200">{Text.settings.masterSound}</span>
                <ToggleSwitch
                  checked={!muted}
                  onChange={() => {
                    sound.unlock();
                    sound.toggleMute();
                  }}
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-sky-100">
                  <span>🎵 {Text.settings.musicVolume}</span>
                  <span className="text-amber-300">{settings.musicVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.musicVolume}
                  onChange={(e) => {
                    updateSettings({ musicVolume: Number(e.target.value) });
                    sound.syncMusicPlayback();
                  }}
                  className="np-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-sky-100">
                  <span>🔔 {Text.settings.sfxVolume}</span>
                  <span className="text-amber-300">{settings.sfxVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.sfxVolume}
                  onChange={(e) => {
                    updateSettings({ sfxVolume: Number(e.target.value) });
                    sound.syncVolumes();
                  }}
                  onMouseUp={() => sound.playButtonClick()}
                  className="np-slider w-full"
                />
              </div>
            </div>
          </div>

          {/* GRAPHICS & DISPLAY CARD */}
          <div className="np-card rounded-2xl p-4">
            <div className="mb-3 flex items-center gap-2 font-festive text-base font-bold text-emerald-300">
              <span>❄️</span>
              <span>{Text.settings.graphicsHeading}</span>
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-100">{Text.settings.qualityLabel}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        sound.playButtonClick();
                        updateSettings({ graphicsQuality: q });
                      }}
                      className={`rounded-xl py-1.5 font-festive text-xs font-bold transition ${
                        settings.graphicsQuality === q
                          ? 'border border-amber-300 bg-amber-400/25 text-amber-200 shadow'
                          : 'border border-white/15 bg-slate-950/45 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {q === 'low' ? Text.settings.qualityLow : q === 'medium' ? Text.settings.qualityMedium : Text.settings.qualityHigh}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-100">{Text.settings.resolutionLabel}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[0.75, 1, 1.25].map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => {
                        sound.playButtonClick();
                        updateSettings({ resolutionScale: sc });
                      }}
                      className={`rounded-xl py-1.5 font-festive text-xs font-bold transition ${
                        settings.resolutionScale === sc
                          ? 'border border-sky-300 bg-sky-500/30 text-sky-100 shadow'
                          : 'border border-white/15 bg-slate-950/45 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {Math.round(sc * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-950/45 px-3 py-2">
                <span className="text-xs font-bold text-slate-200">{Text.settings.fullscreenLabel}</span>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="rounded-lg border border-sky-300/45 bg-sky-500/25 px-3 py-1 font-festive text-xs font-bold text-sky-100 hover:bg-sky-500/40"
                >
                  {isFs ? Text.settings.fullscreenExit : Text.settings.fullscreenEnter}
                </button>
              </div>
            </div>
          </div>

          {/* CAMERA & SENSITIVITY CARD */}
          <div className="np-card rounded-2xl p-4">
            <div className="mb-3 flex items-center gap-2 font-festive text-base font-bold text-sky-300">
              <span>🎥</span>
              <span>{Text.settings.cameraHeading}</span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-sky-100">
                  <span>🎮 {Text.settings.sensitivityLabel}</span>
                  <span className="text-amber-300">{settings.turnSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.5}
                  step={0.1}
                  value={settings.turnSensitivity}
                  onChange={(e) => updateSettings({ turnSensitivity: Number(e.target.value) })}
                  className="np-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-100">{Text.settings.cameraDistanceLabel}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['close', 'normal', 'wide'] as CameraDistancePreset[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        sound.playButtonClick();
                        updateSettings({ cameraDistance: d });
                      }}
                      className={`rounded-xl py-1.5 font-festive text-xs font-bold transition ${
                        settings.cameraDistance === d
                          ? 'border border-emerald-300 bg-emerald-500/25 text-emerald-100 shadow'
                          : 'border border-white/15 bg-slate-950/45 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {d === 'close' ? Text.settings.camClose : d === 'normal' ? Text.settings.camNormal : Text.settings.camWide}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-950/45 px-3 py-2">
                <span className="text-xs font-bold text-slate-200">{Text.settings.cameraShakeLabel}</span>
                <ToggleSwitch
                  checked={settings.cameraShake}
                  onChange={() => {
                    sound.playButtonClick();
                    updateSettings({ cameraShake: !settings.cameraShake });
                  }}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-950/45 px-3 py-2">
                <span className="text-xs font-bold text-slate-200">{Text.settings.minimapLabel}</span>
                <ToggleSwitch
                  checked={settings.showMinimap}
                  onChange={() => {
                    sound.playButtonClick();
                    updateSettings({ showMinimap: !settings.showMinimap });
                  }}
                />
              </div>
            </div>
          </div>

          {/* KEY BINDINGS CARD */}
          <div className="np-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-festive text-base font-bold text-rose-300">
                <span>⌨️</span>
                <span>{Text.settings.keysHeading}</span>
              </div>
            </div>

            <div className="grid max-h-[220px] grid-cols-1 gap-1.5 overflow-y-auto pr-1">
              {KEY_ROWS.map((row) => {
                const isListening = listeningAction === row.action;
                return (
                  <div key={row.action} className="flex items-center justify-between rounded-xl bg-slate-950/45 px-3 py-1.5">
                    <span className="text-xs font-bold text-slate-200">{Text.settings[row.label]}</span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButtonClick();
                        setListeningAction(isListening ? null : row.action);
                      }}
                      className={`min-w-[82px] rounded-lg border px-2.5 py-1 font-festive text-[11px] font-bold transition ${
                        isListening
                          ? 'animate-pulse border-amber-300 bg-amber-500/30 text-amber-100'
                          : 'border-sky-200/35 bg-slate-800/80 text-sky-100 hover:border-amber-300/60'
                      }`}
                    >
                      {isListening ? Text.settings.listening : formatKeyCode(settings.keyBindings[row.action])}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-sky-200/20 bg-slate-950/60 px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              sound.playButtonClick();
              resetSettingsToDefaults();
              sound.syncMusicPlayback();
            }}
            className="np-btn-glass rounded-xl px-4 py-2 font-festive text-xs font-bold text-slate-200 transition hover:brightness-110 sm:text-sm"
          >
            ↺ {Text.settings.resetDefaults}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButtonClick();
              closeSubscreen();
            }}
            className="np-btn-emerald rounded-xl px-6 py-2 font-festive text-sm font-bold text-white transition hover:brightness-110 active:translate-y-0.5"
          >
            ✓ {Text.settings.back}
          </button>
        </div>
      </div>
    </div>
  );
}

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative h-7 w-12 rounded-full border transition-colors ${
        checked ? 'border-emerald-300/70 bg-emerald-500' : 'border-white/25 bg-slate-800'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'left-6' : 'left-0.5'
        }`}
      />
    </button>
  );
}
