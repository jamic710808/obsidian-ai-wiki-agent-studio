/* 《別再逼 AI 靠通靈上班了：阿哲與小艾的知識庫搬家記》
   手繪墨線與紙紋（ink-paper）＋ 輕量 MG 資訊標籤 Canvas 2D 確定性繪製引擎 */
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
  };

  // 純確定性雜湊與緩動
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

  // 固定美術紙張紋理（預計算一次，全程零閃爍）
  let paperLayer = null;
  let globalSeed = 202612;

  function buildPaperTexture(w, h, seed) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');

    // 柔和紙張底色與邊角暖光暈
    const bg = c.createRadialGradient(w * 0.48, h * 0.42, 120, w * 0.5, h * 0.5, w * 0.72);
    bg.addColorStop(0, '#FAF5EA');
    bg.addColorStop(0.68, PAL.paper);
    bg.addColorStop(1, '#E9DEC8');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 淡筆記本橫紋（非常輕柔，不搶主體與字幕）
    c.strokeStyle = 'rgba(56, 98, 140, 0.045)';
    c.lineWidth = 1;
    for (let y = 132; y < h - 110; y += 44) {
      c.beginPath();
      c.moveTo(56, y);
      c.lineTo(w - 56, y);
      c.stroke();
    }

    // 固定紙纖維細點與短纖毛
    for (let i = 0; i < 4200; i++) {
      const px = hash(i + seed * 3) * w;
      const py = hash(i + seed * 7 + 91) * h;
      const r = 0.6 + hash(i + seed * 11) * 1.4;
      c.fillStyle = i % 3 === 0 ? 'rgba(130, 102, 70, 0.055)' : 'rgba(255, 250, 240, 0.22)';
      c.fillRect(px, py, r, r);
    }
    for (let i = 0; i < 360; i++) {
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

    // 外圍手繪書頁留白框線
    c.strokeStyle = 'rgba(37, 48, 61, 0.12)';
    c.lineWidth = 2;
    c.strokeRect(34, 30, w - 68, h - 60);
    return cv;
  }

  // ==================== 有機手繪墨線工具組 ====================
  function inkLine(c, x1, y1, x2, y2, seed, boil, lw = 3.2, color = PAL.ink, amp = 1.6) {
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
      // 微幅偏移填色模擬手繪水彩套色感
      roundedPath(c, x + 2, y + 2, w, h, r);
      c.fillStyle = fill;
      c.fill();
    }
    // 雙筆觸輕微手繪外框
    for (let pass = 0; pass < 2; pass++) {
      const dx = (hash(seed + pass * 19 + boil * 3) - 0.5) * 1.4;
      const dy = (hash(seed + pass * 29 + boil * 5) - 0.5) * 1.4;
      roundedPath(c, x + dx, y + dy, w, h, r);
      c.strokeStyle = stroke;
      c.lineWidth = pass === 0 ? lw : lw * 0.55;
      c.globalAlpha = pass === 0 ? 1 : 0.42;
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
      const dr = (hash(seed * 17 + (i % segs) * 9 + boil * 5) - 0.5) * 1.8;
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

  function inkHatch(c, x, y, w, h, step = 12, color = 'rgba(37,48,61,0.14)') {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.strokeStyle = color;
    c.lineWidth = 1.6;
    for (let i = -h; i < w + h; i += step) {
      c.beginPath();
      c.moveTo(x + i, y);
      c.lineTo(x + i - h * 0.65, y + h);
      c.stroke();
    }
    c.restore();
  }

  function drawTag(c, x, y, text, bg, fg, seed, boil, fontSize = 22, align = 'center') {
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

  function drawSpeechBubble(c, x, y, w, h, tailX, tailY, lines, bg, seed, boil, fontSize = 24, fg = PAL.ink) {
    c.save();
    inkBox(c, x, y, w, h, 22, bg, seed, boil, 3, PAL.ink, true);
    // 氣泡小尖角
    c.beginPath();
    const baseLeft = clamp(tailX, x + 28, x + w - 48);
    const baseY = tailY > y + h * 0.5 ? y + h - 2 : y + 2;
    c.moveTo(baseLeft, baseY);
    c.lineTo(tailX, tailY);
    c.lineTo(baseLeft + 24, baseY);
    c.closePath();
    c.fillStyle = bg;
    c.fill();
    c.strokeStyle = PAL.ink;
    c.lineWidth = 2.8;
    c.stroke();

    c.fillStyle = fg;
    c.font = `700 ${fontSize}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const lh = fontSize * 1.42;
    const startY = y + h * 0.5 - ((lines.length - 1) * lh) * 0.5;
    lines.forEach((ln, idx) => c.fillText(ln, x + w * 0.5, startY + idx * lh));
    c.restore();
  }

  function drawSteam(c, x, y, t, seed) {
    c.save();
    c.strokeStyle = 'rgba(78, 93, 109, 0.55)';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const phase = (t * 0.8 + i * 0.35) % 1;
      const sx = x + (i - 1) * 14;
      const sy = y - phase * 42;
      c.globalAlpha = Math.sin(phase * Math.PI) * 0.8;
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo(sx + Math.sin(t * 3 + i) * 9, sy - 14, sx - Math.cos(t * 2.5 + i) * 6, sy - 26);
      c.stroke();
    }
    c.restore();
  }

  // ==================== 共享角色骨架 1：阿哲（a-zhe） ====================
  function drawAZhe(c, x, y, sc, pose, t, boil, withCoffee = true) {
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);

    const breathe = Math.sin(t * 2.4) * 2.5;
    const headDrop = pose === 'tired-desk' ? 42 : (pose === 'sigh' ? 10 : 0);
    const bodyTilt = pose === 'tired-desk' ? 0.24 : (pose === 'rush-8' ? 0.10 : (pose === 'cheers' ? -0.05 : 0));

    // 地面柔影
    c.fillStyle = 'rgba(37, 48, 61, 0.12)';
    c.beginPath();
    c.ellipse(0, 128, 72, 14, 0, 0, Math.PI * 2);
    c.fill();

    c.rotate(bodyTilt);

    // 身體：暖灰開襟針織衫＋米白內搭領口
    inkBox(c, -62, -2 + breathe * 0.5, 124, 130, 38, PAL.sweater, 101, boil, 3.6, PAL.ink, false);
    inkHatch(c, -56, 56, 36, 66, 10, 'rgba(37,48,61,0.12)');
    // 內搭 V 領白襯衫
    c.fillStyle = PAL.shirt;
    c.beginPath();
    c.moveTo(-22, -2); c.lineTo(0, 44); c.lineTo(22, -2); c.closePath();
    c.fill();
    inkLine(c, -22, -2, 0, 44, 102, boil, 2.8);
    inkLine(c, 22, -2, 0, 44, 103, boil, 2.8);
    // 開襟鈕扣
    inkCircle(c, 0, 66, 4.5, PAL.paper, 104, boil, 2);
    inkCircle(c, 0, 94, 4.5, PAL.paper, 105, boil, 2);

    // 脖子
    inkBox(c, -15, -24 + headDrop * 0.5, 30, 28, 10, PAL.skin, 106, boil, 3, PAL.ink, false);

    // 頭部組
    c.save();
    c.translate(0, -76 + headDrop + breathe);
    if (pose === 'tired-desk') c.rotate(0.32);
    else if (pose === 'curious' || pose === 'starry') c.rotate(Math.sin(t * 1.8) * 0.04);
    else if (pose === 'approve') c.rotate(Math.sin(t * 4.2) * 0.08);

    // 臉輪廓
    inkCircle(c, 0, 0, 56, PAL.skin, 110, boil, 3.6, PAL.ink);

    // 臉頰微紅
    c.fillStyle = 'rgba(216, 107, 67, 0.22)';
    c.beginPath(); c.ellipse(-28, 14, 10, 6, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(28, 14, 10, 6, 0, 0, Math.PI * 2); c.fill();

    // 微捲深棕短髮
    c.fillStyle = PAL.hair;
    c.beginPath();
    c.arc(0, -14, 56, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(40, -34, 16, -24);
    c.quadraticCurveTo(-4, -40, -24, -22);
    c.quadraticCurveTo(-44, -28, -55, -8);
    c.closePath();
    c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 3.4; c.stroke();
    // 額前翹起一撮小捲毛
    c.beginPath();
    c.moveTo(-4, -66);
    c.quadraticCurveTo(10, -86, 22, -68);
    c.stroke();

    // 圓框眼鏡（阿哲核心特徵！）
    inkCircle(c, -21, -2, 16, 'rgba(255,255,255,0.28)', 112, boil, 2.8);
    inkCircle(c, 21, -2, 16, 'rgba(255,255,255,0.28)', 113, boil, 2.8);
    inkLine(c, -5, -2, 5, -2, 114, boil, 2.6);

    // 眼神與表情
    c.fillStyle = PAL.ink;
    c.strokeStyle = PAL.ink;
    c.lineWidth = 3;
    c.lineCap = 'round';
    if (pose === 'tired-desk' || pose === 'sigh') {
      // 無奈閉眼／半垂眼
      c.beginPath(); c.moveTo(-29, -1); c.lineTo(-13, -1); c.moveTo(13, -1); c.lineTo(29, -1); c.stroke();
      // 皺眉
      c.beginPath(); c.moveTo(-32, -20); c.lineTo(-14, -15); c.moveTo(32, -20); c.lineTo(14, -15); c.stroke();
      // 嘆氣小嘴
      c.beginPath(); c.arc(0, 26, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      // 漫畫汗滴
      c.fillStyle = '#7FB6D9';
      c.beginPath(); c.moveTo(46, -26); c.quadraticCurveTo(54, -10, 46, -6); c.quadraticCurveTo(38, -10, 46, -26); c.fill();
    } else if (pose === 'starry') {
      // 崇拜亮眼（小星星）
      for (const ex of [-21, 21]) {
        c.fillStyle = PAL.gold;
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? 9 : 4;
          const a = (k / 8) * Math.PI * 2 + t * 2;
          const px = ex + Math.cos(a) * r, py = -2 + Math.sin(a) * r;
          if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill();
      }
      c.beginPath(); c.arc(0, 20, 10, 0.1, Math.PI - 0.1); c.stroke();
    } else if (pose === 'rush-8') {
      c.beginPath(); c.arc(-21, -2, 4.5, 0, Math.PI * 2); c.arc(21, -2, 4.5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(0, 22, 9, 11, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#7FB6D9';
      c.beginPath(); c.moveTo(-48, -24); c.quadraticCurveTo(-56, -8, -48, -4); c.quadraticCurveTo(-40, -8, -48, -24); c.fill();
    } else {
      // 溫和微笑／開心
      const blink = Math.sin(t * 2.1) > 0.96;
      if (blink) {
        c.beginPath(); c.moveTo(-27, -2); c.lineTo(-15, -2); c.moveTo(15, -2); c.lineTo(27, -2); c.stroke();
      } else {
        c.beginPath(); c.arc(-21, -2, 4.2, 0, Math.PI * 2); c.arc(21, -2, 4.2, 0, Math.PI * 2); c.fill();
      }
      c.beginPath();
      c.arc(0, 18, pose === 'cheers' ? 14 : 11, 0.15, Math.PI - 0.15);
      c.stroke();
    }
    c.restore();

    // 手臂與道具（咖啡杯或舉手擊掌）
    if (pose === 'cheers') {
      // 右手高舉準備擊掌，左手端咖啡
      inkLine(c, 52, 26, 98, -48 + Math.sin(t * 6) * 4, 120, boil, 10, PAL.sweater);
      inkCircle(c, 102, -56 + Math.sin(t * 6) * 4, 13, PAL.skin, 121, boil, 3);
    } else if (pose === 'rush-8') {
      // 右手比「8」徽章
      inkLine(c, 52, 28, 106, -12, 122, boil, 10, PAL.sweater);
      inkCircle(c, 116, -20, 26, PAL.orangeSoft, 123, boil, 3, PAL.orange);
      c.fillStyle = PAL.orange; c.font = `900 30px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('8', 116, -18);
    } else if (pose === 'approve') {
      inkLine(c, 52, 34, 96, 8, 124, boil, 10, PAL.sweater);
      inkCircle(c, 104, 2, 13, PAL.skin, 125, boil, 3);
    }

    if (withCoffee && pose !== 'tired-desk') {
      // 手持陶橘咖啡馬克杯
      const mx = -82, my = 50 + breathe;
      inkLine(c, -52, 34, mx + 14, my + 12, 126, boil, 9, PAL.sweater);
      inkBox(c, mx - 18, my - 10, 38, 42, 8, PAL.orange, 127, boil, 3, PAL.ink, false);
      c.beginPath(); c.arc(mx - 18, my + 10, 10, Math.PI * 0.5, Math.PI * 1.5); c.strokeStyle = PAL.ink; c.lineWidth = 3; c.stroke();
      drawSteam(c, mx, my - 18, t, 128);
    }

    c.restore();
  }

  // ==================== 共享角色骨架 2：小艾（ai-agent） ====================
  function drawXiaoAi(c, x, y, sc, pose, t, boil, hasGlasses = false) {
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);

    const hop = Math.abs(Math.sin(t * 3.2)) * (pose === 'cheers' || pose === 'compile' ? 14 : 5);
    const tilt = pose === 'tumble' ? -0.58 : Math.sin(t * 2.6) * 0.045;

    // 柔影
    c.fillStyle = 'rgba(37, 48, 61, 0.13)';
    c.beginPath();
    c.ellipse(0, 98, 48 - hop * 0.5, 11, 0, 0, Math.PI * 2);
    c.fill();

    c.translate(0, -hop);
    c.rotate(tilt);

    // 雙小腳
    inkLine(c, -18, 72, -22, 92, 201, boil, 4);
    inkLine(c, 18, 72, 22, 92, 202, boil, 4);

    // 頭頂暖金小天線燈泡（思考／讀取時發光！）
    inkLine(c, 0, -68, 0, -92, 203, boil, 3.2);
    const glowR = 14 + Math.sin(t * 5) * 2;
    c.fillStyle = 'rgba(223, 162, 69, 0.30)';
    c.beginPath(); c.arc(0, -104, glowR + 8, 0, Math.PI * 2); c.fill();
    inkCircle(c, 0, -104, 12, PAL.gold, 204, boil, 2.8);

    // 圓角書頁身體（右上摺角＋側頁厚度）
    inkBox(c, -52, -68, 104, 140, 22, '#FFFDF7', 205, boil, 3.6, PAL.ink, true);
    // 右上書頁摺角
    c.fillStyle = PAL.paperWarm;
    c.beginPath();
    c.moveTo(26, -68); c.lineTo(52, -42); c.lineTo(26, -42); c.closePath();
    c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 2.6; c.stroke();
    // 頁邊淡筆記線
    inkLine(c, -36, 42, 34, 42, 206, boil, 1.8, 'rgba(56,98,140,0.28)');
    inkLine(c, -36, 54, 24, 54, 207, boil, 1.8, 'rgba(56,98,140,0.28)');

    // 胸前可愛陶橘小蝴蝶結
    c.fillStyle = PAL.orange;
    c.beginPath();
    c.moveTo(0, 26); c.lineTo(-18, 17); c.lineTo(-18, 35); c.closePath();
    c.moveTo(0, 26); c.lineTo(18, 17); c.lineTo(18, 35); c.closePath();
    c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 2.2; c.stroke();
    inkCircle(c, 0, 26, 4.5, PAL.gold, 208, boil, 2);

    // 臉部表情
    c.fillStyle = PAL.ink; c.strokeStyle = PAL.ink; c.lineWidth = 3; c.lineCap = 'round';
    if (pose === 'tumble') {
      // 一張白紙幽默糊在臉上！
      inkBox(c, -36, -34, 72, 48, 6, '#F7EFE1', 209, boil, 2.5, PAL.ink, false);
      inkLine(c, -22, -16, 22, -16, 210, boil, 2, PAL.inkSoft);
      inkLine(c, -22, -4, 12, -4, 211, boil, 2, PAL.inkSoft);
    } else {
      // 大圓眼
      const blink = Math.sin(t * 2.7 + 1.2) > 0.96;
      if (blink) {
        c.beginPath(); c.moveTo(-26, -18); c.lineTo(-12, -18); c.moveTo(12, -18); c.lineTo(26, -18); c.stroke();
      } else {
        c.beginPath(); c.arc(-19, -18, 5.5, 0, Math.PI * 2); c.arc(19, -18, 5.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(-17, -20, 2, 0, Math.PI * 2); c.arc(21, -20, 2, 0, Math.PI * 2); c.fill();
      }
      // 腮紅
      c.fillStyle = 'rgba(216, 107, 67, 0.24)';
      c.beginPath(); c.ellipse(-30, -6, 7, 4.5, 0, 0, Math.PI * 2); c.ellipse(30, -6, 7, 4.5, 0, 0, Math.PI * 2); c.fill();

      // S03 之後配戴可愛靛藍圖書館員圓眼鏡！
      if (hasGlasses) {
        inkCircle(c, -19, -18, 13, 'rgba(220,233,245,0.28)', 212, boil, 2.6, PAL.blue);
        inkCircle(c, 19, -18, 13, 'rgba(220,233,245,0.28)', 213, boil, 2.6, PAL.blue);
        inkLine(c, -6, -18, 6, -18, 214, boil, 2.4, PAL.blue);
      }

      // 嘴巴
      c.strokeStyle = PAL.ink; c.lineWidth = 2.8;
      if (pose === 'bounce-pen') {
        // 吐舌頭俏皮表情
        c.beginPath(); c.arc(0, -2, 10, 0.15, Math.PI - 0.15); c.stroke();
        c.fillStyle = '#E67A7A';
        c.beginPath(); c.ellipse(6, 7, 6, 7, 0.2, 0, Math.PI * 2); c.fill(); c.stroke();
      } else if (pose === 'goldfish') {
        // 呆萌圓圓微笑
        c.beginPath(); c.arc(0, -1, 8, 0.05, Math.PI - 0.05); c.stroke();
      } else {
        c.beginPath(); c.arc(0, -2, 11, 0.12, Math.PI - 0.12); c.stroke();
      }
    }

    // 雙手動作
    if (pose === 'cheers') {
      inkLine(c, -52, 8, -94, -46 + Math.sin(t * 6) * 4, 220, boil, 4.2);
      inkCircle(c, -98, -52 + Math.sin(t * 6) * 4, 8, '#FFFDF7', 221, boil, 2.6);
      inkLine(c, 52, 8, 80, 26, 222, boil, 4.2);
    } else if (pose === 'salute') {
      inkLine(c, -52, 12, -74, 34, 223, boil, 4.2);
      inkLine(c, 52, 8, 68, -42, 224, boil, 4.2);
    } else {
      const wave = Math.sin(t * 4) * 10;
      inkLine(c, -52, 10, -82, -6 + wave, 225, boil, 4.2);
      inkLine(c, 52, 10, 82, -6 - wave, 226, boil, 4.2);
    }

    c.restore();
  }

  // ==================== 頂部手繪章節標題 ====================
  function drawSceneHeader(c, idx, total, title, kicker, p, boil, dark = false) {
    const k = easeOut(norm(p, 0, 0.09));
    c.save();
    c.globalAlpha = k;
    const ty = lerp(-12, 0, k);
    c.translate(0, ty);
    drawTag(c, 92, 74, `${String(idx).padStart(2, '0')} · ${kicker}`, dark ? '#2A3B52' : PAL.orangeSoft, dark ? '#F8DFD3' : PAL.orange, 300 + idx, boil, 20, 'left');
    c.font = `900 40px ${FONT}`;
    c.fillStyle = dark ? '#FAF5EA' : PAL.ink;
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    c.fillText(title, 1828, 76);
    inkLine(c, 92, 112, 1828, 112, 330 + idx, boil, 2, dark ? 'rgba(250,245,234,0.22)' : 'rgba(37,48,61,0.16)', 1.0);
    c.restore();
  }

  // ==================== 9 鏡專屬故事繪製 ====================

  // S01: 週一早上的「失憶搭檔」
  function sceneOpeningAmnesia(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 1, 9, '週一早上的「失憶搭檔」', '日常痛點', p, boil);

    // 溫暖書桌與晨光窗戶
    inkBox(c, 110, 152, 280, 290, 16, '#FFF7DE', 401, boil, 3, PAL.ink, false);
    inkLine(c, 250, 152, 250, 442, 402, boil, 2.5);
    inkLine(c, 110, 296, 390, 296, 403, boil, 2.5);
    // 斜灑晨光束
    c.fillStyle = 'rgba(223, 162, 69, 0.12)';
    c.beginPath(); c.moveTo(110, 442); c.lineTo(390, 442); c.lineTo(680, 790); c.lineTo(220, 790); c.closePath(); c.fill();

    // 書桌桌面
    inkBox(c, 120, 690, 1680, 155, 16, '#E4CFAF', 404, boil, 3.8, PAL.ink, true);
    inkHatch(c, 130, 770, 1660, 68, 16, 'rgba(78,52,28,0.10)');

    // 阿哲：從正常喝咖啡慢慢變額頭貼桌崩潰（桌上與手中合計永遠只有一杯咖啡）
    const slump = p > 0.56;
    drawAZhe(c, 450, 610, 1.32, slump ? 'tired-desk' : 'curious', t, boil, !slump);
    if (slump) {
      inkBox(c, 232, 636, 56, 62, 10, PAL.orange, 405, boil, 3.2);
      drawSteam(c, 260, 624, t, 406);
    }

    // 阿哲提問對話氣泡
    const qIn = easeOut(norm(p, 0.04, 0.18));
    if (qIn > 0.01) {
      c.save(); c.globalAlpha = qIn;
      drawSpeechBubble(c, 370, 228, 490, 108, 460, 390, ['「上週對好的週五簡報重點呢？」'], '#FFFDF7', 407, boil, 25);
      c.restore();
    }

    // 右側電腦對話框（新視窗 #48）
    inkBox(c, 980, 200, 760, 515, 24, '#FFFDF8', 410, boil, 3.8);
    inkBox(c, 980, 200, 760, 58, 22, PAL.blueSoft, 411, boil, 3, PAL.ink, false);
    c.fillStyle = PAL.blue; c.font = `800 22px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText('● 新對話視窗 #48（空白記憶）', 1018, 230);

    // 小艾在視窗裡超熱情登場＋7 秒記憶金魚泡泡！
    drawXiaoAi(c, 1360, 545, 1.25, 'goldfish', t, boil, false);

    // 金魚泡泡浮出（幽默視覺亮點！）
    const bIn = easeBack(norm(p, 0.18, 0.36));
    if (bIn > 0.01) {
      c.save();
      const bx = 1175, by = 365 + Math.sin(t * 2.8) * 10;
      c.translate(bx, by); c.scale(bIn, bIn);
      inkCircle(c, 0, 0, 74, '#E7F4FC', 412, boil, 3.2, PAL.blue);
      // 可愛手繪小金魚
      c.fillStyle = PAL.orange;
      c.beginPath(); c.ellipse(-4, 0, 22, 13, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(16, 0); c.lineTo(34, -12); c.lineTo(34, 12); c.closePath(); c.fill();
      c.fillStyle = PAL.ink; c.beginPath(); c.arc(-14, -3, 3, 0, Math.PI * 2); c.fill();
      c.fillStyle = PAL.blue; c.font = `900 20px ${FONT}`; c.textAlign = 'center';
      c.fillText('7 秒記憶', 0, 44);
      c.restore();
    }

    // 小艾熱情回答泡泡
    const aIn = easeOut(norm(p, 0.40, 0.56));
    if (aIn > 0.01) {
      c.save(); c.globalAlpha = aIn;
      drawSpeechBubble(c, 1360, 280, 355, 126, 1420, 440, ['「沒關係！我立刻幫你', '從零猜三個全新方向！」'], PAL.goldSoft, 415, boil, 23, PAL.ink);
      c.restore();
    }
  }

  // S02: 不是 AI 變笨，是資料住得像倉庫
  function sceneChaosFolders(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 2, 9, '不是 AI 變笨，是資料住得像倉庫', '真正根因', p, boil);

    // 左側阿哲嘆氣拉出三捲長聊天紀錄
    drawAZhe(c, 330, 625, 1.32, 'sigh', t, boil, false);
    const scrollUnroll = easeOut(norm(p, 0.35, 0.85));
    for (let i = 0; i < 3; i++) {
      const sy = 560 + i * 74;
      const sw = lerp(70, 320, scrollUnroll);
      inkBox(c, 430, sy, sw, 52, 14, '#FFFDF7', 420 + i, boil, 2.8);
      if (sw > 140) {
        c.fillStyle = PAL.inkSoft; c.font = `700 18px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(`重貼舊聊天紀錄 #${i + 1} ...`, 452, sy + 26);
      }
    }

    // 右側高聳搖晃的雜亂檔案紙山
    const sway = Math.sin(t * 2.2) * 0.035;
    const files = [
      { label: '最終版_v3_真的最後.md', x: 1180, y: 245, w: 390, ang: -0.07, bg: PAL.orangeSoft },
      { label: '會議隨手記_未命名.txt', x: 1320, y: 348, w: 360, ang: 0.09, bg: '#FFFDF7' },
      { label: 'PDF_185頁_掃描備份.pdf', x: 1090, y: 446, w: 400, ang: -0.05, bg: PAL.blueSoft },
      { label: '聊天截圖_2026_待整理.png', x: 1290, y: 548, w: 380, ang: 0.06, bg: PAL.goldSoft },
      { label: '某人轉發_重要規格_舊.docx', x: 1120, y: 652, w: 420, ang: -0.04, bg: '#EFE6D5' },
    ];
    files.forEach((f, idx) => {
      const drop = easeOut(norm(p, idx * 0.06, 0.28 + idx * 0.06));
      c.save();
      c.translate(f.x + f.w * 0.5, lerp(f.y - 160, f.y, drop));
      c.rotate(f.ang + sway * (idx % 2 ? 1 : -1));
      inkBox(c, -f.w * 0.5, -38, f.w, 76, 14, f.bg, 430 + idx, boil, 3.2);
      c.fillStyle = PAL.ink; c.font = `800 24px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(f.label, 0, 2);
      c.restore();
    });

    // 小艾跌倒紙糊臉
    const fallX = lerp(960, 1020, easeOut(norm(p, 0.15, 0.55)));
    drawXiaoAi(c, fallX, 665, 1.18, 'tumble', t, boil, false);
    drawTag(c, 1040, 505, '找不到標籤啦！', PAL.orangeSoft, PAL.orange, 440, boil, 22);
  }

  // S03: 蓋一座共用的本地書房（Obsidian Vault + Agent.md）
  function sceneHouseRules(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 3, 9, '蓋一座共用的本地書房', 'Obsidian Vault', p, boil);

    const build = easeOut(norm(p, 0.04, 0.34));
    // 溫暖本地書房剖面屋頂與牆身
    c.save();
    c.translate(960, 540);
    c.scale(lerp(0.88, 1, build), lerp(0.88, 1, build));
    c.translate(-960, -540);

    // 屋頂三角形
    c.fillStyle = PAL.orangeSoft;
    c.beginPath(); c.moveTo(220, 290); c.lineTo(960, 140); c.lineTo(1700, 290); c.closePath(); c.fill();
    inkLine(c, 220, 290, 960, 140, 450, boil, 4.5);
    inkLine(c, 960, 140, 1700, 290, 451, boil, 4.5);
    inkLine(c, 220, 290, 1700, 290, 452, boil, 4);
    drawTag(c, 960, 228, '本地資料夾 · Obsidian Vault', PAL.blue, '#FFFFFF', 453, boil, 26);

    // 書房主體外牆
    inkBox(c, 260, 292, 1400, 540, 18, '#FFFBF2', 454, boil, 4);

    // 五大清楚隔間卡片依序亮起
    const rooms = [
      { id: 'Agent.md', desc: '門口家規 · 先讀再動手', x: 300, y: 334, w: 360, h: 205, bg: PAL.orangeSoft, fg: PAL.orange, delay: 0.14 },
      { id: 'raw/', desc: '唯讀原件玻璃櫃', x: 700, y: 334, w: 410, h: 205, bg: PAL.greenSoft, fg: PAL.green, delay: 0.26 },
      { id: 'wiki/', desc: '主題編譯知識書架', x: 1150, y: 334, w: 470, h: 205, bg: PAL.blueSoft, fg: PAL.blue, delay: 0.38 },
      { id: 'index.md', desc: '全庫導航總目錄', x: 700, y: 576, w: 410, h: 215, bg: PAL.goldSoft, fg: '#9A6315', delay: 0.50 },
      { id: 'log.md', desc: '時間線變更日誌板', x: 1150, y: 576, w: 470, h: 215, bg: '#EFE9F7', fg: '#5D448A', delay: 0.62 },
    ];
    rooms.forEach((rm, idx) => {
      const k = easeBack(norm(p, rm.delay, rm.delay + 0.16));
      if (k <= 0.01) return;
      c.save();
      c.translate(rm.x + rm.w * 0.5, rm.y + rm.h * 0.5);
      c.scale(k, k);
      c.translate(-(rm.x + rm.w * 0.5), -(rm.y + rm.h * 0.5));
      inkBox(c, rm.x, rm.y, rm.w, rm.h, 18, rm.bg, 460 + idx, boil, 3.2, PAL.ink, true);
      c.fillStyle = rm.fg; c.font = `900 32px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(rm.id, rm.x + rm.w * 0.5, rm.y + 78);
      c.fillStyle = PAL.ink; c.font = `700 24px ${FONT}`;
      c.fillText(rm.desc, rm.x + rm.w * 0.5, rm.y + 136);
      c.restore();
    });

    // 左下門口：小艾戴上圖書館員眼鏡敬禮，阿哲在屋外開心點頭！
    const glassesOn = p > 0.36;
    drawXiaoAi(c, 450, 705, 1.12, 'salute', t, boil, glassesOn);
    if (glassesOn) {
      drawTag(c, 610, 665, '✓ 已讀完家規！', PAL.green, '#FFFFFF', 470, boil, 20);
    }
    drawAZhe(c, 148, 695, 1.05, 'curious', t, boil, true);
    c.restore();
  }

  // S04: 原始檔上鎖，絕不偷改原稿
  function sceneImmutableRaw(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 4, 9, '原始檔上鎖，絕不偷改原稿', '寫入邊界', p, boil);

    // 左側：大型 raw/ 玻璃展示櫃
    inkBox(c, 150, 178, 860, 668, 24, '#F4F9F6', 480, boil, 4.2, PAL.green, true);
    // 玻璃斜向反光條
    c.save();
    roundedPath(c, 150, 178, 860, 668, 24); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.beginPath(); c.moveTo(240, 178); c.lineTo(350, 178); c.lineTo(180, 846); c.lineTo(70, 846); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(410, 178); c.lineTo(460, 178); c.lineTo(290, 846); c.lineTo(240, 846); c.closePath(); c.fill();
    c.restore();

    drawTag(c, 580, 224, 'raw/ · 唯讀原件展示櫃（不可修改）', PAL.green, '#FFFFFF', 481, boil, 24);

    // 五份真實課堂原文安穩放進櫃內
    const rawDocs = ['raw/任務目標.md', 'raw/時間約束.md', 'raw/歷史復盤.md', 'raw/當前進展.md', 'raw/工作約定.md'];
    rawDocs.forEach((name, idx) => {
      const k = easeOut(norm(p, idx * 0.05, 0.22 + idx * 0.05));
      const ry = 282 + idx * 96;
      c.save(); c.globalAlpha = k;
      inkBox(c, 212, lerp(ry - 24, ry, k), 736, 74, 14, '#FFFFFF', 485 + idx, boil, 2.6, PAL.ink, false);
      c.fillStyle = PAL.ink; c.font = `800 24px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(`📄  ${name}`, 246, lerp(ry - 24, ry, k) + 37);
      drawTag(c, 916, lerp(ry - 24, ry, k) + 37, '唯讀', PAL.greenSoft, PAL.green, 492 + idx, boil, 18, 'right');
      c.restore();
    });

    // 亮晶晶大銅鎖咔嗒鎖上
    const lockK = easeBack(norm(p, 0.22, 0.40));
    if (lockK > 0.01) {
      c.save();
      c.translate(1010, 510); c.scale(lockK, lockK);
      // 鎖環
      c.strokeStyle = PAL.ink; c.lineWidth = 12; c.lineCap = 'round';
      c.beginPath(); c.arc(0, -34, 28, Math.PI, 0); c.stroke();
      c.strokeStyle = '#C6923A'; c.lineWidth = 6;
      c.beginPath(); c.arc(0, -34, 28, Math.PI, 0); c.stroke();
      // 鎖體
      inkBox(c, -44, -34, 88, 76, 16, PAL.gold, 499, boil, 3.6);
      inkCircle(c, 0, -2, 9, PAL.ink, 500, boil, 2);
      inkLine(c, 0, 5, 0, 20, 501, boil, 5);
      c.restore();
    }

    // 右側：小艾拿紅筆試探敲玻璃 → 叮！彈開 → 吐舌換透明摘錄卡
    const bouncePhase = norm(p, 0.42, 0.68);
    const switchedToNote = p > 0.66;
    drawXiaoAi(c, 1340, 620, 1.38, switchedToNote ? 'compile' : 'bounce-pen', t, boil, true);

    if (!switchedToNote) {
      // 紅筆往前戳再彈開
      const poke = Math.sin(bouncePhase * Math.PI);
      const px = 1140 - poke * 115;
      c.save();
      c.translate(px, 505); c.rotate(-0.45 + poke * 0.3);
      inkBox(c, -60, -10, 120, 20, 8, PAL.red, 502, boil, 2.8, PAL.ink, false);
      c.restore();
      if (poke > 0.65) {
        // 漫畫「叮！」彈開火花
        c.strokeStyle = PAL.orange; c.lineWidth = 4;
        for (let a = 0; a < 5; a++) {
          const ang = -0.8 + a * 0.4;
          c.beginPath();
          c.moveTo(1030 + Math.cos(ang) * 20, 500 + Math.sin(ang) * 20);
          c.lineTo(1030 + Math.cos(ang) * 54, 500 + Math.sin(ang) * 54);
          c.stroke();
        }
        drawTag(c, 1145, 420, '叮！不准改原稿', PAL.orangeSoft, PAL.red, 503, boil, 22);
      }
    } else {
      // 乖乖換成透明摘錄便條
      inkBox(c, 1120, 320, 440, 132, 18, 'rgba(255,253,247,0.92)', 504, boil, 3, PAL.blue, true);
      c.fillStyle = PAL.blue; c.font = `800 23px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('✓ 改用摘錄卡（附原件路徑）', 1152, 366);
      c.fillStyle = PAL.inkSoft; c.font = `700 20px ${FONT}`;
      c.fillText('來源：raw/歷史復盤.md（原封不動）', 1152, 412);
    }

    drawAZhe(c, 1690, 650, 1.12, 'approve', t, boil, true);
  }

  // S05: 編譯成主題知識頁，而非換名照抄（關鍵比較鏡頭！）
  function sceneCompileWiki(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 5, 9, '編譯成主題頁，而非換名照抄', '主題編譯', p, boil);

    // 左側：五份原件摘錄起點
    inkBox(c, 92, 178, 370, 650, 22, PAL.greenSoft, 510, boil, 3.4, PAL.green, true);
    c.fillStyle = PAL.green; c.font = `900 26px ${MONO}`; c.textAlign = 'center';
    c.fillText('raw/ 原始語料', 277, 228);
    const raws = ['任務目標', '時間約束', '歷史復盤', '當前進展', '工作約定'];
    raws.forEach((r, idx) => {
      inkBox(c, 132, 272 + idx * 104, 290, 74, 14, '#FFFFFF', 512 + idx, boil, 2.4, PAL.ink, false);
      c.fillStyle = PAL.ink; c.font = `700 22px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(r, 277, 309 + idx * 104);
    });

    // 中央手繪虛線光橋＋小艾編排師
    c.save();
    c.strokeStyle = PAL.blue; c.lineWidth = 3.5; c.setLineDash([12, 10]); c.lineDashOffset = -t * 55;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(468, 320 + i * 165);
      c.quadraticCurveTo(750, 240 + i * 140, 1020, 310 + i * 155);
      c.stroke();
    }
    c.restore();

    // 飛越光橋的發光摘錄小紙片（全程流動零停滯）
    for (let i = 0; i < 4; i++) {
      const f = (t * 0.38 + i * 0.25) % 1;
      const sx = 470, sy = 330 + (i % 3) * 160;
      const cx = 750, cy = 220 + (i % 3) * 130;
      const ex = 1020, ey = 310 + (i % 3) * 150;
      const px = (1 - f) * (1 - f) * sx + 2 * (1 - f) * f * cx + f * f * ex;
      const py = (1 - f) * (1 - f) * sy + 2 * (1 - f) * f * cy + f * f * ey;
      c.save(); c.translate(px, py); c.rotate((f - 0.5) * 0.6);
      inkBox(c, -26, -18, 52, 36, 6, PAL.goldSoft, 520 + i, boil, 2.2, PAL.orange, false);
      c.restore();
    }

    drawXiaoAi(c, 745, 705, 1.20, 'compile', t, boil, true);
    drawTag(c, 745, 508, '綜合重組 · 非照抄', PAL.orange, '#FFFFFF', 525, boil, 21);

    // 右側：wiki/ 主題知識頁＋雙向連結細線＋index/log 印章
    inkBox(c, 1025, 178, 800, 650, 22, '#FFFDF8', 530, boil, 3.8, PAL.blue, true);
    c.fillStyle = PAL.blue; c.font = `900 26px ${MONO}`; c.textAlign = 'left';
    c.fillText('wiki/ 主題知識書架', 1064, 228);

    const topics = [
      { title: '演示包排期與依賴規則', links: '[[先核來源]] [[週五16:00]]', y: 266, delay: 0.14 },
      { title: '歷史踩坑與核對清單', links: '[[來源核對]] [[禁止覆蓋]]', y: 406, delay: 0.30 },
    ];
    topics.forEach((tp, idx) => {
      const k = easeOut(norm(p, tp.delay, tp.delay + 0.18));
      c.save(); c.globalAlpha = k;
      inkBox(c, 1064, tp.y, 720, 112, 16, PAL.blueSoft, 535 + idx, boil, 2.8, PAL.blue, false);
      c.fillStyle = PAL.ink; c.font = `800 26px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(tp.title, 1094, tp.y + 38);
      c.fillStyle = PAL.blue; c.font = `700 21px ${MONO}`;
      c.fillText(`雙向連結：${tp.links}`, 1094, tp.y + 80);
      c.restore();
    });
    // 兩張知識卡之間的雙向細線
    inkLine(c, 1720, 378, 1720, 406, 539, boil, 3, PAL.orange);

    // 底部：index.md + log.md 蓋章 + 「事實｜推斷｜未知」三欄章
    const stampK = easeBack(norm(p, 0.48, 0.68));
    if (stampK > 0.01) {
      c.save(); c.globalAlpha = clamp(stampK);
      inkBox(c, 1064, 548, 344, 108, 16, PAL.goldSoft, 540, boil, 2.6);
      c.fillStyle = '#9A6315'; c.font = `900 22px ${MONO}`; c.textAlign = 'left';
      c.fillText('index.md ✓ 已更新導航', 1088, 588);
      c.fillStyle = PAL.inkSoft; c.font = `700 19px ${FONT}`;
      c.fillText('只列真實存在之知識頁', 1088, 626);

      inkBox(c, 1440, 548, 344, 108, 16, '#EFE9F7', 541, boil, 2.6);
      c.fillStyle = '#5D448A'; c.font = `900 22px ${MONO}`; c.textAlign = 'left';
      c.fillText('log.md ✓ 已蓋日期章', 1464, 588);
      c.fillStyle = PAL.inkSoft; c.font = `700 19px ${FONT}`;
      c.fillText('2026-12-17 編譯完成', 1464, 626);
      c.restore();
    }

    const triK = easeBack(norm(p, 0.64, 0.82));
    if (triK > 0.01) {
      c.save();
      c.translate(1424, 744); c.scale(triK, triK);
      inkBox(c, -360, -40, 720, 80, 18, PAL.ink, 545, boil, 3, PAL.ink, true);
      c.fillStyle = '#FAF5EA'; c.font = `900 27px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('✓ 事實   |   💡 推斷   |   ❓ 未知（不硬編）', 0, 2);
      c.restore();
    }
  }

  // S06: 打破迷思：圖譜有線，不等於 AI 讀過正文
  function sceneGraphTruth(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 6, 9, '圖譜有線，不等於讀過正文', '破除迷思', p, boil);

    // 大型手繪筆記本外框，裡面嵌著深藍發光 Obsidian 圖譜星雲！
    inkBox(c, 120, 158, 1140, 690, 24, '#FFFDF8', 550, boil, 4, PAL.ink, true);
    inkBox(c, 152, 190, 1076, 626, 18, PAL.night, 551, boil, 3, PAL.blue, false);

    // 星雲節點與發光絲線
    const nodes = [
      { x: 350, y: 340, r: 22, col: '#69B3E7', label: 'index.md' },
      { x: 640, y: 295, r: 26, col: '#F2A65A', label: '排期與依賴' },
      { x: 960, y: 350, r: 20, col: '#7AD1B8', label: 'raw/工作約定' },
      { x: 450, y: 540, r: 18, col: '#B59DF0', label: '歷史復盤' },
      { x: 780, y: 520, r: 24, col: '#F2A65A', label: '演示包正文' },
      { x: 1030, y: 590, r: 17, col: '#69B3E7', label: 'log.md' },
      { x: 310, y: 690, r: 15, col: '#7AD1B8', label: 'Agent.md' },
      { x: 620, y: 710, r: 16, col: '#B59DF0', label: '來源核對' },
    ];
    const edges = [[0,1],[1,2],[0,3],[1,4],[4,2],[3,4],[4,5],[0,6],[3,7],[4,7]];
    edges.forEach(([a, b], idx) => {
      const na = nodes[a], nb = nodes[b];
      const activePath = p > 0.62 && (idx === 0 || idx === 3 || idx === 4);
      c.save();
      c.strokeStyle = activePath ? '#F6D06F' : 'rgba(148, 197, 240, 0.34)';
      c.lineWidth = activePath ? 5 : 2.2;
      c.beginPath(); c.moveTo(na.x, na.y); c.lineTo(nb.x, nb.y); c.stroke();
      c.restore();
    });
    nodes.forEach((n, idx) => {
      const pulse = Math.sin(t * 2.5 + idx) * 4;
      c.fillStyle = n.col + '38';
      c.beginPath(); c.arc(n.x, n.y, n.r + 12 + pulse, 0, Math.PI * 2); c.fill();
      c.fillStyle = n.col;
      c.beginPath(); c.arc(n.x, n.y, n.r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#EBF3FB'; c.font = `700 18px ${FONT}`; c.textAlign = 'center';
      c.fillText(n.label, n.x, n.y + n.r + 22);
    });

    // 後半段沿高亮路徑彈出「真實讀正文 → 回核原文」檢驗卡
    const verifyK = easeBack(norm(p, 0.64, 0.80));
    if (verifyK > 0.01) {
      c.save(); c.translate(710, 680); c.scale(verifyK, verifyK);
      inkBox(c, -295, -52, 590, 104, 16, '#FFFDF7', 555, boil, 3, PAL.green, true);
      c.fillStyle = PAL.green; c.font = `900 24px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('正確流程：讀索引 → 點開正文 → 回源核對 ✓', 0, 2);
      c.restore();
    }

    // 右側：阿哲雙眼閃星星，小艾舉起幽默手寫木牌吐槽！
    drawAZhe(c, 1690, 635, 1.24, p < 0.55 ? 'starry' : 'curious', t, boil, true);
    drawXiaoAi(c, 1410, 665, 1.18, 'salute', t, boil, true);

    const signK = easeBack(norm(p, 0.24, 0.42));
    if (signK > 0.01) {
      c.save();
      c.translate(1540, 325);
      c.rotate(Math.sin(t * 2.4) * 0.03);
      c.scale(signK, signK);
      // 木牌手柄
      inkLine(c, -70, 90, -110, 230, 558, boil, 8, '#8F6A43');
      inkBox(c, -245, -100, 490, 196, 18, PAL.goldSoft, 559, boil, 3.8, PAL.ink, true);
      c.fillStyle = PAL.orange; c.font = `900 22px ${FONT}`; c.textAlign = 'center';
      c.fillText('📢 小艾溫馨提醒', 0, -54);
      c.fillStyle = PAL.ink; c.font = `900 30px ${FONT}`;
      c.fillText('「線是我連的，', 0, 0);
      c.fillText('正文要點開才算讀過喔！」', 0, 46);
      c.restore();
    }
  }

  // S07: 週五臨時砍成 8 分鐘，終於懂取捨
  function sceneRealTaskPivot(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 7, 9, '週五臨時砍成 8 分鐘，終於懂取捨', '實戰糾偏', p, boil);

    // 牆上小掛鐘（週五 10:00）
    inkCircle(c, 220, 250, 64, '#FFFDF7', 560, boil, 3.4);
    inkLine(c, 220, 250, 220, 212, 561, boil, 4);
    inkLine(c, 220, 250, 220 + Math.cos(t * 3) * 38, 250 + Math.sin(t * 3) * 38, 562, boil, 3, PAL.orange);
    drawTag(c, 220, 344, '週五早上', PAL.orangeSoft, PAL.orange, 563, boil, 20);

    // 阿哲微喘跑進來比「8」口述新限制
    const runX = lerp(240, 430, easeOut(norm(p, 0.0, 0.25)));
    drawAZhe(c, runX, 645, 1.32, 'rush-8', t, boil, true);
    drawSpeechBubble(c, 340, 192, 540, 134, 465, 420, ['「小艾！臨時改成 8 分鐘，', '聽眾都沒讀過這本書！」'], '#FFFDF7', 565, boil, 25);

    // 右側：小艾冷靜取捨卡片台
    drawXiaoAi(c, 1015, 650, 1.24, 'compile', t, boil, true);

    // 精選產出提綱卡（1 核心觀點 + 2 附出處實例；多餘支線滑回架上）
    inkBox(c, 1185, 176, 645, 668, 22, '#FFFDF8', 570, boil, 3.8, PAL.blue, true);
    c.fillStyle = PAL.blue; c.font = `900 26px ${FONT}`; c.textAlign = 'left';
    c.fillText('📋 8 分鐘精準取捨提綱', 1225, 228);

    const kept = [
      { tag: '保留 · 核心觀點', title: '把長期記憶留在本地檔案', src: '依據：wiki/核心方法論.md', y: 274, delay: 0.24, bg: PAL.blueSoft, fg: PAL.blue },
      { tag: '保留 · 實例 1', title: '歷史彩排未核對來源踩坑', src: '已核對出處 ✓ raw/歷史復盤.md', y: 422, delay: 0.42, bg: PAL.greenSoft, fg: PAL.green },
      { tag: '保留 · 實例 2', title: '先核來源再凍結畫面鐵律', src: '已核對出處 ✓ raw/工作約定.md', y: 570, delay: 0.58, bg: PAL.greenSoft, fg: PAL.green },
    ];
    kept.forEach((cd, idx) => {
      const k = easeBack(norm(p, cd.delay, cd.delay + 0.16));
      if (k <= 0.01) return;
      c.save();
      c.translate(1507, cd.y + 60); c.scale(k, k); c.translate(-1507, -(cd.y + 60));
      inkBox(c, 1222, cd.y, 570, 122, 16, cd.bg, 575 + idx, boil, 2.8, cd.fg, false);
      c.fillStyle = cd.fg; c.font = `800 18px ${FONT}`; c.textAlign = 'left';
      c.fillText(cd.tag, 1250, cd.y + 30);
      c.fillStyle = PAL.ink; c.font = `900 26px ${FONT}`;
      c.fillText(cd.title, 1250, cd.y + 68);
      c.fillStyle = PAL.inkSoft; c.font = `700 18px ${FONT}`;
      c.fillText(cd.src, 1250, cd.y + 102);
      c.restore();
    });

    // 底部被果斷收起的過長支線提示
    const trimK = easeOut(norm(p, 0.72, 0.88));
    if (trimK > 0.01) {
      c.save(); c.globalAlpha = trimK;
      drawTag(c, 1507, 768, '已主動收起 4 條冗餘支線（非敷衍縮標題）', PAL.goldSoft, '#9A6315', 580, boil, 20);
      c.restore();
    }
  }

  // S08: 挑重點沉澱，不把聊天全倒進去
  function sceneCuratedDeposit(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 8, 9, '挑重點沉澱，不把聊天全倒進去', '最小保存清單', p, boil);

    // 左側超長聊天紙捲滾進來
    const scrollX = lerp(-60, 110, easeOut(norm(p, 0, 0.28)));
    inkBox(c, scrollX, 340, 420, 290, 22, '#F4ECE0', 590, boil, 3.4);
    c.fillStyle = PAL.inkSoft; c.font = `700 22px ${FONT}`; c.textAlign = 'left';
    const chatJunk = ['早安幫我看一下…', '不對重來一次…', '哈哈好喔謝謝…', '試錯草稿 v1 v2…', '（落落長 80 輪對話）'];
    chatJunk.forEach((ln, idx) => c.fillText(ln, scrollX + 32, 396 + idx * 46));
    drawTag(c, scrollX + 210, 310, '整段原始聊天紀錄', PAL.inkSoft, '#FFFFFF', 592, boil, 20);

    // 中央：小艾舉可愛濾網篩濾（半圓濾網內裁切排線，與頭頂燈泡保持充裕呼吸空間）
    drawXiaoAi(c, 840, 705, 1.16, 'compile', t, boil, true);
    const shake = Math.sin(t * 14) * 8;
    // 濾網碗與手把
    c.save();
    c.translate(840 + shake, 355);
    inkLine(c, -135, 0, -218, 22, 594, boil, 8, '#8F6A43');
    c.beginPath(); c.arc(0, 0, 128, 0, Math.PI); c.closePath();
    c.fillStyle = 'rgba(223, 162, 69, 0.22)';
    c.fill();
    c.save();
    c.clip();
    inkHatch(c, -130, 0, 260, 130, 14, 'rgba(37,48,61,0.22)');
    c.restore();
    c.beginPath(); c.arc(0, 0, 128, 0, Math.PI); c.closePath();
    c.strokeStyle = PAL.ink; c.lineWidth = 4; c.stroke();
    c.restore();

    // 飄散的廢話泡泡（確定性軌跡，往右上飄走消散）
    const junkBubbles = ['寒暄', '試錯草稿', '重複貼上', '口誤'];
    junkBubbles.forEach((jb, idx) => {
      const f = (t * 0.42 + idx * 0.25) % 1;
      const bx = 760 + idx * 60 + Math.sin(f * 6 + idx) * 24;
      const by = lerp(335, 165, f);
      c.save(); c.globalAlpha = Math.sin(f * Math.PI) * 0.78;
      inkCircle(c, bx, by, 34, 'rgba(220,233,245,0.55)', 600 + idx, boil, 2, PAL.inkSoft);
      c.fillStyle = PAL.inkSoft; c.font = `700 16px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(jb, bx, by);
      c.restore();
    });

    // 濾網中留下兩顆發光暖金果實 → 落入右側 wiki/ 確認入庫
    const beanMove = easeInOut(norm(p, 0.45, 0.80));
    const b1x = lerp(792, 1360, beanMove), b1y = lerp(418, 365, beanMove);
    const b2x = lerp(888, 1360, beanMove), b2y = lerp(418, 515, beanMove);
    for (const [bx, by, label, idx] of [[b1x, b1y, '1 份確認成果', 0], [b2x, b2y, '1 條複用經驗', 1]]) {
      c.fillStyle = 'rgba(223,162,69,0.28)';
      c.beginPath(); c.arc(bx, by, 44, 0, Math.PI * 2); c.fill();
      inkCircle(c, bx, by, 32, PAL.gold, 610 + idx, boil, 3.2);
      if (beanMove > 0.65) {
        drawTag(c, bx + 150, by, label, PAL.goldSoft, '#9A6315', 614 + idx, boil, 22);
      }
    }

    // 右側：阿哲點頭確認的最小保存清單與書架
    inkBox(c, 1255, 220, 560, 410, 22, '#FFFDF8', 620, boil, 3.6, PAL.green, true);
    c.fillStyle = PAL.green; c.font = `900 25px ${FONT}`; c.textAlign = 'left';
    c.fillText('✓ 最小保存清單（需人確認）', 1292, 274);

    const okK = easeBack(norm(p, 0.62, 0.78));
    if (okK > 0.01) {
      c.save(); c.translate(1535, 590); c.scale(okK, okK);
      drawTag(c, 0, 0, '✓ 確認寫入 wiki/ 並更新索引', PAL.green, '#FFFFFF', 622, boil, 22);
      c.restore();
    }
    drawAZhe(c, 1690, 740, 1.05, 'approve', t, boil, true);
  }

  // S09: 下週一新開空白視窗，記憶依然在線（溫暖擊掌收尾）
  function sceneMondayMagic(c, { time: t, progress: p, boil }) {
    drawSceneHeader(c, 9, 9, '下週一新開視窗，記憶依然在線', '跨會話接續', p, boil);

    // 溫暖週一晨光背景光環
    const sun = c.createRadialGradient(960, 460, 40, 960, 460, 780);
    sun.addColorStop(0, 'rgba(223, 162, 69, 0.24)');
    sun.addColorStop(1, 'rgba(223, 162, 69, 0)');
    c.fillStyle = sun;
    c.fillRect(0, 120, 1920, 820);

    // 上方三站金色麵包屑路徑：Agent.md → index.md → 任務紀錄（免貼舊聊天！）
    const steps = [
      { label: '1. 讀取 Agent.md', x: 460, col: PAL.orange, delay: 0.12 },
      { label: '2. 查詢 index.md', x: 960, col: PAL.blue, delay: 0.24 },
      { label: '3. 讀回最新任務紀錄', x: 1460, col: PAL.green, delay: 0.36 },
    ];
    inkLine(c, 620, 184, 800, 184, 630, boil, 3.5, PAL.gold);
    inkLine(c, 1120, 184, 1300, 184, 631, boil, 3.5, PAL.gold);
    steps.forEach((st, idx) => {
      const k = easeBack(norm(p, st.delay, st.delay + 0.16));
      if (k <= 0.01) return;
      c.save(); c.translate(st.x, 184); c.scale(k, k);
      drawTag(c, 0, 0, st.label, '#FFFDF8', st.col, 634 + idx, boil, 24);
      c.restore();
    });

    // 中央：全新空白對話窗秒速接手卡片（與下方人物保持充足留白）
    inkBox(c, 610, 240, 700, 214, 22, '#FFFDF8', 640, boil, 3.8, PAL.blue, true);
    c.fillStyle = PAL.inkSoft; c.font = `700 21px ${FONT}`; c.textAlign = 'left';
    c.fillText('新對話視窗 #49（零複製貼上）', 648, 282);
    c.fillStyle = PAL.ink; c.font = `800 25px ${FONT}`;
    c.fillText('阿哲：「上次做到哪了？」', 648, 330);

    const ansK = easeOut(norm(p, 0.32, 0.52));
    if (ansK > 0.01) {
      c.save(); c.globalAlpha = ansK;
      inkBox(c, 644, 358, 632, 78, 14, PAL.greenSoft, 642, boil, 2.4, PAL.green, false);
      c.fillStyle = PAL.green; c.font = `800 23px ${FONT}`;
      c.fillText('小艾：「已讀回最新決議、確認稿路徑與下一步 ✓」', 668, 404);
      c.restore();
    }

    // 雙人開心擊掌（呼應 S01 週一早上，與上下方卡片皆零碰觸！）
    drawAZhe(c, 775, 650, 1.06, 'cheers', t, boil, true);
    drawXiaoAi(c, 1110, 665, 1.06, 'cheers', t, boil, true);

    // 擊掌處暖金閃光星芒
    const clapPulse = 0.75 + 0.25 * Math.sin(t * 7);
    c.save();
    c.translate(946, 578);
    c.strokeStyle = PAL.gold; c.lineWidth = 4.5; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.6;
      c.beginPath();
      c.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
      c.lineTo(Math.cos(a) * (32 + clapPulse * 12), Math.sin(a) * (32 + clapPulse * 12));
      c.stroke();
    }
    c.restore();

    // 片尾溫暖收束金句牌（穩居腳下安全區，與字幕區同步錯開）
    const endK = easeBack(norm(p, 0.58, 0.78));
    if (endK > 0.01) {
      c.save(); c.translate(960, 868); c.scale(endK, endK);
      inkBox(c, -490, -38, 980, 76, 38, PAL.ink, 650, boil, 3.2, PAL.ink, true);
      c.fillStyle = '#FFF9EE'; c.font = `900 29px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('把記憶留在檔案裡，讓 AI 成為越合作越懂你的長跑夥伴', 0, 2);
      c.restore();
    }
  }

  // ==================== 場景分派表與管線介面 ====================
  const RENDERERS = {
    'opening-amnesia': sceneOpeningAmnesia,
    'chaos-folders': sceneChaosFolders,
    'house-rules': sceneHouseRules,
    'immutable-raw': sceneImmutableRaw,
    'compile-wiki': sceneCompileWiki,
    'graph-truth': sceneGraphTruth,
    'real-task-pivot': sceneRealTaskPivot,
    'curated-deposit': sceneCuratedDeposit,
    'monday-magic': sceneMondayMagic,
  };

  window.prepareScenes = (t) => {
    globalSeed = Number(t.seed) || 202612;
    paperLayer = buildPaperTexture(t.width, t.height, globalSeed);
    for (const s of t.scenes) {
      if (!RENDERERS[s.id]) throw Error(`未實作的鏡頭繪製函式：${s.id}`);
      if (!s.visual || s.visual.style !== 'ink-paper') {
        throw Error(`${s.id}: 預期 style 為 ink-paper，實際為 ${s.visual?.style}`);
      }
    }
  };

  window.drawScene = (c, args) => {
    const { timeline: t, scene: s, frame, time, progress, width: w, height: h } = args;
    // 1. 鋪上預計算固定暖米白美術紙紋（零閃爍）
    if (paperLayer) c.drawImage(paperLayer, 0, 0);
    else { c.fillStyle = PAL.paper; c.fillRect(0, 0, w, h); }

    // 2. 手繪低頻煮線索引（每 6 幀微變一次，維持溫潤手作動畫感）
    const boil = Math.floor(frame / 6);

    // 3. 執行對應鏡頭繪製
    RENDERERS[s.id](c, { timeline: t, scene: s, frame, time, progress, width: w, height: h, boil });

    // 4. 輕量片尾／片頭進出柔化過場（無重疊鬼影，首尾柔和呼吸）
    const fadeIn = norm(progress, 0, 0.035);
    const fadeOut = s.id === 'monday-magic' ? 1 : 1 - norm(progress, 0.965, 1.0);
    const edgeAlpha = 1 - Math.min(fadeIn, fadeOut);
    if (edgeAlpha > 0.005) {
      c.fillStyle = PAL.paper;
      c.globalAlpha = edgeAlpha * 0.85;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    }

    // 5. 極細底部故事進度筆畫線
    const globalProg = clamp(frame / Math.max(1, t.totalFrames - 1));
    c.fillStyle = 'rgba(37, 48, 61, 0.10)';
    c.fillRect(0, h - 6, w, 6);
    c.fillStyle = PAL.orange;
    c.fillRect(0, h - 6, w * globalProg, 6);
  };
})();
