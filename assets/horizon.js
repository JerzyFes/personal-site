// A print redrawn on palette or size changes. All measurements are
// in an 800 x 600 composition, with two samples per pixel for fine contour lines.
(() => {
  const canvas = document.querySelector('.horizon canvas');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const tau = 2 * Math.PI;
  const cx = 437, cy = 259, radius = 144;

  function draw() {
    const tokens = getComputedStyle(root);
    const tone = name => tokens.getPropertyValue('--' + name).trim();
    const bg = tone('bg'), ink = tone('bright-white'), blue = tone('blue');
    const lilac = tone('purple'), pink = tone('magenta'), accent = tone('corona');
    const day = root.dataset.mode === 'day';
    // Repeat the same sky at each visit, including after changing modes.
    let seed = 117;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 800, 600);

    function circle(x, y, r, fill, alpha = 1) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.fill();
    }
    function trace(color, width, alpha) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.stroke();
    }
    function glow(x, y, size, color, alpha) {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + '00');
      circle(x, y, size, gradient, alpha);
    }
    function star(x, y, size, color) {
      glow(x, y, size * 2, color, .36);
      ctx.beginPath();
      ctx.moveTo(x - size, y);
      ctx.lineTo(x + size, y);
      ctx.moveTo(x, y - size * 1.6);
      ctx.lineTo(x, y + size * 1.6);
      trace(color, .85, .95);
      circle(x, y, size * .28, color);
    }
    glow(cx, cy, 365, lilac, .25);
    glow(cx - 100, cy + 75, 264, blue, .55);
    glow(cx + 120, cy + 38, 254, pink, .42);
    for (let i = 0; i < 1650; i++) {
      const x = random() * 800, y = random() * 437;
      circle(x, y, random() ** 4 + .25, i % 3 ? ink : accent, .16 + random() * .72);
    }
    // A fine circular scale and two elliptical paths, occulted by the disk.
    for (const r of [185, 215]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, tau);
      trace(accent, .7, .39);
    }
    for (let i = 0; i < 180; i++) {
      const angle = tau * i / 180;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const r = i % 15 ? 189 : 196;
      ctx.beginPath();
      ctx.moveTo(cx + dx*185, cy + dy*185);
      ctx.lineTo(cx + dx*r, cy + dy*r);
      trace(accent, .8, .65);
    }
    for (const tilt of [-.39, .52]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 347, 98, tilt, 0, tau);
      trace(lilac, .8, .52);
    }
    [[195,141,5],[586,104,6],[702,230,4],[253,293,3],[437,44,5],[125,256,3]].forEach(
      ([x,y,r]) => star(x,y,r,ink)
    );
    // The lit rim is strongest to the left, where the two disks nearly touch.
    const rim = ctx.createLinearGradient(cx-radius, cy+50, cx+radius, cy-60);
    [ink, tone('bright-blue'), accent, pink].forEach((color,i) => rim.addColorStop(i/3,color));
    const halo = ctx.createRadialGradient(cx, cy, radius, cx, cy, radius + 64);
    halo.addColorStop(0, accent + '9a');
    halo.addColorStop(.18, lilac + '44');
    halo.addColorStop(1, lilac + '00');
    circle(cx, cy, radius + 64, halo);
    circle(cx,cy,radius,rim);
    ctx.save();
    ctx.clip();
    circle(cx+4,cy-2,radius-1,bg);
    glow(cx+80,cy+135,197,lilac,.38);
    glow(cx-123,cy+66,92,blue,.22);
    for (let i=0;i<13500;i++) {
      const x=cx + radius*(2*random()-1), y=cy + radius*(2*random()-1);
      circle(x,y,.47,accent,.045 + .18*random());
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx,cy,radius,0,tau);
    trace(rim,1.35,.94);
    glow(cx-134,cy+52,88,tone('bright-blue'),day ? .24 : .85);
    star(cx-134,cy+52,10,ink);
    // Each crest occludes the previous layer. Moving the sampling plane down
    // and sideways produces the folds and fine, tightly spaced contour lines.
    function ridge(y, height, phase, spacing, count, colors) {
      const gradient = ctx.createLinearGradient(100,0,760,0);
      colors.forEach((color,i) => gradient.addColorStop(i/(colors.length-1),color));
      function path(t) {
        ctx.beginPath();
        for (let x=0; x<=800; x+=2) {
          const u = x*.009 + phase;
          const wave = Math.sin(u+t*.9) + .38*Math.cos(2.2*u-t)
            + .17*Math.sin(u*4+t*3) + .055*Math.cos(9*u-t*2);
          const v = y+height*wave*(1-.35*t)+spacing*count*t;
          ctx.lineTo(x,v);
        }
      }
      path(0);
      ctx.lineTo(800,600);
      ctx.lineTo(0,600);
      ctx.fillStyle=bg;
      ctx.globalAlpha=1;
      ctx.fill();
      const step = canvas.clientWidth < 530 ? 2 : 1;
      for (let i=0; i<count; i+=step) {
        path(i/count);
        trace(gradient,i ? step*.86 : 1.5, i ? .85*(1-i/count)**1.4 : 1);
      }
    }
    ridge(338,35,3,2.5,64,[blue,lilac,accent,pink]);
    ridge(375,43,1.4,2.9,64,[accent,blue,lilac,accent]);
    ridge(430,48,5,3.1,56,[lilac,accent,blue,lilac]);
    ridge(488,39,2.8,3.5,46,[blue,lilac,accent,blue]);
    ctx.globalAlpha=1;
    canvas.parentElement.classList.add('printed');
  }
  draw();
  // A small group of stars follows the pointer without repainting the landscape.
  const sky = canvas.parentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  sky.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    sky.style.setProperty('--star-x', (event.clientX - rect.left) + 'px');
    sky.style.setProperty('--star-y', (event.clientY - rect.top) + 'px');
  });
  let compact = canvas.clientWidth < 530;
  new ResizeObserver(() => {
    if (compact !== (canvas.clientWidth < 530)) {
      compact = !compact;
      draw();
    }
  }).observe(canvas);
  new MutationObserver(draw).observe(root,{attributes:true,attributeFilter:['data-theme']});
})();
