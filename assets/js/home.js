/* =========================================================
   ATMA NUSANTARA - HOME PAGE ANIMATIONS & INTERACTIONS
   StarBorder, CountUp (count / roll / type), Typewriter, & LogoLoop
   ========================================================= */

/* --- StarBorder (Hero "Let's Explore!" button) --- */
(() => {
  'use strict';

  const THEMES = {
    dark: {
      surface: '#0c0c0f',
      text: '#fafafa',
      track: 'rgba(255, 255, 255, 0.1)',
      light: '#ffffff'
    },
    light: {
      surface: '#ffffff',
      text: '#18181b',
      track: 'rgba(24, 24, 27, 0.12)',
      light: '#18181b'
    }
  };

  const HOVERS = ['lap', 'brighten', 'reveal', 'none'];
  const BLEED = 48;
  const LAP = 0.9;
  const TAU = Math.PI * 2;
  const WHITE = [255, 255, 255];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = (value, total) => ((value % total) + total) % total;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgba = (rgb, alpha) =>
    `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${clamp(alpha, 0, 1).toFixed(3)})`;

  let colorContext = null;

  const toRgb = color => {
    colorContext = colorContext ?? document.createElement('canvas').getContext('2d');
    if (!colorContext) return WHITE;
    colorContext.fillStyle = '#000000';
    colorContext.fillStyle = color;
    const value = String(colorContext.fillStyle);
    if (value.startsWith('#')) {
      const hex = parseInt(value.slice(1, 7), 16);
      return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
    }
    const parts = value.match(/[\d.]+/g)?.map(Number) ?? WHITE;
    return [parts[0], parts[1], parts[2]];
  };

  const drawRoundedRect = (ctx, x, y, width, height, radius) => {
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, radius);
      return;
    }
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.arcTo(x + width, y, x + width, y + r, r);
    ctx.lineTo(x + width, y + height - r);
    ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
    ctx.lineTo(x + r, y + height);
    ctx.arcTo(x, y + height, x, y + height - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  };

  const outline = (width, height, radius) => {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    const arc = (Math.PI * r) / 2;
    const across = Math.max(0, width - 2 * r);
    const down = Math.max(0, height - 2 * r);
    const segments = [
      { length: across, x: r, y: 0, dx: 1, dy: 0, angle: null },
      { length: arc, x: width - r, y: r, dx: 0, dy: 0, angle: -Math.PI / 2 },
      { length: down, x: width, y: r, dx: 0, dy: 1, angle: null },
      { length: arc, x: width - r, y: height - r, dx: 0, dy: 0, angle: 0 },
      { length: across, x: width - r, y: height, dx: -1, dy: 0, angle: null },
      { length: arc, x: r, y: height - r, dx: 0, dy: 0, angle: Math.PI / 2 },
      { length: down, x: 0, y: height - r, dx: 0, dy: -1, angle: null },
      { length: arc, x: r, y: r, dx: 0, dy: 0, angle: Math.PI }
    ];
    return {
      r,
      segments,
      total: Math.max(
        1,
        segments.reduce((sum, segment) => sum + segment.length, 0)
      )
    };
  };

  const pointAt = (shape, distance, point) => {
    let s = wrap(distance, shape.total);
    for (const segment of shape.segments) {
      if (segment.length > 0 && s <= segment.length) {
        if (segment.angle === null) {
          point.x = segment.x + segment.dx * s;
          point.y = segment.y + segment.dy * s;
          point.nx = segment.dy;
          point.ny = -segment.dx;
        } else {
          const angle = segment.angle + s / shape.r;
          point.nx = Math.cos(angle);
          point.ny = Math.sin(angle);
          point.x = segment.x + point.nx * shape.r;
          point.y = segment.y + point.ny * shape.r;
        }
        return point;
      }
      s -= segment.length;
    }
    return point;
  };

  const project = (shape, px, py) => {
    let best = Infinity;
    let found = 0;
    let offset = 0;
    shape.segments.forEach(segment => {
      if (segment.length > 0) {
        let s = 0;
        let x = 0;
        let y = 0;
        if (segment.angle === null) {
          s = clamp((px - segment.x) * segment.dx + (py - segment.y) * segment.dy, 0, segment.length);
          x = segment.x + segment.dx * s;
          y = segment.y + segment.dy * s;
        } else {
          let angle = wrap(Math.atan2(py - segment.y, px - segment.x) - segment.angle, TAU);
          if (angle > Math.PI / 2) angle = angle > Math.PI * 1.25 ? 0 : Math.PI / 2;
          s = angle * shape.r;
          x = segment.x + Math.cos(segment.angle + angle) * shape.r;
          y = segment.y + Math.sin(segment.angle + angle) * shape.r;
        }
        const distance = (px - x) ** 2 + (py - y) ** 2;
        if (distance < best) {
          best = distance;
          found = offset + s;
        }
      }
      offset += segment.length;
    });
    return found;
  };

  const parseNumber = (value, fallback) => {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const parseBoolean = (value, fallback) => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'boolean') return value;
    const normalized = String(value).trim().toLowerCase();
    if (normalized === '' || normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
    return fallback;
  };

  function initStarBorder(root, options = {}) {
    if (!root || root.dataset.starBorderReady === 'true') return null;

    const ds = root.dataset;
    const theme = options.theme ?? ds.starTheme ?? 'dark';
    const palette = THEMES[theme] ?? THEMES.dark;
    const light = options.color ?? ds.starColor ?? palette.light;
    const trailColor = options.trailColor ?? ds.starTrailColor ?? light;
    const hoverOption = options.hover ?? ds.starHover ?? 'lap';
    const directionOption = options.direction ?? ds.starDirection ?? 'clockwise';

    const settings = {
      light: theme === 'light',
      color: light,
      trailColor,
      duration: Math.max(0.3, parseNumber(options.duration ?? ds.starDuration, 4)),
      thickness: Math.max(0.5, parseNumber(options.thickness ?? ds.starThickness, 1)),
      radius: Math.max(0, parseNumber(options.radius ?? ds.starRadius, 12)),
      trailLength: clamp(parseNumber(options.trailLength ?? ds.starTrailLength, 0.3), 0, 1),
      stars: clamp(Math.round(parseNumber(options.stars ?? ds.starStars, 1)), 1, 6),
      glow: clamp(parseNumber(options.glow ?? ds.starGlow, 0.6), 0, 1),
      sparkle: parseBoolean(options.sparkle ?? ds.starSparkle, false),
      direction: directionOption === 'counterclockwise' ? -1 : 1,
      hover: HOVERS.includes(hoverOption) ? hoverOption : 'lap',
      clickPulse: parseBoolean(options.clickPulse ?? ds.starClickPulse, true)
    };

    const backgroundColor = options.backgroundColor ?? ds.starBg ?? palette.surface;
    const textColor = options.textColor ?? ds.starText ?? palette.text;
    const borderColor = options.borderColor ?? ds.starBorderColor ?? palette.track;

    if (!root.classList.contains('star-border')) {
      root.classList.add('star-border');
    }

    root.style.setProperty('--star-border-radius', `${settings.radius}px`);
    root.style.setProperty('--star-border-thickness', `${settings.thickness}px`);
    root.style.setProperty('--star-border-surface', backgroundColor);
    root.style.setProperty('--star-border-text', textColor);
    root.style.setProperty('--star-border-track', borderColor);

    let canvas = root.querySelector(':scope > canvas.star-border__light');
    let createdCanvas = false;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'star-border__light';
      canvas.setAttribute('aria-hidden', 'true');
      root.insertBefore(canvas, root.firstChild);
      createdCanvas = true;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (createdCanvas) canvas.remove();
      return null;
    }

    root.dataset.starBorderReady = 'true';

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const point = { x: 0, y: 0, nx: 0, ny: -1 };
    const state = {
      width: 0,
      height: 0,
      dpr: 1,
      phase: 0,
      velocity: 0,
      motion: 0,
      lap: -1,
      time: 0,
      reveal: settings.hover === 'reveal' ? 0 : 1,
      boost: 0,
      flash: 0,
      emit: 0,
      hovered: false,
      focused: false,
      pointerX: 0,
      pointerY: 0,
      visible: true
    };
    const pulses = [];
    const dust = [];
    const colors = { key: '', head: WHITE, tail: WHITE };
    let raf = 0;
    let last = performance.now();
    let alive = true;
    let resizePending = false;

    const applyMeasure = () => {
      state.width = root.offsetWidth;
      state.height = root.offsetHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round((state.width + BLEED * 2) * state.dpr));
      canvas.height = Math.max(1, Math.round((state.height + BLEED * 2) * state.dpr));
    };

    const wake = () => {
      if (raf || !alive || !state.visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const measure = () => {
      resizePending = true;
      wake();
    };

    const local = event => {
      const rect = root.getBoundingClientRect();
      const scaleX = rect.width ? state.width / rect.width : 1;
      const scaleY = rect.height ? state.height / rect.height : 1;
      return [(event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY];
    };

    const shapeFor = s =>
      outline(
        Math.max(1, state.width - s.thickness),
        Math.max(1, state.height - s.thickness),
        s.radius - s.thickness / 2
      );

    const stroke = (x1, y1, x2, y2, width, style) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    const drawTrail = (s, shape, head, length, sign, intensity, tip = true) => {
      if (length < 0.5 || intensity <= 0) return;
      const steps = clamp(Math.ceil(length / 2), 2, 90);
      pointAt(shape, head, point);
      let px = point.x;
      let py = point.y;
      for (let i = 1; i <= steps; i++) {
        pointAt(shape, head - sign * length * (i / steps), point);
        const u = 1 - (i - 0.5) / steps;
        const fade = u * u * intensity;
        let tone = mix(colors.tail, colors.head, u);
        if (!s.light) tone = mix(tone, WHITE, u ** 6 * 0.65);
        ctx.lineCap = tip && i === 1 ? 'round' : 'butt';
        stroke(px, py, point.x, point.y, 2 + 6 * s.glow, rgba(tone, fade * (s.light ? 0.1 : 0.2) * s.glow));
        stroke(px, py, point.x, point.y, s.thickness, rgba(tone, fade));
        px = point.x;
        py = point.y;
      }
    };

    const drawHead = (s, x, y, intensity, twinkle) => {
      if (intensity <= 0) return;
      const tone = colors.head;
      const reach = (12 + 40 * s.glow) * (s.light ? 0.6 : 1);
      const bloom = ctx.createRadialGradient(x, y, 0, x, y, reach);
      const strength = (s.light ? 0.08 : 0.4) * s.glow * intensity;
      bloom.addColorStop(0, rgba(tone, strength));
      bloom.addColorStop(0.2, rgba(tone, strength * 0.4));
      bloom.addColorStop(0.5, rgba(tone, strength * 0.1));
      bloom.addColorStop(1, rgba(tone, 0));
      ctx.fillStyle = bloom;
      ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      if (!s.sparkle) return;

      const size = (1 + s.thickness * 0.6) * (s.light ? 0.85 : 1);
      const core = ctx.createRadialGradient(x, y, 0, x, y, size * 2.2);
      core.addColorStop(0, rgba(s.light ? tone : WHITE, intensity));
      core.addColorStop(s.light ? 0.3 : 0.4, rgba(s.light ? tone : mix(tone, WHITE, 0.5), intensity * 0.9));
      core.addColorStop(s.light ? 0.55 : 1, rgba(tone, s.light ? intensity * 0.12 : 0));
      core.addColorStop(1, rgba(tone, 0));
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(x, y, size * 2.2, 0, TAU);
      ctx.fill();

      const spike = (3 + 4 * s.glow + s.thickness * 1.5) * twinkle;
      const center = s.light ? tone : WHITE;
      const horizontal = ctx.createLinearGradient(x - spike, y, x + spike, y);
      horizontal.addColorStop(0, rgba(tone, 0));
      horizontal.addColorStop(0.5, rgba(center, intensity * 0.95));
      horizontal.addColorStop(1, rgba(tone, 0));
      stroke(x - spike, y, x + spike, y, s.light ? 0.75 : 1, horizontal);
      const vertical = ctx.createLinearGradient(x, y - spike, x, y + spike);
      vertical.addColorStop(0, rgba(tone, 0));
      vertical.addColorStop(0.5, rgba(center, intensity * 0.95));
      vertical.addColorStop(1, rgba(tone, 0));
      stroke(x, y - spike, x, y + spike, s.light ? 0.75 : 1, vertical);
    };

    const spawnDust = (x, y, nx, ny, speed) => {
      if (dust.length > 48) return;
      const push = 3 + Math.random() * 10;
      const drift = (Math.random() - 0.5) * 8;
      dust.push({
        x: x + nx * (Math.random() * 3 - 1),
        y: y + ny * (Math.random() * 3 - 1),
        vx: nx * push - ny * drift - speed * -ny * 0.04,
        vy: ny * push + nx * drift - speed * nx * 0.04,
        age: 0,
        life: 0.35 + Math.random() * 0.5,
        size: 0.45 + Math.random() * 0.7,
        seed: Math.random() * TAU
      });
    };

    const draw = (base, shape) => {
      const s = state.boost > 0.001 ? { ...base, glow: Math.min(1.5, base.glow + 0.4 * state.boost) } : base;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (state.width < 2 || state.height < 2) return;
      const offset = (BLEED + s.thickness / 2) * state.dpr;
      ctx.setTransform(state.dpr, 0, 0, state.dpr, offset, offset);
      ctx.globalCompositeOperation = s.light ? 'source-over' : 'lighter';
      ctx.lineCap = 'butt';

      const total = shape.total;
      const spacing = total / s.stars;
      const speed = Math.abs(state.motion);
      const sign = state.motion >= 0 ? 1 : -1;
      const span = s.trailLength * s.duration;
      const length = Math.min(speed * span, spacing * 0.92, total * 0.6);
      const intensity = state.reveal * (1 + 0.4 * state.boost + 0.6 * state.flash);

      const ring = state.flash * (s.light ? 0.18 : 0.32) + state.boost * state.reveal * (s.light ? 0.07 : 0.12);
      if (ring > 0.005) {
        ctx.lineWidth = s.thickness + 2 * s.glow;
        ctx.strokeStyle = rgba(colors.head, ring);
        ctx.beginPath();
        drawRoundedRect(
          ctx,
          0,
          0,
          Math.max(1, state.width - s.thickness),
          Math.max(1, state.height - s.thickness),
          Math.max(0, shape.r)
        );
        ctx.stroke();
      }

      const still = clamp(1 - speed / Math.max(1, (total / s.duration) * 0.6), 0, 1) * Math.min(1, intensity);
      const rest = (10 + 14 * s.glow + s.thickness * 2) * still;
      for (let i = 0; i < s.stars; i++) {
        const head = state.phase + i * spacing;
        drawTrail(s, shape, head, length, sign, Math.min(1, intensity));
        if (still > 0.01) {
          drawTrail(s, shape, head, rest, 1, still, false);
          drawTrail(s, shape, head, rest, -1, still, false);
        }
      }

      pulses.forEach(pulse => {
        const progress = pulse.age / 0.65;
        const fade = (1 - progress) ** 2;
        const travel = (total / 2) * (1 - (1 - Math.min(1, pulse.age / 0.5)) ** 2);
        const tail = Math.min(travel, total * 0.16);
        [1, -1].forEach(way => {
          const front = pulse.origin + way * travel;
          drawTrail(s, shape, front, tail, way, fade);
          pointAt(shape, front, point);
          drawHead(s, point.x, point.y, fade * 0.8, 0.8);
        });
      });

      for (let i = 0; i < s.stars; i++) {
        pointAt(shape, state.phase + i * spacing, point);
        const twinkle = 0.82 + 0.18 * Math.sin(state.time * 6.1 + i * 2.3) * Math.sin(state.time * 2.7 + i);
        drawHead(s, point.x, point.y, Math.min(1.3, intensity), twinkle);
      }

      dust.forEach(mote => {
        const left = 1 - mote.age / mote.life;
        const shimmer = 0.45 + 0.55 * Math.sin(state.time * 20 + mote.seed);
        const alpha = left * shimmer * state.reveal * (s.light ? 0.35 : 0.9);
        if (alpha <= 0.01) return;
        ctx.fillStyle = rgba(s.light ? colors.head : mix(colors.tail, WHITE, 0.6), alpha);
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.size * (0.6 + 0.4 * left), 0, TAU);
        ctx.fill();
      });
    };

    const frame = now => {
      raf = 0;
      if (resizePending) {
        resizePending = false;
        applyMeasure();
      }
      if (!alive) return;
      const s = settings;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      state.time += dt;

      const key = `${s.color}|${s.trailColor}`;
      if (key !== colors.key) {
        colors.key = key;
        colors.head = toRgb(s.color);
        colors.tail = toRgb(s.trailColor);
      }

      const shape = shapeFor(s);
      const total = shape.total;
      const spacing = total / s.stars;
      const engaged = state.hovered || state.focused;
      const cruise = reduce ? 0 : (s.direction * total) / s.duration;

      const revealTarget = s.hover === 'reveal' && !engaged ? 0 : 1;
      state.reveal += (revealTarget - state.reveal) * (1 - Math.exp(-dt / (revealTarget > state.reveal ? 0.16 : 0.45)));
      const boostTarget = s.hover === 'brighten' && engaged ? 1 : 0;
      state.boost += (boostTarget - state.boost) * (1 - Math.exp(-dt / (boostTarget > state.boost ? 0.18 : 0.5)));
      state.flash *= Math.exp(-dt / 0.22);

      state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / 0.45));
      let extra = 0;
      if (state.lap >= 0) {
        const before = ease(Math.min(1, state.lap / LAP));
        state.lap += dt;
        extra = (ease(Math.min(1, state.lap / LAP)) - before) * total * s.direction;
        if (state.lap >= LAP) state.lap = -1;
      }
      state.motion = state.velocity + extra / dt;
      state.phase = wrap(state.phase + state.velocity * dt + extra, total);

      const pace = Math.abs(state.motion) / Math.max(1, Math.abs(total / s.duration));
      if (s.sparkle && !reduce && state.reveal > 0.05) {
        state.emit += dt * (2 + 6 * Math.min(2, pace)) * s.stars;
        while (state.emit > 1) {
          state.emit -= 1;
          pointAt(shape, state.phase + Math.floor(Math.random() * s.stars) * spacing, point);
          spawnDust(point.x, point.y, point.nx, point.ny, state.motion);
        }
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const mote = dust[i];
        mote.age += dt;
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;
        mote.vx *= Math.exp(-dt * 2.2);
        mote.vy *= Math.exp(-dt * 2.2);
        if (mote.age >= mote.life) dust.splice(i, 1);
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        pulses[i].age += dt;
        if (pulses[i].age >= 0.65) pulses.splice(i, 1);
      }

      draw(s, shape);

      const settling =
        Math.abs(revealTarget - state.reveal) > 0.002 ||
        Math.abs(boostTarget - state.boost) > 0.002 ||
        state.flash > 0.01 ||
        pulses.length > 0 ||
        dust.length > 0;
      const moving = Math.abs(state.motion) > 0.05 || cruise !== 0 || state.lap >= 0;
      const showing = state.reveal > 0.002 || revealTarget > 0;
      if (state.visible && (settling || (moving && showing) || state.hovered)) {
        raf = requestAnimationFrame(frame);
      }
    };

    const onEnter = event => {
      [state.pointerX, state.pointerY] = local(event);
      state.hovered = true;
      if (settings.hover === 'reveal' && state.reveal < 0.15) {
        state.phase = project(shapeFor(settings), state.pointerX - settings.thickness / 2, state.pointerY - settings.thickness / 2);
        state.velocity = 0;
      }
      if (settings.hover === 'lap' && state.lap < 0 && !reduce) state.lap = 0;
      wake();
    };

    const onLeave = () => {
      state.hovered = false;
      wake();
    };

    const pulse = origin => {
      if (!settings.clickPulse) return;
      pulses.push({ origin, age: 0 });
      if (pulses.length > 4) pulses.shift();
      state.flash = 1;
      wake();
    };

    const onDown = event => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      const [x, y] = local(event);
      pulse(project(shapeFor(settings), x - settings.thickness / 2, y - settings.thickness / 2));
    };

    const onClick = event => {
      if (event.detail === 0) pulse(state.phase);
    };

    const onFocus = () => {
      state.focused = root.matches(':focus-visible');
      if (state.focused && settings.hover === 'lap' && state.lap < 0 && !reduce) state.lap = 0;
      wake();
    };

    const onBlur = () => {
      state.focused = false;
      wake();
    };

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(root);
    const visibility = new IntersectionObserver(entries => {
      state.visible = entries.some(entry => entry.isIntersecting);
      if (state.visible) wake();
    });
    visibility.observe(root);

    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('click', onClick);
    root.addEventListener('focus', onFocus);
    root.addEventListener('blur', onBlur);
    measure();

    const destroy = () => {
      alive = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('click', onClick);
      root.removeEventListener('focus', onFocus);
      root.removeEventListener('blur', onBlur);
      delete root.dataset.starBorderReady;
      if (createdCanvas && canvas.parentNode === root) {
        canvas.remove();
      }
    };

    return { destroy };
  }

  window.initStarBorder = initStarBorder;

  const autoInit = () => {
    document.querySelectorAll('[data-star-border]').forEach(element => {
      initStarBorder(element);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})();

/* --- CountUp (Stats: 100+ & 120+) --- */
(() => {
  'use strict';

  const CELL = 1.2;
  const STAGGER = 0.07;
  const UNITS = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K']
  ];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const clamp01 = value => Math.min(1, Math.max(0, value));
  const smooth = (edge0, edge1, value) => {
    const t = clamp01((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  };
  const mod10 = value => ((value % 10) + 10) % 10;

  // Pure JS cubic-bezier solver (replaces motion/react cubicBezier)
  const cubicBezier = (x1, y1, x2, y2) => {
    if (x1 === y1 && x2 === y2) return t => t;

    const sampleX = t => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
    const sampleY = t => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
    const slopeX = t => 3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;

    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;

      let t = x;
      for (let i = 0; i < 6; i++) {
        const dx = slopeX(t);
        if (Math.abs(dx) < 1e-6) break;
        const diff = sampleX(t) - x;
        if (Math.abs(diff) < 1e-6) return sampleY(t);
        t -= diff / dx;
      }

      let lo = 0;
      let hi = 1;
      t = clamp01(t);
      for (let i = 0; i < 16; i++) {
        const val = sampleX(t);
        if (Math.abs(val - x) < 1e-6) break;
        if (val < x) lo = t;
        else hi = t;
        t = (lo + hi) * 0.5;
      }

      return sampleY(t);
    };
  };

  const makeSpring = overshoot => {
    const log = Math.log(Math.min(0.5, Math.max(0.001, overshoot)));
    const zeta = -log / Math.sqrt(Math.PI * Math.PI + log * log);
    const damped = Math.PI / 0.52;
    const natural = damped / Math.sqrt(1 - zeta * zeta);
    const raw = t =>
      1 - Math.exp(-zeta * natural * t) * (Math.cos(damped * t) + ((zeta * natural) / damped) * Math.sin(damped * t));
    const residual = 1 - raw(1);
    return t => (t >= 1 ? 1 : raw(t) + residual * t * t * t);
  };

  const EASINGS = {
    linear: t => t,
    easeOut: cubicBezier(0.33, 1, 0.68, 1),
    expo: t => (t >= 1 ? 1 : (1 - Math.pow(2, -10 * t)) / (1 - Math.pow(2, -10))),
    spring: makeSpring(0.06)
  };

  const getDecimalPlaces = num => {
    const [coefficient, exponent = '0'] = num.toString().split('e');
    const fraction = coefficient.split('.')[1] ?? '';
    return Math.min(100, Math.max(0, fraction.length - Number(exponent)));
  };

  const unitFor = value => UNITS.find(([size]) => Math.abs(value) >= size * 0.9995) || [1, ''];

  const scaleFor = (value, compact, decimals, places) => {
    if (!compact) return { size: 1, label: '', digits: places };
    const [size, label] = unitFor(value);
    const digits = decimals ?? (label ? (Math.abs(value) / size < 100 ? 1 : 0) : places);
    return { size, label, digits };
  };

  const splitNumber = (value, digits, size, decimals) => {
    const scaled = Math.abs(value) / size;
    const fixed = scaled.toFixed(decimals ?? Math.min(digits, getDecimalPlaces(scaled)));
    const [int, frac = ''] = fixed.split('.');
    return { negative: value < 0 && Number(fixed) !== 0, int, frac: frac.padEnd(digits, '0') };
  };

  const group = (int, separator) => (separator ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : int);

  const buildRoll = (a, b, spin, { compact, decimals, places, separator }) => {
    const { size, label, digits } = scaleFor(b, compact, decimals, places);
    const pa = splitNumber(a, digits, size, decimals);
    const pb = splitNumber(b, digits, size, decimals);
    const length = Math.max(pa.int.length, pb.int.length);
    const slots = [];
    const columns = [];
    if (pa.negative || pb.negative) slots.push({ char: '-', enter: !pa.negative, leave: !pb.negative });

    const digitAt = (parts, place) => {
      if (place < 0) return Number(parts.frac[-place - 1]);
      const index = parts.int.length - 1 - place;
      return index >= 0 ? Number(parts.int[index]) : null;
    };

    for (let place = length - 1; place >= -digits; place--) {
      if (place === -1) slots.push({ char: '.' });
      const start = digitAt(pa, place);
      const end = digitAt(pb, place);
      const column = {
        slot: slots.length,
        index: columns.length,
        place,
        from: start ?? 0,
        to: end ?? 0,
        enter: start === null,
        leave: end === null
      };
      slots.push(column);
      columns.push(column);
      if (separator && place > 0 && place % 3 === 0) slots.push({ char: separator, follow: column.index });
    }

    const up = spin || b >= a;
    columns.forEach((column, index) => {
      const rank = columns.length - 1 - index;
      const base = up ? mod10(column.to - column.from) : -mod10(column.from - column.to);
      const turns = spin
        ? Math.max(1, 3 - rank)
        : Math.min(Math.floor(Math.abs(b - a) / (size * 10 ** (column.place + 1))), Math.max(0, 3 - rank));
      column.delta = base + (up ? 10 : -10) * turns;
    });

    return { slots, columns, label };
  };

  const applySlotStyle = node => {
    node.style.display = 'inline-block';
    node.style.height = `${CELL}em`;
    node.style.lineHeight = `${CELL}em`;
  };

  const applySrOnlyStyle = node => {
    node.style.position = 'absolute';
    node.style.width = '1px';
    node.style.height = '1px';
    node.style.padding = '0';
    node.style.margin = '-1px';
    node.style.overflow = 'hidden';
    node.style.clip = 'rect(0, 0, 0, 0)';
    node.style.whiteSpace = 'nowrap';
    node.style.border = '0';
  };

  const parseNumber = (value, fallback) => {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const parseOptionalNumber = value => {
    if (value === undefined || value === null || value === '') return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const parseBoolean = (value, fallback) => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'boolean') return value;
    const normalized = String(value).trim().toLowerCase();
    if (normalized === '' || normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
    return fallback;
  };

  let instanceCounter = 0;

  function initCountUp(root, options = {}) {
    if (!root || root.dataset.countUpReady === 'true') return null;

    const ds = root.dataset;
    const fallbackTo = parseNumber((root.textContent || '').replace(/[^\d.-]/g, ''), 0);
    const from = parseNumber(options.from ?? ds.countFrom, 0);
    const to = parseNumber(options.to ?? ds.countTo, fallbackTo);
    const rawMode = options.mode ?? ds.countMode ?? 'count';
    const mode = rawMode === 'roll' || rawMode === 'type' ? rawMode : 'count';
    const easing = options.easing ?? ds.countEasing ?? 'easeOut';
    const format = (options.format ?? ds.countFormat ?? 'standard') === 'compact' ? 'compact' : 'standard';
    const decimals = options.decimals !== undefined ? options.decimals : parseOptionalNumber(ds.countDecimals);
    const separator = options.separator ?? ds.countSeparator ?? '';
    const prefix = options.prefix ?? ds.countPrefix ?? '';
    const suffix = options.suffix ?? ds.countSuffix ?? '';
    const direction = (options.direction ?? ds.countDirection ?? 'up') === 'down' ? 'down' : 'up';
    const duration = Math.max(0, parseNumber(options.duration ?? ds.countDuration, 2));
    const delay = Math.max(0, parseNumber(options.delay ?? ds.countDelay, 0));
    const trigger = (options.trigger ?? ds.countTrigger ?? 'view') === 'load' ? 'load' : 'view';
    const viewThreshold = clamp01(parseNumber(options.viewThreshold ?? ds.countThreshold, 0.6));
    const viewMargin = options.viewMargin ?? ds.countRootMargin ?? '0px 0px -40px 0px';
    const replayOnHover = parseBoolean(options.replayOnHover ?? ds.countReplayOnHover, false);
    const hoverScopeSelector = options.hoverScope ?? ds.countHoverScope ?? '';
    const startWhen = parseBoolean(options.startWhen ?? ds.countStartWhen, true);
    const onStart = typeof options.onStart === 'function' ? options.onStart : null;
    const onEnd = typeof options.onEnd === 'function' ? options.onEnd : null;

    const uid = `cu-${++instanceCounter}`;
    const startValue = direction === 'down' ? to : from;
    const endValue = direction === 'down' ? from : to;
    const compact = format === 'compact';
    const places = decimals ?? Math.max(getDecimalPlaces(from), getDecimalPlaces(to));

    const formatBody = latest => {
      const numeric = places === 0 && !compact ? Math.round(latest) : latest;
      const { size, label, digits } = scaleFor(numeric, compact, decimals, places);
      const parts = splitNumber(numeric, digits, size, decimals);
      const body = `${parts.negative ? '-' : ''}${group(parts.int, separator)}${parts.frac ? `.${parts.frac}` : ''}`;
      return `${prefix}${body}${label}`;
    };

    const formatValue = latest => `${formatBody(latest)}${suffix}`;

    root.dataset.countUpReady = 'true';
    root.style.fontVariantNumeric = 'tabular-nums';

    let currentValue = startValue;
    let started = false;
    let running = false;
    let alive = true;
    let raf = 0;
    let delayTimer = 0;
    let extraTimers = [];
    let observer = null;
    let textNode = null;
    let typeValueNode = null;
    let typeSuffixNode = null;
    let typeCaretNode = null;
    let hoverTarget = null;

    const originalText = root.textContent;

    const stopTimers = () => {
      if (delayTimer) {
        clearTimeout(delayTimer);
        delayTimer = 0;
      }
      if (extraTimers.length) {
        extraTimers.forEach(id => clearTimeout(id));
        extraTimers = [];
      }
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      running = false;
    };

    const schedule = (fn, ms) => {
      const id = setTimeout(() => {
        extraTimers = extraTimers.filter(timerId => timerId !== id);
        if (alive) fn();
      }, ms);
      extraTimers.push(id);
      return id;
    };

    const buildRollDom = (a, b, spin) => {
      const model = buildRoll(a, b, spin, { compact, decimals, places, separator });
      const slotNodes = [];
      const filterNodes = [];

      root.innerHTML = '';

      const rollWrap = document.createElement('span');
      rollWrap.className = 'count-up__roll';
      rollWrap.setAttribute('aria-hidden', 'true');
      rollWrap.style.display = 'inline-flex';
      rollWrap.style.whiteSpace = 'pre';
      rollWrap.style.userSelect = 'none';

      if (prefix) {
        const prefixEl = document.createElement('span');
        applySlotStyle(prefixEl);
        prefixEl.textContent = prefix;
        rollWrap.appendChild(prefixEl);
      }

      model.slots.forEach((slot, index) => {
        if (slot.char !== undefined) {
          const charEl = document.createElement('span');
          applySlotStyle(charEl);
          charEl.style.overflow = 'hidden';
          charEl.textContent = slot.char;
          rollWrap.appendChild(charEl);
          slotNodes[index] = charEl;
        } else {
          const colEl = document.createElement('span');
          applySlotStyle(colEl);
          colEl.style.position = 'relative';
          colEl.style.overflow = 'hidden';

          const stripEl = document.createElement('span');
          stripEl.style.display = 'flex';
          stripEl.style.flexDirection = 'column';
          stripEl.style.transform = `translateY(${-CELL}em)`;

          [-1, 0, 1, 2].forEach(offset => {
            const cellEl = document.createElement('span');
            cellEl.style.height = `${CELL}em`;
            cellEl.textContent = String(mod10(slot.from + offset));
            stripEl.appendChild(cellEl);
          });

          colEl.appendChild(stripEl);
          rollWrap.appendChild(colEl);
          slotNodes[index] = colEl;
        }
      });

      if (model.label) {
        const labelEl = document.createElement('span');
        applySlotStyle(labelEl);
        labelEl.textContent = model.label;
        rollWrap.appendChild(labelEl);
      }

      if (suffix) {
        const suffixEl = document.createElement('span');
        applySlotStyle(suffixEl);
        suffixEl.textContent = suffix;
        rollWrap.appendChild(suffixEl);
      }

      const srEl = document.createElement('span');
      applySrOnlyStyle(srEl);
      srEl.textContent = formatValue(b);

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('width', '0');
      svg.setAttribute('height', '0');
      svg.style.position = 'absolute';
      svg.style.pointerEvents = 'none';

      const defs = document.createElementNS(SVG_NS, 'defs');
      model.columns.forEach(column => {
        const filter = document.createElementNS(SVG_NS, 'filter');
        filter.setAttribute('id', `${uid}-${column.index}`);
        filter.setAttribute('x', '-20%');
        filter.setAttribute('y', '-50%');
        filter.setAttribute('width', '140%');
        filter.setAttribute('height', '200%');
        filter.setAttribute('color-interpolation-filters', 'sRGB');

        const blur = document.createElementNS(SVG_NS, 'feGaussianBlur');
        blur.setAttribute('stdDeviation', '0 0');
        filter.appendChild(blur);
        defs.appendChild(filter);
        filterNodes[column.index] = blur;
      });

      svg.appendChild(defs);
      root.appendChild(rollWrap);
      root.appendChild(srEl);
      root.appendChild(svg);

      // Measure natural slot widths BEFORE collapsing entering slots to width: 0
      const slotWidths = model.slots.map((_, index) => {
        const box = slotNodes[index];
        if (!box) return 0;
        const strip = box.firstChild;
        const rectWidth = box.getBoundingClientRect().width;
        const stripWidth = strip && strip.scrollWidth ? strip.scrollWidth : 0;
        return Math.max(rectWidth, box.scrollWidth, stripWidth);
      });

      model.slots.forEach((slot, index) => {
        const hidden =
          slot.char !== undefined
            ? slot.enter || (slot.follow !== undefined && model.columns[slot.follow].enter)
            : slot.enter;
        if (hidden && slotNodes[index]) {
          slotNodes[index].style.width = '0px';
          slotNodes[index].style.opacity = '0';
        }
      });

      return { model, slotNodes, filterNodes, slotWidths };
    };

    const initCountDom = () => {
      root.innerHTML = '';
      textNode = document.createElement('span');
      textNode.textContent = formatValue(startValue);
      root.appendChild(textNode);
    };

    const initTypeDom = () => {
      root.innerHTML = '';

      typeValueNode = document.createElement('span');
      typeValueNode.className = 'count-up__value';
      typeValueNode.setAttribute('aria-hidden', 'true');
      typeValueNode.textContent = formatBody(startValue);

      typeSuffixNode = document.createElement('span');
      typeSuffixNode.className = 'count-up__suffix';
      typeSuffixNode.setAttribute('aria-hidden', 'true');
      typeSuffixNode.textContent = '';

      typeCaretNode = document.createElement('span');
      typeCaretNode.className = 'count-up-caret';
      typeCaretNode.setAttribute('aria-hidden', 'true');

      const srEl = document.createElement('span');
      applySrOnlyStyle(srEl);
      srEl.textContent = formatValue(endValue);

      root.appendChild(typeValueNode);
      root.appendChild(typeSuffixNode);
      root.appendChild(typeCaretNode);
      root.appendChild(srEl);
    };

    const playAnimation = (a, b, spin, wait) => {
      if (!alive) return;
      stopTimers();

      const ease = EASINGS[easing] || EASINGS.easeOut;
      const total = duration;
      const progress = t => (total > 0 ? clamp01(t / total) : 1);

      if (mode === 'type') {
        if (!typeValueNode || !typeSuffixNode || !typeCaretNode) initTypeDom();

        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        typeValueNode.textContent = formatBody(a);
        typeSuffixNode.textContent = '';
        typeCaretNode.classList.remove('is-active', 'is-done');

        running = true;
        if (onStart) onStart();

        const finishType = () => {
          typeValueNode.textContent = formatBody(b);
          typeSuffixNode.textContent = suffix;
          typeCaretNode.classList.remove('is-active');
          typeCaretNode.classList.add('is-done');
          currentValue = b;
          running = false;
          raf = 0;
          if (onEnd) onEnd();
        };

        if (reduce || total <= 0) {
          finishType();
          return;
        }

        const hideCaretAfterPause = () => {
          schedule(() => {
            if (typeCaretNode) {
              typeCaretNode.classList.remove('is-active');
              typeCaretNode.classList.add('is-done');
            }
            running = false;
            raf = 0;
            if (onEnd) onEnd();
          }, 450);
        };

        const typeSuffixChars = index => {
          if (index >= suffix.length) {
            hideCaretAfterPause();
            return;
          }
          typeSuffixNode.textContent = suffix.slice(0, index + 1);
          if (index + 1 < suffix.length) {
            schedule(() => typeSuffixChars(index + 1), 90);
          } else {
            hideCaretAfterPause();
          }
        };

        const startTypeLoop = () => {
          delayTimer = 0;
          if (!alive) return;
          typeCaretNode.classList.remove('is-done');
          typeCaretNode.classList.add('is-active');

          const startTime = performance.now();
          const tick = now => {
            if (!alive) return;
            const elapsed = (now - startTime) / 1000;
            if (elapsed >= total) {
              typeValueNode.textContent = formatBody(b);
              currentValue = b;
              raf = 0;
              if (suffix.length > 0) {
                schedule(() => typeSuffixChars(0), 180);
              } else {
                hideCaretAfterPause();
              }
              return;
            }
            const value = a + (b - a) * ease(progress(elapsed));
            currentValue = value;
            typeValueNode.textContent = formatBody(value);
            raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        };

        const waitMs = wait ? delay * 1000 : 0;
        if (waitMs > 0) {
          delayTimer = setTimeout(startTypeLoop, waitMs);
        } else {
          startTypeLoop();
        }
        return;
      }

      let render;

      if (mode === 'roll') {
        const { model, slotNodes, filterNodes, slotWidths } = buildRollDom(a, b, spin);
        const { columns: layout, slots } = model;
        const fontSize = parseFloat(getComputedStyle(root).fontSize) || 16;
        const cell = CELL * fontSize;
        const stagger = layout.length > 1 ? Math.min(STAGGER, (total * 0.4) / (layout.length - 1)) : 0;
        const span = Math.max(0.001, total - stagger * (layout.length - 1));

        const columns = layout.map(column => {
          const box = slotNodes[column.slot];
          const strip = box ? box.firstChild : null;
          return {
            ...column,
            box,
            strip,
            blur: filterNodes[column.index],
            cells: strip ? Array.from(strip.childNodes, node => node.firstChild) : [],
            width: slotWidths[column.slot] || 0,
            ease:
              easing === 'spring'
                ? makeSpring(Math.min(0.12, Math.max(0.01, 0.35 / Math.max(1, Math.abs(column.delta)))))
                : ease,
            base: Math.floor(column.from),
            sigma: 0,
            presence: column.enter ? 0 : 1
          };
        });

        const marks = slots
          .map((slot, index) => ({ ...slot, node: slotNodes[index], width: slotWidths[index] || 0 }))
          .filter(slot => slot.char !== undefined && slot.node && (slot.enter || slot.leave || slot.follow !== undefined));

        const fade = (node, width, presence, settled) => {
          if (!node) return;
          node.style.width = settled ? '' : `${(presence * width).toFixed(2)}px`;
          node.style.opacity = settled ? '' : presence.toFixed(3);
        };

        render = t => {
          columns.forEach((column, index) => {
            if (!column.strip) return;
            const u = clamp01((t - index * stagger) / span);
            const pos = column.from + column.delta * column.ease(u);
            const base = Math.floor(pos);
            if (base !== column.base) {
              column.base = base;
              column.cells.forEach((node, offset) => {
                if (node) node.nodeValue = String(mod10(base + offset - 1));
              });
            }
            column.strip.style.transform = `translateY(${(-(1 + pos - base) * CELL).toFixed(4)}em)`;

            const u0 = Math.max(0, u - 0.004);
            const u1 = Math.min(1, u + 0.004);
            const speed =
              u1 > u0 ? (Math.abs(column.delta) * Math.abs(column.ease(u1) - column.ease(u0))) / (u1 - u0) / span : 0;
            const sigma = u > 0 && u < 1 ? Math.min(cell * 0.05, (speed * cell) / 600) : 0;
            if (Math.abs(sigma - column.sigma) > 0.05 || (sigma === 0 && column.sigma !== 0)) {
              column.sigma = sigma;
              if (sigma > 0.2 && column.blur) {
                column.blur.setAttribute('stdDeviation', `0 ${sigma.toFixed(2)}`);
                column.strip.style.filter = `url(#${uid}-${index})`;
              } else {
                column.strip.style.filter = '';
              }
            }

            if (column.enter || column.leave) {
              column.presence = column.enter ? smooth(0, 0.45, u) : 1 - smooth(0.55, 1, u);
              fade(column.box, column.width, column.presence, column.enter && u >= 1);
            }
          });

          const overall = progress(t);
          marks.forEach(mark => {
            if (mark.follow !== undefined) {
              const column = columns[mark.follow];
              if (column && (column.enter || column.leave)) {
                fade(mark.node, mark.width, column.presence, column.enter && column.presence >= 1);
              }
            } else {
              const presence = mark.enter ? smooth(0, 0.3, overall) : 1 - smooth(0.7, 1, overall);
              fade(mark.node, mark.width, presence, !!mark.enter && overall >= 1);
            }
          });

          currentValue = a + (b - a) * ease(overall);
        };
      } else {
        if (!textNode) initCountDom();
        render = t => {
          const value = t >= total ? b : a + (b - a) * ease(progress(t));
          currentValue = value;
          if (textNode) textNode.textContent = formatValue(value);
        };
      }

      running = true;
      if (onStart) onStart();

      const finish = () => {
        render(Infinity);
        currentValue = b;
        running = false;
        raf = 0;
        if (onEnd) onEnd();
      };

      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduce || total <= 0) {
        finish();
        return;
      }

      const startLoop = () => {
        delayTimer = 0;
        if (!alive) return;
        const startTime = performance.now();
        const tick = now => {
          if (!alive) return;
          const elapsed = (now - startTime) / 1000;
          if (elapsed >= total) {
            finish();
            return;
          }
          render(elapsed);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };

      const waitMs = wait ? delay * 1000 : 0;
      if (waitMs > 0) {
        delayTimer = setTimeout(startLoop, waitMs);
      } else {
        startLoop();
      }
    };

    const startInitial = () => {
      if (!alive || started || !startWhen) return;
      started = true;
      playAnimation(currentValue, endValue, false, true);
    };

    const replay = () => {
      if (!alive || !replayOnHover || running || !started) return;
      if (mode === 'roll') {
        playAnimation(currentValue, currentValue, true, false);
      } else {
        playAnimation(startValue, endValue, false, false);
      }
    };

    // Initial resting DOM
    if (mode === 'roll') {
      buildRollDom(startValue, endValue, false);
    } else if (mode === 'type') {
      initTypeDom();
    } else {
      initCountDom();
    }

    if (replayOnHover) {
      hoverTarget = (hoverScopeSelector ? root.closest(hoverScopeSelector) : null) || root;
      hoverTarget.addEventListener('pointerenter', replay);
    }

    if (trigger === 'load') {
      startInitial();
    } else if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        entries => {
          if (
            entries.some(
              entry => entry.isIntersecting && (viewThreshold === 0 || entry.intersectionRatio >= viewThreshold)
            )
          ) {
            if (observer) {
              observer.disconnect();
              observer = null;
            }
            startInitial();
          }
        },
        { rootMargin: viewMargin, threshold: viewThreshold }
      );
      observer.observe(root);
    } else {
      startInitial();
    }

    const destroy = () => {
      alive = false;
      stopTimers();
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (hoverTarget) {
        hoverTarget.removeEventListener('pointerenter', replay);
        hoverTarget = null;
      }
      delete root.dataset.countUpReady;
      root.textContent = originalText;
    };

    return { destroy, replay };
  }

  window.initCountUp = initCountUp;

  const autoInit = () => {
    document.querySelectorAll('[data-count-up]').forEach(element => {
      initCountUp(element);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})();

/* --- Typewriter (Stats: 24/7 Travel Info) --- */
(() => {
  'use strict';

  const clamp01 = value => Math.min(1, Math.max(0, value));

  const parseNumber = (value, fallback) => {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const applySrOnlyStyle = node => {
    node.style.position = 'absolute';
    node.style.width = '1px';
    node.style.height = '1px';
    node.style.padding = '0';
    node.style.margin = '-1px';
    node.style.overflow = 'hidden';
    node.style.clip = 'rect(0, 0, 0, 0)';
    node.style.whiteSpace = 'nowrap';
    node.style.border = '0';
  };

  function initTypewriter(root, options = {}) {
    if (!root || root.dataset.typewriterReady === 'true') return null;

    const ds = root.dataset;
    const originalText = (root.textContent || '').trim();
    const text = options.text ?? ds.typeText ?? originalText;
    const speed = Math.max(10, parseNumber(options.speed ?? ds.typeSpeed, 95));
    const delay = Math.max(0, parseNumber(options.delay ?? ds.typeDelay, 0.25));
    const trigger = (options.trigger ?? ds.typeTrigger ?? 'view') === 'load' ? 'load' : 'view';
    const viewThreshold = clamp01(parseNumber(options.viewThreshold ?? ds.typeThreshold, 0.6));
    const viewMargin = options.viewMargin ?? ds.typeRootMargin ?? '0px 0px -40px 0px';

    root.dataset.typewriterReady = 'true';
    root.innerHTML = '';

    const ghostEl = document.createElement('span');
    ghostEl.className = 'typewriter__ghost';
    ghostEl.setAttribute('aria-hidden', 'true');
    ghostEl.textContent = text;

    const liveEl = document.createElement('span');
    liveEl.className = 'typewriter__live';
    liveEl.setAttribute('aria-hidden', 'true');

    const charsEl = document.createElement('span');
    charsEl.className = 'typewriter__chars';
    charsEl.textContent = '';

    const caretEl = document.createElement('span');
    caretEl.className = 'count-up-caret';
    caretEl.setAttribute('aria-hidden', 'true');

    liveEl.appendChild(charsEl);
    liveEl.appendChild(caretEl);

    const srEl = document.createElement('span');
    applySrOnlyStyle(srEl);
    srEl.textContent = text;

    root.appendChild(ghostEl);
    root.appendChild(liveEl);
    root.appendChild(srEl);

    let alive = true;
    let started = false;
    let timers = [];
    let observer = null;

    const clearAllTimers = () => {
      timers.forEach(id => clearTimeout(id));
      timers = [];
    };

    const schedule = (fn, ms) => {
      const id = setTimeout(() => {
        timers = timers.filter(timerId => timerId !== id);
        if (alive) fn();
      }, ms);
      timers.push(id);
      return id;
    };

    const finishInstant = () => {
      charsEl.textContent = text;
      caretEl.classList.remove('is-active');
      caretEl.classList.add('is-done');
    };

    const typeNext = index => {
      if (!alive) return;
      if (index > text.length) {
        schedule(() => {
          caretEl.classList.remove('is-active');
          caretEl.classList.add('is-done');
        }, 450);
        return;
      }
      charsEl.textContent = text.slice(0, index);
      if (index < text.length) {
        schedule(() => typeNext(index + 1), speed);
      } else {
        schedule(() => {
          caretEl.classList.remove('is-active');
          caretEl.classList.add('is-done');
        }, 450);
      }
    };

    const start = () => {
      if (!alive || started) return;
      started = true;

      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduce || text.length === 0) {
        finishInstant();
        return;
      }

      const begin = () => {
        caretEl.classList.remove('is-done');
        caretEl.classList.add('is-active');
        typeNext(1);
      };

      const delayMs = delay * 1000;
      if (delayMs > 0) {
        schedule(begin, delayMs);
      } else {
        begin();
      }
    };

    if (trigger === 'load') {
      start();
    } else if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        entries => {
          if (
            entries.some(
              entry => entry.isIntersecting && (viewThreshold === 0 || entry.intersectionRatio >= viewThreshold)
            )
          ) {
            if (observer) {
              observer.disconnect();
              observer = null;
            }
            start();
          }
        },
        { rootMargin: viewMargin, threshold: viewThreshold }
      );
      observer.observe(root);
    } else {
      start();
    }

    const destroy = () => {
      alive = false;
      clearAllTimers();
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      delete root.dataset.typewriterReady;
      root.textContent = originalText;
    };

    return { destroy };
  }

  window.initTypewriter = initTypewriter;

  const autoInit = () => {
    document.querySelectorAll('[data-typewriter]').forEach(element => {
      initTypewriter(element);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})();

/* --- LogoLoop (Comments infinite carousel) --- */
(() => {
  'use strict';

  const SMOOTH_TAU = 0.25;
  const GLIDE_TAU = 0.8;
  const DRAG_THRESHOLD = 6;
  const MAX_FLING = 4000;
  const INTRO_TIME = 0.7;
  const INTRO_STAGGER = 0.45;
  const HALF_SQRT_PI = Math.sqrt(Math.PI) / 2;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const toCssLength = value => (typeof value === 'number' ? `${value}px` : (value ?? undefined));

  const erf = x => {
    const a = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * a);
    const y =
      1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
    return x < 0 ? -y : y;
  };

  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const easeOut = t => 1 - Math.pow(1 - t, 3);

  const smootherstep = t => t * t * t * (t * (t * 6 - 15) + 10);

  const fadeMask = (size, vertical) => {
    const span = clamp(size, 0, 0.5) * 100;
    if (span <= 0) return undefined;
    const stops = [];
    for (let i = 0; i <= 12; i++) {
      stops.push(`rgba(0,0,0,${smootherstep(i / 12).toFixed(4)}) ${((span * i) / 12).toFixed(3)}%`);
    }
    for (let i = 12; i >= 0; i--) {
      stops.push(`rgba(0,0,0,${smootherstep(i / 12).toFixed(4)}) ${(100 - (span * i) / 12).toFixed(3)}%`);
    }
    return `linear-gradient(${vertical ? 'to bottom' : 'to right'}, ${stops.join(', ')})`;
  };

  const rotationMatrix = (degX, degY) => {
    const a = (degX * Math.PI) / 180;
    const b = (degY * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cb = Math.cos(b);
    const sb = Math.sin(b);
    return [cb, 0, sb, sa * sb, ca, -sa * cb, -ca * sb, sa, ca * cb];
  };

  const unproject = (m, depth, sx, sy) => {
    const den = m[8] * depth - m[2] * sx - m[5] * sy;
    if (den <= 1e-6) return null;
    const t = (m[8] * depth) / den;
    if (t <= 0) return null;
    const qx = t * sx;
    const qy = t * sy;
    const qz = depth * (1 - t);
    return [m[0] * qx + m[3] * qy + m[6] * qz, m[1] * qx + m[4] * qy + m[7] * qz];
  };

  const project = (m, depth, px, py) => {
    const k = depth / (depth - (m[6] * px + m[7] * py));
    return [(m[0] * px + m[1] * py) * k, (m[3] * px + m[4] * py) * k];
  };

  const parseNumber = (value, fallback) => {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const parseOptionalNumber = value => {
    if (value === undefined || value === null || value === '') return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const parseBoolean = (value, fallback) => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'boolean') return value;
    const normalized = String(value).trim().toLowerCase();
    if (normalized === '' || normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
    return fallback;
  };

  const createEngine = (root, track, config, setLayout) => {
    const query = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const st = {
      offset: 0,
      velocity: 0,
      period: 0,
      length: 0,
      box: [0, 0],
      items: [],
      snaps: [],
      pitch: 0,
      crossMax: 0,
      sizeMax: 0,
      tipMax: 0,
      geo: null,
      layout: { copies: 3, primary: 1 },
      hovered: false,
      holding: false,
      holdPointerId: null,
      focused: false,
      pointer: null,
      pointerInside: false,
      mag: 0,
      magU: 0,
      magReady: false,
      drag: null,
      glide: false,
      suppressUntil: 0,
      pressedAt: -1e9,
      move: null,
      hold: 0,
      seek: null,
      scrollVel: 0,
      scrollY: window.scrollY,
      scrollT: 0,
      visible: typeof IntersectionObserver === 'undefined',
      introStart: -1,
      introDone: !config.current.intro,
      itemMode: false,
      active: null,
      raf: 0,
      last: 0,
      reduced: !!query?.matches,
      destroyed: false
    };

    const collect = () => {
      const items = [];
      Array.from(track.children).forEach((list, copy) => {
        Array.from(list.children).forEach((el, index) => {
          items.push({
            el,
            copy,
            index,
            content: el.children[0] || null,
            tip: el.children[1] || null,
            center: 0,
            size: 0,
            cross: 0,
            t: '',
            o: '',
            v: '',
            z: '',
            s: '',
            p: ''
          });
        });
      });
      st.items = items;
      st.active = null;
    };

    const clearItems = () => {
      for (const it of st.items) {
        it.el.style.transform = '';
        it.el.style.opacity = '';
        it.el.style.visibility = '';
        it.el.style.zIndex = '';
        if (it.content) it.content.style.transform = '';
        if (it.tip) it.tip.style.transform = '';
        it.t = it.o = it.v = it.z = it.s = it.p = '';
      }
    };

    const geometry = () => {
      const cfg = config.current;
      const L = st.length;
      const P = st.period;
      const hc = st.crossMax;
      const w = st.sizeMax;
      const bend = clamp(cfg.bend, -1, 1);
      const geo = {
        mode: cfg.layout,
        shift: 0,
        uMin: -L / 2 - w,
        uMax: L / 2 + w,
        lead: 0,
        focus: clamp(cfg.focus, 0, 1) * 0.9,
        focusSigma: Math.max(40, L * 0.18),
        magnify: clamp(cfg.magnify, 0, 1),
        magSigma: Math.max(hc * 1.4, st.pitch * 1.1),
        amp: 0,
        k: 0,
        R: 0,
        sign: 1,
        limit: 0,
        C: 0,
        alpha: 0,
        depth: 0,
        pf: 1,
        tilted: false,
        tiltX: 0,
        tiltY: 0,
        m: [1, 0, 0, 0, 1, 0, 0, 0, 1],
        persp: 0
      };
      let pad = cfg.scaleOnHover ? hc * 0.1 : 0;
      const lens = (1 + geo.focus) * (1 + geo.magnify) - 1;
      if (geo.mode === 'wave') {
        geo.amp = bend * (hc * 0.6 + L * 0.035);
        geo.k = (2 * Math.PI) / Math.max(1, L / 1.25);
        pad += Math.abs(geo.amp) + (lens * hc) / 2 + hc * 0.08;
      } else if (geo.mode === 'arc' && Math.abs(bend) > 0.005) {
        const edge = Math.abs(bend) * (Math.PI / 4);
        const R = L / 2 / Math.sin(edge);
        const sag = R * (1 - Math.cos(edge));
        geo.R = R;
        geo.sign = Math.sign(bend);
        geo.shift = sag / 2;
        geo.limit = Math.PI * 0.6;
        const reach = R * Math.min(Math.PI / 2, Math.asin(Math.min(1, (L / 2 + w) / R))) + w;
        geo.uMin = -reach;
        geo.uMax = reach;
        pad += sag / 2 + (w / 2) * Math.sin(edge) + (lens * hc) / 2;
      } else if (geo.mode === 'orbit') {
        const R = Math.max(40, L * 0.43 - w * 0.2);
        const k = Math.max(1, Math.round((2 * Math.PI * R) / P));
        const alpha = Math.sign(bend) * Math.atan2(Math.abs(bend) * Math.max(hc * 2, R * 0.36), R);
        const depth = R * 5;
        const pf = depth / (depth - R * Math.cos(alpha));
        const pb = depth / (depth + R * Math.cos(alpha));
        const yf = R * Math.sin(alpha) * pf;
        const yb = -R * Math.sin(alpha) * pb;
        const grow = (1 + lens) * (cfg.scaleOnHover ? 1.2 : 1);
        const lo = Math.min(yf - (hc * pf * grow) / 2, yb - (hc * pb) / 2);
        const hi = Math.max(yf + (hc * pf * grow) / 2, yb + (hc * pb) / 2);
        geo.R = R;
        geo.C = k * P;
        geo.alpha = alpha;
        geo.depth = depth;
        geo.pf = pf;
        geo.shift = (lo + hi) / 2;
        geo.uMin = -geo.C / 2;
        geo.uMax = geo.C / 2;
        pad = Math.max(0, (hi - lo) / 2 - hc / 2);
      } else {
        pad += (lens * hc) / 2;
      }
      if (cfg.labels === 'hover') pad += cfg.vertical ? st.tipMax : hc * 0.2 + Math.max(11, hc * 0.26) * 1.3;
      const tx = clamp(cfg.tiltX, -60, 60);
      const ty = clamp(cfg.tiltY, -60, 60);
      if (Math.abs(tx) > 0.01 || Math.abs(ty) > 0.01) {
        geo.tilted = true;
        geo.tiltX = tx;
        geo.tiltY = ty;
        geo.m = rotationMatrix(tx, ty);
        geo.persp = Math.max(L, 480) * 1.3;
        const edge = L / 2 + w;
        const along = s => {
          const p = cfg.vertical ? unproject(geo.m, geo.persp, 0, s) : unproject(geo.m, geo.persp, s, 0);
          if (!p) return Math.sign(s) * L * 4;
          return clamp(cfg.vertical ? p[1] : p[0], -L * 4, L * 4);
        };
        const a = along(-edge);
        const b = along(edge);
        geo.uMin = Math.min(geo.uMin, a, b) - w;
        geo.uMax = Math.max(geo.uMax, a, b) + w;
        const band = hc / 2 + pad;
        let reach = band;
        for (const u of [a, b, 0]) {
          for (const v of [-band, band]) {
            const q = cfg.vertical ? project(geo.m, geo.persp, v, u) : project(geo.m, geo.persp, u, v);
            reach = Math.max(reach, Math.abs(cfg.vertical ? q[0] : q[1]));
          }
        }
        pad = reach - hc / 2;
      }
      const extra = cfg.links ? 2 : 0;
      geo.lead = (Math.max(0, Math.ceil((-geo.uMin - L / 2) / P)) + extra) * P;
      const copies = Math.max(2, Math.ceil((geo.uMax + L / 2 + geo.lead) / P) + 2 + (extra ? 1 : 0));
      const primary = Math.min(copies - 1, Math.floor((geo.lead + L / 2) / P));
      st.geo = geo;
      root.style.setProperty('--logoloop-pad', `${Math.ceil(pad)}px`);
      root.style.perspective = geo.tilted ? `${geo.persp}px` : '';
      track.style.transformOrigin = geo.tilted ? (cfg.vertical ? `50% ${L / 2}px` : `${L / 2}px 50%`) : '';
      if (copies !== st.layout.copies || primary !== st.layout.primary) {
        st.layout = { copies, primary };
        setLayout(st.layout);
      }
    };

    const measure = () => {
      const cfg = config.current;
      const lists = track.children;
      if (!lists.length || !st.items.length) {
        st.period = 0;
        return;
      }
      if (cfg.vertical) {
        const parentHeight = root.parentElement?.clientHeight ?? 0;
        if (parentHeight > 0 && root.style.height !== `${Math.ceil(parentHeight)}px`) {
          root.style.height = `${Math.ceil(parentHeight)}px`;
        }
      } else if (root.style.height) {
        root.style.height = '';
      }
      track.style.transform = 'none';
      clearItems();
      const rootRect = root.getBoundingClientRect();
      const k = root.offsetWidth ? rootRect.width / root.offsetWidth || 1 : 1;
      const trackRect = track.getBoundingClientRect();
      const origin = cfg.vertical ? trackRect.top : trackRect.left;
      let crossMax = 0;
      let sizeMax = 0;
      let tipMax = 0;
      for (const it of st.items) {
        const r = it.el.getBoundingClientRect();
        it.center = ((cfg.vertical ? r.top + r.height / 2 : r.left + r.width / 2) - origin) / k;
        it.size = (cfg.vertical ? r.height : r.width) / k;
        it.cross = (cfg.vertical ? r.width : r.height) / k;
        crossMax = Math.max(crossMax, it.cross);
        sizeMax = Math.max(sizeMax, it.size);
        if (it.tip && it.copy === 0) tipMax = Math.max(tipMax, it.tip.offsetWidth);
      }
      const a = lists[0].getBoundingClientRect();
      const b = lists[1] ? lists[1].getBoundingClientRect() : null;
      st.period = (b ? (cfg.vertical ? b.top - a.top : b.left - a.left) : cfg.vertical ? a.height : a.width) / k;
      const cs = getComputedStyle(root);
      st.box = [root.offsetWidth, root.offsetHeight];
      st.length = cfg.vertical
        ? root.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
        : root.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      st.crossMax = crossMax;
      st.sizeMax = sizeMax;
      st.tipMax = tipMax + crossMax * 0.25;
      const first = st.items.filter(it => it.copy === 0);
      st.pitch = first.length ? st.period / first.length : st.period;
      st.snaps = first.map(it => it.center);
      st.itemMode = false;
      if (st.period <= 0) return;
      geometry();
    };

    const pointerU = () => {
      const geo = st.geo;
      if (!st.pointer || !geo) return null;
      const cfg = config.current;
      let sx = st.pointer[0] - st.box[0] / 2;
      let sy = st.pointer[1] - st.box[1] / 2;
      if (geo.tilted) {
        const p = unproject(geo.m, geo.persp, sx, sy);
        if (!p) return null;
        sx = p[0];
        sy = p[1];
      }
      const s = cfg.vertical ? sy : sx;
      if (geo.mode === 'arc' && geo.R) return geo.R * Math.asin(clamp(s / geo.R, -1, 1));
      if (geo.mode === 'orbit') return Math.asin(clamp(s / (geo.R * geo.pf), -1, 1));
      return s;
    };

    const snapTarget = (from, dir) => {
      const P = st.period;
      const base = st.length / 2 + (st.geo?.lead ?? 0);
      let best = null;
      for (const c of st.snaps) {
        const s = c - base;
        const candidate = dir > 0 ? s + P * Math.ceil((from + 0.5 - s) / P) : s + P * Math.floor((from - 0.5 - s) / P);
        if (best === null || (dir > 0 ? candidate < best : candidate > best)) best = candidate;
      }
      return best ?? from;
    };

    const nearestSnap = value => {
      const P = st.period;
      const base = st.length / 2 + (st.geo?.lead ?? 0);
      let best = value;
      let dist = Infinity;
      for (const c of st.snaps) {
        const s = c - base;
        const candidate = s + P * Math.round((value - s) / P);
        if (Math.abs(candidate - value) < dist) {
          dist = Math.abs(candidate - value);
          best = candidate;
        }
      }
      return best;
    };

    const startMove = (target, duration) => {
      st.move = { from: st.offset, delta: target - st.offset, t: 0, dur: duration };
    };

    const stepTiming = speed => {
      const cycle = st.pitch / Math.max(1, Math.abs(speed));
      const move = clamp(cycle * 0.55, 0.35, 0.9);
      return { move, hold: Math.max(0.35, cycle - move) };
    };

    const write = (it, key, prop, value, target) => {
      if (it[key] !== value) {
        it[key] = value;
        target.style[prop] = value;
      }
    };

    const render = now => {
      const cfg = config.current;
      const geo = st.geo;
      const L = st.length;
      const half = L / 2;
      const T = -st.offset - geo.lead;
      const lineT = cfg.vertical
        ? `translate3d(0px, ${T.toFixed(2)}px, 0px)`
        : `translate3d(${T.toFixed(2)}px, 0px, 0px)`;
      track.style.transform = geo.tilted ? `rotateX(${geo.tiltX}deg) rotateY(${geo.tiltY}deg) ${lineT}` : lineT;
      const introRunning = st.introStart >= 0;
      const elapsed = introRunning ? (now - st.introStart) / 1000 : 0;
      const lensFocus = geo.mode === 'orbit' ? clamp(cfg.focus, 0, 1) * 0.9 : geo.focus;
      const lensMag = geo.magnify * st.mag;
      const cursorActive = lensMag > 0 && st.mag > 0.5 && geo.mode !== 'orbit';
      const wantsActive = cfg.focus > 0 || cfg.step || cursorActive;
      const needItems = geo.mode !== 'line' || lensFocus > 0 || lensMag > 0.0005 || introRunning;
      if (!needItems && st.itemMode) clearItems();
      st.itemMode = needItems;
      if (!needItems && !wantsActive) {
        if (st.active) {
          st.active.el.removeAttribute('data-active');
          st.active = null;
        }
        return;
      }
      let best = null;
      let bestDist = Infinity;
      for (const it of st.items) {
        const u = T + it.center - half;
        let x = u;
        let y = 0;
        let rot = 0;
        let scale = 1;
        let opacity = 1;
        let z = '';
        let hidden = false;
        let dist = Math.abs(u);
        if (geo.mode === 'orbit') {
          if (u < -geo.C / 2 || u >= geo.C / 2) {
            hidden = true;
          } else {
            const th = (2 * Math.PI * u) / geo.C;
            const Z = geo.R * Math.cos(th);
            const p = geo.depth / (geo.depth - Z * Math.cos(geo.alpha));
            x = geo.R * Math.sin(th) * p;
            y = Z * Math.sin(geo.alpha) * p - geo.shift;
            scale = p;
            if (lensFocus > 0) scale *= 1 + lensFocus * Math.exp(-((th / 0.55) ** 2));
            if (lensMag > 0) {
              const span = (geo.magSigma * 2 * Math.PI) / geo.C;
              scale *= 1 + lensMag * Math.max(0, Math.cos(th)) * Math.exp(-(((th - st.magU) / span) ** 2));
            }
            const facing = (Math.cos(th) + 1) / 2;
            opacity = 0.25 + 0.75 * facing * facing;
            z = String(Math.round(facing * 1000));
            dist = Math.cos(th) > 0 ? Math.abs(th) * geo.R : Infinity;
          }
        } else {
          let w = u;
          if (lensFocus > 0) {
            const kf = w / geo.focusSigma;
            scale *= 1 + lensFocus * Math.exp(-kf * kf);
            opacity *= 1 - 0.45 * lensFocus * (1 - Math.exp(-((u / (geo.focusSigma * 1.8)) ** 2)));
            w += lensFocus * geo.focusSigma * HALF_SQRT_PI * erf(kf);
          }
          const near = Math.abs(w - st.magU);
          if (lensMag > 0) {
            const km = (w - st.magU) / geo.magSigma;
            scale *= 1 + lensMag * Math.exp(-km * km);
            w += lensMag * geo.magSigma * HALF_SQRT_PI * erf(km);
          }
          x = w;
          if (geo.mode === 'wave') {
            y = geo.amp * Math.sin(geo.k * w);
            rot = (Math.atan(geo.amp * geo.k * Math.cos(geo.k * w)) * 90) / Math.PI;
          } else if (geo.mode === 'arc' && geo.R) {
            const phi = w / geo.R;
            if (Math.abs(phi) > geo.limit) hidden = true;
            x = geo.R * Math.sin(phi);
            y = geo.sign * (geo.R * (1 - Math.cos(phi)) - geo.shift);
            rot = (geo.sign * phi * 180) / Math.PI;
          }
          dist = cursorActive ? near : Math.abs(x);
        }
        if (introRunning && !hidden) {
          const pos = clamp((x + half) / Math.max(1, L), 0, 1);
          const e = easeOut(clamp((elapsed - pos * INTRO_STAGGER) / INTRO_TIME, 0, 1));
          opacity *= e;
          y += (1 - e) * 14;
        }
        if (wantsActive && !hidden && dist < bestDist) {
          bestDist = dist;
          best = it;
        }
        if (!needItems) continue;
        const along = x - u;
        const t = hidden
          ? ''
          : `${cfg.vertical ? `translate3d(${y.toFixed(2)}px, ${along.toFixed(2)}px, 0px)` : `translate3d(${along.toFixed(2)}px, ${y.toFixed(2)}px, 0px)`}${
              rot ? ` rotate(${(cfg.vertical ? -rot : rot).toFixed(2)}deg)` : ''
            }`;
        write(it, 't', 'transform', t, it.el);
        write(it, 'o', 'opacity', hidden ? '0' : opacity > 0.999 ? '' : opacity.toFixed(3), it.el);
        write(it, 'v', 'visibility', hidden ? 'hidden' : '', it.el);
        write(it, 'z', 'zIndex', z, it.el);
        if (it.content)
          write(it, 's', 'transform', Math.abs(scale - 1) < 0.0005 ? '' : `scale(${scale.toFixed(4)})`, it.content);
        if (it.tip) {
          const lift = ((scale - 1) * it.cross) / 2;
          write(
            it,
            'p',
            'transform',
            Math.abs(lift) < 0.05
              ? ''
              : cfg.vertical
                ? `translateX(${lift.toFixed(2)}px)`
                : `translateY(${lift.toFixed(2)}px)`,
            it.tip
          );
        }
      }
      const active = best && bestDist < Math.max(best.size, st.pitch) / 2 + 1 ? best : null;
      if (active !== st.active) {
        st.active?.el.removeAttribute('data-active');
        active?.el.setAttribute('data-active', '');
        st.active = active;
      }
    };

    const frame = now => {
      st.raf = 0;
      if (st.destroyed || !st.geo || st.period <= 0) return;
      const cfg = config.current;
      const dt = st.last ? clamp((now - st.last) / 1000, 0, 0.1) : 0;
      st.last = now;
      const P = st.period;
      let busy = false;
      if (st.introStart === -1 && !st.introDone && st.visible) {
        if (cfg.intro && !st.reduced) {
          st.introStart = now;
        } else {
          st.introDone = true;
        }
        root.removeAttribute('data-intro');
      }
      if (st.introStart >= 0) {
        if ((now - st.introStart) / 1000 >= INTRO_TIME + INTRO_STAGGER) {
          st.introStart = -2;
          st.introDone = true;
        } else {
          busy = true;
        }
      }
      const travel = Math.sign(cfg.speed) || 1;
      const holdingPaused = cfg.pauseOnHold && st.holding;
      const paused = st.focused || holdingPaused || (st.hovered && cfg.hoverValue !== undefined);
      const pausedSpeed = st.focused || holdingPaused ? 0 : (cfg.hoverValue ?? 0);
      let target = st.reduced ? 0 : paused ? pausedSpeed * travel * cfg.dirSign : cfg.speed * cfg.dirSign;
      if (cfg.scrollBoost > 0 && !st.reduced) {
        st.scrollVel *= Math.exp(-dt / 0.18);
        if (Math.abs(st.scrollVel) > 1) busy = true;
        target += clamp(st.scrollVel * cfg.scrollBoost, -3000, 3000) * travel * cfg.dirSign;
      }
      if (st.drag?.active) {
        busy = true;
      } else if (st.seek) {
        st.seek.t = Math.min(1, st.seek.t + dt / st.seek.dur);
        st.offset = st.seek.from + st.seek.delta * easeInOut(st.seek.t);
        st.velocity = 0;
        if (st.seek.t >= 1) st.seek = null;
        busy = true;
      } else if (st.move) {
        st.move.t = Math.min(1, st.move.t + dt / st.move.dur);
        st.offset = st.move.from + st.move.delta * easeInOut(st.move.t);
        st.velocity = 0;
        busy = true;
        if (st.move.t >= 1) {
          st.move = null;
          st.hold = stepTiming(paused ? pausedSpeed : cfg.speed).hold;
        }
      } else if (cfg.step && !st.reduced) {
        const speed = paused ? pausedSpeed : cfg.speed;
        st.velocity = 0;
        if (speed) {
          busy = true;
          st.hold -= dt;
          if (st.hold <= 0) {
            const dir = Math.sign(speed) * cfg.dirSign;
            startMove(snapTarget(st.offset, dir), stepTiming(speed).move);
          }
        }
      } else {
        const tau = st.glide ? GLIDE_TAU : SMOOTH_TAU;
        st.velocity += (target - st.velocity) * (1 - Math.exp(-dt / tau));
        if (st.glide && Math.abs(st.velocity - target) < 2) st.glide = false;
        if (Math.abs(st.velocity - target) < 0.01) st.velocity = target;
        st.offset += st.velocity * dt;
        if (st.velocity !== 0 || target !== 0) busy = true;
      }
      if (!st.focused && !st.seek && !st.drag?.active) {
        const wrapped = ((st.offset % P) + P) % P;
        if (st.move) st.move.from += wrapped - st.offset;
        st.offset = wrapped;
      }
      const wantMag = cfg.magnify > 0 && st.pointerInside && !st.reduced ? 1 : 0;
      if (st.mag !== wantMag) {
        st.mag += (wantMag - st.mag) * (1 - Math.exp(-dt / (wantMag ? 0.12 : 0.25)));
        if (Math.abs(wantMag - st.mag) < 0.002) st.mag = wantMag;
        busy = true;
      }
      const pu = st.mag > 0 ? pointerU() : null;
      if (pu !== null) {
        if (!st.magReady) {
          st.magU = pu;
          st.magReady = true;
        }
        const next = st.magU + (pu - st.magU) * (1 - Math.exp(-dt / 0.06));
        if (Math.abs(next - pu) > 0.05) busy = true;
        st.magU = Math.abs(next - pu) > 0.05 ? next : pu;
      } else if (st.mag === 0) {
        st.magReady = false;
      }
      render(now);
      if (busy && st.visible && !st.destroyed) st.raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (st.raf || st.destroyed || !st.visible) return;
      st.last = 0;
      st.raf = requestAnimationFrame(frame);
    };

    const local = e => {
      const r = root.getBoundingClientRect();
      const k = root.offsetWidth ? r.width / root.offsetWidth || 1 : 1;
      return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    };

    const dragScale = () => {
      const geo = st.geo;
      if (!geo) return 1;
      if (geo.mode === 'orbit') return geo.C / (2 * Math.PI * geo.R * geo.pf);
      const pu = pointerU();
      if (pu === null || geo.focus <= 0) return 1;
      const kf = pu / geo.focusSigma;
      return 1 / (1 + geo.focus * Math.exp(-kf * kf));
    };

    const onEnter = e => {
      st.hovered = true;
      if (e.pointerType !== 'touch') {
        st.pointerInside = true;
        st.pointer = local(e);
      }
      wake();
    };

    const onLeave = () => {
      st.hovered = false;
      st.pointerInside = false;
      wake();
    };

    const onDown = e => {
      st.pressedAt = performance.now();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (config.current.pauseOnHold) {
        st.holding = true;
        st.holdPointerId = e.pointerId;
        wake();
      }
      if (!config.current.draggable) return;
      const [x, y] = local(e);
      if (e.pointerType !== 'touch') st.pointer = [x, y];
      st.drag = { id: e.pointerId, x, y, active: false, samples: [], scale: dragScale(), anchor: 0, offset: 0 };
    };

    const onWindowPointerEnd = e => {
      if (st.holding && (st.holdPointerId === null || e.pointerId === st.holdPointerId)) {
        st.holding = false;
        st.holdPointerId = null;
        wake();
      }
    };

    const onMove = e => {
      const cfg = config.current;
      if (e.pointerType !== 'touch') {
        st.pointer = local(e);
        st.pointerInside = true;
      }
      const d = st.drag;
      if (d && e.pointerId === d.id) {
        const [x, y] = local(e);
        const along = cfg.vertical ? y - d.y : x - d.x;
        const across = cfg.vertical ? x - d.x : y - d.y;
        if (!d.active) {
          if (Math.abs(along) < DRAG_THRESHOLD) return wake();
          if (Math.abs(across) > Math.abs(along)) {
            st.drag = null;
            return wake();
          }
          d.active = true;
          d.anchor = along;
          d.offset = st.offset;
          st.move = null;
          st.seek = null;
          st.glide = false;
          st.velocity = 0;
          try {
            root.setPointerCapture(e.pointerId);
          } catch {}
          root.setAttribute('data-dragging', '');
        }
        const next = d.offset - (along - d.anchor) * d.scale;
        const P = st.period || 1;
        st.offset = ((next % P) + P) % P;
        d.offset += st.offset - next;
        const now = performance.now();
        d.samples.push([now, along]);
        while (d.samples.length > 2 && now - d.samples[0][0] > 100) d.samples.shift();
      }
      wake();
    };

    const endDrag = (e, cancelled) => {
      const d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      st.drag = null;
      if (!d.active) return;
      root.removeAttribute('data-dragging');
      try {
        root.releasePointerCapture(e.pointerId);
      } catch {}
      const cfg = config.current;
      const now = performance.now();
      st.suppressUntil = now + 400;
      let v = 0;
      const s = d.samples;
      if (!cancelled && s.length > 1) {
        const [t0, a0] = s[0];
        const [t1, a1] = s[s.length - 1];
        if (t1 > t0 && now - t1 < 80) v = clamp((-(a1 - a0) / (t1 - t0)) * 1000 * d.scale, -MAX_FLING, MAX_FLING);
      }
      if (cfg.step && !st.reduced) {
        const target = nearestSnap(st.offset + v * 0.35);
        startMove(target, clamp(0.3 + Math.abs(target - st.offset) / 1800, 0.3, 0.8));
        st.velocity = 0;
      } else {
        st.velocity = v;
        st.glide = Math.abs(v) > 30;
      }
      wake();
    };

    const onUp = e => endDrag(e, false);
    const onCancel = e => endDrag(e, true);

    const onClick = e => {
      if (performance.now() < st.suppressUntil) {
        e.preventDefault();
        e.stopPropagation();
        st.suppressUntil = 0;
      }
    };

    const onDragStart = e => {
      if (config.current.draggable) e.preventDefault();
    };

    const onFocusIn = e => {
      const target = e.target;
      if (performance.now() - st.pressedAt < 800) return;
      st.focused = true;
      const it = st.items.find(item => item.el.contains(target));
      if (it && st.geo) {
        const u = -st.offset - st.geo.lead + it.center - st.length / 2;
        const comfortable = st.geo.mode === 'orbit' ? 1 : Math.max(0, st.length / 2 - it.size);
        if (Math.abs(u) > comfortable) {
          st.move = null;
          st.seek = { from: st.offset, delta: u, t: 0, dur: clamp(0.35 + Math.abs(u) / 2000, 0.35, 0.8) };
        }
      }
      wake();
    };

    const onFocusOut = e => {
      if (root.contains(e.relatedTarget)) return;
      st.focused = false;
      wake();
    };

    const onRootScroll = () => {
      if (root.scrollLeft || root.scrollTop) {
        root.scrollLeft = 0;
        root.scrollTop = 0;
      }
    };

    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      if (st.scrollT && now > st.scrollT) {
        const v = ((y - st.scrollY) / (now - st.scrollT)) * 1000;
        st.scrollVel += (clamp(v, -6000, 6000) - st.scrollVel) * 0.5;
      }
      st.scrollY = y;
      st.scrollT = now;
      if (config.current.scrollBoost > 0) wake();
    };

    const onMotion = () => {
      st.reduced = !!query?.matches;
      wake();
    };

    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onCancel);
    root.addEventListener('lostpointercapture', onCancel);
    root.addEventListener('click', onClick, true);
    root.addEventListener('dragstart', onDragStart);
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('focusout', onFocusOut);
    root.addEventListener('scroll', onRootScroll);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('scroll', onScroll, { passive: true });
    query?.addEventListener?.('change', onMotion);

    let resizeObserver = null;
    const observed = new Set();
    const refresh = () => {
      collect();
      measure();
      if (resizeObserver) {
        const first = track.children[0];
        for (const el of [root, first]) {
          if (el && !observed.has(el)) {
            resizeObserver.observe(el);
            observed.add(el);
          }
        }
      }
      st.last = 0;
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0;
      if (st.geo && st.period > 0) frame(performance.now());
    };

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measure();
        if (st.geo && st.period > 0) render(performance.now());
        wake();
      });
    } else {
      window.addEventListener('resize', refresh);
    }

    let intersection = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersection = new IntersectionObserver(
        entries => {
          const entry = entries[entries.length - 1];
          st.visible = entry.isIntersecting;
          if (st.visible) wake();
        },
        { threshold: 0.1 }
      );
      intersection.observe(root);
    }

    const onVisibility = () => {
      if (!document.hidden) wake();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const destroy = () => {
      st.destroyed = true;
      if (st.raf) cancelAnimationFrame(st.raf);
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onCancel);
      root.removeEventListener('lostpointercapture', onCancel);
      root.removeEventListener('click', onClick, true);
      root.removeEventListener('dragstart', onDragStart);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
      root.removeEventListener('scroll', onRootScroll);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', refresh);
      document.removeEventListener('visibilitychange', onVisibility);
      query?.removeEventListener?.('change', onMotion);
      resizeObserver?.disconnect();
      intersection?.disconnect();
    };

    return { refresh, wake, destroy, state: st };
  };

  function initLogoLoop(root, options = {}) {
    if (!root || root.dataset.logoLoopReady === 'true') return null;

    const track = root.querySelector(':scope > .logoloop__track');
    const sourceList = track ? track.querySelector(':scope > .logoloop__list') : null;
    if (!track || !sourceList) return null;

    const ds = root.dataset;
    const speed = parseNumber(options.speed ?? ds.loopSpeed, 120);
    const direction = options.direction ?? ds.loopDirection ?? 'left';
    const width = options.width ?? ds.loopWidth ?? '100%';
    const logoHeight = parseNumber(options.logoHeight ?? ds.loopHeight, 28);
    const gap = parseNumber(options.gap ?? ds.loopGap, 32);
    const hoverSpeedOpt =
      options.hoverSpeed !== undefined ? options.hoverSpeed : parseOptionalNumber(ds.loopHoverSpeed);
    const pauseOnHoverOpt =
      options.pauseOnHover !== undefined
        ? options.pauseOnHover
        : ds.loopPauseOnHover !== undefined
          ? parseBoolean(ds.loopPauseOnHover, true)
          : undefined;
    const pauseOnHold = parseBoolean(options.pauseOnHold ?? ds.loopPauseOnHold, false);
    const fadeOut = parseBoolean(options.fadeOut ?? ds.loopFadeOut, true);
    const fadeOutWidth = parseNumber(options.fadeOutWidth ?? ds.loopFadeOutWidth, 0.12);
    const scaleOnHover = parseBoolean(options.scaleOnHover ?? ds.loopScaleOnHover, false);
    const layout = options.layout ?? ds.loopLayout ?? 'line';
    const bend = parseNumber(options.bend ?? ds.loopBend, 0.5);
    const focus = parseNumber(options.focus ?? ds.loopFocus, 0);
    const magnify = parseNumber(options.magnify ?? ds.loopMagnify, 0);
    const tiltX = parseNumber(options.tiltX ?? ds.loopTiltX, 0);
    const tiltY = parseNumber(options.tiltY ?? ds.loopTiltY, 0);
    const step = parseBoolean(options.step ?? ds.loopStep, false);
    const muted = clamp(parseNumber(options.muted ?? ds.loopMuted, 0), 0, 1);
    const labels = options.labels ?? ds.loopLabels ?? 'none';
    const draggable = parseBoolean(options.draggable ?? ds.loopDraggable, true);
    const scrollBoost = parseNumber(options.scrollBoost ?? ds.loopScrollBoost, 0);
    const intro = parseBoolean(options.intro ?? ds.loopIntro, true);

    const vertical = direction === 'up' || direction === 'down';
    const config = {
      current: {
        speed,
        dirSign: (vertical ? direction === 'up' : direction !== 'right') ? 1 : -1,
        hoverValue: hoverSpeedOpt !== undefined ? hoverSpeedOpt : pauseOnHoverOpt === false ? undefined : 0,
        pauseOnHold,
        vertical,
        layout,
        bend,
        focus,
        magnify,
        tiltX,
        tiltY,
        step,
        draggable,
        scrollBoost,
        intro,
        scaleOnHover,
        labels,
        links: !!sourceList.querySelector('a[href]')
      }
    };

    root.dataset.logoLoopReady = 'true';
    root.classList.add('logoloop', vertical ? 'logoloop--vertical' : 'logoloop--horizontal');
    if (scaleOnHover) root.classList.add('logoloop--scale-hover');

    if (vertical) {
      const cssWidth = toCssLength(width);
      if (cssWidth && cssWidth !== '100%') root.style.width = cssWidth;
    } else {
      root.style.width = toCssLength(width) ?? '100%';
    }

    root.style.setProperty('--logoloop-gap', `${gap}px`);
    root.style.setProperty('--logoloop-logoHeight', `${logoHeight}px`);

    if (muted > 0) {
      root.style.setProperty('--logoloop-gray', Math.min(1, muted * 2).toFixed(3));
      root.style.setProperty('--logoloop-dim', (1 - muted * 0.6).toFixed(3));
      root.setAttribute('data-muted', '');
    }

    const mask = fadeOut ? fadeMask(fadeOutWidth, vertical) : undefined;
    if (mask) {
      root.style.WebkitMaskImage = mask;
      root.style.maskImage = mask;
    }

    if (intro) root.setAttribute('data-intro', '');
    if (draggable) root.setAttribute('data-draggable', '');
    if (labels !== 'none') root.setAttribute('data-labels', labels);

    const templateList = sourceList.cloneNode(true);
    let syncing = false;
    let engine = null;

    const syncCopies = (copies, primary) => {
      if (syncing) return;
      syncing = true;
      track.innerHTML = '';
      for (let i = 0; i < copies; i++) {
        const clone = templateList.cloneNode(true);
        const isPrimary = i === primary;
        if (isPrimary) {
          clone.removeAttribute('aria-hidden');
        } else {
          clone.setAttribute('aria-hidden', 'true');
          clone.querySelectorAll('a, button, input, select, textarea, [tabindex]').forEach(el => {
            el.setAttribute('tabindex', '-1');
          });
        }
        track.appendChild(clone);
      }
      if (engine) engine.refresh();
      syncing = false;
    };

    syncCopies(3, 1);

    engine = createEngine(root, track, config, ({ copies, primary }) => {
      syncCopies(copies, primary);
    });
    engine.refresh();

    const destroy = () => {
      engine.destroy();
      track.innerHTML = '';
      track.appendChild(templateList.cloneNode(true));
      delete root.dataset.logoLoopReady;
      root.removeAttribute('data-intro');
      root.removeAttribute('data-dragging');
    };

    return { refresh: engine.refresh, wake: engine.wake, destroy };
  }

  window.initLogoLoop = initLogoLoop;

  const autoInit = () => {
    document.querySelectorAll('[data-logo-loop]').forEach(element => {
      initLogoLoop(element);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})();
