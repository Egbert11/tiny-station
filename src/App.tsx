import { useEffect, useRef, useState } from 'react';
import { CityScene3D, type EasterEggKind } from './components/CityScene3D.tsx';
import { ControlHud } from './components/ControlHud.tsx';
import { GarageModal } from './components/GarageModal.tsx';
import {
  playBoardChime,
  playBoxCrash,
  playBubbleWash,
  playDingDong,
  playFireAlarm,
  playHorn,
  playRocketLaunch,
  playStarReward,
  playWaterSpray,
  speakBilingual,
} from './game/sound.ts';
import { STATIONS } from './game/stations.ts';
import {
  createInitialTransitState,
  getContextAction,
  nudgeAltitude,
  stepTransit,
  toggleFlyMode,
  triggerContextAction,
  type GameFeedbackEvent,
  type JoystickInput,
  type TransitState,
  type VehicleMode,
  type WeatherMode,
} from './game/transitState.ts';

const WEATHER_ORDER: readonly WeatherMode[] = ['sunny', 'rainy', 'night'];

function playFeedback(ev: GameFeedbackEvent): void {
  switch (ev.type) {
    case 'ramp':
      playRocketLaunch();
      speakBilingual('起飞啦', 'Fly high!');
      break;
    case 'ring':
      playStarReward();
      speakBilingual(`${ev.ring.colorZh}，${ev.ring.numberZh}`, `${ev.ring.colorEn}, ${ev.ring.numberEn}`);
      break;
    case 'mud':
      playBoxCrash();
      break;
    case 'washed':
      playBubbleWash();
      speakBilingual('洗得亮晶晶', 'Clean and shiny!');
      break;
    case 'charged':
      playStarReward();
      speakBilingual('充满电啦', 'Full power!');
      break;
    case 'extinguished':
      playWaterSpray();
      playStarReward();
      speakBilingual('火扑灭啦，好棒', 'Fire out, great job!');
      break;
    case 'boarded':
      playBoardChime(ev.count);
      speakBilingual(`${ev.count}`, `${ev.station.nameEn}, ${ev.count}`);
      break;
    case 'yielded':
      playStarReward();
      break;
  }
}

export function App() {
  const [state, setState] = useState<TransitState>(() => createInitialTransitState());
  const [garageOpen, setGarageOpen] = useState(false);
  const joystickRef = useRef<JoystickInput>({ x: 0, y: 0 });
  const keysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const syncKeyboardJoystick = () => {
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
      syncKeyboardJoystick();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncKeyboardJoystick();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (state.lastEvent) {
      playFeedback(state.lastEvent);
    }
  }, [state.lastEvent]);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      setState((prev) => stepTransit(prev, dt, joystickRef.current, elapsed));
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleJoystickChange = (input: JoystickInput) => {
    joystickRef.current = input;
  };

  const handleToggleFly = () => {
    if (state.isFlying) {
      playDingDong();
    }
    setState((prev) => toggleFlyMode(prev));
  };

  const handleNudgeAltitude = (delta: number) => {
    playDingDong();
    setState((prev) => nudgeAltitude(prev, delta));
  };

  const handleSmartAction = () => {
    const currentKind = getContextAction(state).kind;
    if (currentKind === 'horn') {
      playHorn();
      const nearest = STATIONS.find((s) => s.id === state.currentStationId) ?? STATIONS[0];
      speakBilingual(`嘀嘀！去${nearest.nameZh}`, `Beep beep! ${nearest.nameEn}`);
      return;
    }
    if (currentKind === 'door' || currentKind === 'bridge') {
      playDingDong();
    }
    setState((prev) => triggerContextAction(prev));
  };

  const handleToggleAutoCruise = () => {
    playDingDong();
    setState((prev) => ({
      ...prev,
      doorsOpen: false,
      isAutoCruise: !prev.isAutoCruise,
      bannerText: !prev.isAutoCruise ? '🤖 自动巡航开始啦！' : '🕹️ 切换到手动驾驶！',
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
            ? '🌧️ 下雨啦，雨刮器沙沙响！'
            : nextWeather === 'night'
              ? '🌙 天黑啦，车灯亮起来！'
              : '☀️ 晴朗的好天气！',
      };
    });
  };

  const handleEasterEgg = (egg: EasterEggKind) => {
    switch (egg) {
      case 'giraffe':
        playStarReward();
        speakBilingual('长颈鹿', 'Giraffe!');
        setState((prev) => ({ ...prev, bannerText: '🦒 点到长颈鹿啦！Giraffe!' }));
        break;
      case 'tree':
        playDingDong();
        speakBilingual('苹果树', 'Apple tree!');
        setState((prev) => ({ ...prev, bannerText: '🍎 摇晃苹果树啦！Apple tree!' }));
        break;
      case 'cloud':
        handleCycleWeather();
        break;
      case 'trafficLight':
        playDingDong();
        setState((prev) => ({
          ...prev,
          trafficLightRed: !prev.trafficLightRed,
          bannerText: !prev.trafficLightRed ? '🔴 红灯亮了，停一停！' : '🟢 绿灯亮了，走起！',
        }));
        break;
      case 'fireStation':
        playFireAlarm();
        speakBilingual('消防警铃响啦', 'Fire alarm!');
        setState((prev) => ({
          ...prev,
          fireActive: true,
          bannerText: '🚒 消防警铃响啦！快去着火小屋喷水灭火！',
        }));
        break;
      case 'bridge':
        playDingDong();
        setState((prev) => ({
          ...prev,
          bridgeDown: !prev.bridgeDown,
          bannerText: !prev.bridgeDown ? '🌉 吊桥放下啦！' : '🌉 吊桥升起来啦！',
        }));
        break;
      case 'switch':
        playDingDong();
        setState((prev) => ({
          ...prev,
          useShortcutBranch: !prev.useShortcutBranch,
          bannerText: !prev.useShortcutBranch ? '🔀 切换到内圈小路！' : '🔀 切换到外圈大路！',
        }));
        break;
    }
  };

  const handlePropHit = () => {
    playBoxCrash();
    setState((prev) => ({
      ...prev,
      starsEarned: prev.starsEarned + 1,
      bannerText: '💥 哗啦！撞飞积木啦！',
    }));
  };

  const handleSelectVehicle = (mode: VehicleMode) => {
    playDingDong();
    setState((prev) => ({ ...prev, vehicleMode: mode }));
  };

  const handleSelectColor = (hex: string, nameZh: string, nameEn: string) => {
    playStarReward();
    speakBilingual(nameZh, nameEn);
    setState((prev) => ({ ...prev, bodyColor: hex }));
  };

  const handleSelectCarCount = (count: 1 | 2 | 3) => {
    playBoardChime(count);
    setState((prev) => ({ ...prev, carCount: count }));
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-100">
      <CityScene3D state={state} onEasterEgg={handleEasterEgg} onPropHit={handlePropHit} />
      <ControlHud
        state={state}
        onJoystickChange={handleJoystickChange}
        onToggleFly={handleToggleFly}
        onNudgeAltitude={handleNudgeAltitude}
        onSmartAction={handleSmartAction}
        onToggleAutoCruise={handleToggleAutoCruise}
        onOpenGarage={() => setGarageOpen(true)}
        onCycleWeather={handleCycleWeather}
      />
      <GarageModal
        open={garageOpen}
        vehicleMode={state.vehicleMode}
        bodyColor={state.bodyColor}
        carCount={state.carCount}
        onClose={() => setGarageOpen(false)}
        onSelectVehicle={handleSelectVehicle}
        onSelectColor={handleSelectColor}
        onSelectCarCount={handleSelectCarCount}
      />
    </main>
  );
}

export default App;
