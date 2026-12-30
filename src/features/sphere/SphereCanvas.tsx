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
    // Spherical filaments follow the same undulating latitudes as the entry artwork.
    const threads = new THREE.Group();
    for (let i = -36; i <= 36; i++) {
      const latitude = (i / 37) * 1.51;
      const points = Array.from({ length: 160 }, (_, j) => {
        const a = (j / 160) * Math.PI * 2;
        const b =
          latitude +
          Math.cos(latitude) *
            (0.21 * Math.sin(3 * a + latitude * 5) + 0.08 * Math.sin(5 * a - latitude * 3));
        return new THREE.Vector3(
          Math.cos(b) * Math.cos(a),
          Math.sin(b),
          Math.cos(b) * Math.sin(a),
        ).multiplyScalar(1.39);
      });
      threads.add(
        new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(points),
          new THREE.LineBasicMaterial({
            color: i % 9 ? 0xb9a6ff : 0xffdd9c,
            transparent: true,
            opacity: 0.64,
            blending: THREE.AdditiveBlending,
          }),
        ),
      );
    }
    threads.rotation.z = -0.32;
    scene.add(threads);
    const stars = new THREE.BufferGeometry().setFromPoints(
      Array.from(
        { length: 1050 },
        (_, i) =>
          new THREE.Vector3(Math.sin(i * 43.2) * 12, Math.sin(i * 9.52) * 6, -3 - Math.cos(i) * 2),
      ),
    );
    scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ size: 0.018, color: 0xd2caff })));

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.015, 12, weak ? 64 : 128),
      new THREE.MeshBasicMaterial({ color: 0xd6b77a }),
    );
    ring.rotation.x = Math.PI / 2.65;
    ring.rotation.y = 0.65;
    scene.add(ring);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.01, 12, weak ? 64 : 128),
      new THREE.MeshBasicMaterial({ color: 0x50e5c2 }),
    );
    ring2.rotation.x = Math.PI / 1.8;
    ring2.rotation.y = -0.54;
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
    let focus = 0;
    let startX = 0;

    function resize() {
      const width = el?.clientWidth || 640;
      const height = el?.clientHeight || 360;
      camera.aspect = width / height;
      camera.position.z = 7.2 / Math.min(1, camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    function placeNodes(t: number) {
      nodes.forEach((node, i) => {
        const a = (i / nodes.length) * Math.PI * 2 + t;
        const r = 2.35 + (i % 3) * 0.12;
        node.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.81, Math.sin(a * 2) * 1.24);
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
      frame += reduced || dragging ? 0 : 0.0016;
      threads.rotation.y = yaw + frame;
      camera.position.x += (focus - camera.position.x) * 0.07;
      camera.lookAt(0, 0, 0);
      sphere.rotation.y = yaw + frame;
      ring.rotation.z = frame * 0.6;
      ring2.rotation.z = -frame * 0.4;
      placeNodes(frame + yaw);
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
      startX = event.clientX;
      renderer.domElement.setPointerCapture(event.pointerId);
      lastX = event.clientX;
    }

    function onPointerUp(event: PointerEvent) {
      dragging = false;
      if (Math.abs(startX - event.clientX) > 4) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(nodes)[0];
      const id = hit?.object.userData.providerId as string | undefined;
      const provider = providers.find((p) => p.id === id);
      if (provider && hit) {
        focus = hit.object.position.x * 0.55;
        for (const node of nodes) node.scale.setScalar(node === hit.object ? 1.5 : 1);
        selectRef.current(provider);
      }
    }

    function cancelDrag() {
      dragging = false;
    }
    renderer.domElement.addEventListener('pointercancel', cancelDrag);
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
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          obj.material.dispose();
        }
      });
      renderer.domElement.removeEventListener('pointercancel', cancelDrag);
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [providers, pointerLighting, animate]);

  return <div ref={host} className="sphere-frame" aria-hidden="true" />;
}
