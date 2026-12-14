import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface SteeringWheelProps {
  onSteerChange: (steer: number) => void;
  onHonk: () => void;
}

export function SteeringWheel({ onSteerChange, onHonk }: SteeringWheelProps) {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const [angleDeg, setAngleDeg] = useState(0);
  const activeIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activeIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeIdRef.current !== e.pointerId) return;
    const dx = e.clientX - startXRef.current;
    const clamped = Math.max(-75, Math.min(75, dx));
    const deg = (clamped / 75) * 55;
    setAngleDeg(deg);
    onSteerChange(clamped / 75);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeIdRef.current !== e.pointerId) return;
    activeIdRef.current = null;
    setAngleDeg(0);
    onSteerChange(0);
  };

  return (
    <div className="relative flex h-32 w-32 items-center justify-center sm:h-40 sm:w-40">
      <div
        ref={wheelRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ transform: `rotate(${angleDeg}deg)` }}
        aria-label="巴士方向盘"
        className="relative flex h-full w-full touch-none items-center justify-center rounded-full border-[14px] border-slate-800 bg-slate-900/15 shadow-2xl transition-transform duration-75 sm:border-[16px]"
      >
        {/* Wheel spokes */}
        <div className="absolute h-4 w-full rounded-full bg-slate-800" />
        <div className="absolute bottom-0 h-1/2 w-4 rounded-full bg-slate-800" />

        {/* Center Panda Horn Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onHonk();
          }}
          aria-label="鸣笛"
          className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-amber-400 text-2xl shadow-lg ring-4 ring-slate-800 active:scale-90 sm:h-16 sm:w-16"
        >
          🐼
        </button>
      </div>
    </div>
  );
}
