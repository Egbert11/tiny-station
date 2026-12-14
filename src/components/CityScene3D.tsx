import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BUS_STOPS, ROAD_SPOTS, sampleScenicRoad } from '../game/stations.ts';
import type { BusState } from '../game/transitState.ts';

interface CityScene3DProps {
  state: BusState;
}

function buildTownRoad(): THREE.Group {
  const group = new THREE.Group();
  const segments = 220;
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });

  for (let i = 0; i < segments; i++) {
    const p = sampleScenicRoad(i / segments);

    const tile = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 1.8), roadMat);
    tile.position.set(p.x, 0.04, p.z);
    tile.rotation.y = p.heading;
    tile.receiveShadow = true;
    group.add(tile);

    const curbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 1.8), curbMat);
    curbLeft.position.set(p.x - p.normalX * 3.9, 0.1, p.z - p.normalZ * 3.9);
    curbLeft.rotation.y = p.heading;
    const curbRight = curbLeft.clone();
    curbRight.position.set(p.x + p.normalX * 3.9, 0.1, p.z + p.normalZ * 3.9);
    group.add(curbLeft, curbRight);

    if (i % 2 === 0) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.95), dashMat);
      dash.position.set(p.x, 0.09, p.z);
      dash.rotation.y = p.heading;
      group.add(dash);
    }
  }
  return group;
}

function buildBusStopMesh(colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.2, 7.2),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }),
  );
  pad.position.y = 0.1;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 3.8, 8),
    new THREE.MeshStandardMaterial({ color: 0x475569 }),
  );
  pole.position.set(-1.2, 1.9, -2.5);

  const sign = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.25 }),
  );
  sign.rotation.z = Math.PI / 2;
  sign.rotation.y = Math.PI / 2;
  sign.position.set(-1.2, 3.8, -2.5);

  const shelterRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.25, 4.4),
    new THREE.MeshStandardMaterial({ color: colorHex }),
  );
  shelterRoof.position.set(0.5, 2.8, 0.5);
  const shelterBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 2.6, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.7 }),
  );
  shelterBack.position.set(1.6, 1.4, 0.5);

  // Cute waiting animal block buddy
  const buddy = new THREE.Group();
  buddy.position.set(-0.6, 0.2, 0.2);
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.45, 0.7, 6, 12),
    new THREE.MeshStandardMaterial({ color: colorHex }),
  );
  body.position.y = 0.8;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff }),
  );
  head.position.y = 1.65;
  buddy.add(body, head);

  group.add(pad, pole, sign, shelterRoof, shelterBack, buddy);
  return group;
}

export function CityScene3D({ state }: CityScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<BusState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbae6fd);
    scene.fog = new THREE.Fog(0xbae6fd, 45, 130);

    const camera = new THREE.PerspectiveCamera(58, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 220);

    // First-person Cab Interior Frame & 3D Wipers attached to Camera!
    const cabGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.8, 0.16), frameMat);
    leftPillar.position.set(-1.15, 0.0, -1.1);
    leftPillar.rotation.z = -0.1;
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.8, 0.16), frameMat);
    rightPillar.position.set(1.15, 0.0, -1.1);
    rightPillar.rotation.z = 0.1;
    const topVisor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.2), frameMat);
    topVisor.position.set(0, 0.82, -1.1);

    const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    const wiperPivotL = new THREE.Group();
    wiperPivotL.position.set(-0.42, -0.58, -1.02);
    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), wiperMat);
    bladeL.position.y = 0.34;
    wiperPivotL.add(bladeL);

    const wiperPivotR = new THREE.Group();
    wiperPivotR.position.set(0.42, -0.58, -1.02);
    const bladeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), wiperMat);
    bladeR.position.y = 0.34;
    wiperPivotR.add(bladeR);

    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 });
    const beamGeo = new THREE.ConeGeometry(2.6, 16, 16, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, headlightMat);
    beam.position.set(0, -1.2, -9.5);

    cabGroup.add(leftPillar, rightPillar, topVisor, wiperPivotL, wiperPivotR, beam);
    camera.add(cabGroup);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 1.2);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
    sunLight.position.set(30, 50, 20);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    const d = 65;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    // Grassy countryside floor
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(92, 95, 2, 64),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.95 }),
    );
    ground.position.y = -1.0;
    ground.receiveShadow = true;
    scene.add(ground);

    scene.add(buildTownRoad());

    // Scenic trees & houses around the town
    const houseColors = [0xfda4af, 0xfde047, 0x93c5fd, 0xc4b5fd, 0x6ee7b7];
    for (let i = 0; i < 36; i++) {
      const p = sampleScenicRoad(i / 36 + 0.015);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = 9.5 + (i % 3) * 3.5;
      const ox = p.x + p.normalX * side * dist;
      const oz = p.z + p.normalZ * side * dist;

      if (i % 3 === 0) {
        const house = new THREE.Group();
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(4.2, 3.2, 4.2),
          new THREE.MeshStandardMaterial({ color: houseColors[i % houseColors.length], roughness: 0.7 }),
        );
        wall.position.y = 1.6;
        wall.castShadow = true;
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(3.4, 2.2, 4),
          new THREE.MeshStandardMaterial({ color: 0xef4444 }),
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 4.3;
        house.add(wall, roof);
        house.position.set(ox, 0, oz);
        house.rotation.y = p.heading;
        scene.add(house);
      } else {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.36, 1.8, 7),
          new THREE.MeshStandardMaterial({ color: 0x92400e }),
        );
        trunk.position.set(ox, 0.9, oz);
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.7),
          new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 }),
        );
        crown.position.set(ox, 2.7, oz);
        crown.castShadow = true;
        scene.add(trunk, crown);
      }
    }

    // 4 Bus Stops on right curb
    for (const stop of BUS_STOPS) {
      const p = sampleScenicRoad(stop.progress);
      const stopMesh = buildBusStopMesh(stop.color);
      stopMesh.position.set(p.x + p.normalX * 5.8, 0, p.z + p.normalZ * 5.8);
      stopMesh.rotation.y = p.heading;
      scene.add(stopMesh);
    }

    // 1. Gas Station
    const gasP = sampleScenicRoad(ROAD_SPOTS.gas.progress);
    const gasGroup = new THREE.Group();
    gasGroup.position.set(gasP.x + gasP.normalX * 5.2, 0, gasP.z + gasP.normalZ * 5.2);
    gasGroup.rotation.y = gasP.heading;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.6, 8.0),
      new THREE.MeshStandardMaterial({ color: 0xef4444 }),
    );
    canopy.position.y = 4.6;
    const pump1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 1.2), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    pump1.position.set(0.5, 1.1, -1.6);
    const pump2 = pump1.clone();
    pump2.position.z = 1.6;
    gasGroup.add(canopy, pump1, pump2);
    scene.add(gasGroup);

    // 2. River + Red/White Drawbridge!
    const brP = sampleScenicRoad(ROAD_SPOTS.bridge.progress);
    const river = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.08, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 }),
    );
    river.position.set(brP.x, 0.06, brP.z);
    river.rotation.y = brP.heading;
    scene.add(river);

    const bridgePivot = new THREE.Group();
    bridgePivot.position.set(brP.x - brP.tangentX * 3.8, 0.25, brP.z - brP.tangentZ * 3.8);
    bridgePivot.rotation.y = brP.heading;
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.35, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }),
    );
    bridgeDeck.position.set(0, 0, 3.8);
    const bridgeStripe = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 0.12, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xffffff }),
    );
    bridgeStripe.position.set(0, 0.16, 3.8);
    bridgePivot.add(bridgeDeck, bridgeStripe);
    scene.add(bridgePivot);

    // 3. Mud Puddle
    const mudP = sampleScenicRoad(ROAD_SPOTS.mud.progress);
    const mudPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.4, 0.1, 20),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.25 }),
    );
    mudPatch.position.set(mudP.x, 0.08, mudP.z);
    scene.add(mudPatch);

    // 4. Car Wash with Spinning Blue Brushes!
    const washP = sampleScenicRoad(ROAD_SPOTS.wash.progress);
    const washGroup = new THREE.Group();
    washGroup.position.set(washP.x, 0, washP.z);
    washGroup.rotation.y = washP.heading;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.9, 5.5), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    archTop.position.y = 4.9;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.9, 5.2), new THREE.MeshStandardMaterial({ color: 0xec4899 }));
    postL.position.set(-4.2, 2.45, 0);
    const postR = postL.clone();
    postR.position.x = 4.2;
    const brushMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
    const brushL = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.8, 12), brushMat);
    brushL.position.set(-2.3, 2.1, 0);
    const brushR = brushL.clone();
    brushR.position.x = 2.3;
    washGroup.add(archTop, postL, postR, brushL, brushR);
    scene.add(washGroup);

    // 5. Crosswalk + Waddling Ducks!
    const cwP = sampleScenicRoad(ROAD_SPOTS.crosswalk.progress);
    const cwGroup = new THREE.Group();
    cwGroup.position.set(cwP.x, 0.09, cwP.z);
    cwGroup.rotation.y = cwP.heading;
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 3.6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      stripe.position.x = s * 1.5;
      cwGroup.add(stripe);
    }
    const duck1 = new THREE.Group();
    const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    dBody.position.y = 0.55;
    const dBeak = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    dBeak.rotation.z = -Math.PI / 2;
    dBeak.position.set(0.6, 0.6, 0);
    duck1.add(dBody, dBeak);
    const duck2 = duck1.clone();
    cwGroup.add(duck1, duck2);
    scene.add(cwGroup);

    // Rain particles
    const rainCount = 260;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 32;
      rainPos[i * 3 + 1] = Math.random() * 14;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.24, transparent: true, opacity: 0.85 }),
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;

      // Position camera in driver cab looking ahead along scenic road
      const cur = sampleScenicRoad(s.progress);
      const ahead = sampleScenicRoad(s.progress + 0.032);
      const bounce = s.speed > 0.002 && !s.isFlying ? Math.sin(elapsed * 18) * 0.04 : 0;

      camera.position.set(
        cur.x + cur.normalX * s.laneOffset,
        2.55 + s.altitude + bounce,
        cur.z + cur.normalZ * s.laneOffset,
      );
      camera.lookAt(
        ahead.x + ahead.normalX * (s.laneOffset * 0.5 + s.steer * 1.4),
        1.7 + s.altitude * 0.75,
        ahead.z + ahead.normalZ * (s.laneOffset * 0.5 + s.steer * 1.4),
      );
      camera.rotateZ(-s.steer * 0.045);

      // Animate 3D wipers
      const wiperAngle = s.wipersOn ? Math.sin(s.wiperPhase) * 0.75 : -0.9;
      wiperPivotL.rotation.z = wiperAngle;
      wiperPivotR.rotation.z = wiperAngle;

      // Animate Drawbridge
      const targetBridgePitch = s.bridgeDown ? 0 : -1.05;
      bridgePivot.rotation.x += (targetBridgePitch - bridgePivot.rotation.x) * Math.min(1, dt * 5);

      // Spin Car Wash brushes
      brushL.rotation.y += dt * 4.5;
      brushR.rotation.y -= dt * 4.5;

      // Waddling & jumping Ducks at Crosswalk
      const dJump = s.duckJumpingTimer > 0 ? Math.abs(Math.sin(elapsed * 14)) * 1.4 : 0;
      duck1.position.set(Math.sin(elapsed * 1.2) * 2.2, dJump, -0.7);
      duck2.position.set(Math.sin(elapsed * 1.2 + 0.8) * 2.2, dJump, 0.7);

      // Weather & Night lighting + rain centered around bus
      const isNight = s.weather === 'night';
      const isRain = s.weather === 'rainy';
      const skyHex = isNight ? 0x0f172a : isRain ? 0x94a3b8 : 0xbae6fd;
      (scene.background as THREE.Color).setHex(skyHex);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(skyHex);
      hemiLight.intensity = isNight ? 0.42 : isRain ? 0.8 : 1.2;
      sunLight.intensity = isNight ? 0.35 : isRain ? 0.7 : 1.3;
      headlightMat.opacity = s.headlightsOn || isNight ? 0.22 : 0;

      rainPoints.visible = isRain;
      if (isRain) {
        rainPoints.position.set(cur.x, 0, cur.z);
        const attr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let y = attr.getY(i) - dt * 16;
          if (y < 0) y = 14;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full touch-none" />;
}
