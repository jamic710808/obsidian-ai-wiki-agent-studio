/* 《阿哲與小艾的書房擴建記：從單間小倉庫到會自檢的知識中樞》
   手繪墨線與紙紋（ink-paper）＋ 輕量 MG 資訊標籤 Canvas 2D 確定性繪製引擎（續集） */
(() => {
  const FONT = "'Microsoft JhengHei', 'Noto Sans TC', 'PingFang TC', sans-serif";
  const MONO = "Consolas, 'Courier New', monospace";

  const PAL = {
    paper: '#F6EFE2',
    paperWarm: '#EFE5D1',
    ink: '#25303D',
    inkSoft: '#4E5D6D',
    orange: '#D86B43',
    orangeSoft: '#F8DFD3',
    blue: '#38628C',
    blueSoft: '#DCE9F5',
    violet: '#6E56A3',
    violetSoft: '#ECE5F8',
    green: '#47806B',
    greenSoft: '#DAEBE3',
    gold: '#DFA245',
    goldSoft: '#FBF0D4',
    skin: '#F4D3B6',
    hair: '#3E2F28',
    sweater: '#87929C',
    shirt: '#FAF6ED',
    night: '#1B2737',
    red: '#C84B4B',
    redSoft: '#FADEDE',
    wood: '#C89E72',
    woodDark: '#9E744B',
  };

  // 純確定性雜湊與緩動函式
  const hash = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return v - Math.floor(v);
  };
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const norm = (v, a, b) => clamp((v - a) / Math.max(0.0001, b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const easeInOut = (x) => { const c = clamp(x); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
  const easeBack = (x) => {
    const c = clamp(x);
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
  };

  let paperLayer = null;
  let globalSeed = 20261219;

  function buildPaperTexture(w, h, seed) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');

    const bg = c.createRadialGradient(w * 0.48, h * 0.42, 140, w * 0.5, h * 0.5, w * 0.72);
    bg.addColorStop(0, '#FAF5EA');
    bg.addColorStop(0.68, PAL.paper);
    bg.addColorStop(1, '#E8DCC6');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 柔和筆記本橫線
    c.strokeStyle = 'rgba(56, 98, 140, 0.045)';
    c.lineWidth = 1;
    for (let y = 132; y < h - 110; y += 44) {
      c.beginPath(); c.moveTo(56, y); c.lineTo(w - 56, y); c.stroke();
    }

    // 固定紙纖維細點與短纖毛
    for (let i = 0; i < 4200; i++) {
      const px = hash(i + seed * 3) * w;
      const py = hash(i + seed * 7 + 91) * h;
      const r = 0.6 + hash(i + seed * 11) * 1.4;
      c.fillStyle = i % 3 === 0 ? 'rgba(130, 102, 70, 0.055)' : 'rgba(255, 250, 240, 0.22)';
      c.fillRect(px, py, r, r);
    }
    for (let i = 0; i < 320; i++) {
      const px = hash(i + seed * 13 + 500) * w;
      const py = hash(i + seed * 17 + 700) * h;
      const len = 8 + hash(i + 22) * 26;
      const ang = (hash(i + 44) - 0.5) * 0.8;
      c.strokeStyle = 'rgba(145, 118, 84, 0.045)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
      c.stroke();
    }

    c.strokeStyle = 'rgba(37, 48, 61, 0.12)';
    c.lineWidth = 2;
    c.strokeRect(34, 30, w - 68, h - 60);
    return cv;
  }

  // ==================== 有機手繪墨線工具組 ====================
  function inkLine(c, x1, y1, x2, y2, seed, boil, lw = 3.2, color = PAL.ink, amp = 1.5) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(2, Math.min(18, Math.ceil(dist / 28)));
    c.save();
    c.strokeStyle = color;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const edge = Math.sin(t * Math.PI);
      const jx = (hash(seed * 31 + i * 7 + boil * 13) - 0.5) * 2 * amp * edge;
      const jy = (hash(seed * 53 + i * 11 + boil * 17) - 0.5) * 2 * amp * edge;
      const x = lerp(x1, x2, t) + jx;
      const y = lerp(y1, y2, t) + jy;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.restore();
  }

  function roundedPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function inkBox(c, x, y, w, h, r, fill, seed, boil, lw = 3.2, stroke = PAL.ink, shadow = true) {
    c.save();
    if (shadow) {
      roundedPath(c, x + 6, y + 7, w, h, r);
      c.fillStyle = 'rgba(37, 48, 61, 0.11)';
      c.fill();
    }
    if (fill) {
      roundedPath(c, x + 2, y + 2, w, h, r);
      c.fillStyle = fill;
      c.fill();
    }
    const baseAlpha = c.globalAlpha;
    for (let pass = 0; pass < 2; pass++) {
      const dx = (hash(seed + pass * 19 + boil * 3) - 0.5) * 1.3;
      const dy = (hash(seed + pass * 29 + boil * 5) - 0.5) * 1.3;
      roundedPath(c, x + dx, y + dy, w, h, r);
      c.strokeStyle = stroke;
      c.lineWidth = pass === 0 ? lw : lw * 0.55;
      c.globalAlpha = baseAlpha * (pass === 0 ? 1 : 0.38);
      c.stroke();
    }
    c.restore();
  }

  function inkCircle(c, cx, cy, r, fill, seed, boil, lw = 3.2, stroke = PAL.ink) {
    c.save();
    if (fill) {
      c.beginPath();
      c.arc(cx + 1.5, cy + 1.5, r, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
    }
    c.beginPath();
    const segs = 24;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const dr = (hash(seed * 17 + (i % segs) * 9 + boil * 5) - 0.5) * 1.6;
      const px = cx + Math.cos(a) * (r + dr);
      const py = cy + Math.sin(a) * (r + dr);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
    c.restore();
  }

  function inkHatch(c, x, y, w, h, step = 12, color = 'rgba(37,48,61,0.12)') {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.strokeStyle = color; c.lineWidth = 1.5;
    for (let i = -h; i < w + h; i += step) {
      c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i - h * 0.65, y + h); c.stroke();
    }
    c.restore();
  }

  function drawTag(c, x, y, text, bg, fg, seed, boil, fontSize = 21, align = 'center') {
    c.save();
    c.font = `800 ${fontSize}px ${FONT}`;
    const tw = c.measureText(text).width;
    const padX = 20, h = fontSize + 18;
    const w = tw + padX * 2;
    const bx = align === 'center' ? x - w * 0.5 : (align === 'right' ? x - w : x);
    const by = y - h * 0.5;
    inkBox(c, bx, by, w, h, h * 0.48, bg, seed, boil, 2.4, fg, false);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, bx + w * 0.5, y + 1);
    c.restore();
  }

  function drawSpeechBubble(c, x, y, w, h, tailX, tailY, lines, bg, seed, boil, fontSize = 22, fg = PAL.ink) {
    c.save();
    inkBox(c, x, y, w, h, 20, bg, seed, boil, 2.8, PAL.ink, true);
    c.beginPath();
    const baseLeft = clamp(tailX, x + 26, x + w - 46);
    const baseY = tailY > y + h * 0.5 ? y + h - 2 : y + 2;
    c.moveTo(baseLeft, baseY); c.lineTo(tailX, tailY); c.lineTo(baseLeft + 22, baseY); c.closePath();
    c.fillStyle = bg; c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 2.6; c.stroke();

    c.fillStyle = fg;
    c.font = `700 ${fontSize}px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const lh = fontSize * 1.42;
    const startY = y + h * 0.5 - ((lines.length - 1) * lh) * 0.5;
    lines.forEach((ln, idx) => c.fillText(ln, x + w * 0.5, startY + idx * lh));
    c.restore();
  }

  function drawSteam(c, x, y, t) {
    c.save();
    c.strokeStyle = 'rgba(78, 93, 109, 0.52)';
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const phase = (t * 0.8 + i * 0.35) % 1;
      const sx = x + (i - 1) * 12;
      const sy = y - phase * 40;
      c.globalAlpha = Math.sin(phase * Math.PI) * 0.78;
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo(sx + Math.sin(t * 3 + i) * 8, sy - 13, sx - Math.cos(t * 2.5 + i) * 6, sy - 24);
      c.stroke();
    }
    c.restore();
  }

  function drawHeader(c, width, chapter, title, badgeText, badgeBg, badgeFg, boil, dark = false) {
    const titleColor = dark ? '#FFF9EE' : PAL.ink;
    const subBg = dark ? 'rgba(56, 98, 140, 0.55)' : PAL.orangeSoft;
    const subFg = dark ? '#FCD34D' : PAL.orange;
    drawTag(c, 74, 78, chapter, subBg, subFg, 11, boil, 19, 'left');
    c.save();
    c.font = `800 19px ${FONT}`;
    const chipW = c.measureText(chapter).width + 40;
    const titleX = Math.max(224, 74 + chipW + 26);
    c.font = `900 40px ${FONT}`;
    c.fillStyle = titleColor;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(title, titleX, 79);
    c.restore();
    if (badgeText) {
      drawTag(c, width - 74, 78, badgeText, badgeBg, badgeFg, 13, boil, 19, 'right');
    }
    inkLine(c, 74, 118, width - 74, 118, 14, boil, 2, dark ? 'rgba(255,249,238,0.22)' : 'rgba(37,48,61,0.16)');
  }

  function drawPadlock(c, x, y, sc, color, seed, boil) {
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);
    c.beginPath();
    c.arc(0, -10, 13, Math.PI, 0);
    c.strokeStyle = PAL.ink;
    c.lineWidth = 4.5;
    c.stroke();
    inkBox(c, -18, -10, 36, 30, 7, color, seed, boil, 2.8, PAL.ink, false);
    inkCircle(c, 0, 5, 4, PAL.ink, seed + 1, boil, 1.5);
    c.restore();
  }

  function drawStamp(c, x, y, text, color, rot, sc, boil, seed) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(sc, sc);
    c.font = `900 24px ${FONT}`;
    const w = c.measureText(text).width + 38;
    inkBox(c, -w * 0.5, -26, w, 52, 10, 'rgba(255,252,245,0.92)', seed, boil, 4, color, false);
    roundedPath(c, -w * 0.5 + 6, -20, w - 12, 40, 6);
    c.strokeStyle = color; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 0, 1);
    c.restore();
  }

  // ==================== 共享角色骨架 1：阿哲（a-zhe） ====================
  function drawAZhe(c, x, y, sc, pose, t, boil, withCoffee = true) {
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);

    const breathe = Math.sin(t * 2.4) * 2.5;
    const headDrop = pose === 'tired-desk' ? 32 : 0;
    const bodyTilt = pose === 'tired-desk' ? 0.14 : (pose === 'reach' ? 0.12 : (pose === 'cheers' ? -0.05 : 0));

    c.fillStyle = 'rgba(37, 48, 61, 0.12)';
    c.beginPath(); c.ellipse(0, 128, 72, 14, 0, 0, Math.PI * 2); c.fill();

    c.rotate(bodyTilt);

    // 暖灰開襟針織衫＋白襯衫領口
    inkBox(c, -62, -2 + breathe * 0.5, 124, 130, 38, PAL.sweater, 101, boil, 3.6, PAL.ink, false);
    inkHatch(c, -56, 56, 36, 66, 10, 'rgba(37,48,61,0.12)');
    c.fillStyle = PAL.shirt;
    c.beginPath(); c.moveTo(-22, -2); c.lineTo(0, 44); c.lineTo(22, -2); c.closePath(); c.fill();
    inkLine(c, -22, -2, 0, 44, 102, boil, 2.8);
    inkLine(c, 22, -2, 0, 44, 103, boil, 2.8);
    inkCircle(c, 0, 66, 4.5, PAL.paper, 104, boil, 2);
    inkCircle(c, 0, 94, 4.5, PAL.paper, 105, boil, 2);

    inkBox(c, -15, -24 + headDrop * 0.5, 30, 28, 10, PAL.skin, 106, boil, 3, PAL.ink, false);

    // 頭部
    c.save();
    c.translate(0, -76 + headDrop + breathe);
    inkCircle(c, 0, 0, 56, PAL.skin, 110, boil, 3.6, PAL.ink);
    c.fillStyle = 'rgba(216, 107, 67, 0.22)';
    c.beginPath(); c.ellipse(-28, 14, 10, 6, 0, 0, Math.PI * 2); c.ellipse(28, 14, 10, 6, 0, 0, Math.PI * 2); c.fill();

    // 髮型
    c.fillStyle = PAL.hair;
    c.beginPath();
    c.arc(0, -14, 56, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(40, -34, 16, -24);
    c.quadraticCurveTo(-4, -40, -24, -22);
    c.quadraticCurveTo(-44, -28, -55, -8);
    c.closePath(); c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 3.4; c.stroke();
    c.beginPath(); c.moveTo(-4, -66); c.quadraticCurveTo(10, -86, 22, -68); c.stroke();

    // 圓框眼鏡
    inkCircle(c, -21, -2, 16, 'rgba(255,255,255,0.28)', 112, boil, 2.8);
    inkCircle(c, 21, -2, 16, 'rgba(255,255,255,0.28)', 113, boil, 2.8);
    inkLine(c, -5, -2, 5, -2, 114, boil, 2.6);

    c.fillStyle = PAL.ink; c.strokeStyle = PAL.ink; c.lineWidth = 3; c.lineCap = 'round';
    if (pose === 'surprised') {
      c.beginPath(); c.arc(-21, -2, 5, 0, Math.PI * 2); c.arc(21, -2, 5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(0, 22, 8, 10, 0, 0, Math.PI * 2); c.stroke();
    } else if (pose === 'cheeky') {
      c.beginPath(); c.arc(-21, -2, 4.2, 0, Math.PI * 2); c.arc(21, -2, 4.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(2, 18, 10, 0.25, Math.PI - 0.1); c.stroke();
      c.fillStyle = '#7FB6D9';
      c.beginPath(); c.moveTo(46, -24); c.quadraticCurveTo(53, -10, 46, -6); c.quadraticCurveTo(39, -10, 46, -24); c.fill();
    } else {
      const blink = Math.sin(t * 2.1) > 0.96;
      if (blink) {
        c.beginPath(); c.moveTo(-27, -2); c.lineTo(-15, -2); c.moveTo(15, -2); c.lineTo(27, -2); c.stroke();
      } else {
        c.beginPath(); c.arc(-21, -2, 4.2, 0, Math.PI * 2); c.arc(21, -2, 4.2, 0, Math.PI * 2); c.fill();
      }
      c.beginPath(); c.arc(0, 18, pose === 'cheers' ? 14 : 11, 0.15, Math.PI - 0.15); c.stroke();
    }
    c.restore();

    // 手臂
    if (pose === 'cheers') {
      inkLine(c, 52, 26, 98, -48 + Math.sin(t * 6) * 4, 120, boil, 10, PAL.sweater);
      inkCircle(c, 102, -56 + Math.sin(t * 6) * 4, 13, PAL.skin, 121, boil, 3);
    } else if (pose === 'reach') {
      inkLine(c, 54, 24, 122, 6 + Math.sin(t * 4) * 5, 122, boil, 10, PAL.sweater);
      inkCircle(c, 128, 6 + Math.sin(t * 4) * 5, 13, PAL.skin, 123, boil, 3);
    } else if (pose === 'hold-right') {
      inkLine(c, 52, 30, 114, 12, 124, boil, 10, PAL.sweater);
      inkCircle(c, 120, 10, 13, PAL.skin, 125, boil, 3);
    }

    if (withCoffee && pose !== 'tired-desk') {
      const mx = -82, my = 50 + breathe;
      inkLine(c, -52, 34, mx + 14, my + 12, 126, boil, 9, PAL.sweater);
      inkBox(c, mx - 18, my - 10, 38, 42, 8, PAL.orange, 127, boil, 3, PAL.ink, false);
      c.beginPath(); c.arc(mx - 18, my + 10, 10, Math.PI * 0.5, Math.PI * 1.5); c.strokeStyle = PAL.ink; c.lineWidth = 3; c.stroke();
      drawSteam(c, mx, my - 18, t);
    }

    c.restore();
  }

  // ==================== 共享角色骨架 2：小艾（ai-agent） ====================
  function drawXiaoAi(c, x, y, sc, pose, t, boil, opts = {}) {
    const { hasGlasses = true, vest = false, dizzy = false, darkGlow = false } = opts;
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);

    const hop = Math.abs(Math.sin(t * 3.1)) * (pose === 'cheers' || pose === 'wave-stop' ? 12 : 5);
    const tilt = dizzy ? Math.sin(t * 6) * 0.09 : Math.sin(t * 2.5) * 0.04;

    c.fillStyle = darkGlow ? 'rgba(0,0,0,0.28)' : 'rgba(37, 48, 61, 0.13)';
    c.beginPath(); c.ellipse(0, 98, 48 - hop * 0.4, 11, 0, 0, Math.PI * 2); c.fill();

    c.translate(0, -hop);
    c.rotate(tilt);

    inkLine(c, -18, 72, -22, 92, 201, boil, 4, darkGlow ? '#CBD5E1' : PAL.ink);
    inkLine(c, 18, 72, 22, 92, 202, boil, 4, darkGlow ? '#CBD5E1' : PAL.ink);

    // 暖金小天線燈泡
    inkLine(c, 0, -68, 0, -92, 203, boil, 3.2, darkGlow ? '#F8FAFC' : PAL.ink);
    c.fillStyle = 'rgba(223, 162, 69, 0.34)';
    c.beginPath(); c.arc(0, -104, 22 + Math.sin(t * 5) * 2.5, 0, Math.PI * 2); c.fill();
    inkCircle(c, 0, -104, 12, PAL.gold, 204, boil, 2.8, PAL.ink);

    // 圓角書頁身體
    inkBox(c, -52, -68, 104, 140, 22, '#FFFDF7', 205, boil, 3.6, PAL.ink, true);
    c.fillStyle = PAL.paperWarm;
    c.beginPath(); c.moveTo(26, -68); c.lineTo(52, -42); c.lineTo(26, -42); c.closePath(); c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 2.6; c.stroke();

    // 巡館員綠色小背心（S08 專屬可愛裝扮）
    if (vest) {
      inkBox(c, -51, 14, 102, 54, 12, PAL.greenSoft, 230, boil, 2.6, PAL.green, false);
      inkLine(c, 0, 14, 0, 68, 231, boil, 2.4, PAL.green);
      drawTag(c, 0, 44, 'LINT', PAL.green, '#FFFFFF', 232, boil, 14);
    } else {
      inkLine(c, -36, 42, 34, 42, 206, boil, 1.8, 'rgba(56,98,140,0.28)');
      inkLine(c, -36, 54, 24, 54, 207, boil, 1.8, 'rgba(56,98,140,0.28)');
      // 陶橘小蝴蝶結
      c.fillStyle = PAL.orange;
      c.beginPath();
      c.moveTo(0, 26); c.lineTo(-18, 17); c.lineTo(-18, 35); c.closePath();
      c.moveTo(0, 26); c.lineTo(18, 17); c.lineTo(18, 35); c.closePath();
      c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 2.2; c.stroke();
      inkCircle(c, 0, 26, 4.5, PAL.gold, 208, boil, 2);
    }

    // 臉部表情
    c.fillStyle = PAL.ink; c.strokeStyle = PAL.ink; c.lineWidth = 3; c.lineCap = 'round';
    if (dizzy) {
      // 可愛螺旋暈眩眼
      for (const ex of [-19, 19]) {
        c.beginPath();
        for (let a = 0; a < Math.PI * 3.5; a += 0.35) {
          const r = 1.4 + a * 0.9;
          const px = ex + Math.cos(a + t * 5) * r, py = -18 + Math.sin(a + t * 5) * r;
          if (a === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();
      }
      c.beginPath(); c.arc(0, 2, 7, 0, Math.PI * 2); c.stroke();
      // 頭頂旋轉小星星
      for (let i = 0; i < 3; i++) {
        const ang = t * 4 + (i * Math.PI * 2) / 3;
        inkCircle(c, Math.cos(ang) * 44, -104 + Math.sin(ang) * 14, 5, PAL.gold, 240 + i, boil, 1.5);
      }
    } else {
      const blink = Math.sin(t * 2.7 + 1.2) > 0.96;
      if (blink) {
        c.beginPath(); c.moveTo(-26, -18); c.lineTo(-12, -18); c.moveTo(12, -18); c.lineTo(26, -18); c.stroke();
      } else {
        c.beginPath(); c.arc(-19, -18, 5.5, 0, Math.PI * 2); c.arc(19, -18, 5.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(-17, -20, 2, 0, Math.PI * 2); c.arc(21, -20, 2, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = 'rgba(216, 107, 67, 0.24)';
      c.beginPath(); c.ellipse(-30, -6, 7, 4.5, 0, 0, Math.PI * 2); c.ellipse(30, -6, 7, 4.5, 0, 0, Math.PI * 2); c.fill();
      if (hasGlasses) {
        inkCircle(c, -19, -18, 13, 'rgba(220,233,245,0.28)', 212, boil, 2.6, PAL.blue);
        inkCircle(c, 19, -18, 13, 'rgba(220,233,245,0.28)', 213, boil, 2.6, PAL.blue);
        inkLine(c, -6, -18, 6, -18, 214, boil, 2.4, PAL.blue);
      }
      c.strokeStyle = PAL.ink; c.lineWidth = 2.8;
      if (pose === 'wink') {
        c.beginPath(); c.arc(0, -2, 11, 0.12, Math.PI - 0.12); c.stroke();
      } else {
        c.beginPath(); c.arc(0, -2, 11, 0.12, Math.PI - 0.12); c.stroke();
      }
    }

    // 雙手
    if (pose === 'cheers') {
      inkLine(c, -52, 8, -94, -46 + Math.sin(t * 6) * 4, 220, boil, 4.2, darkGlow ? '#F8FAFC' : PAL.ink);
      inkCircle(c, -98, -52 + Math.sin(t * 6) * 4, 8, '#FFFDF7', 221, boil, 2.6);
      inkLine(c, 52, 8, 84, 24, 222, boil, 4.2, darkGlow ? '#F8FAFC' : PAL.ink);
    } else if (pose === 'wave-stop') {
      inkLine(c, -52, 8, -96, -18 + Math.sin(t * 9) * 14, 223, boil, 4.6, PAL.orange);
      inkCircle(c, -100, -22 + Math.sin(t * 9) * 14, 10, '#FFFDF7', 224, boil, 2.6, PAL.orange);
      inkLine(c, 52, 10, 82, -10, 225, boil, 4.2);
    } else if (pose === 'point-right') {
      const armCol = darkGlow ? '#CBD5E1' : PAL.ink;
      inkLine(c, -52, 10, -76, 30, 226, boil, 4.2, armCol);
      inkLine(c, 52, 8, 98, -6, 227, boil, 4.4, armCol);
      inkCircle(c, 104, -6, 8, '#FFFDF7', 228, boil, 2.6, armCol);
    } else {
      const wave = Math.sin(t * 4) * 10;
      inkLine(c, -52, 10, -82, -6 + wave, 225, boil, 4.2, darkGlow ? '#F8FAFC' : PAL.ink);
      inkLine(c, 52, 10, 82, -6 - wave, 226, boil, 4.2, darkGlow ? '#F8FAFC' : PAL.ink);
    }

    c.restore();
  }

  // ==================== 新客串角色 3：訪客小藍（ext-agent / 外部 AI Coding Agent） ====================
  function drawExtAgent(c, x, y, sc, pose, t, boil) {
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);

    const bob = Math.sin(t * 3.0 + 0.8) * 5;
    c.fillStyle = 'rgba(37, 48, 61, 0.13)';
    c.beginPath(); c.ellipse(0, 96, 48, 11, 0, 0, Math.PI * 2); c.fill();
    c.translate(0, bob);

    // 小腳
    inkLine(c, -18, 66, -22, 88, 301, boil, 4);
    inkLine(c, 18, 66, 22, 88, 302, boil, 4);

    // 工具背袋（代表 coding tools）
    inkBox(c, 34, -18, 34, 62, 10, PAL.gold, 303, boil, 2.8, PAL.ink, false);
    inkLine(c, 50, -34, 50, -18, 304, boil, 3, PAL.inkSoft);

    // 圓潤藍紫色終端機小身體
    inkBox(c, -54, -56, 108, 124, 30, PAL.blueSoft, 305, boil, 3.6, PAL.blue, true);
    // 螢幕臉窗
    inkBox(c, -40, -38, 80, 56, 16, '#1F2D3D', 306, boil, 2.4, PAL.ink, false);
    // 可愛眼睛與提示符
    c.fillStyle = '#7DD3FC';
    c.beginPath(); c.arc(-16, -12, 5.5, 0, Math.PI * 2); c.arc(16, -12, 5.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#7DD3FC'; c.lineWidth = 2.8;
    c.beginPath(); c.arc(0, 0, 8, 0.15, Math.PI - 0.15); c.stroke();
    // 胸前標籤
    c.fillStyle = PAL.blue; c.font = `900 18px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('MCP', 0, 42);

    // 手部動作
    if (pose === 'pen') {
      inkLine(c, -54, 8, -98, -14, 310, boil, 4.2, PAL.blue);
      // 紅筆（想偷改筆記被微笑擋住！）
      inkLine(c, -104, -22, -138, 8, 311, boil, 7, PAL.red);
      inkCircle(c, -140, 10, 4, PAL.ink, 312, boil, 1.5);
    } else if (pose === 'thumb') {
      inkLine(c, -54, 8, -92, -20, 313, boil, 4.2, PAL.blue);
      inkCircle(c, -96, -24, 11, PAL.goldSoft, 314, boil, 2.6, PAL.gold);
      c.fillStyle = PAL.gold; c.font = `900 18px ${FONT}`; c.fillText('👍', -96, -23);
    } else {
      inkLine(c, -54, 8, -86, -8 + Math.sin(t * 5) * 6, 315, boil, 4.2, PAL.blue);
    }
    c.restore();
  }

  // ==================== 9 大場景繪製 ====================

  // S01：單間書房被塞爆了
  function drawS01(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '開場 · 續集', '單間書房被塞爆了', '舊任務差點誤重跑', PAL.redSoft, PAL.red, boil);

    // 地板與暖窗
    inkLine(c, 80, 770, 1840, 770, 401, boil, 3.2, 'rgba(37,48,61,0.35)');
    inkBox(c, 160, 180, 320, 260, 16, '#FFF8E8', 402, boil, 3, PAL.woodDark, false);
    inkLine(c, 320, 180, 320, 440, 403, boil, 2.4, PAL.woodDark);
    inkLine(c, 160, 310, 480, 310, 404, boil, 2.4, PAL.woodDark);

    // 三大箱依次落下（零售 / 大模型 185 頁 / 面棧 97 源）
    const boxes = [
      { label: '零售 SOP 66 份', bg: PAL.orangeSoft, fg: PAL.orange, x: 540, targetY: 575, w: 320, h: 190, t0: 0.02 },
      { label: '大模型題庫 185 頁', bg: PAL.blueSoft, fg: PAL.blue, x: 880, targetY: 575, w: 330, h: 190, t0: 0.14 },
      { label: '面棧技術筆記 97 份', bg: PAL.violetSoft, fg: PAL.violet, x: 690, targetY: 385, w: 350, h: 190, t0: 0.28 },
    ];
    boxes.forEach((b, i) => {
      const k = easeBack(norm(progress, b.t0, b.t0 + 0.18));
      const y = lerp(-240, b.targetY, k);
      inkBox(c, b.x, y, b.w, b.h, 16, b.bg, 410 + i, boil, 3.4, b.fg, true);
      inkLine(c, b.x + 26, y + 48, b.x + b.w - 26, y + 48, 420 + i, boil, 2, b.fg);
      c.fillStyle = PAL.ink; c.font = `900 26px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(b.label, b.x + b.w * 0.5, y + b.h * 0.58);
    });

    // 打架的分類標籤漂浮
    const tagK = easeOut(norm(progress, 0.35, 0.55));
    if (tagK > 0.02) {
      c.save(); c.globalAlpha = tagK;
      drawTag(c, 640, 290 + Math.sin(time * 3) * 8, '退換貨？', PAL.orangeSoft, PAL.orange, 430, boil, 24);
      drawTag(c, 870, 250 + Math.cos(time * 3.4) * 8, '還是 RAG？', PAL.violetSoft, PAL.violet, 431, boil, 24);
      drawTag(c, 1100, 310 + Math.sin(time * 2.8) * 8, '全塞同房間！', PAL.redSoft, PAL.red, 432, boil, 24);
      c.restore();
    }

    // 泛黃的舊失敗紀錄便條（阿哲差點按到重試！）
    const slipX = 1530, slipY = 585;
    inkBox(c, slipX, slipY, 250, 145, 12, '#FFF3C4', 440, boil, 3, PAL.gold, true);
    c.fillStyle = PAL.red; c.font = `900 21px ${FONT}`; c.textAlign = 'center';
    c.fillText('舊失敗任務紀錄', slipX + 125, slipY + 46);
    drawTag(c, slipX + 125, slipY + 98, '重試？', PAL.red, '#FFFFFF', 441, boil, 20);

    // 角色：小艾暈眩揮手阻止，阿哲伸手差點誤按
    drawXiaoAi(c, 390, 668, 1.05, progress > 0.55 ? 'wave-stop' : 'idle', time, boil, { dizzy: progress > 0.25 && progress < 0.72 });
    drawAZhe(c, 1385, 635, 1.05, progress > 0.45 ? 'reach' : 'curious', time, boil, true);

    if (progress > 0.62) {
      drawSpeechBubble(c, 220, 420, 340, 108, 390, 560, ['別按！那份資料', '昨天早就跑成功啦！'], '#FFFDF7', 445, boil, 22);
    }
  }

  // S02：階段 1 蓋起三層獨立樓層
  function drawS02(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '階段 1', '蓋起三層獨立樓層（多工作區底座）', '全表 project_id 隔離', PAL.blueSoft, PAL.blue, boil);

    const hx = 280, hw = 1040;
    // 屋頂
    const roofK = easeOut(norm(progress, 0.0, 0.18));
    c.save(); c.translate(0, lerp(-60, 0, roofK));
    c.fillStyle = PAL.orange;
    c.beginPath(); c.moveTo(hx - 40, 228); c.lineTo(hx + hw * 0.5, 148); c.lineTo(hx + hw + 40, 228); c.closePath(); c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 4; c.stroke();
    c.restore();

    const floors = [
      { y: 228, h: 196, title: '3F · 面棧 MianStack 技術庫', meta: '97 份繁中原件 · 1,248 證據 · 127 條知識 · 340 關係', tpl: 'template: general', bg: PAL.violetSoft, fg: PAL.violet, lock: false },
      { y: 424, h: 196, title: '2F · 大模型與 Agent 技術題庫', meta: '1 份 185 頁 PDF · 185 證據 · 18 條知識 · 12 關係', tpl: 'template: general', bg: PAL.blueSoft, fg: PAL.blue, lock: false },
      { y: 620, h: 196, title: '1F · 內置零售營運基準', meta: '66 份原件 · 150 條知識 · 450 條關係（v1.0 / v1.1）', tpl: 'template: retail', bg: PAL.orangeSoft, fg: PAL.orange, lock: true },
    ];

    floors.forEach((f, idx) => {
      const k = easeOut(norm(progress, 0.12 + idx * 0.14, 0.36 + idx * 0.14));
      c.save();
      c.globalAlpha = k;
      c.translate(lerp(-40, 0, k), 0);
      inkBox(c, hx, f.y, hw, f.h - 10, 14, f.bg, 500 + idx, boil, 3.6, f.fg, true);
      c.fillStyle = PAL.ink; c.font = `900 30px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(f.title, hx + 34, f.y + 58);
      c.fillStyle = PAL.inkSoft; c.font = `700 22px ${FONT}`;
      c.fillText(f.meta, hx + 34, f.y + 108);
      drawTag(c, hx + 34, f.y + 152, f.tpl, '#FFFDF7', f.fg, 510 + idx, boil, 18, 'left');
      if (f.lock) {
        drawPadlock(c, hx + hw - 170, f.y + 72, 1.15, PAL.gold, 520, boil);
        drawTag(c, hx + hw - 170, f.y + 132, '內置保護封條', PAL.goldSoft, '#9A6316', 521, boil, 18);
      }
      c.restore();
    });

    // 右側：小艾＋被蓋章的舊失敗便條
    const slipX = 1400, slipY = 270;
    inkBox(c, slipX, slipY, 390, 210, 16, '#FFF3C4', 530, boil, 3, PAL.gold, true);
    c.fillStyle = PAL.ink; c.font = `800 24px ${FONT}`; c.textAlign = 'center';
    c.fillText('舊失敗任務紀錄', slipX + 195, slipY + 60);
    c.fillStyle = PAL.inkSoft; c.font = `700 19px ${FONT}`;
    c.fillText('（後來已有成功編譯版本）', slipX + 195, slipY + 98);
    const stK = easeBack(norm(progress, 0.56, 0.72));
    if (stK > 0.05) {
      drawStamp(c, slipX + 195, slipY + 152, '已被取代 · 免重跑', PAL.green, -0.07, stK, boil, 531);
    }

    drawXiaoAi(c, 1595, 708, 1.05, 'salute', time, boil, { hasGlasses: true });
    drawAZhe(c, 140, 682, 0.96, 'approve', time, boil, true);
  }

  // S03：階段 3 多格式安檢門與 URL SSRF 防護
  function drawS03(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '階段 3 · 攝入', '多格式安檢門與防釣魚守衛', '零新增重型套件', PAL.greenSoft, PAL.green, boil);

    inkLine(c, 80, 776, 1840, 776, 601, boil, 3, 'rgba(37,48,61,0.32)');

    // 中央拱型安檢門
    const gx = 840, gy = 230, gw = 260, gh = 546;
    inkBox(c, gx, gy, gw, gh, 48, PAL.blueSoft, 602, boil, 4, PAL.blue, true);
    inkBox(c, gx + 36, gy + 110, gw - 72, gh - 110, 32, '#FFFDF7', 603, boil, 3, PAL.ink, false);
    drawTag(c, gx + gw * 0.5, gy + 56, '資料安檢門', PAL.blue, '#FFFFFF', 604, boil, 22);

    // 右側 SHA-256 去重印章區（先畫背景，避免蓋住飛入的 Markdown 卡片）
    const rightK = easeOut(norm(progress, 0.28, 0.44));
    if (rightK > 0.05) {
      c.save(); c.globalAlpha = rightK;
      inkBox(c, 1255, 290, 310, 440, 20, '#FFFDF7', 620, boil, 3, PAL.green, false);
      drawTag(c, 1410, 336, 'SHA-256 唯讀封存', PAL.green, '#FFFFFF', 621, boil, 19);
      c.restore();
    }

    // 前半段：合法檔案穿越成乾淨 Markdown 卡片
    const docs = [
      { label: 'spec.docx', outLabel: '✓ spec.md', color: PAL.blue, y: 390, t0: 0.06 },
      { label: 'metrics.csv', outLabel: '✓ metrics.md', color: PAL.green, y: 495, t0: 0.16 },
      { label: 'https://公開網頁', outLabel: '✓ web.md', color: PAL.violet, y: 600, t0: 0.26 },
    ];
    docs.forEach((d, idx) => {
      const k = easeInOut(norm(progress, d.t0, d.t0 + 0.36));
      const x = lerp(330, 1290, k);
      const isOut = x > gx + gw * 0.5;
      inkBox(c, x, d.y, 240, 72, 12, isOut ? PAL.greenSoft : '#FFFDF7', 610 + idx, boil, 2.8, isOut ? PAL.green : d.color, true);
      c.fillStyle = PAL.ink; c.font = `800 22px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(isOut ? d.outLabel : d.label, x + 120, d.y + 36);
    });

    // 後半段：阿哲調皮塞 127.0.0.1 觸發紅繩 SSRF 攔截
    const guardK = easeOut(norm(progress, 0.54, 0.72));
    if (guardK > 0.01) {
      // 紅繩橫跨門框
      const ropeY = 515;
      inkLine(c, gx + 12, ropeY, gx + gw - 12, ropeY, 630, boil, 7, PAL.red, 1.2);
      const badX = lerp(420, gx - 245, easeOut(norm(progress, 0.52, 0.68)));
      inkBox(c, badX, 468, 250, 86, 12, PAL.redSoft, 631, boil, 3.2, PAL.red, true);
      c.fillStyle = PAL.red; c.font = `900 22px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('http://127.0.0.1', badX + 125, 502);
      c.font = `800 17px ${FONT}`;
      c.fillText('內網位址測試', badX + 125, 532);
      drawSpeechBubble(c, 745, 130, 450, 88, 970, 240, ['內網禁區，SSRF 守護中！'], PAL.redSoft, 632, boil, 22, PAL.red);
    }

    drawAZhe(c, 225, 646, 1.04, progress > 0.52 ? 'cheeky' : 'hold-right', time, boil, true);
    drawXiaoAi(c, 1690, 680, 1.02, progress > 0.56 ? 'wave-stop' : 'idle', time, boil, { hasGlasses: true });
  }

  // S04：階段 3 Graph-FTS5 多跳尋線（暖藍夜燈星圖對比鏡）
  function drawS04(c, ctxInfo, boil) {
    const { width, height, time, progress } = ctxInfo;
    // 暖藍夜燈背景
    const bg = c.createRadialGradient(width * 0.5, height * 0.45, 120, width * 0.5, height * 0.5, width * 0.7);
    bg.addColorStop(0, '#25364C');
    bg.addColorStop(1, PAL.night);
    c.fillStyle = bg; c.fillRect(0, 0, width, height);

    drawHeader(c, width, '階段 3 · 檢索', 'Graph-FTS5 多跳尋線，挖出藏在背後的書', '免向量資料庫', 'rgba(71,128,107,0.35)', '#9BE4C8', boil, true);

    const nodes = [
      { id: 'k1', x: 520, y: 340, label: '直接命中書 A', sub: 'fts 種子保底', col: '#60A5FA', bg: 'rgba(37,99,235,0.28)' },
      { id: 'k4', x: 520, y: 610, label: '直接命中書 B', sub: 'fts 種子保底', col: '#60A5FA', bg: 'rgba(37,99,235,0.28)' },
      { id: 'k2', x: 1000, y: 470, label: '關鍵橋接規則頁', sub: '1-hop 加權 +0.8', col: '#5EEAD4', bg: 'rgba(13,148,136,0.30)' },
      { id: 'k3', x: 1480, y: 470, label: '底層延伸規範頁', sub: '2-hop 衰減 ×0.45', col: '#C4B5FD', bg: 'rgba(124,58,237,0.30)' },
      { id: 'iso', x: 1460, y: 730, label: '無關孤立小書', sub: 'zZZ 繼續打盹', col: '#64748B', bg: 'rgba(100,116,139,0.22)' },
    ];

    const h1 = easeOut(norm(progress, 0.25, 0.52));
    const h2 = easeOut(norm(progress, 0.50, 0.78));

    // 連線發光推進
    if (h1 > 0.02) {
      inkLine(c, 645, 340, lerp(645, 865, h1), lerp(340, 460, h1), 701, boil, 5, '#5EEAD4', 1.4);
      inkLine(c, 645, 610, lerp(645, 865, h1), lerp(610, 480, h1), 702, boil, 5, '#5EEAD4', 1.4);
    }
    if (h2 > 0.02) {
      inkLine(c, 1135, 470, lerp(1135, 1345, h2), 470, 703, boil, 5, '#C4B5FD', 1.4);
    }

    nodes.forEach((n, idx) => {
      const lit = idx < 2 || (idx === 2 && h1 > 0.2) || (idx === 3 && h2 > 0.2);
      c.save();
      c.globalAlpha = idx === 4 ? 0.55 : (lit ? 1 : 0.35);
      inkBox(c, n.x - 135, n.y - 64, 270, 128, 18, n.bg, 710 + idx, boil, lit ? 3.8 : 2.2, n.col, false);
      c.fillStyle = '#FFF9EE'; c.font = `900 24px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(n.label, n.x, n.y - 14);
      c.fillStyle = n.col; c.font = `700 18px ${FONT}`;
      c.fillText(n.sub, n.x, n.y + 24);
      c.restore();
    });

    // 左側小艾牽線、阿哲觀察
    drawXiaoAi(c, 220, 650, 1.0, 'point-right', time, boil, { hasGlasses: true, darkGlow: true });
    drawAZhe(c, 220, 390, 0.72, 'curious', time, boil, false);
    drawTag(c, 980, 220, '保底前 6 條直接命中 · 精準度不退化', 'rgba(37,99,235,0.28)', '#BFDBFE', 730, boil, 22);
  }

  // S05：階段 2 外部訪客 MCP 唯讀服務窗
  function drawS05(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '階段 2 · MCP', '外部訪客的唯讀服務窗', '7 項唯讀工具 · Stdio / HTTP', PAL.violetSoft, PAL.violet, boil);

    // 書房木質牆面與中央玻璃服務窗
    inkBox(c, 740, 200, 440, 560, 26, PAL.wood, 801, boil, 4, PAL.ink, true);
    inkBox(c, 780, 240, 360, 380, 18, '#E4F1FA', 802, boil, 3.2, PAL.blue, false);
    // 玻璃反光斜線
    inkLine(c, 815, 285, 920, 420, 803, boil, 4, 'rgba(255,255,255,0.65)', 0.5);
    inkLine(c, 855, 270, 960, 405, 804, boil, 2.5, 'rgba(255,255,255,0.55)', 0.5);
    drawTag(c, 960, 196, 'MCP 唯讀玻璃窗', PAL.violet, '#FFFFFF', 805, boil, 22);

    // 小艾在窗內遞出木盤資料卡
    drawXiaoAi(c, 535, 650, 1.12, progress > 0.5 ? 'wave-stop' : 'point-right', time, boil, { hasGlasses: true });
    const trayX = lerp(630, 860, easeOut(norm(progress, 0.14, 0.45)));
    inkBox(c, trayX, 535, 240, 74, 12, '#FFFDF7', 810, boil, 2.8, PAL.green, true);
    c.fillStyle = PAL.ink; c.font = `800 19px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('摘要 + 原文證據 + 跳數', trayX + 120, 572);

    // 訪客小藍在窗外禮貌查詢（後半段亮出紅筆被擋）
    drawExtAgent(c, 1390, 648, 1.18, progress > 0.48 ? 'pen' : 'idle', time, boil);
    drawTag(c, 1390, 462, 'Claude / Cursor / AGY', PAL.blueSoft, PAL.blue, 812, boil, 20);

    // 底部 7 項工具小徽章條
    const tools = ['list_workspaces', 'search_knowledge', 'get_knowledge', 'get_evidence', 'get_graph_neighbors', 'list_sources', 'read_source'];
    tools.forEach((tname, i) => {
      const k = easeOut(norm(progress, 0.18 + i * 0.05, 0.42 + i * 0.05));
      c.save(); c.globalAlpha = k;
      drawTag(c, 210 + i * 248, 835, tname, '#FFFDF7', PAL.blue, 820 + i, boil, 16);
      c.restore();
    });

    if (progress > 0.52) {
      drawSpeechBubble(c, 240, 315, 420, 110, 460, 460, ['歡迎隨時查資料，', '但唯讀不給紅筆喔！'], '#FFFDF7', 830, boil, 23);
    }
  }

  // S06：階段 2 一鍵打包零斷鏈 Obsidian Vault 行李箱
  function drawS06(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '階段 2 · 匯出', '一鍵打包零斷鏈隨身書箱', '227 檔 · 1,827 連結 · 0 斷鏈', PAL.greenSoft, PAL.green, boil);

    // 復古皮革行李箱（obsidian-vault.zip）
    const sx = 240, sy = 365, sw = 520, sh = 350;
    inkBox(c, sx + 175, sy - 58, 170, 68, 22, null, 901, boil, 10, PAL.woodDark, false);
    inkBox(c, sx, sy, sw, sh, 28, '#D7B084', 902, boil, 4.2, PAL.ink, true);
    inkBox(c, sx + 22, sy + 22, sw - 44, sh - 44, 18, '#E6C7A2', 903, boil, 2, PAL.woodDark, false);
    drawTag(c, sx + sw * 0.5, sy + 145, 'obsidian-vault.zip', '#FFFDF7', PAL.violet, 904, boil, 26);

    const zipDone = progress > 0.58;
    if (zipDone) {
      drawStamp(c, sx + sw * 0.5, sy + 252, '1,827 條連結 · 0 斷鏈', PAL.green, -0.05, easeBack(norm(progress, 0.58, 0.74)), boil, 905);
    }

    // 5 份標準檔案飛入行李箱
    const items = [
      { f: 'Agent.md', desc: '工作區家規與閱讀規範', col: PAL.orange, y: 245 },
      { f: 'index.md', desc: '全庫領域目錄總索引', col: PAL.blue, y: 355 },
      { f: 'log.md', desc: '不可變快照編譯歷程', col: PAL.gold, y: 465 },
      { f: 'wiki/*.md', desc: '127 篇知識 ＋ YAML', col: PAL.violet, y: 575 },
      { f: 'raw/*', desc: '97 份唯讀原始檔案', col: PAL.green, y: 685 },
    ];
    items.forEach((it, i) => {
      const k = easeOut(norm(progress, 0.08 + i * 0.1, 0.3 + i * 0.1));
      if (k <= 0.02) return;
      const x = lerp(1090, 935, k);
      c.save(); c.globalAlpha = k;
      inkBox(c, x, it.y, 450, 82, 14, '#FFFDF7', 910 + i, boil, 3, it.col, true);
      c.fillStyle = it.col; c.font = `900 24px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(it.f, x + 28, it.y + 41);
      c.fillStyle = PAL.inkSoft; c.font = `700 20px ${FONT}`;
      c.fillText(it.desc, x + 200, it.y + 41);
      c.restore();
    });

    drawXiaoAi(c, 840, 700, 0.85, 'cheers', time, boil, { hasGlasses: true });
    drawAZhe(c, 1695, 646, 1.05, 'approve', time, boil, true);
  }

  // S07：階段 3 問答沉澱閉環（有引用才准裝訂成書）
  function drawS07(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '階段 3 · 沉澱', '把好答案裝訂成正式書頁', 'Query-to-Wiki 閉環', PAL.orangeSoft, PAL.orange, boil);

    // 左上：無引用氣泡被「拒絕閘門」彈走
    const badK = easeOut(norm(progress, 0.08, 0.42));
    const badAlpha = clamp(1 - norm(progress, 0.42, 0.56));
    if (badAlpha > 0.02) {
      const badX = lerp(220, 480, badK) - (progress > 0.32 ? (progress - 0.32) * 380 : 0);
      const badY = 270 - (progress > 0.32 ? (progress - 0.32) * 140 : 0);
      c.save();
      c.globalAlpha = badAlpha;
      inkBox(c, badX, badY, 320, 108, 22, PAL.redSoft, 1001, boil, 3, PAL.red, true);
      c.fillStyle = PAL.red; c.font = `800 23px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('沒附引用的推測回答', badX + 160, badY + 40);
      c.font = `700 18px ${FONT}`; c.fillText('✗ 拒絕入庫（HTTP 400）', badX + 160, badY + 78);
      c.restore();
    }

    // 中央可愛手動裝訂機
    const bx = 790, by = 435, bw = 340, bh = 250;
    inkBox(c, bx, by, bw, bh, 22, PAL.blueSoft, 1010, boil, 4, PAL.blue, true);
    drawTag(c, bx + bw * 0.5, by + 48, '證據裝訂機', PAL.blue, '#FFFFFF', 1011, boil, 22);
    // 壓桿動畫
    const press = Math.sin(clamp(norm(progress, 0.44, 0.62)) * Math.PI);
    inkLine(c, bx + 170, by - 45 + press * 38, bx + 170, by + 6, 1012, boil, 10, PAL.orange);
    inkCircle(c, bx + 170, by - 54 + press * 38, 18, PAL.orange, 1013, boil, 3);

    // 帶 [1] 真實引用的好回答滑入裝訂機
    const goodIn = easeInOut(norm(progress, 0.24, 0.52));
    if (progress < 0.55) {
      const gx = lerp(240, bx + 35, goodIn);
      const gy = lerp(520, by + 115, goodIn);
      inkBox(c, gx, gy, 300, 104, 16, '#FFFDF7', 1015, boil, 3, PAL.green, true);
      c.fillStyle = PAL.ink; c.font = `800 22px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('附 [1] 原文引用的整理', gx + 150, gy + 38);
      c.fillStyle = PAL.green; c.font = `700 18px ${FONT}`; c.fillText('✓ 核驗真實證據通過', gx + 150, gy + 74);
    }

    // 右側：裝訂出的全新 wiki/ 書頁並連回兩張關聯頁
    const outK = easeBack(norm(progress, 0.56, 0.78));
    if (outK > 0.05) {
      c.save(); c.globalAlpha = clamp(outK);
      inkLine(c, 1390, 480, 1590, 320, 1020, boil, 3.2, PAL.green);
      inkLine(c, 1390, 560, 1590, 680, 1021, boil, 3.2, PAL.green);

      inkBox(c, 1230, 420, 290, 175, 16, PAL.greenSoft, 1022, boil, 3.6, PAL.green, true);
      c.fillStyle = PAL.green; c.font = `900 24px ${FONT}`; c.textAlign = 'center';
      c.fillText('全新 wiki 知識頁', 1375, 476);
      c.fillStyle = PAL.ink; c.font = `700 19px ${FONT}`;
      c.fillText('繼承原件證據 + 連邊', 1375, 518);
      c.fillText('寫入新快照 & FTS5', 1375, 554);

      drawTag(c, 1640, 310, '關聯知識 A', '#FFFDF7', PAL.blue, 1023, boil, 19);
      drawTag(c, 1640, 680, '關聯知識 B', '#FFFDF7', PAL.blue, 1024, boil, 19);
      c.restore();
    }

    drawAZhe(c, 220, 650, 1.0, 'approve', time, boil, true);
    drawXiaoAi(c, 1110, 290, 0.85, 'cheers', time, boil, { hasGlasses: true });
  }

  // S08：階段 3 秒級巡館員（Lint）與快照時光機（Diff & 回滾）
  function drawS08(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '階段 3 · 治理', '秒級巡館員與快照時光機', '面棧實測 100 / 100', PAL.greenSoft, PAL.green, boil);

    // 左區：6 類確定性規則體檢板
    const lx = 86, ly = 165, lw = 760, lh = 610;
    inkBox(c, lx, ly, lw, lh, 22, '#FFFDF7', 1101, boil, 3.6, PAL.green, true);
    c.fillStyle = PAL.ink; c.font = `900 28px ${FONT}`; c.textAlign = 'left';
    c.fillText('6 類規則秒級體檢（0 費用）', lx + 34, ly + 56);

    const checks = ['缺失證據', '關係斷鏈', '孤兒知識頁', '原件版本漂移', '近似重複標題', '未納編原件'];
    checks.forEach((lbl, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const cx = lx + 34 + col * 356, cy = ly + 106 + row * 94;
      const done = progress > 0.08 + i * 0.07;
      inkBox(c, cx, cy, 332, 74, 14, done ? PAL.greenSoft : PAL.paperWarm, 1110 + i, boil, 2.5, done ? PAL.green : PAL.inkSoft, false);
      c.fillStyle = done ? PAL.green : PAL.ink; c.font = `800 22px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(`${done ? '✓' : '○'} ${lbl}`, cx + 24, cy + 37);
    });

    // 100/100 圓章
    const scoreK = easeBack(norm(progress, 0.44, 0.6));
    if (scoreK > 0.05) {
      drawStamp(c, lx + 215, ly + 468, '100 / 100 健康', PAL.green, -0.06, scoreK, boil, 1120);
    }
    // 選配手動 AI 矛盾掃描小按鈕
    inkBox(c, lx + 390, ly + 422, 330, 96, 16, PAL.violetSoft, 1121, boil, 2.8, PAL.violet, false);
    c.fillStyle = PAL.violet; c.font = `900 21px ${FONT}`; c.textAlign = 'center';
    c.fillText('選配：AI 矛盾掃描', lx + 555, ly + 458);
    c.fillStyle = PAL.inkSoft; c.font = `700 17px ${FONT}`;
    c.fillText('由你決定何時按（不偷燒額度）', lx + 555, ly + 492);

    // 右區：復古撥桿快照時光機
    const rx = 1076, ry = 165, rw = 760, rh = 610;
    inkBox(c, rx, ry, rw, rh, 22, '#FFFDF7', 1130, boil, 3.6, PAL.blue, true);
    c.fillStyle = PAL.ink; c.font = `900 28px ${FONT}`; c.textAlign = 'left';
    c.fillText('快照時光機（Diff ＋ 無損回滾）', rx + 34, ry + 56);

    const toggled = progress > 0.68;
    // v1.1 卡片
    inkBox(c, rx + 40, ry + 112, 680, 128, 16, toggled ? PAL.paperWarm : PAL.blueSoft, 1131, boil, 3, toggled ? PAL.inkSoft : PAL.blue, false);
    c.fillStyle = PAL.ink; c.font = `900 26px ${FONT}`; c.textAlign = 'left';
    c.fillText(`v1.1（零售 150 條）${toggled ? '  [歷史完整保留]' : '  ● 目前使用中'}`, rx + 68, ry + 162);
    c.fillStyle = PAL.green; c.font = `800 20px ${FONT}`;
    c.fillText('Diff：+6 新增 · ~6 修改 · 關係 +18', rx + 68, ry + 206);

    // v1.0 卡片
    inkBox(c, rx + 40, ry + 272, 680, 128, 16, toggled ? PAL.blueSoft : PAL.paperWarm, 1132, boil, 3, toggled ? PAL.blue : PAL.inkSoft, false);
    c.fillStyle = PAL.ink; c.font = `900 26px ${FONT}`;
    c.fillText(`v1.0（零售 144 條）${toggled ? '  ● 已無損切回＋重建 FTS5' : '  [可隨時切回]'}`, rx + 68, ry + 322);
    c.fillStyle = PAL.inkSoft; c.font = `700 20px ${FONT}`;
    c.fillText('舊版新版皆不刪除，歷史永遠可查', rx + 68, ry + 366);

    // 撥桿示意
    const lx2 = rx + 380, ly2 = ry + 498;
    inkLine(c, lx2 - 120, ly2, lx2 + 120, ly2, 1133, boil, 10, PAL.inkSoft);
    const knobX = lerp(lx2 - 70, lx2 + 70, easeInOut(norm(progress, 0.62, 0.74)));
    inkCircle(c, knobX, ly2, 26, PAL.orange, 1134, boil, 3.2, PAL.ink);
    c.fillStyle = PAL.ink; c.font = `800 20px ${FONT}`; c.textAlign = 'center';
    c.fillText(toggled ? '撥回 v1.0 完成！' : '拉動撥桿一鍵回滾', lx2, ly2 + 54);

    // 小艾穿綠色巡館員小背心站中間
    drawXiaoAi(c, 962, 700, 0.96, 'wink', time, boil, { hasGlasses: true, vest: true });
  }

  // S09：陽光三層書房全景、雙進程保險箱與溫暖收尾
  function drawS09(c, ctxInfo, boil) {
    const { width, time, progress } = ctxInfo;
    drawHeader(c, width, '尾聲', '越合作越懂你的長青書房', 'FF - LLM Wiki 四階段升級版', PAL.goldSoft, '#9A6316', boil);

    inkLine(c, 80, 774, 1840, 774, 1201, boil, 3.2, 'rgba(37,48,61,0.32)');

    // 中央陽光書房小標誌＋雙進程加密保險箱
    inkBox(c, 160, 445, 340, 290, 20, PAL.greenSoft, 1202, boil, 3.6, PAL.green, true);
    drawPadlock(c, 330, 520, 1.25, PAL.gold, 1203, boil);
    c.fillStyle = PAL.ink; c.font = `900 22px ${FONT}`; c.textAlign = 'center';
    c.fillText('AES-256-GCM 保險箱', 330, 594);
    c.fillStyle = PAL.green; c.font = `800 18px ${FONT}`;
    c.fillText('FastAPI :8765 ↔ pi-ai :8766', 330, 634);
    c.fillStyle = PAL.inkSoft; c.font = `700 17px ${FONT}`;
    c.fillText('穩守 15 家模型金鑰零明文', 330, 672);

    // 三位角色同框溫暖收尾
    drawAZhe(c, 770, 646, 1.12, 'cheers', time, boil, true);
    drawXiaoAi(c, 1080, 678, 1.08, 'cheers', time, boil, { hasGlasses: true });
    drawExtAgent(c, 1520, 666, 1.06, 'thumb', time, boil);
    drawTag(c, 1520, 495, 'MCP 訪客比讚', PAL.blueSoft, PAL.blue, 1204, boil, 19);

    // 溫暖金句橫幅
    const qK = easeOut(norm(progress, 0.16, 0.45));
    c.save(); c.globalAlpha = qK; c.translate(0, lerp(18, 0, qK));
    inkBox(c, 420, 196, 1080, 166, 26, '#FFFDF7', 1210, boil, 4, PAL.orange, true);
    c.fillStyle = PAL.ink; c.font = `900 42px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('把知識裝進有秩序的書房', 960, 254);
    c.fillStyle = PAL.orange; c.font = `900 38px ${FONT}`;
    c.fillText('讓每一次提問，都更有累積', 960, 314);
    c.restore();

    if (progress > 0.45) {
      drawTag(c, 960, 412, '雙擊 平台快速啟閉.bat → 開啟 http://127.0.0.1:8765', PAL.ink, '#FFF9EE', 1215, boil, 21);
    }
  }

  window.prepareScenes = async (timeline) => {
    globalSeed = timeline.seed || 20261219;
    paperLayer = buildPaperTexture(timeline.width, timeline.height, globalSeed);
  };

  window.drawScene = (c, info) => {
    const { scene, frame, width, height } = info;
    if (!paperLayer) paperLayer = buildPaperTexture(width, height, globalSeed);
    const boil = Math.floor(frame / 6); // 固定種子 5fps 低頻手繪墨線，絕不亂閃

    if (scene.id === 'graph-multihop') {
      drawS04(c, info, boil);
      return;
    }

    c.drawImage(paperLayer, 0, 0);
    switch (scene.id) {
      case 'overcrowded-study': drawS01(c, info, boil); break;
      case 'multi-workspaces': drawS02(c, info, boil); break;
      case 'ingestion-gate': drawS03(c, info, boil); break;
      case 'mcp-window': drawS05(c, info, boil); break;
      case 'obsidian-export': drawS06(c, info, boil); break;
      case 'query-to-wiki': drawS07(c, info, boil); break;
      case 'lint-and-rollback': drawS08(c, info, boil); break;
      case 'evergreen-closing': drawS09(c, info, boil); break;
      default: drawS01(c, info, boil); break;
    }
  };
})();
