import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/*
 * A glucose molecule (β-D-glucopyranose, stylised) built from spheres and
 * cylinders, circled by a ring that stands for the 70–180 mg/dL target range,
 * with one "reading" travelling along it.
 */

type Atom = { el: "C" | "O" | "H"; p: THREE.Vector3 };

function buildGlucose() {
  const atoms: Atom[] = [];
  const bonds: [number, number][] = [];
  const add = (el: Atom["el"], p: THREE.Vector3) => atoms.push({ el, p }) - 1;

  // Six-membered chair ring: O5, C1, C2, C3, C4, C5.
  const R = 1.35;
  const ringEl: Atom["el"][] = ["O", "C", "C", "C", "C", "C"];
  const ring = ringEl.map((el, i) => {
    const a = (i / 6) * Math.PI * 2;
    const pucker = i % 2 === 0 ? 0.26 : -0.26;
    return add(el, new THREE.Vector3(Math.cos(a) * R, pucker, Math.sin(a) * R));
  });
  ring.forEach((idx, i) => bonds.push([idx, ring[(i + 1) % 6]]));

  // Substituents point outward (equatorial) with a small tilt against the pucker.
  const outward = (i: number, len: number, lift = 0) => {
    const base = atoms[ring[i]].p;
    const dir = new THREE.Vector3(base.x, 0, base.z).normalize();
    return base.clone().add(dir.multiplyScalar(len)).add(new THREE.Vector3(0, lift - base.y * 0.6, 0));
  };
  const axialH = (i: number) => {
    const base = atoms[ring[i]].p;
    const idx = add("H", base.clone().add(new THREE.Vector3(0, Math.sign(base.y) * 0.95, 0)));
    bonds.push([ring[i], idx]);
  };
  const hydroxyl = (i: number) => {
    const o = add("O", outward(i, 1.25));
    bonds.push([ring[i], o]);
    const h = add("H", atoms[o].p.clone().add(new THREE.Vector3(0, 0.75, 0.25)));
    bonds.push([o, h]);
  };

  // C1–C4 carry OH groups; C5 carries CH2OH.
  [1, 2, 3, 4].forEach((i) => {
    hydroxyl(i);
    axialH(i);
  });
  const c6 = add("C", outward(5, 1.3, 0.35));
  bonds.push([ring[5], c6]);
  axialH(5);
  const o6 = add("O", atoms[c6].p.clone().add(new THREE.Vector3(0.55, 0.95, 0.3)));
  bonds.push([c6, o6]);
  const h6 = add("H", atoms[o6].p.clone().add(new THREE.Vector3(0.6, 0.35, -0.2)));
  bonds.push([o6, h6]);

  // Centre the molecule.
  const centre = new THREE.Vector3();
  atoms.forEach((a) => centre.add(a.p));
  centre.divideScalar(atoms.length);
  atoms.forEach((a) => a.p.sub(centre));
  return { atoms, bonds };
}

const ATOM_STYLE = {
  C: { r: 0.34, color: "#155c46" },
  O: { r: 0.3, color: "#58c29a" },
  H: { r: 0.17, color: "#f4faf7" },
} as const;

function Molecule() {
  const { atoms, bonds } = useMemo(() => buildGlucose(), []);
  const bondGeo = useMemo(() => new THREE.CylinderGeometry(0.075, 0.075, 1, 16), []);
  const sphereGeo = useMemo(() => new THREE.SphereGeometry(1, 40, 40), []);
  const materials = useMemo(
    () => ({
      C: new THREE.MeshPhysicalMaterial({ color: ATOM_STYLE.C.color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 }),
      O: new THREE.MeshPhysicalMaterial({ color: ATOM_STYLE.O.color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
      H: new THREE.MeshPhysicalMaterial({ color: ATOM_STYLE.H.color, roughness: 0.35, clearcoat: 0.6 }),
      bond: new THREE.MeshPhysicalMaterial({ color: "#cfe7da", roughness: 0.4, clearcoat: 0.5 }),
    }),
    [],
  );

  useEffect(
    () => () => {
      bondGeo.dispose();
      sphereGeo.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    },
    [bondGeo, sphereGeo, materials],
  );

  const bondTransforms = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return bonds.map(([a, b]) => {
      const pa = atoms[a].p;
      const pb = atoms[b].p;
      const dir = pb.clone().sub(pa);
      return {
        position: pa.clone().add(pb).multiplyScalar(0.5),
        quaternion: new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()),
        length: dir.length(),
      };
    });
  }, [atoms, bonds]);

  return (
    <group>
      {atoms.map((a, i) => (
        <mesh
          key={i}
          geometry={sphereGeo}
          material={materials[a.el]}
          position={a.p}
          scale={ATOM_STYLE[a.el].r}
        />
      ))}
      {bondTransforms.map((b, i) => (
        <mesh
          key={`b${i}`}
          geometry={bondGeo}
          material={materials.bond}
          position={b.position}
          quaternion={b.quaternion}
          scale={[1, b.length, 1]}
        />
      ))}
    </group>
  );
}

/** The target range as a ring, with one reading orbiting inside it. */
function RangeRing({ animate }: { animate: boolean }) {
  const dot = useRef<THREE.Mesh>(null);
  const t = useRef(0.6);
  useFrame((_, delta) => {
    if (!dot.current) return;
    if (animate) t.current += delta * 0.45;
    const a = t.current;
    dot.current.position.set(Math.cos(a) * 3.1, Math.sin(a * 2) * 0.12, Math.sin(a) * 3.1);
  });
  return (
    <group rotation={[0.42, 0, -0.18]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.1, 0.2, 24, 160]} />
        <meshPhysicalMaterial color="#1e7a5e" transparent opacity={0.22} roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.1, 0.035, 12, 160]} />
        <meshBasicMaterial color="#1e7a5e" />
      </mesh>
      <mesh ref={dot}>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshPhysicalMaterial color="#0d3b2e" roughness={0.2} clearcoat={1} emissive="#1e7a5e" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function Environment() {
  // Soft studio reflections for the glossy atoms, attached as scene.environment.
  const gl = useThree((s) => s.gl);
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return texture;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive object={env} attach="environment" />;
}

/** Slow spin, plus a gentle tilt toward the pointer and drag-to-turn. */
function Rig({ animate, children }: { animate: boolean; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef(0);
  const drag = useRef<{ active: boolean; x: number; velocity: number }>({ active: false, x: 0, velocity: 0 });
  const { gl } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      drag.current = { active: true, x: e.clientX, velocity: 0 };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag.current.active) return;
      const dx = e.clientX - drag.current.x;
      drag.current.x = e.clientX;
      spin.current += dx * 0.01;
      drag.current.velocity = dx * 0.01;
    };
    const up = () => (drag.current.active = false);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    if (!drag.current.active) {
      drag.current.velocity *= 0.94;
      spin.current += drag.current.velocity + (animate ? delta * 0.25 : 0);
    }
    g.rotation.y = spin.current;
    const tx = animate ? state.pointer.y * 0.25 : 0;
    const tz = animate ? -state.pointer.x * 0.15 : 0;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.35 + tx, 0.05);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, tz, 0.05);
    g.position.y = animate ? Math.sin(state.clock.elapsedTime * 0.8) * 0.12 : 0;
  });

  return <group ref={group}>{children}</group>;
}

export default function GlucoseMolecule({ reduceMotion }: { reduceMotion: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Stop rendering while the hero is scrolled out of view.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const animate = !reduceMotion;

  return (
    <div ref={host} className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.6, 11.5], fov: 38 }}
        frameloop={!visible ? "never" : animate ? "always" : "demand"}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        aria-hidden>
        <Environment />
        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 6, 5]} intensity={1.6} />
        <directionalLight position={[-5, -2, -4]} intensity={0.5} color="#bfe6d4" />
        <Rig animate={animate}>
          <Molecule />
          <RangeRing animate={animate} />
        </Rig>
      </Canvas>
    </div>
  );
}
