import { useState } from 'react';
import { Save, Sliders } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { LEAGUE_TIER_DEFINITIONS } from '@/services/league/leagueRatingEngine';
import { TIER_SKILL_PROFILES } from '@/services/league/virtualOpponentEngine';
import { useLeagueStore } from '@/store/useLeagueStore';
import type { LeagueTierName, VirtualOpponentSkillProfile } from '@/types/league';

interface AdminTierCalibrationSectionProps {
  adminId: string;
  adminEmail: string;
}

export function AdminTierCalibrationSection({
  adminId,
  adminEmail,
}: AdminTierCalibrationSectionProps) {
  const virtualConfig = useLeagueStore((s) => s.virtualConfig);
  const adminUpdateVirtualConfig = useLeagueStore(
    (s) => s.adminUpdateVirtualConfig,
  );
  const adminUpdateTierSkillProfile = useLeagueStore(
    (s) => s.adminUpdateTierSkillProfile,
  );

  const [waitMin, setWaitMin] = useState(
    String(virtualConfig.minMatchmakingWaitSeconds ?? 15),
  );
  const [waitMax, setWaitMax] = useState(
    String(virtualConfig.maxMatchmakingWaitSeconds ?? 20),
  );
  const [countdownSec, setCountdownSec] = useState(
    String(virtualConfig.countdownSeconds ?? 3),
  );
  const [spreadTol, setSpreadTol] = useState(
    String(virtualConfig.ratingSpreadTolerance ?? 180),
  );

  const [draftEdits, setDraftEdits] = useState<
    Partial<Record<LeagueTierName, Partial<VirtualOpponentSkillProfile>>>
  >({});

  const getEffectiveProfile = (tier: LeagueTierName) => {
    const base = virtualConfig.tierProfiles?.[tier] ?? TIER_SKILL_PROFILES[tier];
    return {
      ...base,
      ...(draftEdits[tier] ?? {}),
    };
  };

  const handleSaveGlobalMatchmaking = async () => {
    await adminUpdateVirtualConfig(
      {
        minMatchmakingWaitSeconds: Math.max(1, Number(waitMin) || 15),
        maxMatchmakingWaitSeconds: Math.max(
          Math.max(1, Number(waitMin) || 15),
          Number(waitMax) || 20,
        ),
        countdownSeconds: Math.max(1, Number(countdownSec) || 3),
        ratingSpreadTolerance: Math.max(50, Number(spreadTol) || 180),
      },
      { adminId, adminEmail },
    );
    notify.success('Updated matchmaking timing & rating tolerance.');
  };

  const handleSaveTier = async (tier: LeagueTierName) => {
    const patch = draftEdits[tier];
    if (!patch) return;
    await adminUpdateTierSkillProfile(tier, patch, { adminId, adminEmail });
    setDraftEdits((prev) => {
      const copy = { ...prev };
      delete copy[tier];
      return copy;
    });
    notify.success(`Updated ${tier} opponent performance profile.`);
  };

  return (
    <Card
      className="border border-border bg-surface p-5 space-y-5"
      data-testid="admin-tier-calibration-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-primary" />
          <div>
            <h3 className="text-base font-black text-text-primary">
              10-Tier Practice Opponent Calibration & Matchmaking Parameters
            </h3>
            <p className="text-xs text-text-secondary">
              Configure realistic response times, skips, accuracy, and matchmaking
              windows across all 10 League Tiers.
            </p>
          </div>
        </div>
      </div>

      {/* Global Matchmaking Timing */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 items-end rounded-xl border border-border bg-surface-muted/30 p-3.5">
        <div>
          <label className="block text-[11px] font-bold text-text-secondary mb-1">
            Min Wait (sec)
          </label>
          <Input
            type="number"
            min={1}
            value={waitMin}
            onChange={(e) => setWaitMin(e.target.value)}
            className="h-9 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-text-secondary mb-1">
            Max Wait (sec)
          </label>
          <Input
            type="number"
            min={1}
            value={waitMax}
            onChange={(e) => setWaitMax(e.target.value)}
            className="h-9 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-text-secondary mb-1">
            Pre-Match Countdown (sec)
          </label>
          <Input
            type="number"
            min={1}
            max={10}
            value={countdownSec}
            onChange={(e) => setCountdownSec(e.target.value)}
            className="h-9 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-text-secondary mb-1">
            Rating Tolerance (+/-)
          </label>
          <Input
            type="number"
            min={50}
            value={spreadTol}
            onChange={(e) => setSpreadTol(e.target.value)}
            className="h-9 text-xs font-mono"
          />
        </div>
        <Button
          size="sm"
          onClick={() => void handleSaveGlobalMatchmaking()}
          data-testid="admin-save-matchmaking-config-btn"
        >
          <Save className="h-3.5 w-3.5 mr-1.5" />
          Save Settings
        </Button>
      </div>

      {/* 10 Tiers Performance Parameters Table */}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-surface-muted/60 text-[10px] font-bold uppercase text-text-muted">
            <tr>
              <th className="px-3 py-2">Tier</th>
              <th className="px-3 py-2">Accuracy (%)</th>
              <th className="px-3 py-2">Skip (%)</th>
              <th className="px-3 py-2">Min Delay (s)</th>
              <th className="px-3 py-2">Max Delay (s)</th>
              <th className="px-3 py-2 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {LEAGUE_TIER_DEFINITIONS.map((def) => {
              const eff = getEffectiveProfile(def.tier);
              const isDirty = Boolean(draftEdits[def.tier]);
              return (
                <tr key={def.tier} data-testid={`admin-tier-profile-row-${def.tier}`}>
                  <td className="px-3 py-2">
                    <Badge variant="default">{def.tier}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      min={10}
                      max={98}
                      value={Math.round(eff.baseAccuracy * 100)}
                      onChange={(e) =>
                        setDraftEdits((prev) => ({
                          ...prev,
                          [def.tier]: {
                            ...(prev[def.tier] ?? {}),
                            baseAccuracy: Math.min(
                              0.98,
                              Math.max(0.1, Number(e.target.value) / 100),
                            ),
                          },
                        }))
                      }
                      className="h-8 w-20 text-xs font-mono"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      min={0}
                      max={60}
                      value={Math.round(eff.skipProbability * 100)}
                      onChange={(e) =>
                        setDraftEdits((prev) => ({
                          ...prev,
                          [def.tier]: {
                            ...(prev[def.tier] ?? {}),
                            skipProbability: Math.min(
                              0.6,
                              Math.max(0, Number(e.target.value) / 100),
                            ),
                          },
                        }))
                      }
                      className="h-8 w-20 text-xs font-mono"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      step="0.5"
                      min={1}
                      max={30}
                      value={(eff.minResponseTimeMs / 1000).toFixed(1)}
                      onChange={(e) =>
                        setDraftEdits((prev) => ({
                          ...prev,
                          [def.tier]: {
                            ...(prev[def.tier] ?? {}),
                            minResponseTimeMs: Math.max(
                              1000,
                              Math.round(Number(e.target.value) * 1000),
                            ),
                          },
                        }))
                      }
                      className="h-8 w-20 text-xs font-mono"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      step="0.5"
                      min={2}
                      max={40}
                      value={(eff.maxResponseTimeMs / 1000).toFixed(1)}
                      onChange={(e) =>
                        setDraftEdits((prev) => ({
                          ...prev,
                          [def.tier]: {
                            ...(prev[def.tier] ?? {}),
                            maxResponseTimeMs: Math.max(
                              2000,
                              Math.round(Number(e.target.value) * 1000),
                            ),
                          },
                        }))
                      }
                      className="h-8 w-20 text-xs font-mono"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      variant={isDirty ? 'primary' : 'outline'}
                      size="xs"
                      disabled={!isDirty}
                      onClick={() => void handleSaveTier(def.tier)}
                    >
                      Save
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
