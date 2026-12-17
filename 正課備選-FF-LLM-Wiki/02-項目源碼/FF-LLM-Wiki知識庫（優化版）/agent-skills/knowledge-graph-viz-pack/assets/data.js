/* ============================================================
   星圖館 · 共享知識圖譜數據
   一個種子隨機(可復現)的 AI 領域知識圖譜:
   8 個領域 · 120 個節點 · ~340 條邊 · 附帶層次結構
   ============================================================ */
window.KG = (() => {
  // -- 可復現隨機數 (mulberry32) --
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // -- 已通過 dataviz 六項校驗的暗色分類調色板 --
  const DOMAINS = [
    { id: 'llm',        name: '大模型',   en: 'LLM',        color: '#0891b2' },
    { id: 'agent',      name: '智能體',   en: 'AGENT',      color: '#d97706' },
    { id: 'multimodal', name: '多模態',   en: 'MULTIMODAL', color: '#d946ef' },
    { id: 'theory',     name: '基礎理論', en: 'THEORY',     color: '#65a30d' },
    { id: 'compute',    name: '算力硬件', en: 'COMPUTE',    color: '#3b82f6' },
    { id: 'data',       name: '數據工程', en: 'DATA',       color: '#ea580c' },
    { id: 'safety',     name: '安全對齊', en: 'SAFETY',     color: '#0d9488' },
    { id: 'app',        name: '行業應用', en: 'APPS',       color: '#f43f5e' },
  ];

  const CONCEPTS = [
    /* llm */        ['Transformer', '注意力機制', 'MoE 混合專家', 'RLHF', '思維鏈 CoT', 'Scaling Laws', '湧現能力', '上下文窗口', 'LoRA 微調', '模型量化', 'KV Cache', '推理加速', '開源權重', '指令跟隨'],
    /* agent */      ['ReAct 框架', '工具調用', '任務規劃', '長期記憶', '多智能體協作', 'MCP 協議', '代碼智能體', '計算機操作', '自我反思', '工作流編排', '沙箱執行', '環境反饋', '角色扮演', 'A2A 通信'],
    /* multimodal */ ['視覺編碼器', 'CLIP 對比學習', '擴散模型', '視頻生成', '語音識別', '語音合成', '圖文對齊', 'OCR 理解', '具身感知', '世界模型', '3D 重建', '跨模態檢索', '手勢交互', '音樂生成'],
    /* theory */     ['反向傳播', '梯度下降', '信息論', '貝葉斯推斷', '流形假設', '泛化理論', '損失景觀', '過參數化', '核方法', '因果推斷', '博弈論', '最優傳輸', '壓縮即智能', '免費午餐定理'],
    /* compute */    ['GPU 集群', 'TPU', '張量並行', '流水線並行', 'NVLink 互連', 'HBM 顯存', '液冷數據中心', '推理芯片', 'FP8 訓練', '算子融合', '編譯優化', '存算一體', '光互連', '芯粒 Chiplet'],
    /* data */       ['網頁爬取', '數據去重', '合成數據', '數據配比', '標註眾包', '向量數據庫', 'RAG 檢索增強', '知識圖譜', '數據飛輪', '清洗管線', '版權過濾', '多語言語料', '代碼語料', '課程學習'],
    /* safety */     ['對齊稅', '紅隊測試', '越獄攻擊', '可解釋性', '機制可解釋', '憲法式 AI', '價值對齊', '幻覺抑制', '水印溯源', '評估基準', '安全護欄', '隱私計算', '模型審計', '災難性風險'],
    /* app */        ['編程助手', '醫療診斷', '藥物發現', '法律諮詢', '金融風控', '教育輔導', '自動駕駛', '機器人', '遊戲 NPC', '內容創作', '科學發現', '客服系統', '搜索引擎', '辦公協同'],
  ];

  // -- 節點:每個領域 1 個樞紐 + 14 個概念 = 120 --
  const nodes = [];
  DOMAINS.forEach((d, di) => {
    nodes.push({ id: d.id, name: d.name, en: d.en, domain: di, hub: true });
    CONCEPTS[di].forEach((c, ci) => {
      nodes.push({ id: d.id + '-' + ci, name: c, domain: di, hub: false });
    });
  });
  const byId = Object.fromEntries(nodes.map((n, i) => (n.index = i, [n.id, n])));

  // -- 邊 --
  const rand = mulberry32(20260714);
  const links = [];
  const seen = new Set();
  function addLink(a, b, w) {
    if (a === b) return;
    const key = a < b ? a + '|' + b : b + '|' + a;
    if (seen.has(key)) return;
    seen.add(key);
    links.push({ source: a, target: b, weight: w || 1 });
  }

  DOMAINS.forEach((d, di) => {
    const ids = CONCEPTS[di].map((_, ci) => d.id + '-' + ci);
    ids.forEach(id => addLink(d.id, id, 2));                    // 樞紐輻射
    ids.forEach((id, i) => {                                    // 域內隨機互聯
      const n = 1 + Math.floor(rand() * 2);
      for (let k = 0; k < n; k++) addLink(id, ids[Math.floor(rand() * ids.length)], 1);
    });
  });

  // 精選跨領域關聯(讓圖譜有真實語義)
  [
    ['llm-3', 'safety-6'],   // RLHF ↔ 價值對齊
    ['llm-0', 'theory-0'],   // Transformer ↔ 反向傳播
    ['llm-5', 'compute-0'],  // Scaling Laws ↔ GPU 集群
    ['llm-5', 'data-3'],     // Scaling Laws ↔ 數據配比
    ['llm-9', 'compute-7'],  // 模型量化 ↔ 推理芯片
    ['llm-11', 'compute-9'], // 推理加速 ↔ 算子融合
    ['agent-1', 'app-0'],    // 工具調用 ↔ 編程助手
    ['agent-5', 'llm-13'],   // MCP ↔ 指令跟隨
    ['agent-6', 'data-12'],  // 代碼智能體 ↔ 代碼語料
    ['agent-4', 'theory-10'],// 多智能體 ↔ 博弈論
    ['multimodal-2', 'app-9'],  // 擴散模型 ↔ 內容創作
    ['multimodal-9', 'app-6'],  // 世界模型 ↔ 自動駕駛
    ['multimodal-8', 'app-7'],  // 具身感知 ↔ 機器人
    ['multimodal-1', 'data-5'], // CLIP ↔ 向量數據庫
    ['theory-9', 'app-10'],  // 因果推斷 ↔ 科學發現
    ['theory-12', 'llm-6'],  // 壓縮即智能 ↔ 湧現能力
    ['data-6', 'app-12'],    // RAG ↔ 搜索引擎
    ['data-7', 'app-4'],     // 知識圖譜 ↔ 金融風控
    ['data-2', 'safety-7'],  // 合成數據 ↔ 幻覺抑制
    ['safety-3', 'theory-6'],// 可解釋性 ↔ 損失景觀
    ['safety-1', 'agent-10'],// 紅隊測試 ↔ 沙箱執行
    ['safety-9', 'llm-13'],  // 評估基準 ↔ 指令跟隨
    ['compute-8', 'theory-1'],  // FP8 ↔ 梯度下降
    ['compute-6', 'app-11'],    // 液冷數據中心 ↔ 客服系統(算力供給)
    ['app-1', 'safety-12'],  // 醫療診斷 ↔ 模型審計
    ['app-2', 'multimodal-10'], // 藥物發現 ↔ 3D 重建
  ].forEach(([a, b]) => addLink(a, b, 1.5));

  // 少量隨機跨域弱連接
  for (let k = 0; k < 22; k++) {
    const a = nodes[Math.floor(rand() * nodes.length)];
    const b = nodes[Math.floor(rand() * nodes.length)];
    if (a.domain !== b.domain && !a.hub && !b.hub) addLink(a.id, b.id, 0.6);
  }

  // 度數
  const degree = {};
  links.forEach(l => { degree[l.source] = (degree[l.source] || 0) + 1; degree[l.target] = (degree[l.target] || 0) + 1; });
  nodes.forEach(n => n.degree = degree[n.id] || 0);

  // -- 供邊捆綁用的層次結構 --
  const hierarchy = {
    name: 'AI',
    children: DOMAINS.map((d, di) => ({
      name: d.name, id: d.id, domain: di,
      children: CONCEPTS[di].map((c, ci) => ({ name: c, id: d.id + '-' + ci, domain: di })),
    })),
  };

  return { DOMAINS, nodes, links, byId, hierarchy, mulberry32 };
})();
