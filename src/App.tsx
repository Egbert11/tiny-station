import { useEffect, useRef, useState } from 'react';
import { CityScene3D } from './components/CityScene3D.tsx';
import { ControlHud } from './components/ControlHud.tsx';
import { GarageModal } from './components/GarageModal.tsx';
import {
  playHorn,
  playLandBounce,
  playResetPop,
  playRocketLaunch,
  playStarRing,
  playToyCrash,
  playTurboBoost,
  playWaterSplash,
  speakShortWord,
} from './game/sound.ts';
import {
  createInitialStuntState,
  nudgeFlightHeight,
  stepStunt,
  toggleFly,
  triggerResetProps,
  triggerTurbo,
  type JoystickInput,
  type StuntEvent,
  type StuntState,
  type VehicleMode,
} from './game/transitState.ts';

function playEventAudio(ev: StuntEvent): void {
  switch (ev.type) {
    case 'rampLaunch':
      playRocketLaunch();
      speakShortWord('起飞', 'Fly!');
      break;
    case 'skyRing':
      playStarRing(ev.ring.id);
      speakShortWord(ev.ring.colorZh, ev.ring.colorEn);
      break;
    case 'splash':
      playWaterSplash();
      break;
    case 'landed':
      playLandBounce();
      break;
    case 'turbo':
      playTurboBoost();
      break;
  }
}

export function App() {
  const [state, setState] = useState<StuntState>(() => createInitialStuntState());
  const [garageOpen, setGarageOpen] = useState(false);
  const joystickRef = useRef<JoystickInput>({ x: 0, y: 0 });
  const keysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (state.lastEvent) {
      playEventAudio(state.lastEvent);
    }
  }, [state.lastEvent]);

  useEffect(() => {
    const syncKeyboard = () => {
      let kx = 0;
      let ky = 0;
      if (keysRef.current.has('ArrowLeft') || keysRef.current.has('KeyA')) kx -= 1;
      if (keysRef.current.has('ArrowRight') || keysRef.current.has('KeyD')) kx += 1;
      if (keysRef.current.has('ArrowUp') || keysRef.current.has('KeyW')) ky += 1;
      if (keysRef.current.has('ArrowDown') || keysRef.current.has('KeyS')) ky -= 1;
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        joystickRef.current = { x: kx / len, y: ky / len };
      } else {
        joystickRef.current = { x: 0, y: 0 };
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      syncKeyboard();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncKeyboard();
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
      setState((prev) => stepStunt(prev, dt, joystickRef.current));
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleJoystickChange = (input: JoystickInput) => {
    joystickRef.current = input;
  };

  const handleToggleFly = () => {
    setState((prev) => toggleFly(prev));
  };

  const handleNudgeHeight = (delta: number) => {
    setState((prev) => nudgeFlightHeight(prev, delta));
  };

  const handleTurbo = () => {
    setState((prev) => triggerTurbo(prev));
  };

  const handleHornCelebrate = () => {
    playHorn();
    setState((prev) => ({
      ...prev,
      celebrateBurstCounter: prev.celebrateBurstCounter + 1,
    }));
  };

  const handleResetToys = () => {
    playResetPop();
    setState((prev) => triggerResetProps(prev));
  };

  const handleToyHit = () => {
    playToyCrash();
    setState((prev) => ({
      ...prev,
      stars: prev.stars + 1,
    }));
  };

  const handleSelectVehicle = (mode: VehicleMode) => {
    playHorn();
    setState((prev) => ({ ...prev, vehicleMode: mode }));
    setGarageOpen(false);
  };

  const handleSelectColor = (hex: string, nameZh: string, nameEn: string) => {
    playResetPop();
    speakShortWord(nameZh, nameEn);
    setState((prev) => ({ ...prev, bodyColor: hex }));
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-200">
      <CityScene3D state={state} onToyHit={handleToyHit} />
      <ControlHud
        state={state}
        onJoystickChange={handleJoystickChange}
        onToggleFly={handleToggleFly}
        onNudgeHeight={handleNudgeHeight}
        onTurbo={handleTurbo}
        onHornCelebrate={handleHornCelebrate}
        onResetToys={handleResetToys}
        onOpenGarage={() => setGarageOpen(true)}
      />
      <GarageModal
        open={garageOpen}
        vehicleMode={state.vehicleMode}
        bodyColor={state.bodyColor}
        onClose={() => setGarageOpen(false)}
        onSelectVehicle={handleSelectVehicle}
        onSelectColor={handleSelectColor}
      />
    </main>
  );
}

export default App;
