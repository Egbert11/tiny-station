import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CROSSWALK_PROGRESS, STATIONS, TUNNEL_RANGE } from '../game/stations.ts';
import type { TransitState } from '../game/transitState.ts';

interface CityScene3DProps {
  state: TransitState;
}

function buildTrackCurve(): THREE.CatmullRomCurve3 {
  const points = [
    new THREE.Vector3(0, 0, -22),
    new THREE.Vector3(16, 0, -18),
    new THREE.Vector3(24, 0, -4),
    new THREE.Vector3(20, 0, 14),
    new THREE.Vector3(4, 0, 22),
    new THREE.Vector3(-16, 0, 18),
    new THREE.Vector3(-24, 0, 2),
    new THREE.Vector3(-18, 0, -16),
  ];
  return new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5);
}

function createRoadMesh(curve: THREE.CatmullRomCurve3): THREE.Group {
  const group = new THREE.Group();
  const segments = 160;
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.7 });
  const tieGeo = new THREE.BoxGeometry(3.4, 0.14, 0.45);
  const stripeGeo = new THREE.BoxGeometry(0.22, 0.06, 0.8);

  for (let i = 0; i < segments; i++) {
    const t = i / segments;
    const pos = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const angle = Math.atan2(tangent.x, tangent.z);

    const tile = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.3), roadMat);
    tile.position.set(pos.x, 0.04, pos.z);
    tile.rotation.y = angle;
    tile.receiveShadow = true;
    group.add(tile);

    if (i % 2 === 0) {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(pos.x, 0.09, pos.z);
      stripe.rotation.y = angle;
      group.add(stripe);
    }

    if (i % 3 === 0) {
      const tie = new THREE.Mesh(tieGeo, new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 }));
      tie.position.set(pos.x, 0.02, pos.z);
      tie.rotation.y = angle;
      group.add(tie);
    }
  }
  return group;
}

function createLandmark(id: (typeof STATIONS)[number]['id'], colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.3, 4.6),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }),
  );
  base.position.y = 0.15;
  base.receiveShadow = true;
  group.add(base);

  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

  if (id === 'zoo') {
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 0.7), mainMat);
    archLeft.position.set(-1.3, 1.5, 0);
    const archRight = archLeft.clone();
    archRight.position.x = 1.3;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 0.9), mainMat);
    archTop.position.set(0, 3.1, 0);
    const tree = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 2.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }),
    );
    tree.position.set(1.2, 1.5, 1.3);
    group.add(archLeft, archRight, archTop, tree);
  } else if (id === 'hospital') {
    const building = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 2.6), whiteMat);
    building.position.set(0, 1.85, 0);
    building.castShadow = true;
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.4, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444 }),
    );
    crossV.position.set(0, 2.3, 1.35);
    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.45, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444 }),
    );
    crossH.position.set(0, 2.3, 1.35);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 2.8), mainMat);
    roof.position.set(0, 3.7, 0);
    group.add(building, crossV, crossH, roof);
  } else if (id === 'fire') {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 2.8), mainMat);
    hall.position.set(-0.3, 1.45, 0);
    hall.castShadow = true;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.4, 1.2), mainMat);
    tower.position.set(1.3, 2.35, -0.6);
    tower.castShadow = true;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.6, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xfef08a }),
    );
    door.position.set(-0.3, 1.0, 1.42);
    group.add(hall, tower, door);
  } else {
    const pond = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }),
    );
    pond.position.set(-0.6, 0.32, 0.5);
    group.add(pond);
    const treeOffsets = [
      [1.1, -0.8],
      [1.3, 1.1],
      [-1.2, -1.1],
    ];
    for (const [tx, tz] of treeOffsets) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 1.0, 6),
        new THREE.MeshStandardMaterial({ color: 0x92400e }),
      );
      trunk.position.set(tx, 0.7, tz);
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.95),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }),
      );
      crown.position.set(tx, 1.7, tz);
      crown.castShadow = true;
      group.add(trunk, crown);
    }
  }

  return group;
}

function createVehicleRig(): {
  root: THREE.Group;
  busGroup: THREE.Group;
  metroGroup: THREE.Group;
  busDoor: THREE.Mesh;
  headlightGlow: THREE.MeshBasicMaterial;
  wiperLeft: THREE.Mesh;
  wiperRight: THREE.Mesh;
  wheels: THREE.Mesh[];
} {
  const root = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const wheelPositions: [number, number, number][] = [
    [-1.05, 0.42, 1.3],
    [1.05, 0.42, 1.3],
    [-1.05, 0.42, -1.3],
    [1.05, 0.42, -1.3],
  ];
  for (const [wx, wy, wz] of wheelPositions) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    root.add(w);
    wheels.push(w);
  }

  // Cute Double-Decker Toy Bus
  const busGroup = new THREE.Group();
  const busBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.2, 4.0),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }),
  );
  busBody.position.y = 1.45;
  busBody.castShadow = true;
  busGroup.add(busBody);

  const busRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.25, 3.85),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }),
  );
  busRoof.position.y = 2.65;
  busGroup.add(busRoof);

  const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.2 });
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 0.1), winMat);
  frontWin.position.set(0, 1.95, 2.02);
  busGroup.add(frontWin);

  const busDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.3, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }),
  );
  busDoor.position.set(1.06, 1.05, 0.8);
  busGroup.add(busDoor);

  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const wiperLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), wiperMat);
  wiperLeft.position.set(-0.45, 1.7, 2.08);
  const wiperRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), wiperMat);
  wiperRight.position.set(0.45, 1.7, 2.08);
  busGroup.add(wiperLeft, wiperRight);
  root.add(busGroup);

  // Cute 2-car Toy Metro
  const metroGroup = new THREE.Group();
  const metroMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 });
  const car1 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.7, 3.8), metroMat);
  car1.position.set(0, 1.2, 0.3);
  car1.castShadow = true;
  const car2 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.7, 3.4), metroMat);
  car2.position.set(0, 1.2, -3.6);
  car2.castShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 3.82), stripeMat);
  band.position.set(0, 0.95, 0.3);
  const metroWin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.65, 0.1), winMat);
  metroWin.position.set(0, 1.45, 2.22);
  metroGroup.add(car1, car2, band, metroWin);
  metroGroup.visible = false;
  root.add(metroGroup);

  // Shared headlights
  const headlightGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.15 });
  const beamGeo = new THREE.ConeGeometry(1.4, 5.5, 16, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, headlightGlow);
  beam.position.set(0, 0.85, 4.7);
  root.add(beam);

  return { root, busGroup, metroGroup, busDoor, headlightGlow, wiperLeft, wiperRight, wheels };
}

export function CityScene3D({ state }: CityScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<TransitState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.Fog(0xdbeafe, 45, 110);

    const camera = new THREE.PerspectiveCamera(44, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 200);
    camera.position.set(0, 22, 34);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(22, 36, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 90;
    const d = 34;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    // Toy sandbox ground
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 37, 1.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.95 }),
    );
    ground.position.y = -0.7;
    ground.receiveShadow = true;
    scene.add(ground);

    const curve = buildTrackCurve();
    scene.add(createRoadMesh(curve));

    // Stations & landmarks
    for (const st of STATIONS) {
      const pos = curve.getPointAt(st.progress);
      const tangent = curve.getTangentAt(st.progress);
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const landmark = createLandmark(st.id, st.color);
      landmark.position.copy(pos).addScaledVector(normal, 5.2);
      landmark.lookAt(pos);
      scene.add(landmark);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.3, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.6 }),
      );
      pad.position.set(pos.x, 0.08, pos.z);
      scene.add(pad);
    }

    // Crosswalk + Traffic Light + Cute Duck
    const cwPos = curve.getPointAt(CROSSWALK_PROGRESS);
    const cwTan = curve.getTangentAt(CROSSWALK_PROGRESS);
    const cwNormal = new THREE.Vector3(-cwTan.z, 0, cwTan.x).normalize();
    const cwAngle = Math.atan2(cwTan.x, cwTan.z);

    for (let s = -2; s <= 2; s++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.13, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      );
      bar.position.copy(cwPos).addScaledVector(cwTan, s * 0.75);
      bar.position.y = 0.07;
      bar.rotation.y = cwAngle + Math.PI / 2;
      scene.add(bar);
    }

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155 }),
    );
    pole.position.copy(cwPos).addScaledVector(cwNormal, 2.6);
    pole.position.y = 1.8;
    scene.add(pole);

    const lightBulbMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 });
    const lightBulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), lightBulbMat);
    lightBulb.position.copy(pole.position);
    lightBulb.position.y = 3.6;
    scene.add(lightBulb);

    const duckGroup = new THREE.Group();
    const duckBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),
    );
    duckBody.position.y = 0.5;
    const duckBeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.35, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316 }),
    );
    duckBeak.rotation.x = Math.PI / 2;
    duckBeak.position.set(0, 0.55, 0.52);
    duckGroup.add(duckBody, duckBeak);
    scene.add(duckGroup);

    // Tunnel arch
    const tunnelMid = (TUNNEL_RANGE[0] + TUNNEL_RANGE[1]) / 2;
    const tunPos = curve.getPointAt(tunnelMid);
    const tunTan = curve.getTangentAt(tunnelMid);
    const tunnel = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 7.5, 18, 1, true, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x64748b, side: THREE.DoubleSide, roughness: 0.9 }),
    );
    tunnel.rotation.z = Math.PI / 2;
    tunnel.rotation.y = Math.atan2(tunTan.x, tunTan.z) + Math.PI / 2;
    tunnel.position.set(tunPos.x, 0.2, tunPos.z);
    scene.add(tunnel);

    // Rain particles
    const rainCount = 350;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 60;
      rainPositions[i * 3 + 1] = Math.random() * 26;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.28, transparent: true, opacity: 0.8 }),
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    const vehicle = createVehicleRig();
    scene.add(vehicle.root);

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
    const targetCamPos = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;

      // Update vehicle position & orientation along the curve
      const pos = curve.getPointAt(s.progress);
      const ahead = curve.getPointAt((s.progress + 0.01) % 1);
      vehicle.root.position.set(pos.x, 0.08, pos.z);
      vehicle.root.lookAt(ahead.x, 0.08, ahead.z);

      vehicle.busGroup.visible = s.vehicleMode === 'bus';
      vehicle.metroGroup.visible = s.vehicleMode === 'metro';

      // Door animation
      const doorTargetZ = s.doorsOpen ? 1.55 : 0.8;
      vehicle.busDoor.position.z += (doorTargetZ - vehicle.busDoor.position.z) * Math.min(1, dt * 8);

      // Wheels spin
      for (const w of vehicle.wheels) {
        w.rotation.x += s.speed * 180 * dt;
      }

      // Wipers animation
      const wiperAngle = s.wipersOn ? Math.sin(elapsed * 7) * 0.55 : 0;
      vehicle.wiperLeft.rotation.z = wiperAngle;
      vehicle.wiperRight.rotation.z = wiperAngle;

      // Traffic light & duck crossing
      lightBulbMat.color.setHex(s.trafficLightRed ? 0xef4444 : 0x22c55e);
      lightBulbMat.emissive.setHex(s.trafficLightRed ? 0xef4444 : 0x22c55e);

      const duckOffset = s.trafficLightRed ? Math.sin(elapsed * 1.8) * 2.1 : 3.4;
      duckGroup.position.copy(cwPos).addScaledVector(cwNormal, duckOffset);
      duckGroup.position.y = Math.abs(Math.sin(elapsed * 6)) * (s.trafficLightRed ? 0.14 : 0);
      duckGroup.lookAt(cwPos.x + cwNormal.x * (duckOffset + 1), 0, cwPos.z + cwNormal.z * (duckOffset + 1));

      // Weather & Night lighting
      const isNight = s.weather === 'night';
      const isRain = s.weather === 'rainy';
      const skyHex = isNight ? 0x0f172a : isRain ? 0x94a3b8 : 0xdbeafe;
      (scene.background as THREE.Color).setHex(skyHex);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.setHex(skyHex);
      }
      hemiLight.intensity = isNight ? 0.45 : isRain ? 0.8 : 1.15;
      sunLight.intensity = isNight ? 0.3 : isRain ? 0.7 : 1.35;

      const lightsActive = s.headlightsOn || isNight || s.inTunnel;
      vehicle.headlightGlow.opacity = lightsActive ? 0.38 : 0.05;

      rainPoints.visible = isRain;
      if (isRain) {
        const attr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let y = attr.getY(i) - dt * 18;
          if (y < 0) y = 26;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      // Smooth toy-table follow camera
      targetCamPos.set(pos.x * 0.55, 16.5, pos.z * 0.55 + 22);
      camera.position.lerp(targetCamPos, Math.min(1, dt * 3));
      camera.lookAt(pos.x * 0.75, 1.0, pos.z * 0.75);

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

  return <div ref={containerRef} className="w-full h-full" />;
}
