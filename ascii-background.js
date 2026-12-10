const canvas = document.querySelector('canvas.ascii-background');
const context = canvas.getContext('2d');

if (context) {
  const font = `12px ${getComputedStyle(canvas).getPropertyValue('--ascii-font').trim()}`;
  const rowHeight = 14;
  context.font = font;
  let cellWidth = context.measureText('0').width;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const symbols = ' .:-=+*#';
  const loopDuration = 8000;
  let width = 0;
  let height = 0;
  let previousPaint;
  let frame;
  let elapsed = 0;

  function draw(time) {
    context.clearRect(0, 0, width, height);

    for (let y = 0; y < height; y += rowHeight) {
      let row = '';

      for (let x = 0; x < width; x += cellWidth) {
        const across = (x - width * 0.68) / 82;
        const down = (y + rowHeight / 2 - height * 0.43) / 82;
        const offset = Math.sin(down * 1.5) * 0.45 + down * 0.22;
        const distance = Math.hypot(across - offset, down * 0.42);
        const bend = Math.sin(down * 2.1 + distance * 0.68 - time) * 0.65;
        const contour = Math.cos(distance * 4.5 + bend - time);
        const crest = Math.pow(Math.max(0, contour), 2);
        const edgeDistance = Math.abs(x - width * 0.68);
        const reach = x < width * 0.68 ? width * 0.68 : width * 0.32;
        const dissolve = Math.min(1, Math.max(0, (edgeDistance / reach - 0.3) / 0.7));
        const grain = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const keep = grain - Math.floor(grain) >= dissolve * 0.82;
        const ink = keep ? crest * (1 - dissolve * 0.7) : 0;
        row += symbols[Math.round(ink * (symbols.length - 1))];
      }

      context.fillText(row, 0, y);
    }
  }

  function animate(now) {
    previousPaint ??= now;
    const delta = now - previousPaint;
    if (delta >= 50) {
      elapsed = (elapsed + delta) % loopDuration;
      draw(elapsed / loopDuration * 2 * Math.PI);
      previousPaint = now;
    }

    frame = requestAnimationFrame(animate);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    previousPaint = undefined;
    if (!reducedMotion.matches) frame = requestAnimationFrame(animate);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.font = font;
    context.textBaseline = 'top';
    context.fillStyle = getComputedStyle(canvas).getPropertyValue('--accent');
    draw(elapsed / loopDuration * 2 * Math.PI);
  }

  resize();
  document.querySelector('.ascii-still').hidden = true;
  new ResizeObserver(resize).observe(canvas);

  document.fonts.load(font, '0')
    .catch(() => {
      // Use the fallback font if Roboto Mono is unavailable.
    })
    .then(() => {
      context.font = font;
      cellWidth = context.measureText('0').width;
      draw(elapsed / loopDuration * 2 * Math.PI);
      return import('https://cdn.jsdelivr.net/npm/@chenglou/pretext@1.0.0/dist/layout.js');
    })
    .then(({ measureNaturalWidth, prepareWithSegments }) => {
      cellWidth = measureNaturalWidth(prepareWithSegments('0', font));
      draw(elapsed / loopDuration * 2 * Math.PI);
    })
    .catch(() => {
      // The initial canvas measurement also works offline.
    });

  reducedMotion.addEventListener('change', syncPlayback);
  syncPlayback();
}
