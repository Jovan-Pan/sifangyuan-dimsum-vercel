"use client";

import { useRef, useMemo, useState, useEffect, useCallback, Suspense } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { TextureLoader } from "three";

/* ─── Floating dimsum image plane with 3D effects ─── */
function DimsumPlane() {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const texture = useLoader(TextureLoader, "/images/dimsum_3d.png");
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;

  const offset = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    // Smooth floating motion
    groupRef.current.position.y = Math.sin(t * 0.8 + offset) * 0.15;
    groupRef.current.position.x = Math.sin(t * 0.5 + offset * 2) * 0.05;

    // Gentle rotation — tilt slightly left/right and forward/back
    if (meshRef.current) {
      meshRef.current.rotation.y = Math.sin(t * 0.4) * 0.12;
      meshRef.current.rotation.x = Math.sin(t * 0.3 + 1) * 0.05;
    }

    // Glow pulse
    if (glowRef.current) {
      const glowScale = 1.02 + Math.sin(t * 1.5) * 0.01;
      glowRef.current.scale.set(glowScale, glowScale, 1);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.15 + Math.sin(t * 2) * 0.05;
    }
  });

  return (
    <group ref={groupRef} scale={[2.2, 2.2, 2.2]}>
      {/* Glow backdrop */}
      <mesh ref={glowRef} position={[0, 0, -0.05]}>
        <planeGeometry args={[1.15, 1.15]} />
        <meshBasicMaterial color="#C9A84C" transparent opacity={0.15} depthWrite={false} />
      </mesh>

      {/* Main dimsum image */}
      <mesh ref={meshRef}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.01}
          side={THREE.DoubleSide}
          roughness={0.3}
          metalness={0.1}
          emissive="#C9A84C"
          emissiveIntensity={0.05}
        />
      </mesh>
    </group>
  );
}

/* ─── Steam particles rising from the dimsum ─── */
function SteamParticles() {
  const particles = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => ({
      id: i,
      offset: Math.random() * Math.PI * 2,
      xSpread: (Math.random() - 0.5) * 0.8,
      speed: 0.3 + Math.random() * 0.4,
      size: 0.015 + Math.random() * 0.02,
    }));
  }, []);

  return (
    <>
      {particles.map((p) => (
        <SteamPuff key={p.id} {...p} />
      ))}
    </>
  );
}

function SteamPuff({ offset, xSpread, speed, size }: { offset: number; xSpread: number; speed: number; size: number }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = ((state.clock.elapsedTime * speed + offset) % 3) / 3;
    ref.current.position.y = 1.1 + t * 0.8;
    ref.current.position.x = xSpread + Math.sin(t * 4 + offset) * 0.05;
    const opacity = Math.max(0, (1 - t) * 0.35);
    (ref.current.material as THREE.MeshBasicMaterial).opacity = opacity;
    ref.current.scale.setScalar(1 + t * 0.8);
  });

  return (
    <mesh ref={ref} position={[xSpread, 1.1, 0]}>
      <circleGeometry args={[size, 8]} />
      <meshBasicMaterial color="#FFFFFF" transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/* ─── Sparkle particles around the image ─── */
function SparkleParticles() {
  const count = 20;
  const sparkles = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      offset: Math.random() * Math.PI * 2,
      angle: (i / count) * Math.PI * 2,
      radius: 1.3 + Math.random() * 0.4,
      speed: 0.3 + Math.random() * 0.3,
    }));
  }, []);

  return (
    <>
      {sparkles.map((s) => (
        <Sparkle key={s.id} {...s} />
      ))}
    </>
  );
}

function Sparkle({ offset, angle, radius, speed }: { offset: number; angle: number; radius: number; speed: number }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const a = angle + t * speed * 0.15;
    ref.current.position.x = Math.cos(a) * radius;
    ref.current.position.y = Math.sin(a) * radius * 0.8;
    const flicker = Math.sin(t * 3 + offset) * 0.5 + 0.5;
    (ref.current.material as THREE.MeshBasicMaterial).opacity = flicker * 0.6;
    const s = 0.3 + flicker * 0.4;
    ref.current.scale.setScalar(s);
  });

  return (
    <mesh ref={ref} position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0.1]}>
      <circleGeometry args={[0.02, 6]} />
      <meshBasicMaterial color="#C9A84C" transparent opacity={0.4} depthWrite={false} />
    </mesh>
  );
}

/* ─── Scene with lighting ─── */
function DimsumScene() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 3, 5]} intensity={0.8} color="#FFF5E1" />
      <pointLight position={[-2, 2, 3]} intensity={0.4} color="#C9A84C" />
      <pointLight position={[2, -1, 2]} intensity={0.3} color="#C3272B" />

      <DimsumPlane />
      <SteamParticles />
      <SparkleParticles />
    </>
  );
}

function LoadingFallback() {
  return (
    <mesh>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshStandardMaterial color="#1B5E3B" wireframe />
    </mesh>
  );
}

/* ─── Main exported component ─── */
export default function FloatingDimsum3D() {
  const [ready, setReady] = useState(false);
  const [webglOK, setWebglOK] = useState(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (gl) setWebglOK(true);
    } catch {
      setWebglOK(false);
    }
    const tid = setTimeout(() => {
      if (mountedRef.current) setReady(true);
    }, 200);
    return () => {
      mountedRef.current = false;
      clearTimeout(tid);
    };
  }, []);

  // Fallback: show image with CSS animation if no WebGL
  if (!ready || !webglOK) {
    return (
      <div className="relative w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80 mx-auto">
        <div className="absolute inset-0 rounded-2xl bg-[#C9A84C]/20 blur-xl animate-pulse" />
        <img
          src="/images/dimsum_3d.png"
          alt="Dimsum"
          className="relative w-full h-full object-contain animate-float-slow drop-shadow-2xl"
        />
      </div>
    );
  }

  return (
    <div className="w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80 mx-auto">
      <Canvas
        camera={{ position: [0, 0, 3.5], fov: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ background: "transparent" }}
        dpr={[1, 1.5]}
      >
        <Suspense fallback={<LoadingFallback />}>
          <DimsumScene />
        </Suspense>
      </Canvas>
    </div>
  );
}
