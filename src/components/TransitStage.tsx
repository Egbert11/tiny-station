import { Sparkles, Volume2 } from 'lucide-react';
import { getLineById, type CityInfo, type StationNode, type TransitLine } from '../data/cities.ts';
import type { StationSimState } from '../game/stationSim.ts';

interface TransitStageProps {
  city: CityInfo;
  line: TransitLine;
  currentStation: StationNode;
  nextStation: StationNode;
  state: StationSimState;
  onSpeakStation: (st: StationNode) => void;
  onSpeakQuest: () => void;
  onClickPassingTrain: (passingLine: TransitLine) => void;
  onClickLandmark: (station: StationNode) => void;
}

export function TransitStage({
  city,
  line,
  currentStation,
  nextStation,
  state,
  onSpeakStation,
  onSpeakQuest,
  onClickPassingTrain,
  onClickLandmark,
}: TransitStageProps) {
  const isAtStation = state.arrivedHold || state.segmentProgress < 0.04;
  const isMoving = !state.doorsOpen && (state.speed > 0.05 || state.autoCruise) && state.segmentProgress > 0;
  const activeStation = state.segmentProgress > 0.55 ? nextStation : currentStation;
  const env = activeStation.environment ?? (line.kind === 'bus' ? 'street' : 'underground');

  const isSpecialActive = state.useSpecialVehicle && state.unlockedSpecialCities.includes(city.id);
  const special = city.specialVehicle;
  const vehiclePrimaryColor = isSpecialActive ? special.color : line.color;

  const passingLine = state.windowEvents.passingTrainLineId
    ? getLineById(city, state.windowEvents.passingTrainLineId)
    : null;
  const passingRatio = Math.max(0, Math.min(1, (state.segmentProgress - 0.18) / 0.44));
  const showLandmarkCard = isMoving && state.segmentProgress >= 0.45 && state.segmentProgress < 0.96;

  const bgGradient =
    env === 'underground'
      ? 'from-slate-900 via-slate-800 to-slate-700'
      : env === 'elevated'
        ? 'from-sky-400 via-sky-200 to-emerald-100'
        : 'from-sky-300 via-amber-50 to-emerald-100';

  const scrollOffset = (state.segmentProgress * 720) % 120;

  return (
    <div
      className={`relative flex w-full flex-1 flex-col justify-between overflow-hidden bg-gradient-to-b ${bgGradient} transition-colors duration-500`}
    >
      {/* Background Scenery / Tunnel Lights */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {env === 'underground' ? (
          <div className="flex h-full items-center justify-around opacity-40">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                style={{ transform: `translateX(${-((scrollOffset + i * 24) % 120) + 10}vw)` }}
                className="h-24 w-4 rounded-full bg-amber-200/70 blur-[1px]"
              />
            ))}
          </div>
        ) : (
          <div className="flex h-full items-end justify-around pb-20 opacity-35">
            {['🏙️', '🌳', '🏢', city.emoji, '🌳', '🏘️'].map((icon, i) => (
              <span
                key={i}
                style={{ transform: `translateX(${-((scrollOffset + i * 18) % 110) + 10}vw)` }}
                className="text-5xl sm:text-6xl"
              >
                {icon}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Top Floating Quest Bubble (Real Cross-Line Transfer Support) */}
      <div className="relative z-20 flex items-start justify-between gap-2 px-3 pt-2.5 sm:px-6 sm:pt-3">
        <button
          type="button"
          onClick={onSpeakQuest}
          className="flex items-center gap-2 rounded-2xl bg-white/95 px-3 py-1.5 shadow-lg ring-2 ring-amber-400 transition active:scale-95 sm:gap-2.5 sm:px-4 sm:py-2"
        >
          <span className="text-2xl sm:text-3xl">{state.riderQuest.animalEmoji}</span>
          <div className="text-left">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <span>我想去：</span>
              <span
                style={{ backgroundColor: state.riderQuest.targetLineColor }}
                className="rounded px-1.5 py-0.5 text-[10px] font-black text-white"
              >
                {state.riderQuest.targetLineCode}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-base font-black text-slate-900 sm:text-xl">
              <span>{state.riderQuest.targetStationName}</span>
              <Volume2 className="h-4 w-4 text-amber-500" />
            </div>
            {state.riderQuest.viaTransferStation && (
              <div className="text-[11px] font-extrabold text-amber-600">
                🔄 先开到「{state.riderQuest.viaTransferStation}」换乘
              </div>
            )}
          </div>
        </button>

        <div className="rounded-2xl bg-white/90 px-3 py-1.5 text-right shadow-md sm:px-3.5 sm:py-2">
          <div className="text-[10px] font-bold text-slate-500 sm:text-[11px]">行驶方向</div>
          <div className="text-xs font-black text-slate-800 sm:text-sm">
            往 {line.stations[state.direction === 1 ? line.stations.length - 1 : 0].name} →
          </div>
        </div>
      </div>

      {/* Center Station Signboard + Interactive Window Events */}
      <div className="relative z-20 flex flex-col items-center gap-2 px-4">
        <button
          type="button"
          onClick={() => onSpeakStation(activeStation)}
          style={{ borderColor: line.color }}
          className={`group flex flex-col items-center rounded-3xl border-4 bg-white/95 px-6 py-2.5 shadow-2xl transition-all active:scale-95 sm:px-10 sm:py-3.5 ${
            isAtStation ? 'scale-100' : 'scale-95 opacity-95'
          }`}
        >
          <div className="mb-0.5 flex items-center gap-2 text-xs font-extrabold text-slate-500">
            <span
              style={{ backgroundColor: line.color, color: line.textColor ?? '#ffffff' }}
              className="rounded-full px-2.5 py-0.5 font-black"
            >
              {city.name} · {line.code}
            </span>
            <span>{isAtStation ? '本站到达' : '正在开往'}</span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="text-2xl sm:text-4xl">{activeStation.emoji}</span>
            <span className="text-3xl font-black tracking-wide text-slate-900 sm:text-5xl">
              {activeStation.name}
            </span>
            <Volume2 className="h-5 w-5 text-slate-400 group-hover:text-sky-500 sm:h-6 sm:w-6" />
          </div>

          <div className="mt-0.5 flex items-center gap-2 text-[11px] font-bold text-slate-500 sm:text-sm">
            <span>{activeStation.pinyin}</span>
            <span>·</span>
            <span>{activeStation.en}</span>
          </div>
        </button>

        {/* Mid-journey Clickable Passing Train OR Window Landmark! */}
        <div className="relative flex h-12 w-full max-w-2xl items-center justify-center">
          {passingLine && isMoving && (
            <button
              type="button"
              onClick={() => onClickPassingTrain(passingLine)}
              style={{
                left: `${85 - passingRatio * 75}%`,
                backgroundColor: passingLine.color,
                color: passingLine.textColor ?? '#ffffff',
              }}
              className={`absolute flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-black shadow-xl ring-2 ring-white transition active:scale-90 sm:text-sm ${
                state.windowEvents.passingTrainClicked ? 'opacity-65' : 'animate-pulse'
              }`}
            >
              <span className="text-lg">{passingLine.kind === 'metro' ? '🚆' : '🚌'}</span>
              <span>{passingLine.code}</span>
              <span>{state.windowEvents.passingTrainClicked ? '鸣笛成功⭐' : '点我会车鸣笛!'}</span>
            </button>
          )}

          {showLandmarkCard && !passingLine && (
            <button
              type="button"
              onClick={() => onClickLandmark(nextStation)}
              className={`flex items-center gap-2 rounded-full bg-amber-300 px-4 py-1.5 text-xs font-black text-slate-900 shadow-xl ring-2 ring-white transition active:scale-95 sm:text-sm ${
                state.windowEvents.landmarkBonusClicked ? 'opacity-70' : 'animate-bounce'
              }`}
            >
              <span className="text-lg">{nextStation.emoji}</span>
              <span>
                {state.windowEvents.landmarkBonusClicked
                  ? `已打卡地标 ${nextStation.name} ⭐`
                  : `窗外地标：点我看${nextStation.name}!`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom 2.5D Platform + Vehicle (with Special City Train Upgrade!) */}
      <div className="relative mt-auto h-28 w-full shrink-0 sm:h-38">
        <div
          className={`absolute inset-x-0 bottom-0 h-8 border-t-4 sm:h-12 ${
            line.kind === 'metro' ? 'border-yellow-400 bg-slate-700' : 'border-slate-300 bg-slate-600'
          }`}
        />

        <div className="relative mx-auto flex h-full max-w-2xl items-end justify-center px-4 pb-5 sm:pb-8">
          {line.kind === 'metro' || isSpecialActive ? (
            <div
              style={{
                borderColor: isSpecialActive ? special.accentColor : '#1e293b',
              }}
              className={`relative flex h-24 w-full max-w-xl items-center justify-around overflow-hidden rounded-t-3xl border-4 shadow-2xl sm:h-30 ${
                isSpecialActive ? 'bg-slate-900 text-white' : 'bg-slate-100'
              }`}
            >
              <div style={{ backgroundColor: vehiclePrimaryColor }} className="absolute inset-x-0 top-0 h-4" />
              <div
                style={{ backgroundColor: isSpecialActive ? special.accentColor : vehiclePrimaryColor }}
                className="absolute inset-x-0 bottom-0 h-3"
              />

              {isSpecialActive && (
                <div className="absolute top-0.5 flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-black text-slate-900 shadow">
                  <Sparkles className="h-3 w-3" />
                  <span>{special.emoji} {special.name}</span>
                </div>
              )}

              <div className="flex h-14 w-20 items-center justify-center rounded-xl border-2 border-slate-400 bg-sky-100 text-3xl shadow-inner sm:h-16 sm:w-24">
                {state.riderQuest.animalEmoji}
              </div>

              <div className="relative flex h-20 w-28 items-center justify-center overflow-hidden rounded-t-xl border-2 border-slate-700 bg-amber-50 sm:h-24 sm:w-32">
                <div className="text-center">
                  <div className="text-2xl">{isAtStation ? currentStation.emoji : isSpecialActive ? special.emoji : '🚇'}</div>
                  <div className="text-[10px] font-black text-slate-600">
                    {state.doorsOpen ? '请上下车' : isMoving ? '行驶中' : '已关门'}
                  </div>
                </div>
                <div
                  style={{ transform: `translateX(${state.doorsOpen ? '-92%' : '0%'})` }}
                  className="absolute inset-y-0 left-0 w-1/2 border-r border-slate-600 bg-sky-300/65 transition-transform duration-500"
                />
                <div
                  style={{ transform: `translateX(${state.doorsOpen ? '92%' : '0%'})` }}
                  className="absolute inset-y-0 right-0 w-1/2 border-l border-slate-600 bg-sky-300/65 transition-transform duration-500"
                />
              </div>

              <div className="flex h-14 w-20 items-center justify-center rounded-xl border-2 border-slate-400 bg-sky-100 text-2xl shadow-inner sm:h-16 sm:w-24">
                {isSpecialActive ? special.emoji : isAtStation ? '✨' : '💨'}
              </div>
            </div>
          ) : (
            <div
              style={{ backgroundColor: line.color }}
              className="relative flex h-24 w-full max-w-lg items-center justify-around overflow-hidden rounded-t-[2rem] border-4 border-slate-800 shadow-2xl sm:h-30"
            >
              <div className="absolute top-1.5 rounded-full bg-slate-900 px-3 py-0.5 text-[11px] font-black text-amber-300">
                {line.code} · 下一站 {nextStation.name}
              </div>

              <div className="mt-4 flex h-12 w-20 items-center justify-center rounded-xl border-2 border-slate-800 bg-sky-100 text-3xl sm:h-14">
                {state.riderQuest.animalEmoji}
              </div>

              <div className="relative mt-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-t-xl border-2 border-slate-800 bg-amber-50">
                <span className="text-2xl">{currentStation.emoji}</span>
                <div
                  style={{ transform: `translateX(${state.doorsOpen ? '-95%' : '0%'})` }}
                  className="absolute inset-0 border-r-2 border-slate-800 bg-sky-300/75 transition-transform duration-500"
                />
              </div>

              <div className="mt-4 flex h-12 w-20 items-center justify-center rounded-xl border-2 border-slate-800 bg-sky-100 text-2xl sm:h-14">
                🚌
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
