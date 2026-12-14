import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface GasPumpOverlayProps {
  fuel: number;
  onPumpTick: (amount: number) => void;
}

export function GasPumpOverlay({ fuel, onPumpTick }: GasPumpOverlayProps) {
  const areaRef = useRef<HTMLDivElement | null>(null);
  const tankRef = useRef<HTMLDivElement | null>(null);
  const [nozzlePos, setNozzlePos] = useState<{ x: number; y: number }>({ x: -95, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [isDocked, setIsDocked] = useState(false);
  const pointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isDocked || fuel >= 100) return;
    const id = window.setInterval(() => {
      onPumpTick(5);
    }, 150);
    return () => window.clearInterval(id);
  }, [isDocked, fuel, onPumpTick]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId || !areaRef.current || !tankRef.current) return;
    const areaRect = areaRef.current.getBoundingClientRect();
    const cx = areaRect.left + areaRect.width / 2;
    const cy = areaRect.top + areaRect.height / 2;
    const nx = Math.max(-130, Math.min(130, e.clientX - cx));
    const ny = Math.max(-90, Math.min(90, e.clientY - cy));
    setNozzlePos({ x: nx, y: ny });

    const tankRect = tankRef.current.getBoundingClientRect();
    const tankCx = tankRect.left + tankRect.width / 2;
    const tankCy = tankRect.top + tankRect.height / 2;
    const dist = Math.hypot(e.clientX - tankCx, e.clientY - tankCy);
    setIsDocked(dist < 62);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setIsDragging(false);
    setIsDocked(false);
    setNozzlePos({ x: -95, y: 20 });
  };

  return (
    <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col items-center rounded-3xl bg-white/92 p-4 shadow-2xl ring-4 ring-rose-400 backdrop-blur">
      <div className="mb-2 flex items-center gap-2 text-lg font-black text-slate-800">
        <span>⛽ 拖起油枪插进油箱</span>
        <span className="rounded-full bg-rose-100 px-3 py-0.5 text-rose-600">{Math.round(fuel)}%</span>
      </div>

      <div ref={areaRef} className="relative flex h-44 w-full items-center justify-between px-8">
        {/* Hose SVG */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="-180 -90 360 180">
          <path
            d={`M -140 60 Q -40 95 ${nozzlePos.x} ${nozzlePos.y}`}
            fill="none"
            stroke="#1e293b"
            strokeWidth="12"
            strokeLinecap="round"
          />
        </svg>

        {/* Draggable Nozzle */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ transform: `translate(${nozzlePos.x + 95}px, ${nozzlePos.y - 20}px)` }}
          className={`z-20 flex h-20 w-20 cursor-grab touch-none items-center justify-center rounded-3xl bg-rose-500 text-4xl shadow-xl ring-4 ring-white active:cursor-grabbing ${
            isDragging ? 'scale-110' : 'animate-pulse'
          } ${isDocked ? 'rotate-12 bg-emerald-500' : ''}`}
        >
          ⛽
        </div>

        {/* Fuel Tank Cap Target */}
        <div
          ref={tankRef}
          className={`relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-dashed transition-all ${
            isDocked
              ? 'scale-110 border-emerald-500 bg-emerald-100'
              : 'border-amber-500 bg-amber-100'
          }`}
        >
          <span className="text-3xl">{isDocked ? '✨' : '🕳️'}</span>
          <span className="text-xs font-black text-slate-700">{isDocked ? '加油中...' : '油箱口'}</span>
        </div>
      </div>
    </div>
  );
}
