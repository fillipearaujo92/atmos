(() => {
  "use strict";

  const tileSize = 512;
  const zoom = 7;
  const stride = 4;
  const size = tileSize / stride;
  const middle = (size - 1) / 2;
  const radius = 8;
  const horizon = 60;

  function sampleGrid(pixels, isCoverage = false) {
    const grid = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let count = 0;
        for (let dy = 0; dy < stride; dy++) {
          for (let dx = 0; dx < stride; dx++) {
            const alpha = pixels[4 * ((y * stride + dy) * tileSize + x * stride + dx) + 3];
            // The unsmoothed Universal Blue palette is opaque from 15 dBZ.
            if (isCoverage ? alpha < 128 : alpha === 255) count++;
          }
        }
        grid[y * size + x] = count / (stride * stride);
      }
    }
    return grid;
  }

  function citySupport(grid, age, vx = 0, vy = 0, patch) {
    let mass = 0;
    let samples = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 5) continue;
        const x = Math.round(middle + dx - age * vx);
        const y = Math.round(middle + dy - age * vy);
        samples++;
        if (x < 0 || x >= size || y < 0 || y >= size) continue;
        if (patch && (Math.abs(x - patch.x) > radius || Math.abs(y - patch.y) > radius)) continue;
        mass += grid[y * size + x] || 0;
      }
    }
    return mass / samples;
  }

  function echoCenter(grid, x, y) {
    let mass = 0;
    let sumX = 0;
    let sumY = 0;
    for (let row = y - radius; row <= y + radius; row++) {
      for (let column = x - radius; column <= x + radius; column++) {
        const rain = grid[row * size + column];
        mass += rain;
        sumX += rain * column;
        sumY += rain * row;
      }
    }
    return mass < 5 ? null : { x: sumX / mass, y: sumY / mass };
  }

  function overlap(newer, older, covered, x, y, dx, dy) {
    let shared = 0;
    let total = 0;
    let valid = 0;
    for (let row = y - radius; row <= y + radius; row++) {
      for (let column = x - radius; column <= x + radius; column++) {
        const after = row * size + column;
        const before = (row - dy) * size + column - dx;
        if (covered[after] < 0.8 || covered[before] < 0.8) continue;
        valid++;
        const a = newer[after];
        const b = older[before];
        shared += Math.min(a, b);
        total += Math.max(a, b);
      }
    }
    const patchSize = (radius * 2 + 1) ** 2;
    return total >= 5 && valid >= patchSize * 0.85 ? shared / total : 0;
  }

  function bestShift(newer, older, covered, x, y, limit) {
    // An overlap peak at the search edge could conceal a faster or ambiguous match.
    const bound = limit + 1;
    if (Math.min(x, y, size - 1 - x, size - 1 - y) <= radius + bound) return null;
    const still = overlap(newer, older, covered, x, y, 0, 0);
    if (still > 0.965) return null;
    let best = { dx: 0, dy: 0, score: still };
    const scores = [];
    for (let dy = -bound; dy <= bound; dy++) {
      for (let dx = -bound; dx <= bound; dx++) {
        if ((dx === 0 && dy === 0) || dx * dx + dy * dy > bound * bound) continue;
        const score = overlap(newer, older, covered, x, y, dx, dy);
        if (score < 0.495) continue;
        const match = { dx, dy, score };
        scores.push(match);
        if (score > best.score) best = match;
      }
    }
    const distance = Math.hypot(best.dx, best.dy);
    if (distance < 1 || distance > limit || best.score < 0.52 || best.score - still < 0.035) return null;

    // Reject competing matches separated from the strongest peak.
    if (scores.some(({ dx, dy, score }) => score > best.score - 0.025 &&
      (dx - best.dx) ** 2 + (dy - best.dy) ** 2 >= 16)) return null;
    return best;
  }

  function trackPatch(grids, covered, spans, kmPerCell, x, y, center) {
    const [oldest, previous, latest] = grids;
    const [previousMinutes, latestMinutes] = spans;
    const recentLimit = Math.min(17, Math.max(2, Math.ceil(120 * latestMinutes / (60 * kmPerCell))));
    const priorLimit = Math.min(17, Math.max(2, Math.ceil(120 * previousMinutes / (60 * kmPerCell))));
    const recent = bestShift(latest, previous, covered, x, y, recentLimit);
    if (!recent) return null;
    const prior = bestShift(previous, oldest, covered, x - recent.dx, y - recent.dy, priorLimit);
    if (!prior) return null;

    const a = Math.hypot(recent.dx, recent.dy);
    const b = Math.hypot(prior.dx, prior.dy);
    const alignment = (recent.dx * prior.dx + recent.dy * prior.dy) / (a * b);
    const speedRatio = (a / latestMinutes) / (b / previousMinutes);
    if (alignment < 0.8 || speedRatio < 0.52 || speedRatio > 1.9) return null;

    const vx = (recent.dx + prior.dx) / (previousMinutes + latestMinutes);
    const vy = (recent.dy + prior.dy) / (previousMinutes + latestMinutes);
    const patch = { x, y };
    let arrival = null;
    // Both individually observed velocities must also bring echoes near the city.
    for (let time = 2; time <= horizon; time += 2) {
      if (citySupport(latest, time, vx, vy, patch) < 0.23) continue;
      const recentSupport = citySupport(latest, time, recent.dx / latestMinutes, recent.dy / latestMinutes, patch);
      const priorSupport = citySupport(latest, time, prior.dx / previousMinutes, prior.dy / previousMinutes, patch);
      if (Math.min(recentSupport, priorSupport) < 0.13) continue;
      arrival = time;
      break;
    }

    return {
      x: (center.x - middle) * stride, y: (center.y - middle) * stride,
      vx, vy, arrival, confidence: Math.min(recent.score, prior.score)
    };
  }

  function estimate(grids, covered, spans, kmPerCell) {
    if (citySupport(covered, 0) < 0.9) return { state: "outside", tracks: [] };
    const rainAtCity = citySupport(grids[2], 0) >= 0.23;
    const candidates = [];
    let nearbyEchoes = false;
    for (let y = 32; y <= 92; y += 10) {
      for (let x = 32; x <= 92; x += 10) {
        const center = echoCenter(grids[2], x, y);
        if (!center) continue;
        nearbyEchoes = true;
        const track = trackPatch(grids, covered, spans, kmPerCell, x, y, center);
        if (track) candidates.push(track);
      }
    }
    candidates.sort((a, b) => {
      const timeDifference = (a.arrival ?? 100) - (b.arrival ?? 100);
      if (timeDifference) return timeDifference;
      return (b.confidence - a.confidence) || Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y);
    });

    const tracks = [];
    for (const candidate of candidates) {
      if (tracks.some((track) => Math.hypot(track.x - candidate.x, track.y - candidate.y) < 57)) continue;
      tracks.push(candidate);
      if (tracks.length === 3) break;
    }
    if (rainAtCity) return { state: "raining", tracks };
    if (tracks[0]?.arrival != null) return { state: "arrival", minutes: tracks[0].arrival, tracks };
    if (tracks.length) return { state: "no-route", tracks };
    return { state: nearbyEchoes ? "uncertain" : "clear", tracks };
  }

  async function readGrid(url, signal, isCoverage) {
    const response = await fetch(url, { signal });
    if (!response.ok || response.headers.get("x-rv-render-status") === "partial") {
      throw new Error("Incomplete radar scan");
    }
    if (signal.aborted) throw signal.reason;
    const image = await createImageBitmap(await response.blob());
    try {
      if (signal.aborted) throw signal.reason;
      if (image.width !== tileSize || image.height !== tileSize) throw new Error("Unexpected radar image size");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = tileSize;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      return sampleGrid(context.getImageData(0, 0, tileSize, tileSize).data, isCoverage);
    } finally {
      image.close();
    }
  }

  async function analyze(host, frames, place, signal) {
    const newest = frames.at(-1);
    const spaced = (frame) => {
      return frames.findLast((prior) => frame.time - prior.time >= 16 * 60 && frame.time - prior.time <= 24 * 60);
    };
    const previous = newest && spaced(newest);
    const oldest = previous && spaced(previous);
    if (!oldest || !window.createImageBitmap) return { state: "unavailable", tracks: [] };
    const coords = place.latitude.toFixed(4) + "/" + place.longitude.toFixed(4);
    const region = "/" + tileSize + "/" + zoom + "/" + coords;
    const retained = [oldest, previous, newest];
    const [covered, ...grids] = await Promise.all([
      readGrid(host + "/v2/coverage/0" + region + "/0/0_0.png", signal, true),
      ...retained.map((frame) => readGrid(host + frame.path + region + "/2/0_0.png", signal, false))
    ]);
    if (signal.aborted) throw signal.reason;
    const spans = [(previous.time - oldest.time) / 60, (newest.time - previous.time) / 60];
    const kmPerCell = 40_075 * Math.cos(place.latitude * Math.PI / 180) * stride / (tileSize * 2 ** zoom);
    return estimate(grids, covered, spans, kmPerCell);
  }

  if (typeof module === "object" && module.exports) module.exports = { estimate, sampleGrid };
  else window.AtmosRainMotion = { analyze, projectionZoom: zoom + 1 };
})();
