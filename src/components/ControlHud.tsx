import { ArrowDown, ArrowUp, BatteryCharging, Bot, CloudRain, Moon, Palette, Rocket, Sun } from 'lucide-react';
import { MAX_PASSENGERS } from '../game/stations.ts';
import { getContextAction, type JoystickInput, type TransitState, type WeatherMode } from '../game/transitState.ts';
import { VirtualJoystick } from './VirtualJoystick.tsx';

interface ControlHudProps {
  state: TransitState;
  onJoystickChange: (input: JoystickInput) => void;
  onToggleFly: () => void;
  onNudgeAltitude: (delta: number) => void;
  onSmartAction: () => void;
  onToggleAutoCruise: () => void;
  onOpenGarage: () => void;
  onCycleWeather: () => void;
}

const WEATHER_META: Record<WeatherMode, { label: string; Icon: typeof Sun }> = {
  sunny: { label: '晴天', Icon: Sun },
  rainy: { label: '下雨', Icon: CloudRain },
  night: { label: '夜晚', Icon: Moon },
};

export function ControlHud({
  state,
  onJoystickChange,
  onToggleFly,
  onNudgeAltitude,
  onSmartAction,
  onToggleAutoCruise,
  onOpenGarage,
  onCycleWeather,
}: ControlHudProps) {
  const smart = getContextAction(state);
  const WeatherIcon = WEATHER_META[state.weather].Icon;

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-3 sm:p-5">
      {/* Clean Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-2 shadow-lg backdrop-blur">
            <span className="text-xl font-extrabold text-amber-500">⭐ {state.starsEarned}</span>
            <div className="text-sm font-bold text-slate-800 sm:text-base">{state.bannerText}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-2xl bg-white/90 px-3 py-1.5 shadow-md">
              {Array.from({ length: MAX_PASSENGERS }).map((_, idx) => (
                <span
                  key={idx}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-base ${
                    idx < state.passengers.length ? 'bg-amber-100 shadow-xs' : 'bg-slate-100 opacity-50'
                  }`}
                >
                  {state.passengers[idx] ?? idx + 1}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-2xl bg-white/90 px-3 py-1.5 text-xs font-extrabold shadow-md">
              <BatteryCharging className={`h-4 w-4 ${state.battery < 25 ? 'text-rose-500' : 'text-emerald-500'}`} />
              <span className="text-slate-700">{Math.round(state.battery)}%</span>
            </div>

            {state.dirtLevel > 0 && (
              <span className="rounded-2xl bg-amber-900/90 px-3 py-1.5 text-xs font-bold text-amber-100 shadow">
                💩 脏脏的，去泡泡洗车房
              </span>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGarage}
            className="flex items-center gap-1.5 rounded-2xl bg-white/90 px-3.5 py-2.5 text-sm font-extrabold text-slate-800 shadow-lg active:scale-95"
          >
            <Palette className="h-5 w-5 text-pink-500" />
            <span>车库换装</span>
          </button>

          <button
            type="button"
            onClick={onCycleWeather}
            className="flex items-center gap-1.5 rounded-2xl bg-white/90 px-3.5 py-2.5 text-sm font-extrabold text-slate-800 shadow-lg active:scale-95"
          >
            <WeatherIcon className="h-5 w-5 text-indigo-500" />
            <span>{WEATHER_META[state.weather].label}</span>
          </button>
        </div>
      </div>

      {/* Bottom: Left Virtual Joystick + Right 3 Big Buttons */}
      <div className="flex items-end justify-between gap-3">
        <div className="pointer-events-auto">
          <VirtualJoystick onChange={onJoystickChange} />
        </div>

        <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3">
          {state.isFlying && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNudgeAltitude(1.6)}
                aria-label="飞高"
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-lg active:scale-95"
              >
                <ArrowUp className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => onNudgeAltitude(-1.6)}
                aria-label="飞低"
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-lg active:scale-95"
              >
                <ArrowDown className="h-6 w-6" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleFly}
            className={`flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-3xl text-white shadow-xl transition active:scale-95 sm:h-28 sm:w-28 ${
              state.isFlying ? 'bg-indigo-600 ring-4 ring-yellow-300' : 'bg-sky-500'
            }`}
          >
            <Rocket className="h-8 w-8" />
            <span className="text-sm font-extrabold sm:text-base">{state.isFlying ? '降落' : '飞上天'}</span>
          </button>

          <button
            type="button"
            onClick={onSmartAction}
            className={`flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-3xl text-slate-900 shadow-xl transition active:scale-95 sm:h-28 sm:w-28 ${
              smart.kind !== 'horn' ? 'animate-pulse bg-amber-400 ring-4 ring-white' : 'bg-emerald-400 text-white'
            }`}
          >
            <span className="text-3xl">{smart.emoji}</span>
            <span className="text-sm font-extrabold sm:text-base">{smart.label}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoCruise}
            className={`flex h-24 w-20 flex-col items-center justify-center gap-1 rounded-3xl shadow-xl transition active:scale-95 sm:h-28 sm:w-24 ${
              state.isAutoCruise ? 'bg-violet-600 text-white ring-4 ring-white' : 'bg-white/90 text-slate-700'
            }`}
          >
            <Bot className="h-7 w-7" />
            <span className="text-xs font-extrabold sm:text-sm">{state.isAutoCruise ? '巡航中' : '自动开'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
