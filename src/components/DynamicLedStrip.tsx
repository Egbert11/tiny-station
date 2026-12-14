import { ArrowRightLeft } from 'lucide-react';
import { findTransferLinesAtStation, type CityInfo, type StationNode, type TransitLine } from '../data/cities.ts';
import type { StationSimState } from '../game/stationSim.ts';

interface DynamicLedStripProps {
  city: CityInfo;
  line: TransitLine;
  state: StationSimState;
  onSpeakStation: (station: StationNode) => void;
  onTransferLine: (toLineId: string, stationName: string) => void;
}

export function DynamicLedStrip({
  city,
  line,
  state,
  onSpeakStation,
  onTransferLine,
}: DynamicLedStripProps) {
  const nextIndex = state.stationIndex + state.direction;

  return (
    <div className="w-full border-y-2 border-slate-200 bg-white px-3 py-2 shadow-sm sm:px-6 sm:py-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold text-slate-500 sm:text-xs">
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: line.color, color: line.textColor ?? '#ffffff' }}
            className="rounded-md px-2 py-0.5 font-black"
          >
            {line.name}
          </span>
          <span className="hidden sm:inline">点站名直接认字朗读</span>
        </div>
        <span>
          {state.riderQuest.viaTransferStation
            ? `请开到「${state.riderQuest.viaTransferStation}」点换乘`
            : '点换乘徽章可直接换线'}
        </span>
      </div>

      <div className="flex items-start justify-between gap-1 overflow-x-auto pb-1">
        {line.stations.map((st, idx) => {
          const isCurrent = idx === state.stationIndex;
          const isNext = idx === nextIndex && !state.arrivedHold;
          const isTarget =
            state.riderQuest.targetLineId === line.id && st.name === state.riderQuest.targetStationName;
          const isTransferGoal = state.riderQuest.viaTransferStation === st.name;
          const transfers = findTransferLinesAtStation(city, line.id, st.name);

          return (
            <div key={st.name} className="relative flex min-w-[66px] flex-1 flex-col items-center">
              {idx < line.stations.length - 1 && (
                <div
                  style={{ backgroundColor: line.color }}
                  className="absolute left-1/2 top-5 h-2 w-full opacity-80"
                >
                  {((state.direction === 1 && idx === state.stationIndex) ||
                    (state.direction === -1 && idx === state.stationIndex - 1)) &&
                    state.segmentProgress > 0 && (
                      <div
                        style={{
                          left: `${(state.direction === 1 ? state.segmentProgress : 1 - state.segmentProgress) * 100}%`,
                        }}
                        className="absolute -top-3.5 -translate-x-1/2 text-base drop-shadow"
                      >
                        {line.kind === 'metro' ? '🚇' : '🚌'}
                      </div>
                    )}
                </div>
              )}

              <div className="h-5 text-sm leading-none">
                {isTarget || isTransferGoal ? (
                  <span className="inline-block animate-bounce">
                    {isTransferGoal ? '🔄' : state.riderQuest.animalEmoji}
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => onSpeakStation(st)}
                className="group relative z-10 flex flex-col items-center focus:outline-none"
              >
                <div
                  style={{
                    borderColor: isTransferGoal ? '#f59e0b' : line.color,
                    backgroundColor: isCurrent ? line.color : isNext ? '#fde047' : '#ffffff',
                  }}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-4 transition-transform active:scale-90 ${
                    isCurrent
                      ? 'scale-125 shadow-md ring-2 ring-amber-300'
                      : isTransferGoal
                        ? 'scale-115 ring-4 ring-amber-300'
                        : isNext
                          ? 'animate-pulse scale-110'
                          : ''
                  }`}
                >
                  {isCurrent && <div className="h-2 w-2 rounded-full bg-white" />}
                </div>

                <span
                  className={`mt-1 text-center leading-tight transition-colors ${
                    isCurrent
                      ? 'text-sm font-black text-slate-900 sm:text-base'
                      : isTarget || isTransferGoal
                        ? 'text-xs font-black text-amber-600 sm:text-sm'
                        : 'text-xs font-bold text-slate-700'
                  }`}
                >
                  {st.name}
                </span>
              </button>

              {transfers.length > 0 && (
                <div className="mt-1 flex flex-wrap justify-center gap-1">
                  {transfers.map((tl) => {
                    const isQuestTransferTarget =
                      isTransferGoal && tl.id === state.riderQuest.targetLineId;
                    return (
                      <button
                        key={tl.id}
                        type="button"
                        onClick={() => onTransferLine(tl.id, st.name)}
                        style={{ backgroundColor: tl.color, color: tl.textColor ?? '#ffffff' }}
                        className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-black shadow transition active:scale-95 ${
                          isQuestTransferTarget ? 'animate-bounce ring-2 ring-amber-400' : ''
                        }`}
                      >
                        <ArrowRightLeft className="h-2.5 w-2.5" />
                        <span>{tl.code}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
