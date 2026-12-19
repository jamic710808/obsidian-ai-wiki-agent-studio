from __future__ import annotations

from pathlib import Path

PROJ = Path(r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_四階段升級介紹影片")
src = (PROJ / "src" / "composition.html").read_text(encoding="utf-8")

S11B_HTML = """
  <!-- ==================== S11B: 雙進程安全隔離 × 15 家模型供應商（完全體補鏡） ==================== -->
  <section class="scene" id="S11B">
    <div class="bg-grid" data-grid></div>
    <div class="bg-orb-a" data-orba></div>
    <header class="ed-head" id="s11b-head">
      <div>
        <div class="kicker">SECURITY &amp; MODEL ENGINE · DUAL-PROCESS ISOLATION</div>
        <h1>雙進程安全隔離加密守護金鑰，支援十五家模型供應商</h1>
      </div>
      <div class="ed-pill violet">pi-ai Sidecar · AES-256-GCM Vault</div>
    </header>

    <div class="window-frame" style="left:76px;top:156px;width:1040px;height:804px;">
      <div class="window-bar">
        <span class="dot-r"></span><span class="dot-y"></span><span class="dot-g"></span>
        <span class="win-url">http://127.0.0.1:8765/settings · AI 模型服務（pi-ai 多選型 · 連線可用）</span>
      </div>
      <div class="window-body" style="background:#FFFFFF;">
        <img id="s11b-img" src="../assets/screens/settings.png" style="position:absolute;top:-110px;left:-25.5%;width:127.5%;height:auto;display:block;transform-origin:top center;" alt="多模型設定頁實拍">
        <div class="sheen-sweep" id="s11b-sheen"></div>
      </div>
    </div>

    <div class="stat-col" style="right:76px;top:156px;width:696px;">
      <div style="background:#0F172A;border:1.5px solid #334155;border-radius:20px;padding:24px 26px;box-shadow:0 18px 44px rgba(15,23,42,0.16);flex:1.45;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <div>
            <div style="font-size:15px;font-weight:800;color:#38BDF8;letter-spacing:0.06em;">DUAL-PROCESS SECURITY ARCHITECTURE</div>
            <div style="font-size:26px;font-weight:900;color:#F8FAFC;margin-top:4px;">雙進程隔離 ＋ 金鑰全程零明文</div>
          </div>
          <span style="background:rgba(16,185,129,0.2);color:#34D399;border:1px solid rgba(52,211,153,0.4);padding:6px 14px;border-radius:99px;font-size:15px;font-weight:800;">X-Bridge-Token</span>
        </div>

        <svg viewBox="0 0 644 268" style="width:100%;height:268px;">
          <rect x="8" y="20" width="244" height="118" rx="16" fill="rgba(37,99,235,0.22)" stroke="#60A5FA" stroke-width="2.4"/>
          <text x="130" y="56" text-anchor="middle" font-size="20" font-weight="900" fill="#F8FAFC">FastAPI 主服務</text>
          <text x="130" y="84" text-anchor="middle" font-size="16" font-weight="700" fill="#93C5FD">127.0.0.1 : 8765</text>
          <text x="130" y="114" text-anchor="middle" font-size="14" fill="#CBD5E1">SQLite · FTS5 · MCP · 前端</text>

          <line id="s11b-line1" x1="256" y1="79" x2="384" y2="79" stroke="#38BDF8" stroke-width="4" stroke-dasharray="10 7"/>
          <circle id="s11b-pkt1" cx="300" cy="79" r="6" fill="#38BDF8"/>
          <text x="320" y="62" text-anchor="middle" font-size="13" font-weight="800" fill="#7DD3FC">Token 驗證</text>

          <rect x="388" y="20" width="248" height="118" rx="16" fill="rgba(124,58,237,0.24)" stroke="#A78BFA" stroke-width="2.4"/>
          <text x="512" y="56" text-anchor="middle" font-size="20" font-weight="900" fill="#F8FAFC">Node pi-ai 橋接器</text>
          <text x="512" y="84" text-anchor="middle" font-size="16" font-weight="700" fill="#DDD6FE">127.0.0.1 : 8766</text>
          <text x="512" y="114" text-anchor="middle" font-size="14" fill="#E2E8F0">多模型推理 · OAuth 授權</text>

          <line id="s11b-line2" x1="512" y1="140" x2="512" y2="174" stroke="#34D399" stroke-width="4" stroke-dasharray="8 6"/>

          <rect x="8" y="176" width="628" height="78" rx="16" fill="rgba(5,150,105,0.22)" stroke="#34D399" stroke-width="2.4"/>
          <text x="34" y="210" font-size="20" font-weight="900" fill="#ECFDF5">AES-256-GCM 本機加密保險庫（data/ai-vault/）</text>
          <text x="34" y="236" font-size="15" font-weight="600" fill="#A7F3D0">API 金鑰與 OAuth 權杖僅存於後端加密層，前端無法讀取任何明文憑證</text>
        </svg>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;flex:0.85;">
        <div class="info-card" id="s11b-c1">
          <div class="k">高彈性模型選型</div>
          <div class="v blue" style="font-size:30px;">15 家模型供應商</div>
          <div class="d">支援主流 API、自訂相容端點與 OAuth 訂閱授權。</div>
        </div>
        <div class="info-card" id="s11b-c2" style="border-color:#6D28D9;background:#FAF5FF;">
          <div class="k" style="color:#6D28D9;">長文件百萬上下文</div>
          <div class="v violet" style="font-size:30px;">GPT-6 Luna 就緒</div>
          <div class="d" style="color:#4C1D95;">單次可承載上千證據切片，編譯與問答共用設定。</div>
        </div>
      </div>
    </div>
  </section>

  <!-- ==================== S12: 品牌收尾與手機高對比 CTA ==================== -->"""

S11B_JS = """    } else if (b.id === 'S11B') {
      document.getElementById('s11b-img').style.transform = `scale(${lerp(1.0, 1.028, p).toFixed(4)})`;
      document.getElementById('s11b-sheen').style.transform = `translateX(${lerp(-110, 140, p).toFixed(1)}%)`;
      const d = (-lt * 76).toFixed(1);
      document.getElementById('s11b-line1').setAttribute('stroke-dashoffset', d);
      document.getElementById('s11b-line2').setAttribute('stroke-dashoffset', d);
      document.getElementById('s11b-pkt1').setAttribute('cx', lerp(262, 378, (lt * 0.95) % 1).toFixed(1));
      animateCards(['s11b-c1', 's11b-c2'], lt, 28);

    } else if (b.id === 'S12') {"""

anchor_html = "  <!-- ==================== S12: 品牌收尾與手機高對比 CTA ==================== -->"
anchor_trans = "  S11: 'pushLeft',\n  S12: 'pushLeft',"
anchor_js = "    } else if (b.id === 'S12') {"

assert anchor_html in src, "Missing S12 HTML anchor"
assert anchor_trans in src, "Missing S11/S12 TRANS_MODE anchor"
assert anchor_js in src, "Missing S12 JS anchor"

out = (
    src.replace(anchor_html, S11B_HTML)
    .replace(anchor_trans, "  S11: 'pushLeft',\n  S11B: 'pushUp',\n  S12: 'pushLeft',")
    .replace(anchor_js, S11B_JS)
    .replace(
        "<title>FF-LLM-Wiki 四階段升級改造介紹影片 1080p60</title>",
        "<title>FF-LLM-Wiki 完全體 13 鏡介紹影片 1080p60</title>",
    )
)
(PROJ / "src" / "composition_13scenes.html").write_text(out, encoding="utf-8")
print("Generated src/composition_13scenes.html successfully!")
