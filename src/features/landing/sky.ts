// Project a twisted family of spherical latitude curves onto an orthographic plane.
export function sky(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const c = ctx,
    tau = Math.PI * 2,
    reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  try {
    paused = localStorage.getItem('agora.motion') === 'off';
  } catch {
    /* restricted storage */
  }
  const button = canvas.parentElement?.querySelector<HTMLButtonElement>('.pause');
  let seed = 18;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({ length: 780 }, () => [
    random() * 800,
    random() * 700,
    random() ** 4 * 1.55 + 0.2,
  ]);
  const points = Array.from({ length: 111 }, (_, i) =>
    Array.from({ length: 241 }, (_, j) => {
      const v = ((i - 55) / 56) * 1.53,
        a = (j * tau) / 240,
        b = v + Math.cos(v) * (0.23 * Math.sin(3 * a + v * 5) + 0.1 * Math.sin(5 * a - v * 3));
      const r = 174 * (1 + 0.025 * Math.sin(6 * a + v * 7));
      return [r * Math.cos(b) * Math.cos(a), r * Math.sin(b), r * Math.cos(b) * Math.sin(a)];
    }),
  );
  let yaw = 0,
    target = 0,
    raf = 0,
    last = 0;
  function paint() {
    c.clearRect(0, 0, 800, 700);
    c.save();
    for (const [x, y, r] of stars) {
      c.fillStyle = r > 1.35 ? '#ffda94' : '#d9cbff88';
      c.fillRect(x, y, r, r);
    }
    c.translate(400, 350);
    function glow(x: number, y: number, r: number, color: string) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'transparent');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    glow(0, 0, 335, '#784bffb0');
    function orbit(front: boolean) {
      for (const [i, angle] of [-0.42, 0.34, -1.04, -0.42].entries()) {
        c.save();
        c.rotate(angle);
        const r = [365, 320, 290, 345][i],
          h = [104, 122, 109, 94][i];
        c.strokeStyle = ['#fbd9a9af', '#beafff90', '#d8beff70', '#f4ce914d'][i];
        c.beginPath();
        c.ellipse(0, 0, r, h, 0, front ? 0 : Math.PI, front ? Math.PI : tau);
        c.stroke();
        if (front) {
          const a = [0.52, 2.78, 2.52, 2.9][i] + 0.09 * Math.sin(yaw * 4 + i);
          const x = r * Math.cos(a),
            y = h * Math.sin(a);
          glow(x, y, 32, '#ffb55c');
          c.fillStyle = '#fff4db';
          c.beginPath();
          c.arc(x, y, 5, 0, tau);
          c.fill();
        }
        c.restore();
      }
    }
    orbit(false);
    const g = c.createRadialGradient(-46, -61, 10, 0, 0, 185);
    ['#21174e', '#392278', '#160e40', '#8862ff', '#f6eeff'].forEach((s, i) =>
      g.addColorStop([0, 0.46, 0.76, 0.95, 1][i], s),
    );
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 177, 0, tau);
    c.fill();
    c.save();
    c.rotate(-0.38);
    c.globalCompositeOperation = 'lighter';
    const co = Math.cos(yaw),
      si = Math.sin(yaw);
    for (const [i, row] of points.entries()) {
      c.beginPath();
      let pen = false;
      for (const [x, y, z] of row) {
        const depth = z * co + x * si;
        if (depth < 0) {
          pen = false;
          continue;
        }
        const u = x * co - z * si,
          w = 0.96 * y + 0.28 * depth;
        if (pen) c.lineTo(u, w);
        else c.moveTo(u, w);
        pen = true;
      }
      c.strokeStyle = i % 11 === 0 ? '#ffe5af99' : i > 65 ? '#906eff82' : '#b1acff98';
      c.stroke();
    }
    glow(-117, -106, 100, '#b69aff');
    glow(107, 120, 90, '#8552fc');
    c.restore();
    orbit(true);
    c.restore();
  }
  function frame(t: number) {
    if (!canvas.isConnected) return;
    if (!document.hidden && t - last > 32) {
      yaw += (target - yaw) * 0.07 + 0.0006;
      target += 0.0006;
      paint();
      last = t;
    }
    if (!paused && !reduce.matches) raf = requestAnimationFrame(frame);
  }
  function start() {
    cancelAnimationFrame(raf);
    if (button) {
      button.hidden = reduce.matches;
      button.textContent = paused ? '▷' : 'Ⅱ';
      button.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    }
    paint();
    if (!paused && !reduce.matches) raf = requestAnimationFrame(frame);
  }
  if (button)
    button.onclick = () => {
      paused = !paused;
      start();
      try {
        localStorage.setItem('agora.motion', paused ? 'off' : 'on');
      } catch {
        /* session only */
      }
    };
  canvas.onpointermove = (e) => {
    target = (e.offsetX / canvas.clientWidth - 0.5) * 1.2;
  };
  reduce.addEventListener('change', start);
  start();
  return () => {
    cancelAnimationFrame(raf);
    reduce.removeEventListener('change', start);
  };
}
