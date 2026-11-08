import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useGamificationStore } from '@/store/useGamificationStore';
import type { AmbientSoundPreset } from '@/types/domain';

const PRESET_IDS: AmbientSoundPreset[] = [
  'none',
  'soft_rain',
  'library_hum',
  'forest_calm',
  'night_breeze',
];

export const AmbientSoundController: React.FC<{
  defaultPreset?: AmbientSoundPreset;
  compact?: boolean;
}> = ({ defaultPreset = 'none', compact = false }) => {
  const { t } = useTranslation();
  const volume = useGamificationStore(
    (s) => s.profile.preferences.ambientSoundVolume,
  );
  const updateGamificationPreferences = useGamificationStore(
    (s) => s.updateGamificationPreferences,
  );

  const [activePreset, setActivePreset] =
    useState<AmbientSoundPreset>(defaultPreset);
  const [isPlaying, setIsPlaying] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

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
    } else if (isPlaying) {
      startSynthesizedAmbient(preset);
    }
  };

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
