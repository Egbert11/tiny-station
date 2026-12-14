import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { JoystickInput } from '../game/transitState.ts';

interface VirtualJoystickProps {
  onChange: (input: JoystickInput) => void;
}

const MAX_RADIUS = 44;

export function VirtualJoystick({ onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const activeIdRef = useRef<number | null>(null);

  const updateFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onChange({
      x: dx / MAX_RADIUS,
      y: -dy / MAX_RADIUS, // screen up = positive y
    });
  };

  const reset = () => {
    activeIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activeIdRef.current = e.pointerId;
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeIdRef.current !== e.pointerId) return;
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeIdRef.current !== e.pointerId) return;
    reset();
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="方向摇杆"
      className="relative flex h-32 w-32 touch-none items-center justify-center rounded-full border-4 border-white/80 bg-white/45 shadow-xl backdrop-blur-sm sm:h-36 sm:w-36"
    >
      <div
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-2xl shadow-lg ring-4 ring-white transition-transform duration-75"
      >
        🕹️
      </div>
    </div>
  );
}
