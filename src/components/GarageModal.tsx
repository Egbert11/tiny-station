import { X } from 'lucide-react';
import { PAINT_COLORS } from '../game/stations.ts';
import type { VehicleMode } from '../game/transitState.ts';

interface GarageModalProps {
  open: boolean;
  vehicleMode: VehicleMode;
  bodyColor: string;
  onClose: () => void;
  onSelectVehicle: (mode: VehicleMode) => void;
  onSelectColor: (hex: string, nameZh: string, nameEn: string) => void;
}

const VEHICLE_OPTIONS: { id: VehicleMode; emoji: string; label: string }[] = [
  { id: 'bus', emoji: '🚌', label: '大巴士' },
  { id: 'metro', emoji: '🚇', label: '小地铁' },
  { id: 'hotdog', emoji: '🌭', label: '热狗车' },
  { id: 'rocket', emoji: '🚀', label: '火箭车' },
];

export function GarageModal({
  open,
  vehicleMode,
  bodyColor,
  onClose,
  onSelectVehicle,
  onSelectColor,
}: GarageModalProps) {
  if (!open) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-3xl">🎨</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:scale-90"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {VEHICLE_OPTIONS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVehicle(v.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-3xl py-4 text-base font-black transition active:scale-95 ${
                  vehicleMode === v.id ? 'bg-amber-400 text-slate-900 shadow-lg ring-4 ring-amber-500' : 'bg-slate-100 text-slate-700'
                }`}
              >
                <span className="text-4xl">{v.emoji}</span>
                <span>{v.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            {PAINT_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectColor(c.hex, c.nameZh, c.nameEn)}
                style={{ backgroundColor: c.hex }}
                aria-label={c.nameZh}
                className={`h-14 flex-1 rounded-full shadow-md transition active:scale-90 ${
                  bodyColor === c.hex ? 'scale-110 ring-4 ring-slate-800' : ''
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
