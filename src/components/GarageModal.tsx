import { X } from 'lucide-react';
import { PAINT_COLORS } from '../game/stations.ts';
import type { VehicleMode } from '../game/transitState.ts';

interface GarageModalProps {
  open: boolean;
  vehicleMode: VehicleMode;
  bodyColor: string;
  carCount: 1 | 2 | 3;
  onClose: () => void;
  onSelectVehicle: (mode: VehicleMode) => void;
  onSelectColor: (hex: string, nameZh: string, nameEn: string) => void;
  onSelectCarCount: (count: 1 | 2 | 3) => void;
}

const VEHICLE_OPTIONS: { id: VehicleMode; emoji: string; label: string }[] = [
  { id: 'bus', emoji: '🚌', label: '双层巴士' },
  { id: 'metro', emoji: '🚇', label: '小地铁' },
  { id: 'hotdog', emoji: '🌭', label: '热狗车' },
  { id: 'firebus', emoji: '🚒', label: '消防车' },
];

export function GarageModal({
  open,
  vehicleMode,
  bodyColor,
  carCount,
  onClose,
  onSelectVehicle,
  onSelectColor,
  onSelectCarCount,
}: GarageModalProps) {
  if (!open) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-slate-800">🎨 魔法换装车库</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-bold text-slate-600">1. 选一辆酷酷的车</div>
            <div className="grid grid-cols-2 gap-2.5">
              {VEHICLE_OPTIONS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVehicle(v.id)}
                  className={`flex items-center justify-center gap-2 rounded-2xl py-3 text-base font-extrabold transition active:scale-95 ${
                    vehicleMode === v.id ? 'bg-amber-400 text-slate-900 shadow-md ring-2 ring-amber-600' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="text-2xl">{v.emoji}</span>
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-bold text-slate-600">2. 刷喜欢的颜色</div>
            <div className="flex items-center justify-between gap-2">
              {PAINT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectColor(c.hex, c.nameZh, c.nameEn)}
                  style={{ backgroundColor: c.hex }}
                  aria-label={c.nameZh}
                  className={`h-12 flex-1 rounded-2xl shadow-md transition active:scale-95 ${
                    bodyColor === c.hex ? 'scale-105 ring-4 ring-slate-800' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-bold text-slate-600">3. 挂几节车厢</div>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onSelectCarCount(cnt)}
                  className={`rounded-2xl py-2.5 text-base font-extrabold transition active:scale-95 ${
                    carCount === cnt ? 'bg-sky-500 text-white shadow-md' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {cnt} 节
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
