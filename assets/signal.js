// Each point keeps its place in the final Umbra mark, even when undoing a step.
const drawSignal = (() => {
  let seed = 431;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const points = Array.from({length: 6400}, (_, i) => {
    const angle = (i % 4) * Math.PI / 2;
    const core = i < 620;
    const radius = core ? random() * 46 : 96 + random() * 104;
    const u = random() * radius, v = radius - u;
    const x = u * Math.cos(angle) - v * Math.sin(angle);
    const y = u * Math.sin(angle) + v * Math.cos(angle);
    const spread = .12 + random() ** 3 * 3.4;
    const dx = spread * (190 * Math.sin(v / 33) + 210 * (random() - .5));
    const dy = spread * (150 * Math.cos(x / 42) + 200 * (random() - .5));
    const color = core ? 'corona' : x > 0 && y > 0 ? 'blue' : 'cyan';
    return {x, y, dx, dy, color, light: random() ** 2};
  });

  return (canvas, fraction) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const style = getComputedStyle(document.documentElement);
    const palette = {};
    for (const key of ['cyan', 'blue', 'corona', 'quiet']) {
      palette[key] = style.getPropertyValue('--' + key).trim();
    }
    ctx.setTransform(canvas.width / 720, 0, 0, canvas.height / 560, 0, 0);
    ctx.clearRect(0, 0, 720, 560);
    ctx.translate(360, 280);
    ctx.globalAlpha = .45;
    ctx.fillStyle = palette.quiet;
    for (let x = -320; x <= 320; x += 20) {
      for (let y = -240; y <= 240; y += 20) ctx.fillRect(x, y, 2, 2);
    }
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.moveTo(-212, 0);
      ctx.lineTo(0, -212);
      ctx.moveTo(0, -230);
      ctx.lineTo(0, -194);
      for (let x = -120; x <= 120; x += 5) {
        ctx.moveTo(x, -240);
        ctx.lineTo(x, x % 30 ? -236 : -230);
      }
      ctx.fillRect(-216, -4, 8, 8);
    }
    ctx.strokeStyle = palette.cyan;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const chaos = (1 - fraction) ** 1.4;
    for (const p of points) {
      const x = p.x + p.dx * chaos, y = p.y + p.dy * chaos;
      if (Math.abs(x) > 345 || Math.abs(y) > 264) continue;
      ctx.globalAlpha = .28 + .72 * p.light;
      ctx.fillStyle = palette[p.color];
      const size = 1.5 + 3 * p.light;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  };
})();

(() => {
  const meter = document.querySelector('.signal');
  const canvas = meter.querySelector('canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const progress = () => Number(meter.getAttribute('aria-valuenow')) / Number(meter.getAttribute('aria-valuemax'));
  let value = progress(), frame;
  function update() {
    cancelAnimationFrame(frame);
    const from = value, to = progress(), start = performance.now();
    function paint(now) {
      const t = reduce.matches || from === to ? 1 : Math.min(1, Math.max(0, (now - start) / 380));
      value = from + (to - from) * t * t * (3 - 2 * t);
      drawSignal(canvas, value);
      if (t < 1) frame = requestAnimationFrame(paint);
    }
    paint(start);
  }
  update();
  new MutationObserver(update).observe(meter, {attributeFilter: ['aria-valuenow']});
  new MutationObserver(update).observe(document.documentElement, {attributeFilter: ['data-theme']});
})();
