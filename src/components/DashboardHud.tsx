import { CloudRain, DoorOpen, Fuel, Lightbulb, Moon, Rocket, Sun } from 'lucide-react';
import { BUS_STOPS, MAX_PASSENGERS } from '../game/stations.ts';
import type { BusState, WeatherMode } from '../game/transitState.ts';
import { SteeringWheel } from './SteeringWheel.tsx';

interface DashboardHudProps {
  state: BusState;
  onSteerChange: (steer: number) => void;
  onHonk: () => void;
  onPedalChange: (throttle: number) => void;
  onToggleAutoDrive: () => void;
  onToggleDoors: () => void;
  onToggleWipers: () => void;
  onToggleLights: () => void;
  onCycleWeather: () => void;
  onToggleFly: () => void;
  onPumpFuel: () => void;
  onScrubWash: () => void;
  onLowerBridge: () => void;
}

const WEATHER_ICON: Record<WeatherMode, typeof Sun> = {
  sunny: Sun,
  rainy: CloudRain,
  night: Moon,
};

export function DashboardHud({
  state,
  onSteerChange,
  onHonk,
  onPedalChange,
  onToggleAutoDrive,
  onToggleDoors,
  onToggleWipers,
  onToggleLights,
  onCycleWeather,
  onToggleFly,
  onPumpFuel,
  onScrubWash,
  onLowerBridge,
}: DashboardHudProps) {
  const WeatherIcon = WEATHER_ICON[state.weather];
  const fuelNeedleDeg = -70 + (state.fuel / 100) * 140;

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between">
      {/* Windshield Overlay: Mud Spots + Top Rearview Mirror */}
      <div className="relative flex-1 overflow-hidden p-3 sm:p-5">
        {/* Mud splats on windshield */}
        {state.mudSpots >= 1 && (
          <div className="pointer-events-none absolute left-[18%] top-[28%] h-24 w-28 rounded-full bg-amber-900/75 blur-[1px]" />
        )}
        {state.mudSpots >= 2 && (
          <div className="pointer-events-none absolute right-[20%] top-[24%] h-28 w-32 rounded-full bg-amber-950/75 blur-[1px]" />
        )}
        {state.mudSpots >= 3 && (
          <div className="pointer-events-none absolute left-[46%] top-[44%] h-24 w-28 rounded-full bg-amber-900/80 blur-[1px]" />
        )}

        {/* Top Rearview Mirror + Nearby Stop Sign */}
        <div className="flex items-start justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 shadow-lg">
            <span className="text-xl">⭐</span>
            <span className="text-xl font-black text-amber-500">{state.stars}</span>
          </div>

          {/* Bus Rearview Mirror showing Passengers & Target Icons */}
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border-4 border-slate-700 bg-sky-50/95 px-4 py-1.5 shadow-xl">
            {Array.from({ length: MAX_PASSENGERS }).map((_, i) => {
              const p = state.passengers[i];
              const target = p ? BUS_STOPS.find((s) => s.id === p.targetStopId) : null;
              return (
                <div
                  key={i}
                  className={`flex items-center gap-0.5 rounded-full px-2 py-1 ${
                    p ? 'bg-amber-100 shadow-xs' : 'bg-slate-200/60 opacity-45'
                  }`}
                >
                  <span className="text-xl">{p ? p.animalEmoji : '💺'}</span>
                  {target && <span className="text-sm">{target.emoji}</span>}
                </div>
              );
            })}
          </div>

          {state.nearbyStop ? (
            <div
              style={{ backgroundColor: state.nearbyStop.color }}
              className="pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-2 text-white shadow-xl"
            >
              <span className="text-2xl">{state.nearbyStop.emoji}</span>
              <span className="text-base font-black">{state.nearbyStop.nameZh}</span>
            </div>
          ) : (
            <div className="w-20" />
          )}
        </div>

        {/* Center Interactive Spot Popups (Gas, Wash, Bridge) */}
        <div className="mt-6 flex items-center justify-center">
          {state.activeSpot === 'gas' && state.fuel < 99 && (
            <button
              type="button"
              onClick={onPumpFuel}
              className="pointer-events-auto flex animate-bounce flex-col items-center gap-1 rounded-3xl bg-rose-500 px-7 py-4 text-white shadow-2xl ring-4 ring-white active:scale-95"
            >
              <Fuel className="h-12 w-12" />
              <span className="text-lg font-black">点我加油 {Math.round(state.fuel)}%</span>
            </button>
          )}

          {state.activeSpot === 'wash' && (state.mudSpots > 0 || state.washProgress < 100) && (
            <button
              type="button"
              onClick={onScrubWash}
              className="pointer-events-auto flex animate-bounce flex-col items-center gap-1 rounded-3xl bg-sky-500 px-7 py-4 text-white shadow-2xl ring-4 ring-white active:scale-95"
            >
              <span className="text-4xl">🫧</span>
              <span className="text-lg font-black">搓泡泡洗车 {Math.round(state.washProgress)}%</span>
            </button>
          )}

          {state.activeSpot === 'bridge' && !state.bridgeDown && (
            <button
              type="button"
              onClick={onLowerBridge}
              className="pointer-events-auto flex animate-bounce flex-col items-center gap-1 rounded-3xl bg-amber-400 px-7 py-4 text-slate-900 shadow-2xl ring-4 ring-white active:scale-95"
            >
              <span className="text-4xl">🌉</span>
              <span className="text-lg font-black">放下吊桥</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Skeuomorphic Toy Bus Dashboard */}
      <div className="pointer-events-auto flex items-center justify-between gap-2 border-t-8 border-amber-500 bg-amber-400 px-3 py-3 shadow-[0_-10px_30px_rgba(0,0,0,0.25)] sm:px-8 sm:py-4">
        {/* Left: Steering Wheel */}
        <SteeringWheel onSteerChange={onSteerChange} onHonk={onHonk} />

        {/* Center: Fuel Gauge + Toy Switches */}
        <div className="flex flex-col items-center gap-2">
          {/* Fuel Gauge Dial */}
          <div className="relative flex h-14 w-28 items-end justify-center overflow-hidden rounded-t-full border-4 border-slate-800 bg-white shadow-inner sm:h-16 sm:w-32">
            <div className="absolute left-2 bottom-1 text-xs font-black text-rose-500">E</div>
            <div className="absolute right-2 bottom-1 text-xs font-black text-emerald-600">F</div>
            <div
              style={{ transform: `rotate(${fuelNeedleDeg}deg)` }}
              className="h-11 w-1.5 origin-bottom rounded-full bg-rose-500 transition-transform duration-150"
            />
            <div className="absolute -bottom-2 h-4 w-4 rounded-full bg-slate-800" />
          </div>

          {/* 4 Toy Toggle Switches */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleWipers}
              aria-label="雨刮器"
              className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl shadow-md ring-2 ring-slate-800 active:scale-90 ${
                state.wipersOn ? 'bg-sky-400 text-white' : 'bg-white text-slate-700'
              }`}
            >
              🧹
            </button>
            <button
              type="button"
              onClick={onToggleLights}
              aria-label="车灯"
              className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-md ring-2 ring-slate-800 active:scale-90 ${
                state.headlightsOn ? 'bg-yellow-300 text-slate-900' : 'bg-white text-slate-700'
              }`}
            >
              <Lightbulb className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={onCycleWeather}
              aria-label="天气"
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-md ring-2 ring-slate-800 active:scale-90"
            >
              <WeatherIcon className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={onToggleFly}
              aria-label="飞天"
              className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-md ring-2 ring-slate-800 active:scale-90 ${
                state.isFlying ? 'bg-indigo-600 text-white' : 'bg-white text-sky-600'
              }`}
            >
              <Rocket className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Right: Door Lever + Gas/Brake Pedals */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={onToggleDoors}
            aria-label="车门开关"
            className={`flex h-28 w-16 flex-col items-center justify-center gap-1 rounded-2xl shadow-xl ring-4 ring-slate-800 transition active:scale-95 sm:h-32 sm:w-20 ${
              state.activeSpot === 'stop' && !state.doorsOpen
                ? 'animate-pulse bg-emerald-400 text-slate-900'
                : state.doorsOpen
                  ? 'bg-rose-500 text-white'
                  : 'bg-white text-slate-800'
            }`}
          >
            <DoorOpen className="h-8 w-8" />
            <span className="text-xs font-black sm:text-sm">{state.doorsOpen ? '关门' : '开门'}</span>
          </button>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onPointerDown={() => onPedalChange(1)}
              onPointerUp={() => onPedalChange(0)}
              onPointerCancel={() => onPedalChange(0)}
              onPointerLeave={() => onPedalChange(0)}
              aria-label="油门前进"
              className={`flex h-16 w-20 items-center justify-center rounded-2xl text-base font-black text-white shadow-xl ring-4 ring-slate-800 active:scale-95 sm:h-20 sm:w-24 ${
                state.throttle > 0 ? 'bg-emerald-600' : 'bg-emerald-500'
              }`}
            >
              🦶 开车
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onPointerDown={() => onPedalChange(-1)}
                onPointerUp={() => onPedalChange(0)}
                onPointerCancel={() => onPedalChange(0)}
                aria-label="刹车"
                className="flex h-10 flex-1 items-center justify-center rounded-xl bg-rose-500 text-xs font-black text-white shadow ring-2 ring-slate-800 active:scale-95"
              >
                🛑 停
              </button>
              <button
                type="button"
                onClick={onToggleAutoDrive}
                aria-label="自动巡航"
                className={`flex h-10 flex-1 items-center justify-center rounded-xl text-xs font-black shadow ring-2 ring-slate-800 active:scale-95 ${
                  state.autoDrive ? 'bg-sky-500 text-white' : 'bg-white text-slate-700'
                }`}
              >
                自动
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
