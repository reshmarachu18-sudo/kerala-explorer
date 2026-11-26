
"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

/*
  LANDING POSITIONS

  x = percentage from left
  y = percentage from top

  Adjust these values to match your background.
*/

const SETTINGS = {
  hornbill: {
    x: 20,
    y: 26,
    height: 22,
    widthRatio: 1.5,
    footX: 0.52,
    footY: 0.98,
  },

  elephant: {
    x: 78,
    y: 94,
    height: 38,
    widthRatio: 1.5,
    footX: 0.54,
    footY: 0.98,
  },
};

function smoothStep(value: number) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

/*
  Convert screen percentages to Three.js
  orthographic viewport coordinates.
*/
function screenPosition(
  xPercent: number,
  yPercent: number,
  width: number,
  height: number
) {
  return {
    x: (xPercent / 100 - 0.5) * width,
    y: (0.5 - yPercent / 100) * height,
  };
}

function Hornbill() {
  const group = useRef<THREE.Group>(null);

  const texture = useTexture("/images/hornbill.png");

  const { viewport } = useThree();

  const w = viewport.width;
  const h = viewport.height;

  const birdHeight = h * (SETTINGS.hornbill.height / 100);
  const birdWidth =
    birdHeight * SETTINGS.hornbill.widthRatio;

  const landing = screenPosition(
    SETTINGS.hornbill.x,
    SETTINGS.hornbill.y,
    w,
    h
  );

  /*
    The group is positioned using the bird's
    approximate foot location instead of
    the centre of the PNG.
  */
  const offsetX =
    (0.5 - SETTINGS.hornbill.footX) * birdWidth;

  const offsetY =
    (SETTINGS.hornbill.footY - 0.5) * birdHeight;

  useFrame(({ clock }) => {
    if (!group.current) return;

    const time = clock.getElapsedTime() % 16;

    const progress = smoothStep((time - 1) / 3);

    const startX = -w * 0.65;
    const startY = h * 0.38;

    group.current.position.x = THREE.MathUtils.lerp(
      startX,
      landing.x,
      progress
    );

    group.current.position.y = THREE.MathUtils.lerp(
      startY,
      landing.y,
      progress
    );

    group.current.position.z = 1;

    if (time < 4) {
      group.current.position.y +=
        Math.sin(time * 11) * 0.025;

      group.current.rotation.z =
        THREE.MathUtils.lerp(-0.12, 0, progress);
    } else {
      group.current.rotation.z =
        Math.sin(time * 1.2) * 0.008;
    }

    const fade =
      time > 15
        ? 1 - smoothStep((time - 15) / 0.8)
        : 1;

    group.current.scale.setScalar(fade);
  });

  return (
    <group ref={group}>
      <mesh position={[offsetX, offsetY, 0]}>
        <planeGeometry
          args={[birdWidth, birdHeight]}
        />

        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.02}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Elephant() {
  const group = useRef<THREE.Group>(null);

  const texture = useTexture("/images/elephant.png");

  const { viewport } = useThree();

  const w = viewport.width;
  const h = viewport.height;

  const elephantHeight =
    h * (SETTINGS.elephant.height / 100);

  const elephantWidth =
    elephantHeight * SETTINGS.elephant.widthRatio;

  const landing = screenPosition(
    SETTINGS.elephant.x,
    SETTINGS.elephant.y,
    w,
    h
  );

  const offsetX =
    (0.5 - SETTINGS.elephant.footX) *
    elephantWidth;

  const offsetY =
    (SETTINGS.elephant.footY - 0.5) *
    elephantHeight;

  useFrame(({ clock }) => {
    if (!group.current) return;

    const time = clock.getElapsedTime() % 16;

    const progress = smoothStep((time - 3) / 3);

    const startX = w * 0.8;

    group.current.position.x = THREE.MathUtils.lerp(
      startX,
      landing.x,
      progress
    );

    group.current.position.y = landing.y;
    group.current.position.z = 2;

    if (time >= 3 && time < 6) {
      group.current.position.y +=
        Math.abs(Math.sin(time * 7)) * 0.02;

      group.current.rotation.z =
        Math.sin(time * 7) * 0.006;
    } else {
      group.current.rotation.z =
        Math.sin(time * 1.2) * 0.003;
    }

    const fade =
      time > 15
        ? 1 - smoothStep((time - 15) / 0.8)
        : 1;

    group.current.scale.setScalar(fade);
  });

  return (
    <group ref={group}>
      <mesh position={[offsetX, offsetY, 0]}>
        <planeGeometry
          args={[elephantWidth, elephantHeight]}
        />

        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.02}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function ForestParticles() {
  const pointsRef = useRef<THREE.Points>(null);
  const { viewport } = useThree();

  const positions = useMemo(() => {
    const count = 100;
    const values = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const a = (i * 0.61803398875) % 1;
      const b = (i * 0.7548776662) % 1;

      values[i * 3] =
        (a - 0.5) * viewport.width;

      values[i * 3 + 1] =
        (b - 0.5) * viewport.height;

      values[i * 3 + 2] = -1;
    }

    return values;
  }, [viewport.width, viewport.height]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;

    const time = clock.getElapsedTime();

    pointsRef.current.position.y =
      Math.sin(time * 0.2) * 0.04;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>

      <pointsMaterial
        color="#e8d6a3"
        size={0.015}
        transparent
        opacity={0.5}
        depthWrite={false}
      />
    </points>
  );
}

function WildlifeScene() {
  return (
    <>
      <Hornbill />
      <Elephant />
      <ForestParticles />
    </>
  );
}

export default function Kerala3DScene() {
  return (
    <div className="absolute inset-0">
      <Canvas
        orthographic
        camera={{
          position: [0, 0, 10],
          zoom: 100,
          near: 0.1,
          far: 100,
        }}
        dpr={[1, 1.75]}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        style={{
          background: "transparent",
          pointerEvents: "none",
        }}
      >
        <Suspense fallback={null}>
          <WildlifeScene />
        </Suspense>
      </Canvas>
    </div>
  );
}

useTexture.preload("/images/hornbill.png");
useTexture.preload("/images/elephant.png");
