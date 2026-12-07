import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { DesignConfig } from '@/lib/types';

export type ViewPreset = 'three-quarter' | 'side' | 'front' | 'back' | 'top' | 'sole';

export const MATERIALS: {
  id: DesignConfig['material'];
  label: string;
  surcharge: number;
  note: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
}[] = [
  { id: 'leather', label: 'Leather', surcharge: 600, note: 'Full-grain, hand-burnished', roughness: 0.42, metalness: 0.05, clearcoat: 0.55 },
  { id: 'suede', label: 'Suede', surcharge: 500, note: 'Brushed nap, soft hand', roughness: 0.92, metalness: 0.02, clearcoat: 0 },
  { id: 'knit', label: 'Knit', surcharge: 250, note: 'Zonal breathability', roughness: 0.85, metalness: 0.02, clearcoat: 0 },
  { id: 'mesh', label: 'Mesh', surcharge: 0, note: 'Engineered airflow', roughness: 0.78, metalness: 0.03, clearcoat: 0 },
  { id: 'canvas', label: 'Canvas', surcharge: 0, note: 'Washed cotton weave', roughness: 0.88, metalness: 0.01, clearcoat: 0 },
];

export const SWATCHES: { name: string; hex: string; premium?: boolean }[] = [
  { name: 'White', hex: '#F6F5F1' },
  { name: 'Black', hex: '#20242A' },
  { name: 'Lavender', hex: '#A79DFF', premium: true },
  { name: 'Coral', hex: '#FF795B', premium: true },
  { name: 'Mint', hex: '#A8DCC8', premium: true },
  { name: 'Beige', hex: '#E4D9C7', premium: true },
  { name: 'Navy', hex: '#25314C', premium: true },
  { name: 'Bone', hex: '#EDE7DA', premium: true },
];

export const DEFAULT_CONFIG: DesignConfig = {
  bodyColor: '#F6F5F1',
  laceColor: '#20242A',
  soleColor: '#F6F5F1',
  logoColor: '#6C63FF',
  accentColor: '#FF795B',
  material: 'leather',
};

const BASE_PRICE = 1999;

/** Live price for a custom pair — mirrors what the server will charge. */
export function computeDesignPrice(config: DesignConfig) {
  const material = MATERIALS.find((m) => m.id === config.material);
  let price = BASE_PRICE + (material?.surcharge || 0);
  const premiumCount = [config.bodyColor, config.laceColor, config.soleColor, config.logoColor].filter(
    (hex) => SWATCHES.find((s) => s.hex === hex)?.premium,
  ).length;
  price += premiumCount * 100;
  return price;
}

function useMaterialProps(config: DesignConfig) {
  return useMemo(() => {
    const m = MATERIALS.find((x) => x.id === config.material) || MATERIALS[0];
    return {
      roughness: m.roughness,
      metalness: m.metalness,
      clearcoat: m.clearcoat,
      clearcoatRoughness: 0.35,
    };
  }, [config.material]);
}

function Laces({ color, y = 0.62 }: { color: string; y?: number }) {
  const rows = [0.62, 0.34, 0.06, -0.22, -0.5];
  return (
    <group>
      {rows.map((x, i) => (
        <mesh key={x} position={[x, y - i * 0.045, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 1.02, 12]} />
          <meshStandardMaterial color={color} roughness={0.7} />
        </mesh>
      ))}
      {/* Knot */}
      <mesh position={[0.78, y + 0.1, 0.18]} rotation={[0.4, 0, 0.2]}>
        <torusGeometry args={[0.11, 0.035, 10, 20]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0.82, y + 0.02, -0.2]} rotation={[-0.4, 0, -0.2]}>
        <torusGeometry args={[0.1, 0.032, 10, 20]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
    </group>
  );
}

function Logo({ color }: { color: string }) {
  // Simple monogram: two angled bars forming a "V" on each side.
  return (
    <group>
      {[1, -1].map((side) => (
        <group key={side} position={[-0.1, 0.2, side * 0.62]} rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
          <mesh rotation={[0, 0, 0.6]} position={[0.02, 0.02, 0]}>
            <boxGeometry args={[0.46, 0.1, 0.03]} />
            <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
          </mesh>
          <mesh rotation={[0, 0, -0.6]} position={[-0.06, -0.04, 0]}>
            <boxGeometry args={[0.34, 0.1, 0.03]} />
            <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Sneaker({ config }: { config: DesignConfig }) {
  const mat = useMaterialProps(config);
  const upper = (
    <meshPhysicalMaterial
      color={config.bodyColor}
      roughness={mat.roughness}
      metalness={mat.metalness}
      clearcoat={mat.clearcoat}
      clearcoatRoughness={mat.clearcoatRoughness}
    />
  );

  return (
    <group position={[0, -0.1, 0]}>
      {/* Outsole */}
      <RoundedBox args={[4.1, 0.24, 1.42]} radius={0.1} smoothness={4} position={[0, -0.56, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={config.soleColor} roughness={0.85} />
      </RoundedBox>

      {/* Midsole */}
      <RoundedBox args={[4.0, 0.34, 1.38]} radius={0.16} smoothness={5} position={[0, -0.32, 0]} castShadow>
        <meshPhysicalMaterial
          color={config.soleColor}
          roughness={0.55}
          metalness={0.03}
          clearcoat={0.25}
        />
      </RoundedBox>

      {/* Main upper body */}
      <RoundedBox args={[2.3, 0.82, 1.16]} radius={0.26} smoothness={5} position={[-0.1, 0.18, 0]} castShadow>
        {upper}
      </RoundedBox>

      {/* Toe box */}
      <mesh position={[1.28, 0.02, 0]} scale={[1.15, 0.66, 0.94]} castShadow>
        <sphereGeometry args={[0.62, 32, 24]} />
        {upper}
      </mesh>

      {/* Heel counter */}
      <RoundedBox args={[0.86, 0.96, 1.1]} radius={0.24} smoothness={5} position={[-1.16, 0.26, 0]} castShadow>
        {upper}
      </RoundedBox>

      {/* Ankle collar */}
      <mesh position={[-0.72, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.4, 0.12, 14, 32]} />
        {upper}
      </mesh>

      {/* Tongue */}
      <RoundedBox
        args={[0.9, 0.42, 0.86]}
        radius={0.14}
        smoothness={4}
        position={[0.42, 0.6, 0]}
        rotation={[0, 0, -0.12]}
        castShadow
      >
        {upper}
      </RoundedBox>

      {/* Heel tab */}
      <mesh position={[-1.58, 0.62, 0]} rotation={[0, 0, 0.28]}>
        <boxGeometry args={[0.14, 0.42, 0.5]} />
        <meshStandardMaterial color={config.accentColor} roughness={0.6} />
      </mesh>

      {/* Side accent stripe */}
      {[1, -1].map((side) => (
        <mesh key={side} position={[-0.25, 0.02, side * 0.6]} rotation={[0, 0, -0.16]}>
          <boxGeometry args={[1.9, 0.13, 0.03]} />
          <meshStandardMaterial color={config.accentColor} roughness={0.5} />
        </mesh>
      ))}

      {/* Eyelets */}
      {[0.62, 0.34, 0.06, -0.22, -0.5].map((x, i) => (
        <group key={`eye-${x}`}>
          {[1, -1].map((side) => (
            <mesh
              key={side}
              position={[x, 0.58 - i * 0.045, side * 0.47]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.04, 0.04, 0.04, 10]} />
              <meshStandardMaterial color="#9A9A94" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}

      <Laces color={config.laceColor} />
      <Logo color={config.logoColor} />
    </group>
  );
}

const VIEWS: Record<ViewPreset, [number, number, number]> = {
  'three-quarter': [4.6, 2.3, 5.4],
  side: [0.1, 0.6, 6.6],
  front: [6.6, 0.9, 0.2],
  back: [-6.6, 0.9, 0.2],
  top: [0.05, 6.8, 0.6],
  sole: [0.05, -6.2, 0.6],
};

function CameraRig({ view }: { view: ViewPreset }) {
  const { camera } = useThree();
  const controls = useThree((state) => state.controls) as any;
  const target = useMemo(() => new THREE.Vector3(...VIEWS[view]), [view]);
  const frame = useRef(0);

  useEffect(() => {
    frame.current = 0;
  }, [view]);

  useFrame(() => {
    // Smoothly settle the camera into the requested preset, then stop.
    if (frame.current > 90) return;
    camera.position.lerp(target, 0.12);
    controls?.update?.();
    frame.current += 1;
  });

  return null;
}

export interface Sneaker3DProps {
  config: DesignConfig;
  view?: ViewPreset;
  autoRotate?: boolean;
  interactive?: boolean;
  className?: string;
  showShadow?: boolean;
}

export default function Sneaker3D({
  config,
  view = 'three-quarter',
  autoRotate = true,
  interactive = true,
  className = 'h-full w-full',
  showShadow = true,
}: Sneaker3DProps) {
  const [dragging, setDragging] = useState(false);

  return (
    <div className={className} style={{ touchAction: 'pan-y' }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: VIEWS[view], fov: 34, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true }}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
      >
        <color attach="background" args={['#FAFAF7']} />
        <ambientLight intensity={1.1} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={2.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-5, 3, -4]} intensity={0.7} color="#CFC9FF" />
        <pointLight position={[0, -3, 2]} intensity={0.5} color="#FFD3C6" />

        <Suspense fallback={null}>
          <group position={[0, 0.1, 0]}>
            <Sneaker config={config} />
          </group>

          {showShadow && (
            <ContactShadows
              position={[0, -1.05, 0]}
              opacity={0.35}
              scale={11}
              blur={2.6}
              far={4}
              color="#20242A"
            />
          )}
        </Suspense>

        <OrbitControls
          makeDefault
          enabled={interactive}
          enablePan={false}
          autoRotate={autoRotate && !dragging}
          autoRotateSpeed={1.1}
          minDistance={3.6}
          maxDistance={11}
          minPolarAngle={0.25}
          maxPolarAngle={Math.PI - 0.25}
          target={[0, 0.1, 0]}
        />
        <CameraRig view={view} />
      </Canvas>
    </div>
  );
}
