import confetti from 'canvas-confetti';
import { BookOpen, TrainFront } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CityLineDrawer } from './components/CityLineDrawer.tsx';
import { DriverConsole } from './components/DriverConsole.tsx';
import { DynamicLedStrip } from './components/DynamicLedStrip.tsx';
import { StationAtlas } from './components/StationAtlas.tsx';
import { TransitStage } from './components/TransitStage.tsx';
import { getCityById, getLineById, type CityInfo, type StationNode, type TransitLine } from './data/cities.ts';
import {
  clickPassingTrain,
  clickWindowLandmark,
  createInitialSimState,
  getNextStationIndex,
  selectCityOrLine,
  stepStationSim,
  toggleStationDoors,
  type StationEvent,
  type StationSimState,
} from './game/stationSim.ts';
import {
  playArrivalChime,
  playDoorSafetyBeep,
  playSuccessFanfare,
  playTransitBell,
  speakStation,
} from './utils/audio.ts';

const STORAGE_KEY = 'tiny-station-unlocked-v1';

function loadUnlocked(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function App() {
  const [sim, setSim] = useState<StationSimState>(() => createInitialSimState(loadUnlocked()));
  const [mode, setMode] = useState<'drive' | 'atlas'>('drive');
  const [pickerOpen, setPickerOpen] = useState(false);

  const city = getCityById(sim.cityId);
  const line = getLineById(city, sim.lineId);
  const currentStation = line.stations[sim.stationIndex] ?? line.stations[0];
  const { nextIndex } = getNextStationIndex(line, sim.stationIndex, sim.direction);
  const nextStation = line.stations[nextIndex] ?? currentStation;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sim.unlockedKeys));
    } catch {
      // Ignore storage quota errors
    }
  }, [sim.unlockedKeys]);

  useEffect(() => {
    if (!sim.lastEvent) return;
    const ev: StationEvent = sim.lastEvent;

    if (ev.type === 'arrived') {
      playArrivalChime();
      speakStation(`${ev.station.name}站到了`, `Arriving at ${ev.station.en}`, {
        cantonese: sim.cantoneseEnabled && ev.city.supportsCantonese,
      });
    } else if (ev.type === 'doorsOpened') {
      if (ev.newlyUnlockedCity) {
        playSuccessFanfare();
        void confetti({ particleCount: 95, spread: 90, origin: { y: 0.6 } });
        speakStation(
          `恭喜解锁${ev.newlyUnlockedCity.specialVehicle.name}`,
          `Unlocked ${ev.newlyUnlockedCity.specialVehicle.en}`,
          { cantonese: false },
        );
      } else if (ev.delivered) {
        playSuccessFanfare();
        void confetti({ particleCount: 65, spread: 75, origin: { y: 0.65 } });
        speakStation(`送到啦，欢迎来到${ev.station.name}`, `Welcome to ${ev.station.en}`, {
          cantonese: sim.cantoneseEnabled && city.supportsCantonese,
        });
      } else {
        playTransitBell(line.kind === 'bus');
        speakStation(`${ev.station.name}`, ev.station.en, {
          cantonese: sim.cantoneseEnabled && city.supportsCantonese,
        });
      }
    } else if (ev.type === 'transferred') {
      playArrivalChime();
      speakStation(`已换乘${ev.toLine.name}`, `Transferred to ${ev.toLine.code}`, {
        cantonese: false,
      });
    }
  }, [sim.lastEvent, sim.cantoneseEnabled, city.supportsCantonese, line.kind]);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSim((prev) => stepStationSim(prev, dt));
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleSpeakStation = (st: StationNode) => {
    playTransitBell(line.kind === 'bus');
    speakStation(`${st.name}站`, st.en, {
      cantonese: sim.cantoneseEnabled && city.supportsCantonese,
    });
  };

  const handleSpeakQuest = () => {
    const q = sim.riderQuest;
    const targetLine = getLineById(city, q.targetLineId);
    const targetSt = targetLine.stations.find((s) => s.name === q.targetStationName) ?? nextStation;
    const hint = q.viaTransferStation ? `先到${q.viaTransferStation}换乘${targetLine.code}，` : '';
    speakStation(`${hint}我要去${targetSt.name}`, `Going to ${targetSt.en}`, {
      cantonese: false,
    });
  };

  const handleClickPassingTrain = (passingLine: TransitLine) => {
    playTransitBell(passingLine.kind === 'bus');
    speakStation(`遇到${passingLine.code}`, passingLine.code, { cantonese: false });
    setSim((prev) => clickPassingTrain(prev));
  };

  const handleClickLandmark = (st: StationNode) => {
    playSuccessFanfare();
    speakStation(`${st.name}，${st.fact}`, st.en, { cantonese: false, zhOnly: true });
    setSim((prev) => clickWindowLandmark(prev));
  };

  const handleToggleDoors = () => {
    if (sim.doorsOpen) {
      playDoorSafetyBeep();
    }
    setSim((prev) => toggleStationDoors(prev));
  };

  const handleAutoToNextStop = () => {
    if (sim.doorsOpen) {
      playDoorSafetyBeep();
    } else {
      playTransitBell(line.kind === 'bus');
    }
    const { nextIndex: nIdx } = getNextStationIndex(line, sim.stationIndex, sim.direction);
    const upcoming = line.stations[nIdx] ?? currentStation;
    speakStation(`下一站，${upcoming.name}`, `Next stop, ${upcoming.en}`, {
      cantonese: sim.cantoneseEnabled && city.supportsCantonese,
    });

    setSim((prev) => ({
      ...prev,
      doorsOpen: false,
      autoCruise: true,
    }));
  };

  const handleSpeedChange = (speed: number) => {
    setSim((prev) => ({
      ...prev,
      speed,
      autoCruise: false,
    }));
  };

  const handleSelectCityLine = (cityId: CityInfo['id'], lineId: string) => {
    playTransitBell(false);
    setSim((prev) => selectCityOrLine(prev, cityId, lineId));
  };

  const handleTransferLine = (toLineId: string, stationName: string) => {
    setSim((prev) => selectCityOrLine(prev, prev.cityId, toLineId, stationName));
  };

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 shadow-xs sm:px-6 sm:py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🚇</span>
          <div>
            <h1 className="text-base font-black text-slate-900 sm:text-lg">小小站长 · Tiny Station</h1>
            <p className="hidden text-[11px] font-bold text-slate-400 sm:block">
              已点亮 {sim.unlockedKeys.length} 个城市站点 · 已解锁 {sim.unlockedSpecialCities.length}/6 特种列车 · ⭐ {sim.stars}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('drive')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-black transition active:scale-95 sm:px-4 sm:py-2 sm:text-sm ${
              mode === 'drive' ? 'bg-sky-500 text-white shadow' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <TrainFront className="h-4 w-4" />
            <span>开列车/公交</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('atlas')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-black transition active:scale-95 sm:px-4 sm:py-2 sm:text-sm ${
              mode === 'atlas' ? 'bg-amber-400 text-slate-900 shadow' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>认字图鉴</span>
          </button>
        </div>
      </header>

      {mode === 'drive' ? (
        <main className="flex flex-1 flex-col overflow-hidden">
          <TransitStage
            city={city}
            line={line}
            currentStation={currentStation}
            nextStation={nextStation}
            state={sim}
            onSpeakStation={handleSpeakStation}
            onSpeakQuest={handleSpeakQuest}
            onClickPassingTrain={handleClickPassingTrain}
            onClickLandmark={handleClickLandmark}
          />
          <DynamicLedStrip
            city={city}
            line={line}
            state={sim}
            onSpeakStation={handleSpeakStation}
            onTransferLine={handleTransferLine}
          />
          <DriverConsole
            city={city}
            line={line}
            state={sim}
            onOpenCityPicker={() => setPickerOpen(true)}
            onToggleCantonese={() => setSim((p) => ({ ...p, cantoneseEnabled: !p.cantoneseEnabled }))}
            onToggleSpecialVehicle={() => setSim((p) => ({ ...p, useSpecialVehicle: !p.useSpecialVehicle }))}
            onToggleDoors={handleToggleDoors}
            onReannounce={() => handleSpeakStation(sim.arrivedHold ? currentStation : nextStation)}
            onSpeedChange={handleSpeedChange}
            onAutoToNextStop={handleAutoToNextStop}
          />
        </main>
      ) : (
        <StationAtlas
          unlockedKeys={sim.unlockedKeys}
          cantoneseEnabled={sim.cantoneseEnabled}
          onEarnStar={() => setSim((p) => ({ ...p, stars: p.stars + 1 }))}
        />
      )}

      <CityLineDrawer
        open={pickerOpen}
        currentCityId={sim.cityId}
        currentLineId={sim.lineId}
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelectCityLine}
      />
    </div>
  );
}

export default App;
