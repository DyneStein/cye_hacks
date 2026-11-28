"use client";

/*
 * three.js objects (materials, cameras, passes) are mutable by design and are
 * updated every frame inside useFrame, the React Three Fiber pattern. The
 * React compiler's immutability rule doesn't model that, so it is off here.
 */
/* eslint-disable react-hooks/immutability */

/**
 * The landing page's 3D restaurant: a lit diorama of a dining room with
 * tables, chairs, guests and warm pendant lights. The camera swoops in on
 * load, follows the page's scroll through a few beats, and ends straight
 * above the room, where it looks like the host stand's floor plan.
 *
 * Everything is built from primitives and canvas textures: no model files,
 * no image requests, nothing loaded from another site.
 */

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { HorizontalTiltShiftShader } from "three/examples/jsm/shaders/HorizontalTiltShiftShader.js";
import { VerticalTiltShiftShader } from "three/examples/jsm/shaders/VerticalTiltShiftShader.js";

import { STATE_LOOK, TABLES, type SceneInput, type TableDef, type TableState } from "./sceneData";

const NAVY = "#0b1430";

const ROOM = { w: 14, d: 10 };
const TABLE_H = 0.76;

/* ---------- Textures, made once on a canvas ---------- */

function woodTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const plankH = 64;
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let row = 0; row < c.height / plankH; row++) {
    let x = -rand() * 400;
    while (x < c.width) {
      const len = 260 + rand() * 360;
      const tone = 0.86 + rand() * 0.22;
      g.fillStyle = `rgb(${Math.round(176 * tone)},${Math.round(128 * tone)},${Math.round(86 * tone)})`;
      g.fillRect(x, row * plankH, len, plankH);
      // Grain
      for (let i = 0; i < 9; i++) {
        g.strokeStyle = `rgba(80,48,22,${0.04 + rand() * 0.06})`;
        g.lineWidth = 1 + rand() * 1.5;
        g.beginPath();
        const y = row * plankH + rand() * plankH;
        g.moveTo(x, y);
        g.bezierCurveTo(
          x + len * 0.3,
          y + rand() * 6 - 3,
          x + len * 0.7,
          y + rand() * 6 - 3,
          x + len,
          y,
        );
        g.stroke();
      }
      g.fillStyle = "rgba(60,36,18,0.55)";
      g.fillRect(x, row * plankH, 2, plankH);
      x += len;
    }
    g.fillStyle = "rgba(60,36,18,0.5)";
    g.fillRect(0, row * plankH, c.width, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2.2);
  t.anisotropy = 8;
  return t;
}

function tableTopTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#5b3a24";
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(${30 + Math.random() * 30},${18 + Math.random() * 14},8,${0.12 + Math.random() * 0.15})`;
    g.lineWidth = 1 + Math.random() * 2;
    g.beginPath();
    const y = Math.random() * 256;
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + Math.random() * 10 - 5, 340, y + Math.random() * 10 - 5, 512, y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft rounded glow, used under each table for its state colour. */
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 40, 128, 128, 128);
  grd.addColorStop(0, "rgba(255,255,255,0.95)");
  grd.addColorStop(0.55, "rgba(255,255,255,0.55)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function labelTexture(title: string, line: string | undefined, color: string, solid: boolean) {
  const scale = 3;
  const c = document.createElement("canvas");
  const w = 300;
  const h = line ? 96 : 64;
  c.width = w * scale;
  c.height = h * scale;
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  const font = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const r = 16;
  g.shadowColor = "rgba(11,20,48,0.35)";
  g.shadowBlur = 12;
  g.shadowOffsetY = 4;
  g.beginPath();
  g.roundRect(8, 6, w - 16, h - 18, r);
  g.fillStyle = solid ? color : "rgba(255,255,255,0.96)";
  g.fill();
  g.shadowColor = "transparent";
  // Status dot
  g.beginPath();
  g.arc(32, line ? 34 : 34, 7, 0, Math.PI * 2);
  g.fillStyle = solid ? "#ffffff" : color;
  g.fill();
  g.fillStyle = solid ? "#ffffff" : "#0f172a";
  g.font = `600 22px ${font}`;
  g.textBaseline = "middle";
  g.fillText(title, 50, 35);
  if (line) {
    g.font = `500 18px ${font}`;
    g.fillStyle = solid ? "rgba(255,255,255,0.88)" : "#4a5468";
    g.fillText(line, 50, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { texture: t, aspect: w / h };
}

/** A printed table card with a QR-like pattern: how guests order. */
function qrTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 160);
  g.fillStyle = "#1b2f73";
  g.fillRect(0, 0, 128, 26);
  g.fillStyle = "#0f172a";
  let seed = 3;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cell = 7;
  for (let y = 0; y < 14; y++)
    for (let x = 0; x < 14; x++)
      if (rand() > 0.5) g.fillRect(15 + x * cell, 36 + y * cell, cell, cell);
  for (const [x, y] of [
    [15, 36],
    [78, 36],
    [15, 99],
  ]) {
    g.fillRect(x, y, 35, 35);
    g.fillStyle = "#ffffff";
    g.fillRect(x + 6, y + 6, 23, 23);
    g.fillStyle = "#0f172a";
    g.fillRect(x + 11, y + 11, 13, 13);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- Shared geometry and materials ---------- */

function useKit() {
  return useMemo(() => {
    const wood = tableTopTexture();
    return {
      floorTex: woodTexture(),
      qr: new THREE.MeshStandardMaterial({ map: qrTexture(), roughness: 0.6 }),
      phoneBody: new THREE.MeshStandardMaterial({
        color: "#111318",
        roughness: 0.3,
        metalness: 0.4,
      }),
      phoneScreen: new THREE.MeshBasicMaterial({
        color: new THREE.Color("#9fb6ff").multiplyScalar(1.4),
        toneMapped: false,
      }),
      glow: glowTexture(),
      tableTop: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.45, metalness: 0 }),
      leg: new THREE.MeshStandardMaterial({ color: "#1d1d22", roughness: 0.4, metalness: 0.6 }),
      chair: new THREE.MeshStandardMaterial({ color: "#c9b79c", roughness: 0.8 }),
      chairFrame: new THREE.MeshStandardMaterial({
        color: "#2b2b30",
        roughness: 0.5,
        metalness: 0.5,
      }),
      plate: new THREE.MeshStandardMaterial({ color: "#e4e0d8", roughness: 0.45 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        roughness: 0.05,
        transmission: 0.9,
        thickness: 0.05,
        transparent: true,
        opacity: 0.6,
      }),
      wall: new THREE.MeshStandardMaterial({ color: "#efe7dc", roughness: 0.95 }),
      trim: new THREE.MeshStandardMaterial({ color: "#2a2f3a", roughness: 0.6 }),
      skin: ["#e0b08a", "#c68f66", "#a8714c", "#8a5a3c"].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }),
      ),
      cloth: ["#1b2f73", "#7a2e3a", "#2f6b5a", "#d9d3c7", "#3a3f4b", "#b4622a", "#5c4a8a"].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }),
      ),
      steel: new THREE.MeshStandardMaterial({ color: "#c7cdd6", roughness: 0.28, metalness: 0.9 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#2f6b45", roughness: 0.8, flatShading: true }),
      pot: new THREE.MeshStandardMaterial({ color: "#d8cbb8", roughness: 0.9 }),
    };
  }, []);
}
type Kit = ReturnType<typeof useKit>;

/* ---------- Pieces ---------- */

function chairSpots(t: TableDef) {
  const spots: { x: number; z: number; rot: number }[] = [];
  if (t.round) {
    const r = t.w / 2 + 0.38;
    for (let i = 0; i < t.seats; i++) {
      const a = (i / t.seats) * Math.PI * 2 + Math.PI / 4;
      spots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, rot: -a - Math.PI / 2 });
    }
    return spots;
  }
  const perSide = Math.max(1, Math.floor(t.seats / 2));
  for (let i = 0; i < perSide; i++) {
    const x = -t.w / 2 + (t.w / perSide) * (i + 0.5);
    spots.push({ x, z: -t.d / 2 - 0.36, rot: 0 });
    spots.push({ x, z: t.d / 2 + 0.36, rot: Math.PI });
  }
  return spots;
}

function Chair({ kit, x, z, rot }: { kit: Kit; x: number; z: number; rot: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow material={kit.chair}>
        <boxGeometry args={[0.44, 0.06, 0.42]} />
      </mesh>
      <mesh position={[0, 0.74, -0.2]} castShadow material={kit.chair}>
        <boxGeometry args={[0.44, 0.5, 0.05]} />
      </mesh>
      {[
        [-0.19, -0.18],
        [0.19, -0.18],
        [-0.19, 0.18],
        [0.19, 0.18],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.22, lz]} castShadow material={kit.chairFrame}>
          <cylinderGeometry args={[0.018, 0.018, 0.44, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** A seated guest: grows in when the table fills, shrinks away when it empties. */
function Guest({
  kit,
  x,
  z,
  rot,
  shown,
  look,
}: {
  kit: Kit;
  x: number;
  z: number;
  rot: number;
  shown: boolean;
  look: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const target = shown ? 1 : 0;
    const s = THREE.MathUtils.damp(g.scale.x, target, 6, dt);
    g.scale.setScalar(s);
    g.visible = s > 0.01;
  });
  const skin = kit.skin[look % kit.skin.length];
  const cloth = kit.cloth[(look * 3) % kit.cloth.length];
  return (
    <group ref={ref} position={[x, 0, z]} rotation={[0, rot, 0]} scale={0}>
      <mesh position={[0, 0.82, -0.04]} castShadow material={cloth}>
        <capsuleGeometry args={[0.17, 0.34, 6, 12]} />
      </mesh>
      <mesh position={[0, 1.24, 0.0]} castShadow material={skin}>
        <sphereGeometry args={[0.13, 20, 16]} />
      </mesh>
      <mesh position={[0, 1.31, -0.03]} material={kit.chairFrame}>
        <sphereGeometry args={[0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

function StateGlow({ kit, t, state }: { kit: Kit; t: TableDef; state: TableState }) {
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: kit.glow,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    [kit.glow],
  );
  const target = useMemo(() => new THREE.Color(STATE_LOOK[state].color), [state]);
  useFrame((clock) => {
    mat.color.lerp(target, 0.08);
    const pulse = state === "bill" ? 0.5 + Math.sin(clock.clock.elapsedTime * 4) * 0.18 : 0.42;
    mat.opacity = THREE.MathUtils.lerp(mat.opacity, pulse, 0.1);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={mat}>
      <planeGeometry args={[t.w + 1.6, t.d + 1.6]} />
    </mesh>
  );
}

function Label({ t, state }: { t: TableDef; state: TableState }) {
  const look = STATE_LOOK[state];
  const { texture, aspect } = useMemo(
    () => labelTexture(`${t.id} · ${look.label}`, t.lines?.[state], look.color, !!look.solid),
    [t, state, look],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  const ref = useRef<THREE.Sprite>(null);
  const born = useRef(0);
  useFrame((_, dt) => {
    const s = ref.current;
    if (!s) return;
    born.current = Math.min(1, born.current + dt * 3);
    const pop = 1 - Math.pow(1 - born.current, 3);
    const h = 0.52 * (0.7 + 0.3 * pop);
    s.scale.set(h * aspect, h, 1);
    (s.material as THREE.SpriteMaterial).opacity = pop;
  });
  return (
    <sprite ref={ref} key={state} position={[0, 2.15, 0]}>
      <spriteMaterial
        map={texture}
        color="#eeeeee"
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}

function Pendant({ fade }: { fade: React.RefObject<number> }) {
  const shade = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1f2430",
        roughness: 0.35,
        metalness: 0.6,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const bulb = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#ffd6a0").multiplyScalar(3),
        toneMapped: false,
        transparent: true,
      }),
    [],
  );
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const f = fade.current ?? 1;
    shade.opacity = f;
    bulb.opacity = f;
    shade.visible = bulb.visible = f > 0.02;
    if (light.current) light.current.intensity = 5 * (0.35 + 0.65 * f);
  });
  return (
    <group position={[0, 2.45, 0]}>
      <mesh position={[0, 0.9, 0]} material={shade}>
        <cylinderGeometry args={[0.006, 0.006, 1.8, 4]} />
      </mesh>
      <mesh material={shade} castShadow={false}>
        <cylinderGeometry args={[0.05, 0.28, 0.24, 24, 1, true]} />
      </mesh>
      <mesh position={[0, -0.1, 0]} material={bulb}>
        <sphereGeometry args={[0.07, 16, 12]} />
      </mesh>
      <pointLight
        ref={light}
        position={[0, -0.2, 0]}
        color="#ffb877"
        intensity={5}
        distance={4.5}
        decay={2}
      />
    </group>
  );
}

function Table({
  kit,
  t,
  state,
  fade,
}: {
  kit: Kit;
  t: TableDef;
  state: TableState;
  fade: React.RefObject<number>;
}) {
  const spots = useMemo(() => chairSpots(t), [t]);
  const occupied = state === "seated" || state === "bill";
  const party = t.id === "T-04" || t.id === "T-07" ? 2 : t.seats - (t.seats > 4 ? 1 : 0);
  const top = useMemo(
    () =>
      t.round
        ? new THREE.CylinderGeometry(t.w / 2, t.w / 2, 0.06, 48)
        : new RoundedBoxGeometry(t.w, 0.06, t.d, 3, 0.03),
    [t],
  );
  return (
    <group position={[t.x, 0, t.z]}>
      <StateGlow kit={kit} t={t} state={state} />
      <mesh
        geometry={top}
        position={[0, TABLE_H, 0]}
        castShadow
        receiveShadow
        material={kit.tableTop}
      />
      {t.round ? (
        <mesh position={[0, TABLE_H / 2, 0]} castShadow material={kit.leg}>
          <cylinderGeometry args={[0.05, 0.22, TABLE_H, 16]} />
        </mesh>
      ) : (
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([sx, sz], i) => (
          <mesh
            key={i}
            position={[sx * (t.w / 2 - 0.1), TABLE_H / 2, sz * (t.d / 2 - 0.1)]}
            castShadow
            material={kit.leg}
          >
            <boxGeometry args={[0.05, TABLE_H, 0.05]} />
          </mesh>
        ))
      )}
      {spots.map((s, i) => (
        <group key={i}>
          <Chair kit={kit} {...s} />
          <Guest
            kit={kit}
            x={s.x * 0.92}
            z={s.z * 0.92}
            rot={s.rot}
            shown={occupied && i < party}
            look={i + t.id.charCodeAt(2)}
          />
          {occupied && i < party && (
            <>
              <mesh
                position={[s.x * 0.42, TABLE_H + 0.04, s.z * 0.42]}
                material={kit.plate}
                castShadow
              >
                <cylinderGeometry args={[0.13, 0.1, 0.02, 24]} />
              </mesh>
              <mesh position={[s.x * 0.42 + 0.17, TABLE_H + 0.09, s.z * 0.42]} material={kit.glass}>
                <cylinderGeometry args={[0.035, 0.03, 0.12, 12]} />
              </mesh>
            </>
          )}
        </group>
      ))}
      {/* The QR card every table has. */}
      <mesh
        position={t.round ? [0.18, TABLE_H + 0.11, 0.1] : [0, TABLE_H + 0.11, 0]}
        rotation={[0, t.round ? 0.6 : 0, 0]}
        castShadow
        material={kit.qr}
      >
        <boxGeometry args={[0.15, 0.19, 0.015]} />
      </mesh>
      {/* At T-05 a guest is ordering on their phone. */}
      {t.id === "T-05" && occupied && (
        <group
          position={[spots[0].x * 0.45, TABLE_H + 0.035, spots[0].z * 0.45 + 0.05]}
          rotation={[0, 0.3, 0]}
        >
          <mesh material={kit.phoneBody} castShadow>
            <boxGeometry args={[0.09, 0.012, 0.18]} />
          </mesh>
          <mesh position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]} material={kit.phoneScreen}>
            <planeGeometry args={[0.078, 0.165]} />
          </mesh>
        </group>
      )}
      {state === "bill" && (
        <mesh
          position={[0, TABLE_H + 0.05, 0]}
          rotation={[0, 0.4, 0]}
          castShadow
          material={kit.chairFrame}
        >
          <boxGeometry args={[0.22, 0.03, 0.3]} />
        </mesh>
      )}
      {t.pendant && <Pendant fade={fade} />}
      <Label t={t} state={state} />
    </group>
  );
}

function Plant({ kit, x, z, s = 1 }: { kit: Kit; x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow material={kit.pot}>
        <cylinderGeometry args={[0.22, 0.17, 0.5, 20]} />
      </mesh>
      {[
        [0, 0.9, 0, 0.42],
        [0.18, 1.15, 0.1, 0.3],
        [-0.16, 1.1, -0.08, 0.32],
        [0.05, 1.35, -0.05, 0.25],
      ].map(([px, py, pz, r], i) => (
        <mesh key={i} position={[px, py, pz]} castShadow material={kit.leaf}>
          <icosahedronGeometry args={[r, 1]} />
        </mesh>
      ))}
    </group>
  );
}

function Room({ kit }: { kit: Kit }) {
  const windowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#fff1dc").multiplyScalar(1.6),
        toneMapped: false,
      }),
    [],
  );
  return (
    <group>
      {/* The floor slab: wood on top, dark edges, so the room reads as a model. */}
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[ROOM.w, 0.3, ROOM.d]} />
        <meshStandardMaterial attach="material-0" color="#1c1a22" />
        <meshStandardMaterial attach="material-1" color="#1c1a22" />
        <meshStandardMaterial attach="material-2" map={kit.floorTex} roughness={0.55} />
        <meshStandardMaterial attach="material-3" color="#1c1a22" />
        <meshStandardMaterial attach="material-4" color="#2a2630" />
        <meshStandardMaterial attach="material-5" color="#1c1a22" />
      </mesh>

      {/* Back wall with three tall windows, warm evening light coming through. */}
      <mesh position={[0, 1.6, -ROOM.d / 2 - 0.08]} receiveShadow castShadow material={kit.wall}>
        <boxGeometry args={[ROOM.w, 3.2, 0.16]} />
      </mesh>
      {[-3.6, 0, 3.6].map((x) => (
        <group key={x} position={[x - 1.2, 1.75, -ROOM.d / 2 + 0.005]}>
          <mesh material={windowMat}>
            <planeGeometry args={[1.6, 2.1]} />
          </mesh>
          <mesh position={[0, 0, 0.01]} material={kit.trim}>
            <boxGeometry args={[0.05, 2.1, 0.02]} />
          </mesh>
          <mesh position={[0, 0, 0.01]} material={kit.trim}>
            <boxGeometry args={[1.6, 0.05, 0.02]} />
          </mesh>
        </group>
      ))}

      {/* Left wall, open at the front: the entrance. */}
      <mesh position={[-ROOM.w / 2 - 0.08, 1.6, -1.6]} receiveShadow castShadow material={kit.wall}>
        <boxGeometry args={[0.16, 3.2, ROOM.d - 3.2]} />
      </mesh>
      <mesh
        position={[-ROOM.w / 2 + 0.5, 0.005, 3.6]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[0.9, 1.6]} />
        <meshStandardMaterial color="#3a2f2a" roughness={1} />
      </mesh>

      {/* Kitchen pass: a steel counter in the back corner. */}
      <group position={[4.6, 0, -3.7]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 1, 1.1]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.02, 0]} castShadow receiveShadow material={kit.steel}>
          <boxGeometry args={[3.5, 0.05, 1.2]} />
        </mesh>
        {[-1.1, -0.4, 0.4, 1.1].map((x) => (
          <mesh key={x} position={[x, 1.1, 0.1]} castShadow material={kit.plate}>
            <cylinderGeometry args={[0.15, 0.12, 0.03, 24]} />
          </mesh>
        ))}
      </group>

      <Plant kit={kit} x={-6.2} z={-4.2} s={1.2} />
      <Plant kit={kit} x={6.4} z={2.4} s={1.1} />
      <Plant kit={kit} x={6.3} z={-1.6} />
    </group>
  );
}

/* ---------- Camera, light and the scroll story ---------- */

/** Camera stops for each scroll beat. The last one looks straight down. */
const STOPS = [
  { pos: new THREE.Vector3(15.6, 11.2, 17), look: new THREE.Vector3(0, 0.3, 0) }, // hero: the whole room, a model on a table
  { pos: new THREE.Vector3(2.6, 2.9, 4.3), look: new THREE.Vector3(1.2, 1.15, 0.5) }, // QR ordering at T-05
  { pos: new THREE.Vector3(-9.5, 4.6, 7.5), look: new THREE.Vector3(-1.5, 0.6, 0) }, // the room turning
  { pos: new THREE.Vector3(-6.5, 11, 7.5), look: new THREE.Vector3(0, 0, 0.3) }, // the whole room
  { pos: new THREE.Vector3(0, 28, 1), look: new THREE.Vector3(0, 0, 0.15) }, // from above
];
const INTRO_FROM = { pos: new THREE.Vector3(17, 1.2, 15), look: new THREE.Vector3(0, 1.2, 0) };

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function CameraRig({
  input,
  shift,
  fade,
  reduced,
}: {
  input: React.RefObject<SceneInput>;
  shift: boolean;
  fade: React.RefObject<number>;
  reduced: boolean;
}) {
  const { camera, size } = useThree();
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        STOPS.map((s) => s.pos),
        false,
        "centripetal",
        0.5,
      ),
    [],
  );
  const state = useRef({ p: 0, intro: reduced ? 1 : 0, px: 0, py: 0 });
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const s = state.current;
    const inp = input.current;
    dt = Math.min(dt, 0.1);
    s.intro = Math.min(1, s.intro + dt / 3.2);
    s.p = reduced ? inp.progress : THREE.MathUtils.damp(s.p, inp.progress, 3.2, dt);
    s.px = THREE.MathUtils.damp(s.px, inp.px, 2.5, dt);
    s.py = THREE.MathUtils.damp(s.py, inp.py, 2.5, dt);

    // Along the path, with the look-at point blended between neighbouring stops.
    const segs = STOPS.length - 1;
    const f = s.p * segs;
    const i = Math.min(segs - 1, Math.floor(f));
    const k = smooth(f - i);
    curve.getPoint(s.p, pos);
    look.copy(STOPS[i].look).lerp(STOPS[i + 1].look, k);

    // The opening swoop: from low and far away, into the first stop.
    const e = 1 - Math.pow(1 - s.intro, 4);
    if (e < 1) {
      pos.lerpVectors(INTRO_FROM.pos, pos, e);
      tmp.lerpVectors(INTRO_FROM.look, look, e);
      look.copy(tmp);
    }

    // Pointer parallax, fading out as the camera rises.
    const sway = 1 - smooth(Math.min(1, s.p * 1.4));
    pos.x += s.px * 1.1 * sway;
    pos.y += -s.py * 0.6 * sway;
    // A slow breath so the room never sits dead still.
    if (!reduced) pos.y += Math.sin(performance.now() / 2600) * 0.08 * sway;

    // Tall screens see less of the room side to side, so the camera backs off.
    const aspect = size.width / size.height;
    if (aspect < 1.3)
      pos
        .sub(look)
        .multiplyScalar(Math.min(2.0, 1.3 / aspect) * 0.92)
        .add(look);

    camera.position.copy(pos);
    camera.lookAt(look);

    // Lamps fade out near the top so the plan view is clean.
    fade.current = 1 - smooth(THREE.MathUtils.clamp((s.p - 0.6) / 0.25, 0, 1));

    // On wide screens the room sits to the right of the words.
    const cam = camera as THREE.PerspectiveCamera;
    // On phones the words sit at the bottom, so the room moves up.
    const offX = shift ? size.width * 0.16 : 0;
    const offY = shift ? 0 : size.height * 0.17;
    cam.setViewOffset(size.width, size.height, -offX, offY, size.width, size.height);
  });
  return null;
}

function Lights() {
  const sun = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -10;
    c.right = 10;
    c.top = 10;
    c.bottom = -10;
    c.near = 1;
    c.far = 40;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.03;
    l.target.position.set(0, 0, 1);
    l.target.updateMatrixWorld();
  }, []);
  return (
    <>
      <hemisphereLight args={["#cdd8ff", "#3b2a1e", 0.7]} />
      <directionalLight
        ref={sun}
        position={[-3, 9, -11]}
        intensity={2.6}
        color="#ffd9b0"
        castShadow
      />
      <directionalLight position={[8, 6, 9]} intensity={0.35} color="#9fb4ff" />
    </>
  );
}

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.35;
    scene.background = new THREE.Color(NAVY);
    scene.fog = new THREE.Fog(NAVY, 45, 140);
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/**
 * The film look: a tilt-shift blur that makes the room read as a model on a
 * table, and a restrained bloom so only the lamps and windows glow. The blur eases off as the camera rises, so the plan view is sharp.
 * Phones skip it all for speed.
 */
function Effects({ input, rich }: { input: React.RefObject<SceneInput>; rich: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const passes = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.5, 0.55, 1.0);
    const tiltH = new ShaderPass(HorizontalTiltShiftShader);
    const tiltV = new ShaderPass(VerticalTiltShiftShader);
    if (rich) {
      composer.addPass(bloom);
      composer.addPass(tiltH);
      composer.addPass(tiltV);
    }
    composer.addPass(new OutputPass());
    return { composer, tiltH, tiltV };
  }, [gl, scene, camera, rich, size.width, size.height]);

  useEffect(() => {
    passes.composer.setPixelRatio(gl.getPixelRatio());
    passes.composer.setSize(size.width, size.height);
    return () => passes.composer.dispose();
  }, [passes, gl, size.width, size.height]);

  const blur = useRef(0);
  useFrame((_, dt) => {
    const p = input.current.progress;
    const target = 1 - smooth(THREE.MathUtils.clamp((p - 0.6) / 0.3, 0, 1));
    blur.current = THREE.MathUtils.damp(blur.current, target, 3, dt);
    const amount = 1.7 * blur.current;
    passes.tiltH.uniforms.h.value = amount / size.width;
    passes.tiltV.uniforms.v.value = amount / size.height;
    passes.tiltH.uniforms.r.value = 0.52;
    passes.tiltV.uniforms.r.value = 0.52;
    passes.composer.render(dt);
  }, 1);
  return null;
}

function Scene({
  input,
  states,
  shift,
  reduced,
  rich,
}: {
  input: React.RefObject<SceneInput>;
  states: TableState[];
  shift: boolean;
  reduced: boolean;
  rich: boolean;
}) {
  const kit = useKit();
  const fade = useRef(1);
  return (
    <>
      <Environment />
      <Lights />
      <CameraRig input={input} shift={shift} fade={fade} reduced={reduced} />
      <Effects input={input} rich={rich} />
      <Room kit={kit} />
      {TABLES.map((t, i) => (
        <Table key={t.id} kit={kit} t={t} state={states[i]} fade={fade} />
      ))}
      {/* A soft shadow under the whole model. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0]}>
        <planeGeometry args={[ROOM.w * 1.6, ROOM.d * 1.8]} />
        <meshBasicMaterial
          map={kit.glow}
          color="#000000"
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export default function RestaurantScene({
  input,
  states,
  shift,
  reduced,
  active,
  rich,
}: {
  input: React.RefObject<SceneInput>;
  states: TableState[];
  shift: boolean;
  reduced: boolean;
  /** Stop drawing frames when the scene is scrolled out of view. */
  active: boolean;
  /** Bloom, tilt-shift and soft shadows; off on small or slow screens. */
  rich: boolean;
}) {
  return (
    <Canvas
      shadows={rich ? "soft" : true}
      dpr={rich ? [1, 1.75] : [1, 1.25]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 34, near: 0.1, far: 220, position: [17, 1.2, 15] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <Scene input={input} states={states} shift={shift} reduced={reduced} rich={rich} />
    </Canvas>
  );
}
