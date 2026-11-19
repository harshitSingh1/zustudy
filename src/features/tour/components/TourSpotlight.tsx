import type { SpotlightGeometry } from './useTourTargetMeasurement';

interface TourSpotlightProps {
  spotlight: SpotlightGeometry | null;
  allowTargetInteraction?: boolean;
}

/**
 * Renders a 4-panel non-blurred translucent surround and a crisp glowing frame
 * around a verified, visible target element.
 * Never renders anything if no valid target geometry is present.
 */
export function TourSpotlight({
  spotlight,
  allowTargetInteraction = false,
}: TourSpotlightProps) {
  if (!spotlight || spotlight.width <= 0 || spotlight.height <= 0) {
    return null;
  }

  const { top, left, width, height, borderRadius } = spotlight;
  const right = left + width;
  const bottom = top + height;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {/* Top surround panel (zero blur so page context stays legible) */}
      <div
        className="pointer-events-auto fixed inset-x-0 top-0 bg-slate-950/30 transition-all duration-200 ease-out dark:bg-black/45"
        style={{ height: Math.max(0, top) }}
      />

      {/* Bottom surround panel */}
      <div
        className="pointer-events-auto fixed inset-x-0 bottom-0 bg-slate-950/30 transition-all duration-200 ease-out dark:bg-black/45"
        style={{ top: Math.max(0, bottom) }}
      />

      {/* Left surround panel */}
      <div
        className="pointer-events-auto fixed left-0 bg-slate-950/30 transition-all duration-200 ease-out dark:bg-black/45"
        style={{
          top: Math.max(0, top),
          width: Math.max(0, left),
          height: Math.max(0, height),
        }}
      />

      {/* Right surround panel */}
      <div
        className="pointer-events-auto fixed right-0 bg-slate-950/30 transition-all duration-200 ease-out dark:bg-black/45"
        style={{
          top: Math.max(0, top),
          left: Math.max(0, right),
          height: Math.max(0, height),
        }}
      />

      {/* Target interaction blocker ONLY when target interaction is not enabled */}
      {!allowTargetInteraction && (
        <div
          className="pointer-events-auto fixed bg-transparent"
          style={{
            top,
            left,
            width,
            height,
            borderRadius,
          }}
        />
      )}

      {/* Crisp luminous highlight ring around the unblurred target */}
      <div
        data-testid="tour-spotlight-highlight"
        className="pointer-events-none fixed border-2 border-primary shadow-[0_0_0_4px_rgba(99,102,241,0.22),0_0_24px_rgba(6,182,212,0.38)] transition-all duration-200 ease-out"
        style={{
          top,
          left,
          width,
          height,
          borderRadius,
        }}
      />
    </div>
  );
}
