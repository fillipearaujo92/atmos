(() => {
  "use strict";

  const random = (min, max) => min + Math.random() * (max - min);
  const edge = 16;
  const pixelBudget = 2_400_000;
  const profiles = {
    snow: { areaPerFlake: 7300, minimum: 28, maximum: 180, fall: 25 },
    blizzard: { areaPerFlake: 2850, minimum: 55, maximum: 360, fall: 85 }
  };

  function makeFlakeSprite() {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const context = sprite.getContext("2d");
    const frost = context.createRadialGradient(15, 14, 1, 16, 16, 16);
    frost.addColorStop(0, "#ffffff");
    frost.addColorStop(.48, "#f8fcffeb");
    frost.addColorStop(.65, "#daeeff93");
    frost.addColorStop(.78, "#52789a1c");
    frost.addColorStop(1, "#52789a00");
    context.fillStyle = frost;
    context.fillRect(0, 0, 32, 32);
    return sprite;
  }

  class SnowScreen {
    constructor(canvas) {
      this.canvas = canvas;
      this.context = canvas.getContext("2d");
      if (!this.context) return;
      this.sprite = makeFlakeSprite();
      this.flakes = [];
      this.frame = null;
      this.previousTime = null;
      this.clock = 0;
      this.state = { active: false, heavy: false, drift: 0, paused: false, reduced: false };
      this.advance = this.advance.bind(this);

      window.addEventListener("resize", () => {
        if (!this.state.active) return;
        this.resize();
        this.paint();
      }, { passive: true });
      document.addEventListener("visibilitychange", () => this.schedule());
    }

    configure({ active, heavy, drift, paused, reduced }) {
      if (!this.context) return;
      const previous = this.state;
      const airflow = Number.isFinite(drift) ? Math.max(-1, Math.min(1, drift)) : 0;
      this.state = { active, heavy, drift: airflow, paused, reduced };
      this.canvas.hidden = !active;
      if (active && (!previous.active || previous.heavy !== heavy)) {
        this.resize();
        this.paint();
      } else if (active && previous.reduced !== reduced) {
        this.paint();
      }
      this.schedule();
    }

    resize() {
      const width = this.canvas.clientWidth || window.innerWidth || 1;
      const height = this.canvas.clientHeight || window.innerHeight || 1;
      const area = width * height;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(pixelBudget / area));
      this.width = width;
      this.height = height;
      this.canvas.width = Math.max(1, Math.round(width * ratio));
      this.canvas.height = Math.max(1, Math.round(height * ratio));
      this.context.setTransform(this.canvas.width / width, 0, 0, this.canvas.height / height, 0, 0);

      const profile = this.state.heavy ? profiles.blizzard : profiles.snow;
      const count = Math.min(profile.maximum, Math.max(profile.minimum, Math.round(area / profile.areaPerFlake)));
      this.flakes = Array.from({ length: count }, () => {
        const depth = random(0, 1) ** 1.7;
        return {
          x: random(0, width),
          y: random(0, height),
          depth,
          size: random(.8, 1.25) * (1 + 2.8 * depth),
          fall: profile.fall * random(.75, 1.25) * (.5 + depth),
          opacity: random(.53, .86) * (.55 + .45 * depth),
          phase: random(0, 2 * Math.PI)
        };
      });
    }

    shouldMove() {
      const { active, paused, reduced } = this.state;
      return active && !paused && !reduced && !document.hidden;
    }

    schedule() {
      if (this.shouldMove()) {
        if (this.frame === null) this.frame = requestAnimationFrame(this.advance);
      } else {
        if (this.frame !== null) cancelAnimationFrame(this.frame);
        this.frame = null;
        this.previousTime = null;
      }
    }

    advance(now) {
      this.frame = null;
      if (!this.shouldMove()) return;
      const dt = this.previousTime === null ? 0 : Math.min(.05, (now - this.previousTime) / 1000);
      this.previousTime = now;
      this.clock += dt;
      const { heavy, drift } = this.state;
      const gust = heavy ? 1 + .2 * Math.sin(this.clock * 2.2) + .11 * Math.cos(this.clock * 5.7) : 1;
      const wind = heavy
        ? Math.sign(drift || 1) * (135 + 150 * Math.abs(drift)) * gust
        : drift * 22;
      const span = this.width + 2 * edge;
      for (const flake of this.flakes) {
        const wobble = Math.sin(this.clock * (.75 + flake.depth) + flake.phase) * (5 + 13 * flake.depth);
        flake.speedX = wind * (.58 + .64 * flake.depth) + wobble;
        flake.x += flake.speedX * dt;
        flake.y += flake.fall * dt;
        if (flake.x > this.width + edge) flake.x -= span;
        if (flake.x < -edge) flake.x += span;
        if (flake.y > this.height + edge) {
          flake.y = -edge;
          flake.x = random(-edge, this.width + edge);
        }
      }
      this.paint();
      this.schedule();
    }

    paint() {
      const { context, width, height, state } = this;
      context.clearRect(0, 0, width, height);
      context.strokeStyle = "#eff9ff";
      context.lineCap = "round";
      const step = state.reduced ? 4 : 1;
      for (let i = 0; i < this.flakes.length; i += step) {
        const { x, y, size, opacity, speedX, fall, depth } = this.flakes[i];
        if (state.heavy && !state.reduced && depth > .61 && Number.isFinite(speedX)) {
          context.globalAlpha = opacity * .36;
          context.lineWidth = size * .66;
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x - speedX * .023, y - fall * .023);
          context.stroke();
        }
        context.globalAlpha = opacity;
        context.drawImage(this.sprite, x - size, y - size, size * 2, size * 2);
      }
      context.globalAlpha = 1;
    }
  }

  window.SnowScreen = SnowScreen;
})();
