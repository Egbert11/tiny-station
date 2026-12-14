import { useEffect, useState } from 'react';
import { CityScene3D } from './components/CityScene3D.tsx';
import { ControlHud } from './components/ControlHud.tsx';
import { playBoardChime, playDingDong, playHorn, speakBilingual } from './game/sound.ts';
import {
  createInitialTransitState,
  getStationById,
  stepTransit,
  toggleDoors,
  toggleDriving,
  type TransitState,
  type WeatherMode,
} from './game/transitState.ts';

const WEATHER_ORDER: readonly WeatherMode[] = ['sunny', 'rainy', 'night'];

export function App() {
  const [state, setState] = useState<TransitState>(() => createInitialTransitState());

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      setState((prev) => stepTransit(prev, dt, elapsed));
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleToggleDrive = () => {
    setState((prev) => {
      const next = toggleDriving(prev);
      if (next.isDriving) {
        playDingDong();
        const target = getStationById(next.nextStationId);
        speakBilingual(`出发去${target.nameZh}`, `Going to ${target.nameEn}`);
      }
      return next;
    });
  };

  const handleToggleDoors = () => {
    setState((prev) => {
      const next = toggleDoors(prev);
      if (next.doorsOpen && next.passengers.length !== prev.passengers.length) {
        playBoardChime(next.passengers.length);
        speakBilingual(`${next.passengers.length}`, `${next.passengers.length}`);
      } else {
        playDingDong();
      }
      return next;
    });
  };

  const handleAnnounce = () => {
    playDingDong();
    const station = state.currentStationId
      ? getStationById(state.currentStationId)
      : getStationById(state.nextStationId);
    const prefixZh = state.currentStationId ? '欢迎来到' : '下一站，';
    const prefixEn = state.currentStationId ? 'Welcome to' : 'Next stop,';
    speakBilingual(`${prefixZh}${station.nameZh}`, `${prefixEn} ${station.nameEn}`);
  };

  const handleHorn = () => {
    playHorn();
  };

  const handleToggleVehicle = () => {
    playDingDong();
    setState((prev) => ({
      ...prev,
      vehicleMode: prev.vehicleMode === 'bus' ? 'metro' : 'bus',
      bannerText: prev.vehicleMode === 'bus' ? '🚇 变身小地铁列车！' : '🚌 变身双层大巴士！',
    }));
  };

  const handleCycleWeather = () => {
    playDingDong();
    setState((prev) => {
      const idx = WEATHER_ORDER.indexOf(prev.weather);
      const nextWeather = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
      return {
        ...prev,
        weather: nextWeather,
        wipersOn: nextWeather === 'rainy',
        headlightsOn: nextWeather === 'night',
        bannerText:
          nextWeather === 'rainy'
            ? '🌧️ 下雨啦，记得打开雨刮器！'
            : nextWeather === 'night'
              ? '🌙 天黑啦，车灯亮起来！'
              : '☀️ 晴朗的好天气！',
      };
    });
  };

  const handleToggleWipers = () => {
    setState((prev) => ({ ...prev, wipersOn: !prev.wipersOn }));
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-100">
      <CityScene3D state={state} />
      <ControlHud
        state={state}
        onToggleDrive={handleToggleDrive}
        onToggleDoors={handleToggleDoors}
        onAnnounce={handleAnnounce}
        onHorn={handleHorn}
        onToggleVehicle={handleToggleVehicle}
        onCycleWeather={handleCycleWeather}
        onToggleWipers={handleToggleWipers}
      />
    </main>
  );
}

export default App;
