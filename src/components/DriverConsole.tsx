import { Bot, DoorOpen, MapPin, Play, Volume2 } from 'lucide-react';
import type { CityInfo, TransitLine } from '../data/cities.ts';
import type { StationSimState } from '../game/stationSim.ts';

interface DriverConsoleProps {
  city: CityInfo;
  line: TransitLine;
  state: StationSimState;
  onOpenCityPicker: () => void;
  onToggleCantonese: () => void;
  onToggleDoors: () => void;
  onReannounce: () => void;
  onSpeedChange: (speed: number) => void;
  onAutoToNextStop: () => void;
}

export function DriverConsole({
  city,
  line,
  state,
  onOpenCityPicker,
  onToggleCantonese,
  onToggleDoors,
  onReannounce,
  onSpeedChange,
  onAutoToNextStop,
}: DriverConsoleProps) {
  const canOpenDoors = state.arrivedHold || state.segmentProgress < 0.04;

  return (
    <div className="w-full border-t-4 border-slate-200 bg-slate-100 px-2.5 py-2 sm:px-6 sm:py-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Left: City / Line Selector + Cantonese Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCityPicker}
            className="flex items-center gap-1.5 rounded-2xl bg-white px-3 py-2 text-left shadow-md ring-2 ring-slate-200 transition active:scale-95 sm:gap-2 sm:px-4 sm:py-3"
          >
            <MapPin className="h-4 w-4 text-sky-500 sm:h-5 sm:w-5" />
            <div>
              <div className="hidden text-xs font-bold text-slate-400 sm:block">切换城市与线路</div>
              <div className="text-xs font-black text-slate-800 sm:text-base">
                {city.emoji} {city.name} · {line.code}
              </div>
            </div>
          </button>

          {city.supportsCantonese && (
            <button
              type="button"
              onClick={onToggleCantonese}
              className={`rounded-2xl px-2.5 py-2 text-xs font-black shadow-md transition active:scale-95 sm:px-3 sm:py-3 ${
                state.cantoneseEnabled ? 'bg-amber-400 text-slate-900' : 'bg-white text-slate-500'
              }`}
            >
              粤语 {state.cantoneseEnabled ? '开' : '关'}
            </button>
          )}
        </div>

        {/* Center: Door Button + Bell Announcement */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDoors}
            disabled={!canOpenDoors && !state.doorsOpen}
            className={`flex h-12 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-black shadow-lg transition active:scale-95 disabled:opacity-45 sm:h-16 sm:gap-2 sm:px-5 sm:text-base ${
              state.doorsOpen
                ? 'bg-rose-500 text-white'
                : canOpenDoors
                  ? 'animate-pulse bg-emerald-500 text-white'
                  : 'bg-slate-300 text-slate-600'
            }`}
          >
            <DoorOpen className="h-5 w-5 sm:h-6 sm:w-6" />
            <span>{state.doorsOpen ? '关门' : '开门'}</span>
          </button>

          <button
            type="button"
            onClick={onReannounce}
            className="flex h-12 items-center gap-1 rounded-2xl bg-sky-500 px-3 text-xs font-black text-white shadow-lg transition active:scale-95 sm:h-16 sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <Volume2 className="h-5 w-5 sm:h-6 sm:w-6" />
            <span>报站</span>
          </button>
        </div>

        {/* Right: Drive Throttle Slider & One-tap Drive */}
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-2.5">
          <div className="flex flex-1 items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-md sm:flex-initial">
            <Play className="h-4 w-4 text-emerald-500" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={state.speed}
              disabled={state.doorsOpen}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              aria-label="推进速度"
              className="h-3 w-full accent-emerald-500 sm:w-28"
            />
          </div>

          <button
            type="button"
            onClick={onAutoToNextStop}
            className={`flex h-12 items-center gap-1.5 rounded-2xl px-4 text-sm font-black shadow-lg transition active:scale-95 sm:h-16 ${
              state.autoCruise ? 'bg-violet-600 text-white' : 'bg-amber-400 text-slate-900'
            }`}
          >
            <Bot className="h-5 w-5" />
            <span>{state.autoCruise ? '行驶中...' : '开往下一站'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
