"use strict";
/*
  SANJID box reader
  -----------------
  Finds rows of boxed digit cells (like the 17-box birth registration number) in a photo
  and reads every cell separately. Runs fully in the browser, no network, no OCR engine.
  Public API:  window.BoxReader.readImage(imageBitmapOrCanvas) -> Promise<{rows:[...]}>
*/
(function(){
  const TARGET_W = 1600;

  function toCanvas(src){
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    const scale = TARGET_W / sw;
    const c = document.createElement("canvas");
    c.width = TARGET_W; c.height = Math.round(sh * scale);
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function grayOf(canvas){
    const w = canvas.width, h = canvas.height;
    const d = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const g = new Float32Array(w * h);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return { g, w, h };
  }
  // local-mean threshold using an integral image; dark pixel = 1
  function binarize(gray, win, ratio){
    const { g, w, h } = gray;
    const I = new Float64Array((w + 1) * (h + 1));
    for (let y = 1; y <= h; y++){
      let row = 0;
      for (let x = 1; x <= w; x++){
        row += g[(y - 1) * w + (x - 1)];
        I[y * (w + 1) + x] = I[(y - 1) * (w + 1) + x] + row;
      }
    }
    const b = new Uint8Array(w * h), r = win >> 1;
    for (let y = 0; y < h; y++){
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++){
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
        const area = (x1 - x0) * (y1 - y0);
        const sum = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
        b[y * w + x] = g[y * w + x] < (sum / area) * ratio ? 1 : 0;
      }
    }
    return b;
  }
  // Estimate the tilt (degrees) of the longest straight near-horizontal line (a Hough-style vote).
  // The very top and bottom of a screenshot (phone status / navigation bars) are ignored.
  function estimateSkew(bin, w, h){
    const yMin = Math.floor(h * 0.1), yMax = Math.floor(h * 0.82);
    const px = [], py = [];
    for (let y = yMin; y < yMax; y++) for (let x = 0; x < w; x += 2) if (bin[y * w + x]){ px.push(x); py.push(y); }
    let best = 0, bestScore = -1;
    const size = h + w * 0.2 + 20, off = w * 0.1 + 10;
    for (let a = -4; a <= 4.001; a += 0.1){
      const t = Math.tan(a * Math.PI / 180), hist = new Int32Array(Math.ceil(size));
      for (let i = 0; i < px.length; i++){ const r = Math.round(py[i] - px[i] * t + off); if (r >= 0 && r < hist.length) hist[r]++; }
      let m = 0; for (let i = 1; i < hist.length - 1; i++){ const v = hist[i - 1] + hist[i] + hist[i + 1]; if (v > m) m = v; }
      if (m > bestScore){ bestScore = m; best = a; }
    }
    return -best; // degrees to rotate the picture by to level it
  }
  function rotateCanvas(canvas, deg){
    if (Math.abs(deg) < 0.2) return canvas;
    const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.translate(c.width / 2, c.height / 2); x.rotate(deg * Math.PI / 180); x.translate(-c.width / 2, -c.height / 2);
    x.drawImage(canvas, 0, 0);
    return c;
  }
  // long horizontal dark runs -> line segments
  function findHLines(bin, w, h){
    const rows = [];
    const minRun = w * 0.28;
    for (let y = 0; y < h; y++){
      let best = 0, bestS = 0, run = 0, gap = 0, start = 0;
      for (let x = 0; x < w; x++){
        const on = bin[y * w + x] || (y > 0 && bin[(y - 1) * w + x]) || (y < h - 1 && bin[(y + 1) * w + x]);
        if (on){ if (!run) start = x; run += 1 + gap; gap = 0; }
        else if (run){ if (++gap > 10){ if (run > best){ best = run; bestS = start; } run = 0; gap = 0; } }
      }
      if (run > best){ best = run; bestS = start; }
      if (best >= minRun) rows.push({ y, x0: bestS, x1: bestS + best });
    }
    const lines = [];
    for (const r of rows){
      const l = lines[lines.length - 1];
      if (l && r.y - l.yEnd <= 3){ l.yEnd = r.y; l.x0 = Math.min(l.x0, r.x0); l.x1 = Math.max(l.x1, r.x1); }
      else lines.push({ yStart: r.y, yEnd: r.y, x0: r.x0, x1: r.x1 });
    }
    return lines;
  }
  function median(a){ const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; }

  function cellsOfBand(bin, w, line1, line2){
    const y0 = line1.yEnd + 3, y1 = line2.yStart - 3;
    if (y1 - y0 < 20) return null;
    const x0 = Math.max(line1.x0, line2.x0) - 6, x1 = Math.min(line1.x1, line2.x1) + 6;
    if (x1 - x0 < 200) return null;
    const bandH = y1 - y0;
    const cols = [];
    for (let x = Math.max(0, x0); x < Math.min(w, x1); x++){
      let n = 0; for (let y = y0; y <= y1; y++) n += bin[y * w + x];
      cols.push(n / bandH);
    }
    // vertical borders: columns that are dark over most of the band
    const vx = []; let run = [];
    cols.forEach((v, i) => {
      if (v >= 0.72) run.push(i);
      else if (run.length){ vx.push({ a: run[0] + Math.max(0, x0), b: run[run.length - 1] + Math.max(0, x0) }); run = []; }
    });
    if (run.length) vx.push({ a: run[0] + Math.max(0, x0), b: run[run.length - 1] + Math.max(0, x0) });
    if (vx.length < 6) return null;
    const centres = vx.map(v => (v.a + v.b) / 2);
    const gaps = []; for (let i = 1; i < centres.length; i++) gaps.push(centres[i] - centres[i - 1]);
    const med = median(gaps);
    if (med < 18) return null;
    const cells = [];
    for (let i = 1; i < centres.length; i++){
      const gap = centres[i] - centres[i - 1];
      const parts = Math.round(gap / med);
      if (parts < 1 || parts > 3 || Math.abs(gap / parts - med) > med * 0.3) continue; // not a regular cell
      for (let p = 0; p < parts; p++){
        const a = centres[i - 1] + gap * p / parts, b = centres[i - 1] + gap * (p + 1) / parts;
        cells.push({ x0: a, x1: b, y0: line1.yEnd, y1: line2.yStart });
      }
    }
    // keep the longest run of consecutive regular cells
    return cells.length >= 6 ? cells : null;
  }

  // extract a normalised 20x20 ink image (ink = 1) from a cell, or null if it looks empty / solid
  function cellFeature(gray, cell){
    const { g, w } = gray;
    const mx = (cell.x1 - cell.x0) * 0.16, my = (cell.y1 - cell.y0) * 0.14;
    const x0 = Math.round(cell.x0 + mx), x1 = Math.round(cell.x1 - mx), y0 = Math.round(cell.y0 + my), y1 = Math.round(cell.y1 - my);
    const cw = x1 - x0, ch = y1 - y0;
    if (cw < 6 || ch < 6) return null;
    // Otsu threshold on the crop
    const hist = new Float64Array(256);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) hist[Math.max(0, Math.min(255, g[y * w + x] | 0))]++;
    const total = cw * ch; let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, th = 128;
    for (let i = 0; i < 256; i++){
      wB += hist[i]; if (!wB) continue; const wF = total - wB; if (!wF) break;
      sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF;
      const v = wB * wF * (mB - mF) * (mB - mF); if (v > best){ best = v; th = i; }
    }
    const ink = new Uint8Array(cw * ch); let n = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++){ const v = g[(y0 + y) * w + x0 + x] < th ? 1 : 0; ink[y * cw + x] = v; n += v; }
    if (n / total > 0.6) return { solid: true };
    if (n / total < 0.015) return { empty: true };
    // drop components touching the crop edge (border remnants)
    const lab = new Int32Array(cw * ch), keep = new Uint8Array(cw * ch);
    let id = 0; const stack = [];
    for (let s = 0; s < ink.length; s++){
      if (!ink[s] || lab[s]) continue;
      id++; let touches = false; const members = []; stack.push(s); lab[s] = id;
      while (stack.length){
        const p = stack.pop(); members.push(p);
        const px = p % cw, py = (p / cw) | 0;
        if (px === 0 || py === 0 || px === cw - 1 || py === ch - 1) touches = true;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
          const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= cw || qy >= ch) continue;
          const q = qy * cw + qx; if (ink[q] && !lab[q]){ lab[q] = id; stack.push(q); }
        }
      }
      if (!touches) for (const p of members) keep[p] = 1;
    }
    let minX = cw, minY = ch, maxX = -1, maxY = -1;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (keep[y * cw + x]){ if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    if (maxX < 0 || (maxX - minX) < 3 || (maxY - minY) < 6) return { empty: true };
    const bw = maxX - minX + 1, bh = maxY - minY + 1, S = 20, side = Math.max(bw, bh);
    const out = new Float32Array(S * S);
    const scale = (S - 4) / side, offX = (S - bw * scale) / 2, offY = (S - bh * scale) / 2;
    // area-average resampling: every output pixel = mean ink of the source footprint
    for (let ty = 0; ty < S; ty++){
      const sy0 = (ty - offY) / scale, sy1 = (ty + 1 - offY) / scale;
      for (let tx = 0; tx < S; tx++){
        const sx0 = (tx - offX) / scale, sx1 = (tx + 1 - offX) / scale;
        let sum = 0, cnt = 0;
        for (let y = Math.max(0, Math.floor(sy0)); y < Math.min(bh, Math.ceil(sy1)); y++)
          for (let x = Math.max(0, Math.floor(sx0)); x < Math.min(bw, Math.ceil(sx1)); x++){
            sum += keep[(minY + y) * cw + minX + x]; cnt++;
          }
        out[ty * S + tx] = cnt ? sum / cnt : 0;
      }
    }
    return { f: out, S, bw, bh, aspect: Math.min(bw / bh, 2) / 2 };
  }

  async function readImage(src){
    let canvas = toCanvas(src);
    let gray = grayOf(canvas);
    let bin = binarize(gray, 41, 0.9);
    const skew = estimateSkew(bin, gray.w, gray.h);
    if (Math.abs(skew) >= 0.2){ canvas = rotateCanvas(canvas, skew); gray = grayOf(canvas); bin = binarize(gray, 41, 0.9); }
    const lines = findHLines(bin, gray.w, gray.h);
    const rows = [];
    for (let i = 0; i + 1 < lines.length; i++){
      const a = lines[i], b = lines[i + 1], d = b.yStart - a.yEnd;
      if (d < gray.w * 0.025 || d > gray.w * 0.14) continue;
      const cells = cellsOfBand(bin, gray.w, a, b);
      if (!cells) continue;
      rows.push({ y: a.yEnd, h: d, cells: cells.map(c => ({ box: c, feat: cellFeature(gray, c) })) });
    }
    return { rows, skew, lines, width: gray.w, height: gray.h, gray, canvas };
  }
  // ---- digit classifier (tiny MLP exported by digitmodel.js) ----
  // 20 classes: 0-9 = Bengali digits, 10-19 = Latin digits. A whole row of boxes is in ONE script,
  // so the script is chosen by voting over the row, then each cell picks its best digit inside that script.
  function probs(feat){
    const M = window.DIGIT_MODEL;
    if (!M || !feat || !feat.f) return null;
    const x = new Float32Array(401); x.set(feat.f); x[400] = feat.aspect;
    const H = M.b1.length, K = M.b2.length, h = new Float32Array(H);
    for (let j = 0; j < H; j++) h[j] = M.b1[j];
    for (let i = 0; i < 401; i++){ const xi = x[i]; if (!xi) continue; const row = M.W1[i]; for (let j = 0; j < H; j++) h[j] += xi * row[j]; }
    const z = new Float32Array(K);
    for (let k = 0; k < K; k++){ let s = M.b2[k]; for (let j = 0; j < H; j++) s += (h[j] > 0 ? h[j] : 0) * M.W2[j][k]; z[k] = s; }
    let mx = -1e9; for (let k = 0; k < K; k++) if (z[k] > mx) mx = z[k];
    let sum = 0; const p = new Float32Array(K); for (let k = 0; k < K; k++){ p[k] = Math.exp(z[k] - mx); sum += p[k]; }
    for (let k = 0; k < K; k++) p[k] /= sum;
    return p;
  }
  function pick(p, script){           // best digit inside one script, probability renormalised within it
    const o = script === "latin" ? 10 : 0; let tot = 0, a = 0, b = -1;
    for (let k = 0; k < 10; k++) tot += p[o + k];
    for (let k = 1; k < 10; k++) if (p[o + k] > p[o + a]) a = k;
    for (let k = 0; k < 10; k++) if (k !== a && (b < 0 || p[o + k] > p[o + b])) b = k;
    return { digit: a, p: tot > 0 ? p[o + a] / tot : 0, alt: b, altP: tot > 0 ? p[o + b] / tot : 0 };
  }
  function classify(feat){ const p = probs(feat); return p ? pick(p, "bengali") : null; }
  // read every boxed row: returns [{text, script, cells:[{d,p,alt,box}], sure}]
  async function readBoxes(src){
    const r = await readImage(src);
    const out = r.rows.map(row => {
      const P = row.cells.map(c => c.feat && c.feat.f ? probs(c.feat) : null);
      let bn = 0, lt = 0;
      for (const p of P) if (p){ for (let k = 0; k < 10; k++){ bn += p[k]; lt += p[10 + k]; } }
      const script = lt > bn ? "latin" : "bengali";
      const cells = row.cells.map((c, i) => {
        const res = P[i] ? pick(P[i], script) : null;
        return { box: c.box, d: res ? res.digit : null, p: res ? res.p : 0, alt: res ? res.alt : null, altP: res ? res.altP : 0 };
      });
      const text = cells.map(c => c.d === null ? "?" : String(c.d)).join("");
      return { text, script, cells, sure: cells.every(c => c.d !== null && c.p >= 0.8) };
    });
    return { rows: out, canvas: r.canvas, gray: r.gray, skew: r.skew, width: r.width, height: r.height };
  }

  // Flat-field clean-up for the OCR engine: divides out uneven lighting / watermark so text becomes dark-on-white.
  function flatten(canvas){
    const gray = grayOf(canvas), { g, w, h } = gray;
    const win = 61, r = win >> 1;
    const I = new Float64Array((w + 1) * (h + 1));
    for (let y = 1; y <= h; y++){ let row = 0; for (let x = 1; x <= w; x++){ row += g[(y - 1) * w + (x - 1)]; I[y * (w + 1) + x] = I[(y - 1) * (w + 1) + x] + row; } }
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const ox = out.getContext("2d"), img = ox.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++){
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++){
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
        const area = (x1 - x0) * (y1 - y0);
        const bg = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / area;
        let v = 255 * (g[y * w + x] / Math.max(40, bg));
        v = (v - 190) * 2.2 + 190;              // push background to white, keep ink dark
        v = v < 0 ? 0 : v > 255 ? 255 : v;
        const k = (y * w + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
      }
    }
    ox.putImageData(img, 0, 0);
    return out;
  }
  window.BoxReader = { readImage, readBoxes, cellFeature, classify, flatten };
})();
