
"use client";

import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

type MousePosition = {
  x: number;
  y: number;
};

type HornbillModelProps = {
  mouse: React.RefObject<MousePosition>;
};

function HornbillModel({ mouse }: HornbillModelProps) {
  const { scene } = useGLTF("/models/great-hornbill.glb");

  const birdRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Object3D | null>(null);

  const initialHeadRotation = useRef(
    new THREE.Euler()
  );

  useEffect(() => {
    const head = scene.getObjectByName("HornbillHead");

    if (!head) {
      console.warn(
        "HornbillHead not found. Check your GLB model."
      );
      return;
    }

    headRef.current = head;
    initialHeadRotation.current.copy(head.rotation);

    return () => {
      headRef.current = null;
    };
  }, [scene]);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;

    const smooth = 1 - Math.exp(-4 * delta);

    const mouseX = mouse.current.x;
    const mouseY = mouse.current.y;

    // ------------------------------------
    // HEAD FOLLOWS MOUSE
    // ------------------------------------

    if (headRef.current) {
      const base = initialHeadRotation.current;

      const targetY = base.y - mouseX * 0.3;
      const targetX = base.x - mouseY * 0.12;

      // Gentle idle motion
      const idleY = Math.sin(time * 0.7) * 0.025;
      const idleX = Math.sin(time * 1.2) * 0.012;

      // Occasional subtle head shake
      const shakeCycle = Math.sin(time * 0.45);

      const shakeEnvelope = Math.pow(
        Math.max(0, shakeCycle),
        24
      );

      const headShake =
        Math.sin(time * 13) *
        0.05 *
        shakeEnvelope;

      headRef.current.rotation.y =
        THREE.MathUtils.lerp(
          headRef.current.rotation.y,
          targetY + idleY + headShake,
          smooth
        );

      headRef.current.rotation.x =
        THREE.MathUtils.lerp(
          headRef.current.rotation.x,
          targetX + idleX,
          smooth
        );

      headRef.current.rotation.z =
        THREE.MathUtils.lerp(
          headRef.current.rotation.z,
          base.z - mouseX * 0.025,
          smooth
        );
    }

    // ------------------------------------
    // BREATHING AND BODY MOVEMENT
    // ------------------------------------

    if (birdRef.current) {
      birdRef.current.position.y =
        Math.sin(time * 1.4) * 0.015;

      birdRef.current.rotation.z =
        Math.sin(time * 0.5) * 0.006;
    }
  });

  return (
    <group ref={birdRef}>
      <primitive object={scene} />
    </group>
  );
}

function HornbillLights() {
  return (
    <>
      <ambientLight intensity={1.6} />

      <directionalLight
        position={[-4, 5, 6]}
        intensity={3}
        color="#fff3d5"
      />

      <directionalLight
        position={[4, 2, -3]}
        intensity={2}
        color="#d5f5db"
      />

      <pointLight
        position={[0, 3, 3]}
        intensity={1.2}
        color="#ffffff"
      />
    </>
  );
}

export default function Hornbill3D() {
  const mouse = useRef<MousePosition>({
    x: 0,
    y: 0,
  });

  useEffect(() => {
    function handleMouseMove(event: MouseEvent) {
      mouse.current.x = THREE.MathUtils.clamp(
        (event.clientX / window.innerWidth) * 2 - 1,
        -1,
        1
      );

      mouse.current.y = THREE.MathUtils.clamp(
        (event.clientY / window.innerHeight) * 2 - 1,
        -1,
        1
      );
    }

    function resetMouse() {
      mouse.current.x = 0;
      mouse.current.y = 0;
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("blur", resetMouse);
    document.addEventListener("mouseleave", resetMouse);

    return () => {
      window.removeEventListener(
        "mousemove",
        handleMouseMove
      );
      window.removeEventListener("blur", resetMouse);
      document.removeEventListener(
        "mouseleave",
        resetMouse
      );
    };
  }, []);

  return (
    <div className="relative h-full w-full">
      <Canvas
        camera={{
          position: [0, 0.6, 6],
          fov: 35,
          near: 0.1,
          far: 100,
        }}
        dpr={[1, 2]}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        style={{
          background: "transparent",
        }}
      >
        <HornbillLights />

        <Suspense fallback={null}>
          <group
            position={[0, -0.5, 0]}
            rotation={[0, -0.15, 0]}
            scale={1.35}
          >
            <HornbillModel mouse={mouse} />
          </group>
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload("/models/great-hornbill.glb");
