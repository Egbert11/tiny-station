import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface BridgeLeverOverlayProps {
  onLowered: () => void;
}

export function BridgeLeverOverlay({ onLowered }: BridgeLeverOverlayProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [ratio, setRatio] = useState(0); // 0 = top, 1 = bottom lowered
  const pointerIdRef = useRef<number | null>(null);

  const updateRatio = (clientY: number) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const next = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    setRatio(next);
    if (next >= 0.85) {
      pointerIdRef.current = null;
      onLowered();
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    updateRatio(e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateRatio(e.clientY);
  };

  const handlePointerUp = () => {
    pointerIdRef.current = null;
    if (ratio < 0.85) setRatio(0);
  };

  return (
    <div className="pointer-events-auto mx-auto flex flex-col items-center gap-2 rounded-3xl bg-white/92 px-6 py-4 shadow-2xl ring-4 ring-amber-400">
      <div className="text-base font-black text-slate-800">🌉 向下拉动拉杆放下吊桥</div>
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex h-40 w-20 touch-none justify-center rounded-full bg-slate-200 p-2 shadow-inner"
      >
        <div
          style={{ top: `${8 + ratio * 92}px` }}
          className="absolute flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-2xl text-white shadow-xl ring-4 ring-white"
        >
          ⬇️
        </div>
      </div>
    </div>
  );
}
