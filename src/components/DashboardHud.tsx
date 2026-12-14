import { CloudRain, DoorOpen, Lightbulb, Moon, Radio, Rocket, Sun } from 'lucide-react';
import { BUS_STOPS, MAX_PASSENGERS } from '../game/stations.ts';
import type { BusState, WeatherMode } from '../game/transitState.ts';
import { BridgeLeverOverlay } from './BridgeLeverOverlay.tsx';
import { FoamWashCanvas } from './FoamWashCanvas.tsx';
import { GasPumpOverlay } from './GasPumpOverlay.tsx';
import { SteeringWheel } from './SteeringWheel.tsx';

interface DashboardHudProps {
  state: BusState;
  radioOn: boolean;
  onSteerChange: (steer: number) => void;
  onHonk: () => void;
  onPedalChange: (throttle: number) => void;
  onToggleAutoDrive: () => void;
  onToggleDoors: () => void;
  onToggleWipers: () => void;
  onToggleLights: () => void;
  onToggleRadio: () => void;
  onCycleWeather: () => void;
  onToggleFly: () => void;
  onPumpFuel: (amount: number) => void;
  onScrubWash: (amount: number) => void;
  onLowerBridge: () => void;
}

const WEATHER_ICON: Record<WeatherMode, typeof Sun> = {
  sunny: Sun,
  rainy: CloudRain,
  night: Moon,
};

export function DashboardHud({
  state,
  radioOn,
  onSteerChange,
  onHonk,
  onPedalChange,
  onToggleAutoDrive,
  onToggleDoors,
  onToggleWipers,
  onToggleLights,
  onToggleRadio,
  onCycleWeather,
  onToggleFly,
  onPumpFuel,
  onScrubWash,
  onLowerBridge,
}: DashboardHudProps) {
  const WeatherIcon = WEATHER_ICON[state.weather];
  const fuelNeedleDeg = -70 + (state.fuel / 100) * 140;
  const showWashOverlay = state.activeSpot === 'wash' && (state.mudSpots > 0 || state.washProgress < 100);

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between">
      {/* Windshield Interactive Area */}
      <div className="relative flex-1 overflow-hidden p-3 sm:p-5">
        {state.mudSpots >= 1 && (
          <div className="pointer-events-none absolute left-[18%] top-[28%] h-24 w-28 rounded-full bg-amber-900/75 blur-[1px]" />
        )}
        {state.mudSpots >= 2 && (
          <div className="pointer-events-none absolute right-[20%] top-[24%] h-28 w-32 rounded-full bg-amber-950/75 blur-[1px]" />
        )}
        {state.mudSpots >= 3 && (
          <div className="pointer-events-none absolute left-[46%] top-[44%] h-24 w-28 rounded-full bg-amber-900/80 blur-[1px]" />
        )}

        {showWashOverlay && <FoamWashCanvas onScrubProgress={onScrubWash} />}

        {/* Top Rearview Mirror & Star Badge */}
        <div className="relative z-20 flex items-start justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 shadow-lg">
            <span className="text-xl">⭐</span>
            <span className="text-xl font-black text-amber-500">{state.stars}</span>
          </div>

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

        {/* Interactive Close-Up Toy Mechanics */}
        <div className="relative z-20 mt-4 flex items-center justify-center">
          {state.activeSpot === 'gas' && state.fuel < 99 && (
            <GasPumpOverlay fuel={state.fuel} onPumpTick={onPumpFuel} />
          )}

          {state.activeSpot === 'bridge' && !state.bridgeDown && (
            <BridgeLeverOverlay onLowered={onLowerBridge} />
          )}
        </div>

        {/* Boarding Door Visual Preview */}
        {state.doorsOpen && state.nearbyStop && (
          <div className="pointer-events-none absolute bottom-3 right-6 z-20 flex items-center gap-2 rounded-2xl bg-white/95 px-4 py-2 shadow-xl ring-4 ring-emerald-400">
            <span className="animate-bounce text-3xl">{state.nearbyStop.animalEmoji}</span>
            <span className="text-base font-black text-emerald-600">上车啦！</span>
          </div>
        )}
      </div>

      {/* Bottom Skeuomorphic Toy Bus Dashboard */}
      <div className="pointer-events-auto relative z-30 flex items-center justify-between gap-2 border-t-8 border-amber-500 bg-amber-400 px-3 py-3 shadow-[0_-10px_30px_rgba(0,0,0,0.25)] sm:px-8 sm:py-4">
        <SteeringWheel onSteerChange={onSteerChange} onHonk={onHonk} />

        {/* Center Fuel Gauge + 5 Tactile Switches */}
        <div className="flex flex-col items-center gap-2">
          <div className="relative flex h-14 w-28 items-end justify-center overflow-hidden rounded-t-full border-4 border-slate-800 bg-white shadow-inner sm:h-16 sm:w-32">
            <div className="absolute left-2 bottom-1 text-xs font-black text-rose-500">E</div>
            <div className="absolute right-2 bottom-1 text-xs font-black text-emerald-600">F</div>
            <div
              style={{ transform: `rotate(${fuelNeedleDeg}deg)` }}
              className="h-11 w-1.5 origin-bottom rounded-full bg-rose-500 transition-transform duration-150"
            />
            <div className="absolute -bottom-2 h-4 w-4 rounded-full bg-slate-800" />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleWipers}
              aria-label="雨刮器"
              className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl shadow-md ring-2 ring-slate-800 active:scale-90 sm:h-12 sm:w-12 ${
                state.wipersOn ? 'bg-sky-400 text-white' : 'bg-white text-slate-700'
              }`}
            >
              🧹
            </button>
            <button
              type="button"
              onClick={onToggleLights}
              aria-label="车灯"
              className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-md ring-2 ring-slate-800 active:scale-90 sm:h-12 sm:w-12 ${
                state.headlightsOn ? 'bg-yellow-300 text-slate-900' : 'bg-white text-slate-700'
              }`}
            >
              <Lightbulb className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onToggleRadio}
              aria-label="收音机"
              className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-md ring-2 ring-slate-800 active:scale-90 sm:h-12 sm:w-12 ${
                radioOn ? 'bg-pink-500 text-white' : 'bg-white text-pink-600'
              }`}
            >
              <Radio className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onCycleWeather}
              aria-label="天气"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-md ring-2 ring-slate-800 active:scale-90 sm:h-12 sm:w-12"
            >
              <WeatherIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onToggleFly}
              aria-label="飞天"
              className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-md ring-2 ring-slate-800 active:scale-90 sm:h-12 sm:w-12 ${
                state.isFlying ? 'bg-indigo-600 text-white' : 'bg-white text-sky-600'
              }`}
            >
              <Rocket className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Right Door Lever + Gas/Brake */}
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
