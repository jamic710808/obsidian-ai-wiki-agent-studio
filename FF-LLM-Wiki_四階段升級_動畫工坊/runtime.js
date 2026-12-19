/* 單一時間軸驅動預覽、旁白、暖墨手繪字幕與離線逐幀導出 */
(async () => {
  const response = await fetch('timeline.json');
  if (!response.ok) throw Error('先編譯 timeline.json');
  const t = await response.json();
  const canvas = document.querySelector('#stage'), ctx = canvas.getContext('2d');
  canvas.width = t.width; canvas.height = t.height;
  document.title = t.title;
  const exportMode = new URLSearchParams(location.search).has('export');
  document.body.classList.toggle('export', exportMode);
  const seek = document.querySelector('#seek'), label = document.querySelector('#time'), audio = document.querySelector('#audio');
  seek.max = t.totalFrames - 1;

  let hasAudio = false;
  if (!exportMode && t.locked) {
    const result = await fetch('audio/mix-master.wav', { method: 'HEAD' });
    if (result.ok) { audio.src = 'audio/mix-master.wav'; hasAudio = true; }
  }
  await document.fonts.ready;
  if (window.prepareScenes) await window.prepareScenes(t);
  window.__filmMeta = { width: t.width, height: t.height, fps: t.fps, totalFrames: t.totalFrames };

  function drawRoundedRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  window.renderFrame = async frame => {
    if (!Number.isInteger(frame) || frame < 0 || frame >= t.totalFrames) throw Error(`frame 越界: ${frame}`);
    const s = t.scenes.find(x => frame >= x.startFrame && frame < x.endFrame);
    if (ctx.reset) ctx.reset(); else canvas.width = canvas.width;
    ctx.save();
    window.drawScene(ctx, {
      timeline: t,
      scene: s,
      frame,
      localFrame: frame - s.startFrame,
      time: (frame - s.startFrame) / t.fps,
      progress: (frame - s.startFrame) / Math.max(1, s.durationFrames - 1),
      width: t.width,
      height: t.height,
    });
    ctx.restore();

    // 底部安全暖墨膠囊字幕（確保與主畫面絕不重疊）
    const cap = t.captions.find(x => frame >= x.startFrame && frame < x.endFrame);
    if (cap) {
      const size = Math.round(Math.min(t.width / 50, t.height / 28)); // 1920x1080 -> 38px 清晰大字
      ctx.save();
      ctx.font = `700 ${size}px 'Microsoft JhengHei', 'Noto Sans TC', 'PingFang TC', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const maxW = t.width * 0.78;
      const chars = Array.from(cap.text), lines = [''];
      for (const ch of chars) {
        const i = lines.length - 1;
        if (ctx.measureText(lines[i] + ch).width > maxW) lines.push(ch);
        else lines[i] += ch;
      }
      const longest = Math.max(...lines.map(l => ctx.measureText(l).width));
      const boxW = Math.min(t.width * 0.86, longest + 76);
      const lineH = size * 1.38;
      const boxH = lines.length * lineH + 26;
      const boxX = (t.width - boxW) * 0.5;
      const boxY = t.height - 34 - boxH;

      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 18);
      ctx.fillStyle = 'rgba(34, 45, 58, 0.92)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(246, 240, 228, 0.35)';
      ctx.stroke();

      ctx.fillStyle = '#FFF9EE';
      lines.forEach((line, i) => {
        ctx.fillText(line, t.width * 0.5, boxY + 13 + lineH * 0.5 + i * lineH);
      });
      ctx.restore();
    }

    if (!exportMode) {
      seek.value = frame;
      label.textContent = `${(frame / t.fps).toFixed(1)} / ${t.durationSeconds.toFixed(1)}s`;
    }
  };

  let playing = false, base = 0, origin = 0;
  function pause() { playing = false; audio.pause(); document.querySelector('#play').textContent = '播放'; }
  async function tick(now) {
    if (!playing) return;
    const seconds = hasAudio ? audio.currentTime : base + (now - origin) / 1000;
    const frame = Math.min(t.totalFrames - 1, Math.floor(seconds * t.fps));
    await window.renderFrame(frame);
    if (frame >= t.totalFrames - 1 || (hasAudio && audio.ended)) { pause(); return; }
    requestAnimationFrame(tick);
  }
  document.querySelector('#play').onclick = async () => {
    if (playing) { pause(); return; }
    if (+seek.value >= t.totalFrames - 1) seek.value = 0;
    base = +seek.value / t.fps; origin = performance.now();
    if (hasAudio) { audio.currentTime = base; await audio.play(); }
    playing = true; document.querySelector('#play').textContent = '暫停'; requestAnimationFrame(tick);
  };
  seek.oninput = () => { pause(); window.renderFrame(+seek.value); };
  await window.renderFrame(0);
  window.__ready = true;
})();
