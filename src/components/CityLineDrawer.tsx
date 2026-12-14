import { Bus, TrainFront, X } from 'lucide-react';
import { CITIES, type CityInfo } from '../data/cities.ts';

interface CityLineDrawerProps {
  open: boolean;
  currentCityId: CityInfo['id'];
  currentLineId: string;
  onClose: () => void;
  onSelect: (cityId: CityInfo['id'], lineId: string) => void;
}

export function CityLineDrawer({ open, currentCityId, currentLineId, onClose, onSelect }: CityLineDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-800">🗺️ 选择城市与地铁 / 公交线路</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          {CITIES.map((city) => (
            <div
              key={city.id}
              className={`rounded-2xl border-2 p-4 ${
                city.id === currentCityId ? 'border-sky-400 bg-sky-50/50' : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-lg font-black text-slate-900">
                  <span className="text-2xl">{city.emoji}</span>
                  <span>{city.name}</span>
                  <span className="text-xs font-bold text-slate-400">{city.en}</span>
                </div>
                <span className="text-xs font-bold text-slate-500">{city.lines.length} 条线</span>
              </div>

              <div className="space-y-2">
                {city.lines.map((line) => {
                  const selected = line.id === currentLineId;
                  return (
                    <button
                      key={line.id}
                      type="button"
                      onClick={() => {
                        onSelect(city.id, line.id);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition active:scale-98 ${
                        selected ? 'bg-white shadow-md ring-2 ring-sky-500' : 'bg-white/80 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          style={{ backgroundColor: line.color, color: line.textColor ?? '#ffffff' }}
                          className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black"
                        >
                          {line.kind === 'metro' ? <TrainFront className="h-3.5 w-3.5" /> : <Bus className="h-3.5 w-3.5" />}
                          <span>{line.code}</span>
                        </span>
                        <div>
                          <div className="text-sm font-extrabold text-slate-800">{line.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {line.stations[0].name} ↔ {line.stations[line.stations.length - 1].name} ({line.stations.length}站)
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
