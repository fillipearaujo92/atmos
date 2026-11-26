(() => {
  "use strict";

  const random = (min, max) => min + Math.random() * (max - min);
  const rivuletLifetime = 1.55;
  const splashLifetime = 0.39;
  const sprayProfiles = {
    downpour: { density: 7600, wind: 0.42, speed: 1, gust: 0.06 },
    storm: { density: 5700, wind: 0.65, speed: 1.15, gust: 0.14 },
    hurricane: { density: 4600, wind: 1.12, speed: 1.46, gust: 0.24 }
  };
  const sprayLayers = [
    { width: 0.45, color: "#4b6a841c", speed: 0.78, length: 0.64 },
    { width: 0.72, color: "#385b7c3a", speed: 1, length: 1 },
    { width: 1.05, color: "#d2eafb78", speed: 1.26, length: 1.4 }
  ];

  /* Draw the opposing inner reflection and dark meniscus once per bead shape. */
  function makeBeadSprite(shape) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 96;
    const context = sprite.getContext("2d");
    context.translate(48, 48);
    context.scale(23, 23);
    const shoulder = [-0.21, 0.09, 0.25][shape];
    const crown = -0.85;

    context.beginPath();
    context.moveTo(shoulder, crown);
    context.bezierCurveTo(0.64, crown - 0.07, 0.99, -0.28, 0.94, 0.35);
    context.bezierCurveTo(0.94, 0.85, 0.43, 1.05, -0.1, 1);
    context.bezierCurveTo(-0.72, 0.98, -1.03, 0.56, -0.92, 0);
    context.bezierCurveTo(-0.83, -0.43, -0.63, crown + 0.03, shoulder, crown);
    context.closePath();

    const volume = context.createLinearGradient(-0.58, -0.87, 0.64, 1.12);
    volume.addColorStop(0, "#111e2ec2");
    volume.addColorStop(0.24, "#364e6655");
    volume.addColorStop(0.48, "#799aa922");
    volume.addColorStop(0.72, "#cce9f42a");
    volume.addColorStop(0.94, "#e9f9ffa6");
    volume.addColorStop(1, "#405a7499");

    context.shadowColor = "#070e1a73";
    context.shadowBlur = 3;
    context.shadowOffsetX = 2;
    context.shadowOffsetY = 4;
    context.fillStyle = volume;
    context.fill();
    context.shadowColor = "transparent";
    context.strokeStyle = "#253d526b";
    context.lineWidth = 0.09;
    context.stroke();
    context.clip();

    const reflected = context.createRadialGradient(0.37, 0.67, 0.04, 0.37, 0.67, 0.73);
    reflected.addColorStop(0, "#eafaefaa");
    reflected.addColorStop(0.45, "#bddce85e");
    reflected.addColorStop(1, "#a7d9f000");
    context.fillStyle = reflected;
    context.fillRect(-1.1, -1.3, 2.2, 2.5);

    context.lineCap = "round";
    context.strokeStyle = "#f4fbffdd";
    context.lineWidth = 0.11;
    context.beginPath();
    context.moveTo(-0.64, -0.22);
    context.quadraticCurveTo(-0.56, -0.56, -0.21, -0.58);
    context.stroke();

    context.strokeStyle = "#d8f4ff90";
    context.lineWidth = 0.065;
    context.beginPath();
    context.moveTo(0.13, 0.82);
    context.quadraticCurveTo(0.55, 0.79, 0.67, 0.56);
    context.stroke();
    return sprite;
  }

  const inside = (x, y, bounds) => x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;

  class GlassRain {
    constructor(canvas, weatherCard, pane = null) {
      this.canvas = canvas;
      this.weatherCard = weatherCard;
      this.pane = pane;
      this.context = canvas.getContext("2d");
      this.heldLayer = document.createElement("canvas");
      this.heldContext = this.heldLayer.getContext("2d");
      this.beadSprites = [0, 1, 2].map(makeBeadSprite);
      this.state = { active: false, strong: false, heavy: false, paused: false, reduced: false, drift: 0.26 };
      this.beads = [];
      this.runners = [];
      this.spray = [];
      this.splashes = [];
      this.frame = null;
      this.last = 0;
      this.clock = 0;
      this.heroRelease = 0;
      this.paneRelease = 0;
      this.replenishAt = 0;
      this.splashAt = 0;
      this.beadTarget = 0;
      this.advance = this.advance.bind(this);

      window.addEventListener("resize", () => {
        if (!this.state.active) return;
        this.resize();
        this.schedule();
      }, { passive: true });
      const refreshCard = () => {
        if (!this.state.active || !this.width || !this.height) return;
        this.measureCard();
        this.paintHeldBeads();
        if (this.frame === null) this.paint();
      };
      if (pane) {
        const paneResize = new ResizeObserver(() => {
          if (!this.state.active || (pane.clientWidth === this.width && pane.clientHeight === this.height)) return;
          this.resize();
          this.schedule();
        });
        paneResize.observe(pane);
        if (pane !== weatherCard) pane.addEventListener("scroll", refreshCard, { passive: true });
      } else {
        window.addEventListener("scroll", refreshCard, { passive: true });
      }
      document.addEventListener("visibilitychange", () => this.schedule());
    }

    configure({ active, strong, heavy = false, scene, paused, reduced, drift = 0.26 }) {
      const previous = this.state;
      const airflow = Number.isFinite(drift) ? Math.max(-1, Math.min(1, drift)) : 0.26;
      const profile = heavy ? sprayProfiles[scene] || sprayProfiles.downpour : null;
      this.state = { active, strong, heavy, profile, paused, reduced, drift: airflow };
      if (active && (!previous.active || strong !== previous.strong || profile !== previous.profile)) {
        this.resize();
      } else if (previous.active && !active) {
        this.context.clearRect(0, 0, this.width, this.height);
      } else if (active && reduced !== previous.reduced && this.width && this.height) {
        this.paint();
      }
      this.schedule();
    }

    shouldMove() {
      return this.state.active && Boolean(this.width && this.height) &&
        !this.state.paused && !this.state.reduced && !document.hidden;
    }

    schedule() {
      if (this.shouldMove()) {
        if (this.frame === null) this.frame = requestAnimationFrame(this.advance);
        return;
      }
      if (this.frame !== null) cancelAnimationFrame(this.frame);
      this.frame = null;
      this.last = 0;
    }

    measureCard() {
      const rect = this.weatherCard.getBoundingClientRect();
      const paneRect = this.pane?.getBoundingClientRect();
      const originX = this.pane ? paneRect.left + this.pane.clientLeft : 0;
      const originY = this.pane ? paneRect.top + this.pane.clientTop : 0;
      this.hero = {
        left: Math.max(0, rect.left - originX),
        right: Math.min(this.width, rect.right - originX),
        top: Math.max(0, rect.top - originY),
        bottom: Math.min(this.height, rect.bottom - originY)
      };
    }

    resize() {
      this.width = this.pane ? this.pane.clientWidth : document.documentElement.clientWidth;
      this.height = this.pane ? this.pane.clientHeight : window.innerHeight;
      if (!this.width || !this.height) return;
      const area = this.width * this.height;
      const downpour = this.state.heavy;
      const profile = this.state.profile;
      const density = downpour
        ? Math.min(window.devicePixelRatio || 1, 1.35, Math.sqrt(3200000 / area))
        : Math.min(window.devicePixelRatio || 1, 1.5);
      for (const layer of [this.canvas, this.heldLayer]) {
        layer.width = Math.ceil(this.width * density);
        layer.height = Math.ceil(this.height * density);
      }
      this.context.scale(density, density);
      this.heldContext.scale(density, density);
      this.measureCard();
      this.beads = [];
      this.runners = [];
      this.spray = [];
      this.splashes = [];
      this.clock = 0;
      this.last = 0;
      this.heroRelease = random(0.18, 0.7);
      this.paneRelease = downpour ? 0.25 : 1.35;
      this.replenishAt = 0.55;
      this.splashAt = 0.14;

      const wet = this.state.strong;
      this.beadTarget = downpour
        ? Math.min(270, Math.round(area / 3200))
        : Math.min(wet ? 54 : 33, Math.round(area / (wet ? 14200 : 23500)));
      for (let index = 0; index < this.beadTarget; index++) {
        this.addPaneBead();
      }

      const { left, top, right, bottom } = this.hero;
      if (right - left > 20 && bottom - top > 30) {
        const heroCount = Math.min(wet ? 60 : 39, Math.round((right - left) * (bottom - top) / (wet ? 2100 : 3500)));
        this.beadTarget += heroCount;
        for (let index = 0; index < heroCount; index++) {
          const x = random(left + 4, right - 4);
          const y = random(top + 3, bottom - 7);
          // Smaller beads adhere. Leave only an occasional heavier drop on the glass.
          const radius = Math.random() < 0.13 ? random(2.65, 4.7) : random(0.78, 2.6);
          this.addBead(x, y, radius);
        }
        this.release(true, true);
      }
      const initialRunners = downpour ? Math.min(10, Math.max(4, Math.round(area / 105000))) : 1;
      for (let index = 0; index < initialRunners; index++) {
        this.release(false, true);
      }
      if (profile) {
        const count = Math.min(245, Math.max(35, Math.round(area / profile.density)));
        for (let index = 0; index < count; index++) {
          const depth = index % sprayLayers.length;
          const layer = sprayLayers[depth];
          this.spray.push({
            x: random(0, this.width), y: random(0, this.height), depth,
            speed: random(430, 1060) * layer.speed * profile.speed,
            length: random(8, 27) * layer.length * profile.speed,
            spread: random(-0.07, 0.07)
          });
        }
      }
      this.paintHeldBeads();
      this.paint();
    }

    addPaneBead() {
      const radius = this.state.heavy
        ? (Math.random() < 0.11 ? random(2.25, 3.85) : random(0.6, 2.25))
        : random(0.75, 2.35);
      this.addBead(random(0, this.width), random(0, this.height), radius);
    }

    addBead(x, y, radius) {
      this.beads.push({ x, y, radius, turn: random(-0.78, 0.78), shape: Math.floor(random(0, 3)) });
    }

    drawBead(context, bead) {
      const isHero = inside(bead.x, bead.y, this.hero);
      const sprite = this.beadSprites[bead.shape];
      const size = bead.radius * 4.17;
      context.save();
      context.globalAlpha = isHero ? 0.96 : (this.state.heavy ? 0.59 : 0.42);
      context.translate(bead.x, bead.y);
      context.rotate(bead.turn);
      context.drawImage(sprite, -size / 2, -size / 2, size, size);
      context.restore();
    }

    paintHeldBeads() {
      const context = this.heldContext;
      context.clearRect(0, 0, this.width, this.height);
      this.beads.forEach((bead) => this.drawBead(context, bead));
    }

    release(heroOnly, established = false) {
      const downpour = this.state.heavy;
      const { left, top, right, bottom } = this.hero;
      if (heroOnly && (right - left < 24 || bottom - top < 35)) return;
      const x = heroOnly ? random(left + 8, right - 8) : random(10, this.width - 10);
      const y = heroOnly
        ? random(top + 16, top + (bottom - top) * 0.59)
        : random(-12, this.height * (downpour && established ? 0.88 : 0.62));
      const radius = heroOnly ? random(3.4, 6.3) : downpour ? random(2.5, 6.2) : random(2.2, 4.45);
      const runner = {
        x, y, radius, texturePhase: random(0, Math.PI * 2), heroOnly, speed: established ? 58 : random(1, 18),
        weight: downpour ? random(45, 146) : random(30, 115), damping: random(0.86, 1.7),
        drift: random(-1.3, 1.3), nextDrag: y + random(17, 39),
        restUntil: 0, trail: [], age: 0, retired: false
      };
      if (established) {
        const length = heroOnly ? random(20, 43) : downpour ? random(24, 66) : random(22, 51);
        for (let index = 0; index < 14; index++) {
          const fraction = index / 13;
          runner.trail.push({
            x: x + Math.sin(fraction * 6.28) * random(0.55, 1.55),
            y: y - length * (1 - fraction),
            time: -0.95 * (1 - fraction),
            radius
          });
        }
      }
      this.runners.push(runner);
    }

    advance(now) {
      this.frame = null;
      const downpour = this.state.heavy;
      if (downpour && this.last && now - this.last < 25) {
        this.schedule();
        return;
      }
      const elapsed = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
      this.last = now;
      this.clock += elapsed;

      if (this.clock >= this.heroRelease) {
        const activeHero = this.runners.filter((runner) => runner.heroOnly && !runner.retired).length;
        if (activeHero < (this.state.strong ? 5 : 3)) this.release(true);
        this.heroRelease = this.clock + (this.state.strong ? random(0.68, 1.28) : random(1.05, 2.1));
      }
      if (this.clock >= this.paneRelease) {
        const activePane = this.runners.filter((runner) => !runner.heroOnly && !runner.retired).length;
        if (activePane < (downpour ? 15 : this.state.strong ? 6 : 3)) this.release(false);
        const interval = this.state.strong ? random(1.1, 2.65) : random(2.3, 4.8);
        this.paneRelease = this.clock + (downpour ? random(0.22, 0.57) : interval);
      }

      let beadsChanged = false;
      if (downpour) {
        this.moveSpray(elapsed);
        this.splashes = this.splashes.filter((splash) => this.clock - splash.start < splashLifetime);
        if (this.clock >= this.splashAt) {
          this.addSplash();
          this.splashAt = this.clock + random(0.08, 0.25) / this.state.profile.speed;
        }
      }
      if (this.clock >= this.replenishAt) {
        const replacements = Math.min(downpour ? 8 : 2, this.beadTarget - this.beads.length);
        for (let index = 0; index < replacements; index++) this.addPaneBead();
        beadsChanged = replacements > 0;
        this.replenishAt = this.clock + (downpour ? random(0.25, 0.65) : random(0.9, 2.1));
      }
      this.runners.forEach((runner) => {
        const maxLength = downpour ? 96 : 74;
        runner.trail = runner.trail.filter((point) =>
          this.clock - point.time < rivuletLifetime && runner.y - point.y < maxLength);
        if (runner.retired) return;
        beadsChanged = this.slide(runner, elapsed) || beadsChanged;
      });
      this.runners = this.runners.filter((runner) => !runner.retired || runner.trail.length > 1);

      if (beadsChanged) this.paintHeldBeads();
      this.paint();
      this.schedule();
    }

    slide(runner, elapsed) {
      if (this.clock < runner.restUntil) return false;
      runner.age += elapsed;
      runner.speed += (runner.weight + runner.radius * 9 - runner.speed * runner.damping) * elapsed;
      runner.speed = Math.min(runner.speed, 205);
      const previousY = runner.y;
      const wind = this.state.heavy ? this.state.drift * 6 : 0;
      const lateral = runner.drift + wind + Math.sin(runner.y * 0.052 + runner.radius) * 4.7;
      runner.x += lateral * elapsed;
      runner.y += runner.speed * elapsed;
      if (runner.y > runner.nextDrag) {
        // Surface tension briefly slows the runoff along its route.
        runner.nextDrag = runner.y + random(16, 84);
        if (Math.random() < 0.64) {
          runner.speed *= random(0.22, 0.69);
          runner.restUntil = this.clock + random(0.07, 0.33);
        }
      }

      const last = runner.trail.at(-1);
      if (!last || runner.y - last.y > 2.6) {
        runner.trail.push({ x: runner.x, y: runner.y, time: this.clock, radius: runner.radius });
      }
      // Leave the faint trace in place after the water reaches the bottom.
      if (runner.y > this.height + 18 || runner.age > 12) {
        runner.retired = true;
        return false;
      }

      const contact = this.beads.findIndex((bead) => {
        return bead.y >= previousY - runner.radius && bead.y <= runner.y + runner.radius &&
          Math.abs(bead.x - runner.x) < runner.radius * 0.68 + bead.radius * 0.55;
      });
      if (contact < 0) return false;
      const [joined] = this.beads.splice(contact, 1);
      runner.radius = Math.min(this.state.heavy ? 9.4 : 8.4, Math.hypot(runner.radius, joined.radius * 0.71));
      runner.speed = Math.max(runner.speed, 39);
      return true;
    }

    drawTrail(runner) {
      const points = runner.trail;
      if (points.length < 2) return;
      const context = this.context;
      const start = points[0];
      const recordedEnd = points.at(-1);
      const end = runner.retired ? recordedEnd : runner;
      const length = end.y - start.y;
      if (length < 3) return;
      const fading = Math.max(0, 1 - (this.clock - recordedEnd.time) / rivuletLifetime);
      const midpoint = points[Math.floor(points.length / 2)];
      const darkGlass = inside(midpoint.x, midpoint.y, this.hero);
      const wetWidth = this.state.heavy ? 0.30 : 0.24;
      const taperLength = Math.min(15, length * 0.46);
      const phase = runner.texturePhase;
      const widthAt = (point) => {
        const taper = Math.min(1, (point.y - start.y) / taperLength, (end.y - point.y) / taperLength);
        const variation = 0.92 + Math.sin(point.y * 0.13 + phase) * 0.27 +
          Math.sin(point.y * 0.39 + phase * 0.64) * 0.15;
        return Math.min(3.4, 0.5 + point.radius * wetWidth) * variation * taper;
      };

      context.save();
      context.globalAlpha = fading * (darkGlass ? 0.92 : this.state.heavy ? 0.75 : 0.61);
      const tint = context.createLinearGradient(0, start.y, 0, end.y);
      tint.addColorStop(0, "#476b8c00");
      tint.addColorStop(0.25, "#658fac44");
      tint.addColorStop(0.67, "#8bbad448");
      tint.addColorStop(1, "#a2cce400");
      context.fillStyle = tint;
      context.beginPath();
      context.moveTo(start.x, start.y);
      for (let index = 1; index < points.length; index++) {
        const point = points[index];
        context.lineTo(point.x - widthAt(point), point.y);
      }
      context.lineTo(end.x, end.y);
      for (let index = points.length - 1; index > 0; index--) {
        const point = points[index];
        context.lineTo(point.x + widthAt(point) * 0.8, point.y);
      }
      context.closePath();
      context.fill();

      // Wet edges only catch light in places. Keep those reflections short and away from the tip.
      context.lineCap = "round";
      for (const side of [-1, 1]) {
        context.beginPath();
        context.strokeStyle = side === -1 ? "#edfbff83" : "#294a6749";
        context.lineWidth = side === -1 ? 0.65 : 0.8;
        for (let index = 1; index < points.length; index++) {
          const point = points[index], previous = points[index - 1];
          const width = widthAt(point), previousWidth = widthAt(previous);
          if (width < 0.55 || previousWidth < 0.55 ||
            Math.sin(point.y * 0.23 + phase + side * 1.15) < 0.05) continue;
          context.moveTo(previous.x + side * previousWidth * 0.78, previous.y);
          context.lineTo(point.x + side * width * 0.78, point.y);
        }
        context.stroke();
      }
      context.restore();
    }

    spraySlope(drop) {
      const { drift, profile } = this.state;
      const pulse = Math.sin(this.clock * 2.9 + drop.y * 0.004);
      const gust = pulse * pulse * profile.gust;
      return drift * (profile.wind + gust) + drop.spread;
    }

    addSplash() {
      const drop = this.spray[Math.floor(Math.random() * this.spray.length)];
      if (!drop || drop.x < 0 || drop.x > this.width || drop.y < 0 || drop.y > this.height) return;
      this.splashes.push({
        x: drop.x, y: drop.y, start: this.clock, slope: this.spraySlope(drop), radius: random(1.8, 4.7),
        highlights: [random(-1.2, -0.35), random(0.55, 1.1), random(1.2, 1.6)]
      });
    }

    paintSplashes() {
      const context = this.context;
      context.save();
      for (const splash of this.splashes) {
        const progress = (this.clock - splash.start) / splashLifetime;
        const spread = Math.sqrt(progress) * splash.radius;
        const x = splash.x + splash.slope * spread * 0.7;
        const y = splash.y + spread * 0.25;
        context.globalAlpha = (1 - progress) * (1 - progress);
        context.lineWidth = 0.62;
        context.strokeStyle = "#3d597658";
        context.beginPath();
        context.ellipse(x, y, 0.8 + spread, 0.4 + spread * 0.52, 0, 0.19, Math.PI * 1.42);
        context.stroke();
        context.fillStyle = "#effaffaa";
        for (const offset of splash.highlights) {
          context.beginPath();
          context.arc(x + spread * offset, y - spread * Math.abs(offset) * 0.62, 0.52, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.restore();
    }

    moveSpray(elapsed) {
      for (const drop of this.spray) {
        const fall = drop.speed * elapsed;
        drop.x += fall * this.spraySlope(drop);
        drop.y += fall;
        if (drop.y > this.height + 38 || drop.x < -130 || drop.x > this.width + 130) {
          drop.x = random(-105, this.width + 105);
          drop.y = random(-140, -15);
        }
      }
    }

    paintSpray() {
      const context = this.context;
      context.save();
      context.lineCap = "round";
      for (let depth = 0; depth < sprayLayers.length; depth++) {
        context.beginPath();
        for (const drop of this.spray) {
          if (drop.depth !== depth) continue;
          context.moveTo(drop.x - this.spraySlope(drop) * drop.length, drop.y - drop.length);
          context.lineTo(drop.x, drop.y);
        }
        context.lineWidth = sprayLayers[depth].width;
        context.strokeStyle = sprayLayers[depth].color;
        context.stroke();
      }
      context.restore();
    }

    paint() {
      const context = this.context;
      context.clearRect(0, 0, this.width, this.height);
      if (this.state.heavy && !this.state.reduced) {
        this.paintSpray();
        this.paintSplashes();
      }
      context.drawImage(this.heldLayer, 0, 0, this.width, this.height);
      this.runners.forEach((runner) => this.drawTrail(runner));
    }
  }

  window.GlassRain = GlassRain;
})();
