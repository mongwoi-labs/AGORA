import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ProviderRecord } from '../../domain/types';
import { isWeakDevice, prefersReducedMotion } from './detect';

export function SphereCanvas({
  providers,
  pointerLighting,
  animate,
  onSelect,
}: {
  providers: ProviderRecord[];
  pointerLighting: boolean;
  animate: boolean;
  onSelect: (provider: ProviderRecord) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const selectRef = useRef(onSelect);

  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const weak = isWeakDevice();
    const narrow = window.matchMedia('(max-width: 768px)').matches;
    const reduced = prefersReducedMotion() || !animate;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.4, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !weak && !narrow,
      alpha: true,
      powerPreference: narrow || weak ? 'low-power' : 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, weak || narrow ? 1 : 1.6));
    el.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xf5f2ea, 0.35);
    const key = new THREE.PointLight(0x987aff, 18, 20);
    key.position.set(2.4, 2.2, 3);
    const rim = new THREE.PointLight(0xd6b77a, 10, 18);
    rim.position.set(-3, -1, 2);
    scene.add(ambient, key, rim);

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, weak || narrow ? 20 : 48, weak || narrow ? 20 : 48),
      new THREE.MeshStandardMaterial({
        color: 0x171b2c,
        emissive: 0x987aff,
        emissiveIntensity: 0.28,
        roughness: 0.28,
        metalness: 0.35,
      }),
    );
    scene.add(sphere);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.015, 12, weak ? 64 : 128),
      new THREE.MeshBasicMaterial({ color: 0xd6b77a }),
    );
    ring.rotation.x = Math.PI / 2.4;
    scene.add(ring);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.01, 12, weak ? 64 : 128),
      new THREE.MeshBasicMaterial({ color: 0x50e5c2 }),
    );
    ring2.rotation.x = Math.PI / 1.8;
    ring2.rotation.y = 0.4;
    scene.add(ring2);

    const nodes: THREE.Mesh[] = [];
    const count = Math.min(providers.length, weak || narrow ? 10 : 16);
    for (let i = 0; i < count; i += 1) {
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, weak || narrow ? 10 : 16, weak || narrow ? 10 : 16),
        new THREE.MeshStandardMaterial({
          color: 0xf5f2ea,
          emissive: i % 2 === 0 ? 0x987aff : 0xd6b77a,
          emissiveIntensity: 0.6,
        }),
      );
      node.userData.providerId = providers[i]?.id;
      nodes.push(node);
      scene.add(node);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let frame = 0;
    let raf = 0;
    let dragging = false;
    let lastX = 0;
    let yaw = 0;

    function resize() {
      const width = el?.clientWidth || 640;
      const height = el?.clientHeight || 360;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    function placeNodes(t: number) {
      nodes.forEach((node, i) => {
        const a = (i / nodes.length) * Math.PI * 2 + t;
        const r = 2.35 + (i % 3) * 0.12;
        node.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * 0.45, Math.sin(a) * r);
      });
    }

    let onScreen = true;
    const visibility = new IntersectionObserver(
      ([entry]) => {
        onScreen = Boolean(entry?.isIntersecting);
      },
      { threshold: 0.05 },
    );
    visibility.observe(el);

    function tick() {
      raf = requestAnimationFrame(tick);
      if (!onScreen || document.hidden || document.querySelector('[aria-modal="true"]')) return;
      frame += reduced ? 0 : 0.004;
      sphere.rotation.y = yaw + frame;
      ring.rotation.z = frame * 0.6;
      ring2.rotation.z = -frame * 0.4;
      placeNodes(frame);
      renderer.render(scene, camera);
      if (reduced) cancelAnimationFrame(raf);
    }

    function onPointerMove(event: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      if (pointerLighting) {
        key.position.x = pointer.x * 3;
        key.position.y = pointer.y * 2;
      }
      if (dragging) {
        yaw += (event.clientX - lastX) * 0.005;
        lastX = event.clientX;
      }
    }

    function onPointerDown(event: PointerEvent) {
      dragging = true;
      lastX = event.clientX;
    }

    function onPointerUp(event: PointerEvent) {
      dragging = false;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(nodes)[0];
      const id = hit?.object.userData.providerId as string | undefined;
      const provider = providers.find((p) => p.id === id);
      if (provider) selectRef.current(provider);
    }

    resize();
    tick();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      visibility.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [providers, pointerLighting, animate]);

  return <div ref={host} className="sphere-frame" aria-hidden="true" />;
}
