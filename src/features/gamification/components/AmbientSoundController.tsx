import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  CloudRain,
  Headphones,
  Moon,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { playFocusSoundCue } from '@/services/focus/timerEngine';
import { useFocusStore } from '@/store/useFocusStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import type { AmbientSoundPreset } from '@/types/domain';
import { cn } from '@/lib/utils/cn';

const PRESET_IDS: AmbientSoundPreset[] = [
  'none',
  'soft_rain',
  'library_hum',
  'forest_calm',
  'night_breeze',
];

const PRESET_ICONS: Record<AmbientSoundPreset, React.ElementType> = {
  none: VolumeX,
  soft_rain: CloudRain,
  library_hum: BookOpen,
  forest_calm: Trees,
  night_breeze: Moon,
};

export const AmbientSoundController: React.FC<{
  defaultPreset?: AmbientSoundPreset;
  compact?: boolean;
  variant?: 'inline' | 'popover';
}> = ({ defaultPreset = 'none', compact = false, variant = 'inline' }) => {
  const { t } = useTranslation();
  const volume = useGamificationStore(
    (s) => s.profile.preferences.ambientSoundVolume,
  );
  const updateGamificationPreferences = useGamificationStore(
    (s) => s.updateGamificationPreferences,
  );
  const soundEnabled = useFocusStore(
    (s) => s.preferences?.soundEnabled ?? true,
  );
  const saveFocusPreferences = useFocusStore((s) => s.savePreferences);

  const [activePreset, setActivePreset] =
    useState<AmbientSoundPreset>(defaultPreset);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActivePreset(defaultPreset);
  }, [defaultPreset]);

  const stopAudio = () => {
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
      gainNodeRef.current = null;
    }
    setIsPlaying(false);
  };

  const startSynthesizedAmbient = (preset: AmbientSoundPreset) => {
    stopAudio();
    if (preset === 'none') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i]!;
        output[i]! *= 0.25;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      if (preset === 'soft_rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 900;
      } else if (preset === 'library_hum') {
        filter.type = 'lowpass';
        filter.frequency.value = 260;
      } else if (preset === 'forest_calm') {
        filter.type = 'bandpass';
        filter.frequency.value = 550;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
      }

      const gain = ctx.createGain();
      gain.gain.value = Math.max(0.02, Math.min(1, volume / 100)) * 0.25;

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      whiteNoise.start(0);

      audioCtxRef.current = ctx;
      gainNodeRef.current = gain;
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value =
        Math.max(0.02, Math.min(1, volume / 100)) * 0.25;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      const target = activePreset === 'none' ? 'soft_rain' : activePreset;
      setActivePreset(target);
      startSynthesizedAmbient(target);
    }
  };

  const handlePresetChange = (preset: AmbientSoundPreset) => {
    setActivePreset(preset);
    if (preset === 'none') {
      stopAudio();
    } else {
      startSynthesizedAmbient(preset);
    }
  };

  const handleToggleSoundEffects = async () => {
    const next = !soundEnabled;
    await saveFocusPreferences({ soundEnabled: next });
    if (next) {
      playFocusSoundCue('start', true, volume);
    }
  };

  if (variant === 'popover') {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          data-testid="focus-sound-popover-trigger"
          aria-expanded={isOpen}
          aria-label={t('focus.sound.title')}
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-xl border-2 px-3 text-xs font-bold transition-all',
            isPlaying
              ? 'border-sky-500/60 bg-sky-500/10 text-sky-600 shadow-xs dark:border-sky-400/50 dark:bg-sky-500/15 dark:text-sky-300'
              : 'border-slate-200/90 bg-white/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-[#111A2D]/90 dark:text-slate-200 dark:hover:border-slate-600',
          )}
        >
          <span className="relative flex items-center justify-center">
            {isPlaying ? (
              <Volume2 className="h-4 w-4 text-sky-500 dark:text-sky-400" />
            ) : (
              <Headphones className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            )}
            {isPlaying && (
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#111A2D]" />
            )}
          </span>
          <span className="hidden sm:inline">{t('focus.sound.buttonLabel')}</span>
        </button>

        {isOpen && (
          <div
            data-testid="focus-sound-popover"
            className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border-2 border-slate-200/90 bg-white/95 p-4 shadow-xl backdrop-blur-md dark:border-slate-700/90 dark:bg-[#111A2D]/95"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-extrabold tracking-wider text-slate-900 uppercase dark:text-slate-100">
                {t('focus.sound.title')}
              </span>
              <button
                type="button"
                onClick={handleTogglePlay}
                data-testid="focus-ambient-toggle"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors',
                  isPlaying
                    ? 'bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
                )}
              >
                {isPlaying ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span>{isPlaying ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* Ambient presets */}
            <div className="mb-3.5">
              <p className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t('focus.sound.ambientTitle')}
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {PRESET_IDS.map((preset) => {
                  const Icon = PRESET_ICONS[preset];
                  const selected =
                    preset === 'none'
                      ? !isPlaying && activePreset === 'none'
                      : activePreset === preset && isPlaying;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handlePresetChange(preset)}
                      data-testid={`focus-ambient-preset-${preset}`}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all',
                        selected
                          ? 'border-sky-500/60 bg-sky-500/10 text-sky-700 dark:border-sky-400/50 dark:bg-sky-500/15 dark:text-sky-200'
                          : 'border-slate-200/70 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800',
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                        <span>{t(`gamification.environments.presets.${preset}`)}</span>
                      </span>
                      {selected && (
                        <span className="h-2 w-2 rounded-full bg-sky-500 dark:bg-sky-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Volume slider */}
            <div className="mb-3.5 border-t border-slate-200/70 pt-3 dark:border-slate-800">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>{t('focus.sound.volumeLabel')}</span>
                <span className="font-mono">{volume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                aria-label={t('focus.sound.volumeLabel')}
                onChange={(e) =>
                  void updateGamificationPreferences({
                    ambientSoundVolume: Number(e.target.value),
                  })
                }
                className="h-1.5 w-full cursor-pointer accent-sky-500"
              />
            </div>

            {/* Timer sound cues toggle */}
            <div className="flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-slate-800">
              <div className="pr-2">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {t('focus.sound.effectsTitle')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('focus.sound.effectsDesc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleSoundEffects()}
                data-testid="focus-sound-effects-toggle"
                aria-pressed={soundEnabled}
                className={cn(
                  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                  soundEnabled
                    ? 'border-violet-500/50 bg-violet-500/15 text-violet-600 dark:border-violet-400/50 dark:bg-violet-500/20 dark:text-violet-300'
                    : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800',
                )}
              >
                {soundEnabled ? (
                  <Bell className="h-4 w-4" />
                ) : (
                  <BellOff className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80">
      <button
        type="button"
        onClick={handleTogglePlay}
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        {isPlaying ? (
          <Volume2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 text-slate-400" />
        )}
        <span>{t('gamification.environments.ambientSound')}</span>
      </button>

      <select
        aria-label={t('gamification.environments.ambientSound')}
        value={activePreset}
        onChange={(e) =>
          handlePresetChange(e.target.value as AmbientSoundPreset)
        }
        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        {PRESET_IDS.map((preset) => (
          <option key={preset} value={preset}>
            {t(`gamification.environments.presets.${preset}`)}
          </option>
        ))}
      </select>

      {!compact && (
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          aria-label="Ambient sound volume"
          onChange={(e) =>
            void updateGamificationPreferences({
              ambientSoundVolume: Number(e.target.value),
            })
          }
          className="h-1.5 w-20 cursor-pointer accent-sky-600"
        />
      )}
    </div>
  );
};

