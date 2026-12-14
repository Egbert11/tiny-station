import { ArrowDown, ArrowUp, Flame, Megaphone, Palette, Rocket, RotateCcw } from 'lucide-react';
import type { JoystickInput, StuntState } from '../game/transitState.ts';
import { VirtualJoystick } from './VirtualJoystick.tsx';

interface ControlHudProps {
  state: StuntState;
  onJoystickChange: (input: JoystickInput) => void;
  onToggleFly: () => void;
  onNudgeHeight: (delta: number) => void;
  onTurbo: () => void;
  onHornCelebrate: () => void;
  onResetToys: () => void;
  onOpenGarage: () => void;
}

export function ControlHud({
  state,
  onJoystickChange,
  onToggleFly,
  onNudgeHeight,
  onTurbo,
  onHornCelebrate,
  onResetToys,
  onOpenGarage,
}: ControlHudProps) {
  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4 sm:p-6">
      {/* Top: Zero-Text Clean Star Badge + 2 Icon Buttons */}
      <div className="flex items-center justify-between">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/90 px-5 py-2.5 shadow-lg backdrop-blur">
          <span className="text-2xl">⭐</span>
          <span className="text-2xl font-black text-amber-500">{state.stars}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onResetToys}
            aria-label="重置玩具"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-emerald-500 shadow-lg transition active:scale-90"
          >
            <RotateCcw className="h-7 w-7" />
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            aria-label="换车库"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-pink-500 shadow-lg transition active:scale-90"
          >
            <Palette className="h-7 w-7" />
          </button>
        </div>
      </div>

      {/* Bottom: Left Joystick + Right 3 Big Joyful Buttons */}
      <div className="flex items-end justify-between gap-4">
        <div className="pointer-events-auto">
          <VirtualJoystick onChange={onJoystickChange} />
        </div>

        <div className="pointer-events-auto flex items-end gap-3 sm:gap-4">
          {state.isFlying && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNudgeHeight(2.0)}
                aria-label="飞高"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-500 text-white shadow-xl ring-4 ring-white/80 active:scale-90"
              >
                <ArrowUp className="h-7 w-7" />
              </button>
              <button
                type="button"
                onClick={() => onNudgeHeight(-2.0)}
                aria-label="飞低"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-500 text-white shadow-xl ring-4 ring-white/80 active:scale-90"
              >
                <ArrowDown className="h-7 w-7" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onTurbo}
            aria-label="喷射加速"
            className={`flex h-22 w-22 flex-col items-center justify-center rounded-full text-white shadow-2xl ring-4 ring-white/90 transition active:scale-90 sm:h-26 sm:w-26 ${
              state.turboTimer > 0 ? 'scale-105 bg-orange-500' : 'bg-amber-500'
            }`}
          >
            <Flame className="h-10 w-10" />
            <span className="text-xs font-black">加速</span>
          </button>

          <button
            type="button"
            onClick={onToggleFly}
            aria-label="起飞降落"
            className={`flex h-24 w-24 flex-col items-center justify-center rounded-full text-white shadow-2xl ring-4 ring-white/90 transition active:scale-90 sm:h-28 sm:w-28 ${
              state.isFlying ? 'bg-indigo-600' : 'bg-sky-500'
            }`}
          >
            <Rocket className="h-10 w-10" />
            <span className="text-sm font-black">{state.isFlying ? '降落' : '飞起来'}</span>
          </button>

          <button
            type="button"
            onClick={onHornCelebrate}
            aria-label="喇叭彩花"
            className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-rose-500 text-white shadow-2xl ring-4 ring-white/90 transition active:scale-90 sm:h-24 sm:w-24"
          >
            <Megaphone className="h-9 w-9" />
            <span className="text-xs font-black">喇叭</span>
          </button>
        </div>
      </div>
    </div>
  );
}
