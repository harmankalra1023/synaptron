"use client";

import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function CyberLotusCore() {
  const groupRef = useRef<THREE.Group | null>(null);
  const innerGimbalRef = useRef<THREE.Mesh | null>(null);
  const outerGimbalRef = useRef<THREE.Mesh | null>(null);
  const nodesRef = useRef<THREE.Group | null>(null);

  const petalGeometries = useMemo(() => {
    const geos: THREE.TubeGeometry[] = [];
    const petalCount = 6;
    for (let i = 0; i < petalCount; i++) {
      const angle = (i / petalCount) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const pts = [
        new THREE.Vector3(cos * 0.25, -0.35, sin * 0.25),
        new THREE.Vector3(cos * 1.15, -0.05, sin * 1.15),
        new THREE.Vector3(cos * 1.38, 0.72, sin * 1.38),
        new THREE.Vector3(cos * 0.38, 1.18, sin * 0.38),
        new THREE.Vector3(0, 0.85, 0),
      ];
      const curve = new THREE.CatmullRomCurve3(pts, false);
      geos.push(new THREE.TubeGeometry(curve, 36, 0.032, 8, false));
    }
    return geos;
  }, []);

  const infinityGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const segments = 96;
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const x = (1.68 * Math.cos(t)) / denom;
      const y = (1.68 * Math.sin(t) * Math.cos(t)) / denom;
      const z = 0.24 * Math.sin(t * 2);
      pts.push(new THREE.Vector3(x, y * 0.78 - 0.15, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 128, 0.036, 10, true);
  }, []);

  const neuralNodes = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.65 + (i % 3) * 0.16;
      return {
        position: [
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi) * 0.85,
          r * Math.sin(phi) * Math.sin(theta),
        ] as [number, number, number],
        color: i % 2 === 0 ? "#00D9FF" : "#D938FF",
        size: 0.055 + (i % 2) * 0.025,
      };
    });
  }, []);

  useEffect(() => {
    return () => {
      petalGeometries.forEach((g) => g.dispose());
      infinityGeometry.dispose();
    };
  }, [petalGeometries, infinityGeometry]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
      groupRef.current.rotation.x = Math.sin(t * 0.35) * 0.08;
    }
    if (innerGimbalRef.current) {
      innerGimbalRef.current.rotation.z -= delta * 0.45;
      innerGimbalRef.current.rotation.x += delta * 0.22;
    }
    if (outerGimbalRef.current) {
      outerGimbalRef.current.rotation.y -= delta * 0.18;
      outerGimbalRef.current.rotation.z = Math.cos(t * 0.28) * 0.25;
    }
    if (nodesRef.current) {
      nodesRef.current.rotation.y -= delta * 0.14;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.22} floatIntensity={0.45}>
      <group ref={groupRef} scale={1.08}>
        {/* Central glowing synapse core */}
        <mesh>
          <icosahedronGeometry args={[0.42, 1]} />
          <meshStandardMaterial
            color="#6C63FF"
            emissive="#00D9FF"
            emissiveIntensity={1.15}
            metalness={0.65}
            roughness={0.2}
          />
        </mesh>

        {/* Core wireframe cage */}
        <mesh scale={1.45}>
          <octahedronGeometry args={[0.42, 0]} />
          <meshBasicMaterial
            color="#D938FF"
            wireframe
            transparent
            opacity={0.48}
          />
        </mesh>

        {/* Symmetrical Cyber-Lotus Petal Arcs */}
        {petalGeometries.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#00D9FF" : "#D938FF"}
              emissive={idx % 2 === 0 ? "#00D9FF" : "#B12BFF"}
              emissiveIntensity={0.95}
              metalness={0.45}
              roughness={0.25}
              transparent
              opacity={0.9}
            />
          </mesh>
        ))}

        {/* Signature Infinity Ribbon */}
        <mesh geometry={infinityGeometry} rotation={[0.18, 0, 0]}>
          <meshStandardMaterial
            color="#7CE7FF"
            emissive="#00D9FF"
            emissiveIntensity={1.1}
            metalness={0.5}
            roughness={0.2}
          />
        </mesh>

        {/* Inner Robotics Gimbal Ring */}
        <mesh ref={innerGimbalRef} rotation={[Math.PI / 3, 0.25, 0]}>
          <torusGeometry args={[1.05, 0.022, 12, 80]} />
          <meshStandardMaterial
            color="#D938FF"
            emissive="#B12BFF"
            emissiveIntensity={1.0}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>

        {/* Outer Orbital Gimbal Ring */}
        <mesh ref={outerGimbalRef} rotation={[Math.PI / 2.35, -0.2, 0]}>
          <torusGeometry args={[1.92, 0.016, 12, 96]} />
          <meshStandardMaterial
            color="#00D9FF"
            emissive="#00D9FF"
            emissiveIntensity={0.7}
            transparent
            opacity={0.72}
          />
        </mesh>

        {/* Floating Neural Nodes */}
        <group ref={nodesRef}>
          {neuralNodes.map((n, i) => (
            <mesh key={i} position={n.position}>
              <sphereGeometry args={[n.size, 14, 14]} />
              <meshStandardMaterial
                color={n.color}
                emissive={n.color}
                emissiveIntensity={1.3}
              />
            </mesh>
          ))}
        </group>
      </group>
    </Float>
  );
}

function StaticOrbFallback() {
  return (
    <div className="relative h-full w-full flex items-center justify-center">
      <div className="absolute h-64 w-64 rounded-full bg-cyan-synapse/15 blur-3xl" />
      <div className="absolute h-56 w-56 rounded-full bg-violet-synapse/20 blur-3xl translate-x-6 -translate-y-4" />
      <svg
        viewBox="0 0 240 240"
        className="relative h-64 w-64 sm:h-72 sm:w-72"
        aria-label="Synaptron cyber-lotus emblem"
      >
        <defs>
          <linearGradient id="orbGrad" x1="20" y1="20" x2="220" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D9FF" />
            <stop offset="52%" stopColor="#7C6BFF" />
            <stop offset="100%" stopColor="#D938FF" />
          </linearGradient>
        </defs>
        <circle cx="120" cy="120" r="92" stroke="url(#orbGrad)" strokeWidth="1.2" strokeDasharray="6 8" fill="none" opacity="0.55" />
        <ellipse cx="120" cy="120" rx="84" ry="38" stroke="#00D9FF" strokeWidth="1.5" fill="none" opacity="0.65" transform="rotate(-18 120 120)" />
        <ellipse cx="120" cy="120" rx="84" ry="38" stroke="#D938FF" strokeWidth="1.5" fill="none" opacity="0.65" transform="rotate(18 120 120)" />
        <g stroke="url(#orbGrad)" strokeWidth="2.4" fill="none">
          <path d="M120 42 C142 74 142 108 120 132 C98 108 98 74 120 42 Z" />
          <path d="M120 132 C84 114 58 88 58 62 C86 64 106 88 120 132 Z" />
          <path d="M120 132 C156 114 182 88 182 62 C154 64 134 88 120 132 Z" />
          <path d="M56 146 C56 122 86 122 120 146 C154 170 184 170 184 146 C184 122 154 122 120 146 C86 170 56 170 56 146 Z" />
        </g>
        <circle cx="120" cy="42" r="4" fill="#00D9FF" />
        <circle cx="120" cy="146" r="5" fill="#F4F7FF" />
        <circle cx="56" cy="146" r="3.5" fill="#00D9FF" />
        <circle cx="184" cy="146" r="3.5" fill="#D938FF" />
      </svg>
    </div>
  );
}

export function SynaptronOrb3D() {
  const [canRenderWebGL, setCanRenderWebGL] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      setCanRenderWebGL(false);
      return;
    }
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2") ||
        testCanvas.getContext("webgl") ||
        testCanvas.getContext("experimental-webgl");
      setCanRenderWebGL(Boolean(gl));
    } catch {
      setCanRenderWebGL(false);
    }
  }, []);

  if (!canRenderWebGL) {
    return (
      <div className="h-[300px] sm:h-[360px] lg:h-[400px] w-full flex items-center justify-center">
        <StaticOrbFallback />
      </div>
    );
  }

  return (
    <div
      className="relative h-[300px] sm:h-[360px] lg:h-[400px] w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Synaptron neural lotus model — drag to rotate"
    >
      <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(0,217,255,0.12),rgba(177,43,255,0.1)_45%,transparent_72%)]" />
      <CanvasErrorBoundary fallback={<StaticOrbFallback />}>
        <Canvas
          camera={{ position: [0, 0.35, 5.2], fov: 42 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <ambientLight intensity={0.45} />
          <pointLight position={[4, 4, 5]} intensity={1.8} color="#00D9FF" />
          <pointLight position={[-4, -3, 4]} intensity={1.6} color="#D938FF" />
          <pointLight position={[0, 3, -3]} intensity={0.8} color="#7C6BFF" />
          <CyberLotusCore />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate
            autoRotateSpeed={0.9}
            maxPolarAngle={Math.PI * 0.72}
            minPolarAngle={Math.PI * 0.28}
          />
        </Canvas>
      </CanvasErrorBoundary>
      <p className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] tracking-wider uppercase text-ink-muted/80 whitespace-nowrap">
        Drag to orbit · Interactive 3D
      </p>
    </div>
  );
}
