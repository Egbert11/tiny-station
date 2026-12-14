import { useCallback, useEffect, useState } from 'react';
import { CityScene3D } from './components/CityScene3D.tsx';
import { DashboardHud } from './components/DashboardHud.tsx';
import {
  playBoardingHappy,
  playBridgeLower,
  playBubbleScrub,
  playBusHorn,
  playDoorChime,
  playDropoffFanfare,
  playDuckQuack,
  playFuelGlug,
  playMudSplat,
  playRocketFly,
  setBusRadioPlaying,
  speakBilingual,
} from './game/sound.ts';
import {
  createInitialBusState,
  honkAtCrosswalk,
  lowerDrawbridge,
  pumpFuel,
  scrubCarWash,
  stepBus,
  toggleBusDoors,
  type BusEvent,
  type BusState,
  type WeatherMode,
} from './game/transitState.ts';

const WEATHER_ORDER: readonly WeatherMode[] = ['sunny', 'rainy', 'night'];

function playBusAudio(ev: BusEvent): void {
  switch (ev.type) {
    case 'boarded':
      if (ev.droppedCount > 0) {
        playDropoffFanfare();
      } else {
        playBoardingHappy();
      }
      speakBilingual(ev.stop.nameZh, ev.stop.nameEn);
      break;
    case 'mudSplat':
      playMudSplat();
      break;
    case 'washedClean':
      playDropoffFanfare();
      speakBilingual('洗干净啦', 'Clean!');
      break;
    case 'fueledFull':
      playDropoffFanfare();
      speakBilingual('加满油啦', 'Full tank!');
      break;
    case 'bridgeOpened':
      playBridgeLower();
      break;
    case 'duckHonked':
      playDuckQuack();
      break;
    case 'flyToggle':
      if (ev.flying) playRocketFly();
      else playDoorChime();
      break;
  }
}

export function App() {
  const [state, setState] = useState<BusState>(() => createInitialBusState());
  const [radioOn, setRadioOn] = useState(false);

  useEffect(() => {
    if (state.lastEvent) {
      playBusAudio(state.lastEvent);
    }
  }, [state.lastEvent]);

  useEffect(() => {
    return () => setBusRadioPlaying(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') setState((p) => ({ ...p, throttle: 1, autoDrive: false }));
      if (e.code === 'ArrowDown' || e.code === 'KeyS') setState((p) => ({ ...p, throttle: -1, autoDrive: false }));
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') setState((p) => ({ ...p, steer: -1 }));
      if (e.code === 'ArrowRight' || e.code === 'KeyD') setState((p) => ({ ...p, steer: 1 }));
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowDown' || e.code === 'KeyS') {
        setState((p) => ({ ...p, throttle: 0 }));
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        setState((p) => ({ ...p, steer: 0 }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setState((prev) => stepBus(prev, dt));
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleSteerChange = (steer: number) => {
    setState((prev) => ({ ...prev, steer }));
  };

  const handleHonk = () => {
    playBusHorn();
    setState((prev) => honkAtCrosswalk(prev));
  };

  const handlePedalChange = (throttle: number) => {
    setState((prev) => ({
      ...prev,
      throttle,
      autoDrive: throttle !== 0 ? false : prev.autoDrive,
    }));
  };

  const handleToggleAutoDrive = () => {
    playDoorChime();
    setState((prev) => ({ ...prev, autoDrive: !prev.autoDrive, doorsOpen: false }));
  };

  const handleToggleDoors = () => {
    playDoorChime();
    setState((prev) => toggleBusDoors(prev));
  };

  const handleToggleWipers = () => {
    playDoorChime();
    setState((prev) => ({ ...prev, wipersOn: !prev.wipersOn }));
  };

  const handleToggleLights = () => {
    playDoorChime();
    setState((prev) => ({ ...prev, headlightsOn: !prev.headlightsOn }));
  };

  const handleToggleRadio = () => {
    setRadioOn((prev) => {
      const next = !prev;
      setBusRadioPlaying(next);
      return next;
    });
  };

  const handleCycleWeather = () => {
    playDoorChime();
    setState((prev) => {
      const idx = WEATHER_ORDER.indexOf(prev.weather);
      const next = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
      return {
        ...prev,
        weather: next,
        wipersOn: next === 'rainy',
        headlightsOn: next === 'night',
      };
    });
  };

  const handleToggleFly = () => {
    setState((prev) => {
      const flying = !prev.isFlying;
      return {
        ...prev,
        isFlying: flying,
        lastEvent: { type: 'flyToggle', flying },
      };
    });
  };

  const handlePumpFuel = useCallback((amount: number) => {
    playFuelGlug();
    setState((prev) => pumpFuel(prev, amount));
  }, []);

  const handleScrubWash = useCallback((amount: number) => {
    playBubbleScrub();
    setState((prev) => scrubCarWash(prev, amount));
  }, []);

  const handleLowerBridge = useCallback(() => {
    setState((prev) => lowerDrawbridge(prev));
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-200">
      <CityScene3D state={state} />
      <DashboardHud
        state={state}
        radioOn={radioOn}
        onSteerChange={handleSteerChange}
        onHonk={handleHonk}
        onPedalChange={handlePedalChange}
        onToggleAutoDrive={handleToggleAutoDrive}
        onToggleDoors={handleToggleDoors}
        onToggleWipers={handleToggleWipers}
        onToggleLights={handleToggleLights}
        onToggleRadio={handleToggleRadio}
        onCycleWeather={handleCycleWeather}
        onToggleFly={handleToggleFly}
        onPumpFuel={handlePumpFuel}
        onScrubWash={handleScrubWash}
        onLowerBridge={handleLowerBridge}
      />
    </main>
  );
}

export default App;
