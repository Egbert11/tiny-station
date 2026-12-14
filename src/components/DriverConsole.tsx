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
    <div className="w-full border-t-4 border-slate-200 bg-slate-100 px-3 py-3 sm:px-6 sm:py-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
        {/* Left: City / Line Selector + Cantonese Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCityPicker}
            className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-left shadow-md ring-2 ring-slate-200 transition active:scale-95"
          >
            <MapPin className="h-5 w-5 text-sky-500" />
            <div>
              <div className="text-xs font-bold text-slate-400">切换城市与线路</div>
              <div className="text-sm font-black text-slate-800 sm:text-base">
                {city.emoji} {city.name} · {line.code}
              </div>
            </div>
          </button>

          {city.supportsCantonese && (
            <button
              type="button"
              onClick={onToggleCantonese}
              className={`rounded-2xl px-3 py-3 text-xs font-black shadow-md transition active:scale-95 ${
                state.cantoneseEnabled ? 'bg-amber-400 text-slate-900' : 'bg-white text-slate-500'
              }`}
            >
              粤语 {state.cantoneseEnabled ? '开' : '关'}
            </button>
          )}
        </div>

        {/* Center: Door Button + Bell Announcement */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleDoors}
            disabled={!canOpenDoors && !state.doorsOpen}
            className={`flex h-16 items-center gap-2 rounded-2xl px-5 text-base font-black shadow-lg transition active:scale-95 disabled:opacity-45 ${
              state.doorsOpen
                ? 'bg-rose-500 text-white'
                : canOpenDoors
                  ? 'animate-pulse bg-emerald-500 text-white'
                  : 'bg-slate-300 text-slate-600'
            }`}
          >
            <DoorOpen className="h-6 w-6" />
            <span>{state.doorsOpen ? '关门准备发车' : '开门'}</span>
          </button>

          <button
            type="button"
            onClick={onReannounce}
            className="flex h-16 items-center gap-1.5 rounded-2xl bg-sky-500 px-4 text-sm font-black text-white shadow-lg transition active:scale-95"
          >
            <Volume2 className="h-6 w-6" />
            <span>报站</span>
          </button>
        </div>

        {/* Right: Drive Throttle Slider & One-tap Drive */}
        <div className="flex flex-1 items-center justify-end gap-2.5 sm:flex-initial">
          <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-md">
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
              className="h-3 w-24 accent-emerald-500 sm:w-28"
            />
          </div>

          <button
            type="button"
            onClick={onAutoToNextStop}
            className={`flex h-16 items-center gap-1.5 rounded-2xl px-4 text-sm font-black shadow-lg transition active:scale-95 ${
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
