import { CloudRain, DoorOpen, Megaphone, Moon, Play, Square, Sun, TrainFront, Bus, Volume2 } from 'lucide-react';
import { MAX_PASSENGERS, STATIONS } from '../game/stations.ts';
import { getStationById, type TransitState, type WeatherMode } from '../game/transitState.ts';

interface ControlHudProps {
  state: TransitState;
  onToggleDrive: () => void;
  onToggleDoors: () => void;
  onAnnounce: () => void;
  onHorn: () => void;
  onToggleVehicle: () => void;
  onCycleWeather: () => void;
  onToggleWipers: () => void;
}

const WEATHER_META: Record<WeatherMode, { label: string; Icon: typeof Sun }> = {
  sunny: { label: '晴天', Icon: Sun },
  rainy: { label: '下雨', Icon: CloudRain },
  night: { label: '夜晚', Icon: Moon },
};

export function ControlHud({
  state,
  onToggleDrive,
  onToggleDoors,
  onAnnounce,
  onHorn,
  onToggleVehicle,
  onCycleWeather,
  onToggleWipers,
}: ControlHudProps) {
  const nextStation = getStationById(state.nextStationId);
  const currentStation = state.currentStationId ? getStationById(state.currentStationId) : null;
  const WeatherIcon = WEATHER_META[state.weather].Icon;

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar: Status, Passengers (1~5), and Mode Switches */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-2.5 shadow-lg backdrop-blur">
            <span className="text-2xl">{currentStation ? currentStation.emoji : nextStation.emoji}</span>
            <div>
              <div className="text-sm font-bold text-slate-800 sm:text-base">{state.bannerText}</div>
              <div className="text-xs font-medium text-slate-500">
                下一站：{nextStation.nameZh} ({nextStation.nameEn}) · ⭐ {state.starsEarned}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-white/90 px-3.5 py-2 shadow-md backdrop-blur">
            <span className="text-xs font-bold text-slate-600">车上小乘客 ({state.passengers.length}/{MAX_PASSENGERS})：</span>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: MAX_PASSENGERS }).map((_, idx) => (
                <span
                  key={idx}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-lg transition-transform ${
                    idx < state.passengers.length ? 'scale-100 bg-amber-100 shadow-sm' : 'scale-90 bg-slate-100 opacity-50'
                  }`}
                >
                  {state.passengers[idx] ?? idx + 1}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Top: Vehicle & Weather switches */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleVehicle}
            className="flex items-center gap-2 rounded-2xl bg-white/90 px-4 py-3 text-sm font-bold text-slate-800 shadow-lg active:scale-95"
          >
            {state.vehicleMode === 'bus' ? <Bus className="h-5 w-5 text-amber-500" /> : <TrainFront className="h-5 w-5 text-sky-500" />}
            <span>{state.vehicleMode === 'bus' ? '大巴士' : '小地铁'}</span>
          </button>

          <button
            type="button"
            onClick={onCycleWeather}
            className="flex items-center gap-2 rounded-2xl bg-white/90 px-4 py-3 text-sm font-bold text-slate-800 shadow-lg active:scale-95"
          >
            <WeatherIcon className="h-5 w-5 text-indigo-500" />
            <span>{WEATHER_META[state.weather].label}</span>
          </button>

          {state.weather === 'rainy' && (
            <button
              type="button"
              onClick={onToggleWipers}
              className={`rounded-2xl px-4 py-3 text-sm font-bold shadow-lg active:scale-95 ${
                state.wipersOn ? 'bg-sky-500 text-white' : 'bg-white/90 text-slate-800'
              }`}
            >
              雨刮器 {state.wipersOn ? '开' : '关'}
            </button>
          )}
        </div>
      </div>

      {/* Station Progress Strip */}
      <div className="pointer-events-auto mx-auto hidden items-center gap-2 rounded-full bg-white/85 px-4 py-1.5 shadow backdrop-blur sm:flex">
        {STATIONS.map((s) => {
          const isActive = state.currentStationId === s.id;
          return (
            <div
              key={s.id}
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-all ${
                isActive ? 'scale-105 bg-amber-400 text-slate-900 shadow' : 'text-slate-600'
              }`}
            >
              <span>{s.emoji}</span>
              <span>{s.nameZh}</span>
            </div>
          );
        })}
      </div>

      {/* Bottom Big Touch Controls */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-2xl items-center justify-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onToggleDrive}
          className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-3xl py-4 text-white shadow-xl transition active:scale-95 ${
            state.isDriving ? 'bg-rose-500 hover:bg-rose-600' : 'bg-emerald-500 hover:bg-emerald-600'
          }`}
        >
          {state.isDriving ? <Square className="h-8 w-8" /> : <Play className="h-8 w-8" />}
          <span className="text-base font-extrabold sm:text-lg">{state.isDriving ? '停车' : '开车'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleDoors}
          className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-3xl py-4 text-slate-900 shadow-xl transition active:scale-95 ${
            currentStation && !state.isDriving ? 'animate-pulse bg-amber-400' : 'bg-amber-300'
          }`}
        >
          <DoorOpen className="h-8 w-8" />
          <span className="text-base font-extrabold sm:text-lg">{state.doorsOpen ? '关门' : '开门'}</span>
        </button>

        <button
          type="button"
          onClick={onAnnounce}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-3xl bg-sky-500 py-4 text-white shadow-xl transition active:scale-95"
        >
          <Volume2 className="h-8 w-8" />
          <span className="text-base font-extrabold sm:text-lg">报站</span>
        </button>

        <button
          type="button"
          onClick={onHorn}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-3xl bg-violet-500 py-4 text-white shadow-xl transition active:scale-95"
        >
          <Megaphone className="h-8 w-8" />
          <span className="text-base font-extrabold sm:text-lg">喇叭</span>
        </button>
      </div>
    </div>
  );
}
