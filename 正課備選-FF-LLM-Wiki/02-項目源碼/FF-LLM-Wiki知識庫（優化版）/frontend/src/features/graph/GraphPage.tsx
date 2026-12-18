import { useQuery } from "@tanstack/react-query";
import ForceGraph3D, {
  type ForceGraph3DInstance,
  type LinkObject,
  type NodeObject,
} from "3d-force-graph";
import {
  ArrowRight,
  BookOpenText,
  FileText,
  Focus,
  Maximize2,
  MessageSquareText,
  Network,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Vector2, Vector3 } from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { api } from "../../api/client";
import type { GraphDomain, GraphEdge, GraphNode } from "../../api/types";
import { EmptyState, ErrorState, LoadingState } from "../../components/AsyncState";
import { StatusBadge } from "../../components/StatusBadge";
import { useUIStore } from "../../state/ui";

type VisualNode = GraphNode & NodeObject;
type VisualLink = Omit<GraphEdge, "source" | "target"> &
  LinkObject<VisualNode> & {
    source: string | number | VisualNode;
    target: string | number | VisualNode;
  };
type GraphInstance = ForceGraph3DInstance<VisualNode, VisualLink>;

const GRAPH_BACKGROUND = "#04060d";
const ORBIT_RADIUS = 650;

export function GraphPage() {
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<GraphInstance | null>(null);
  const orbitingRef = useRef(true);
  const [query, setQuery] = useState("");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedRelationId, setSelectedRelationId] = useState<string | null>(null);
  const [orbiting, setOrbiting] = useState(true);
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const selectedId = useUIStore((state) => state.graphSelectedId);
  const setSelectedId = useUIStore((state) => state.setGraphSelectedId);
  const selectedDomain = useUIStore((state) => state.graphDomain);
  const setSelectedDomain = useUIStore((state) => state.setGraphDomain);
  const resolvedTheme = useUIStore((state) => state.resolvedTheme);
  const reduceMotion = useUIStore((state) => state.reduceMotion);
  const setChatDraft = useUIStore((state) => state.setChatDraft);

  const graph = useQuery({ queryKey: ["graph"], queryFn: api.graph });
  const selectedKnowledge = useQuery({
    queryKey: ["knowledge-detail", selectedId],
    queryFn: () => api.knowledgeDetail(selectedId!),
    enabled: Boolean(selectedId),
  });
  const selectedRelation = useQuery({
    queryKey: ["relation", selectedRelationId],
    queryFn: () => api.relation(selectedRelationId!),
    enabled: Boolean(selectedRelationId),
  });

  const domainById = useMemo(
    () => new Map((graph.data?.domains ?? []).map((domain) => [domain.id, domain])),
    [graph.data?.domains],
  );
  const nodeById = useMemo(
    () => new Map((graph.data?.nodes ?? []).map((node) => [node.id, node])),
    [graph.data?.nodes],
  );
  const neighbors = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const edge of graph.data?.edges ?? []) {
      const source = endpointId(edge.source);
      const target = endpointId(edge.target);
      if (!map.has(source)) map.set(source, new Set());
      if (!map.has(target)) map.set(target, new Set());
      map.get(source)!.add(target);
      map.get(target)!.add(source);
    }
    return map;
  }, [graph.data?.edges]);

  const visualGraph = useMemo(() => {
    if (!graph.data) return { nodes: [] as VisualNode[], links: [] as VisualLink[] };
    return {
      nodes: graph.data.nodes.map((node) => ({ ...node } as VisualNode)),
      links: graph.data.edges.map((edge) => ({
        ...edge,
        source: endpointId(edge.source),
        target: endpointId(edge.target),
      } as VisualLink)),
    };
  }, [graph.data]);

  const filteredData = useMemo(() => {
    if (!graph.data) return { nodes: [] as VisualNode[], links: [] as VisualLink[] };
    const normalized = query.trim().toLocaleLowerCase();
    const directMatches = new Set(
      graph.data.nodes
        .filter((node) => !normalized || `${node.name} ${node.summary} ${node.type}`.toLocaleLowerCase().includes(normalized))
        .map((node) => node.id),
    );
    const visibleIds = new Set<string>();
    for (const node of graph.data.nodes) {
      if (selectedDomain && node.domainId !== selectedDomain) continue;
      if (
        !normalized ||
        directMatches.has(node.id) ||
        Array.from(neighbors.get(node.id) ?? []).some((id) => directMatches.has(id))
      ) {
        visibleIds.add(node.id);
      }
    }
    return {
      nodes: visualGraph.nodes.filter((node) => visibleIds.has(node.id)),
      links: visualGraph.links.filter(
        (edge) => visibleIds.has(endpointId(edge.source)) && visibleIds.has(endpointId(edge.target)),
      ),
    };
  }, [graph.data, neighbors, query, selectedDomain, visualGraph]);

  useEffect(() => {
    orbitingRef.current = orbiting;
  }, [orbiting]);

  useEffect(() => {
    const instance = graphRef.current;
    if (!instance) return;
    applyGraphStyling(instance, domainById, nodeById, particlesEnabled && !reduceMotion, hoveredId ?? selectedId);
    instance.refresh();
  }, [domainById, hoveredId, nodeById, particlesEnabled, reduceMotion, selectedId]);

  useEffect(() => {
    if (!reduceMotion) return;
    setOrbiting(false);
    setParticlesEnabled(false);
  }, [reduceMotion]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !graph.data || graph.data.nodes.length === 0) return;

    setRenderError(null);
    stage.replaceChildren();
    let bloomPass: UnrealBloomPass | null = null;
    let destroyed = false;
    let orbitAngle = 0;

    try {
      const createGraph = ForceGraph3D as unknown as () => (element: HTMLElement) => GraphInstance;
      const instance = createGraph()(stage);
      graphRef.current = instance;
      instance
        .width(Math.max(stage.clientWidth, 640))
        .height(Math.max(stage.clientHeight, 560))
        .backgroundColor(GRAPH_BACKGROUND)
        .showNavInfo(false)
        .nodeLabel((node) => nodeTooltip(node, domainById.get(node.domainId)))
        .nodeResolution(16)
        .nodeOpacity(0.92)
        .linkLabel((link) => linkTooltip(link))
        .linkOpacity(0.28)
        .linkDirectionalParticleWidth(1.6)
        .linkDirectionalParticleSpeed(0.006)
        .linkDirectionalParticleOffset((link) => seededFraction(`${graph.data!.layoutSeed}:${link.relationId}`))
        .linkDirectionalParticleResolution(6)
        .d3AlphaDecay(0.025)
        .d3VelocityDecay(0.32)
        .warmupTicks(80)
        .cooldownTicks(reduceMotion ? 60 : 220)
        .enableNodeDrag(!reduceMotion)
        .onNodeHover((node) => setHoveredId(node?.id ?? null))
        .onNodeClick((node) => {
          orbitingRef.current = false;
          setOrbiting(false);
          setSelectedRelationId(null);
          setSelectedId(node.id);
          focusNode(node, instance);
        })
        .onLinkClick((link) => {
          orbitingRef.current = false;
          setOrbiting(false);
          setSelectedId(null);
          setSelectedRelationId(link.relationId);
        })
        .onBackgroundClick(() => {
          setSelectedId(null);
          setSelectedRelationId(null);
        });

      applyGraphStyling(instance, domainById, nodeById, particlesEnabled && !reduceMotion, hoveredId ?? selectedId);
      instance.graphData(filteredData);
      const charge = instance.d3Force("charge");
      if (charge?.strength) charge.strength(-42);

      const renderer = instance.renderer();
      renderer.info.autoReset = false;

      bloomPass = new UnrealBloomPass(
        new Vector2(Math.max(stage.clientWidth, 640), Math.max(stage.clientHeight, 560)),
        1.3,
        0.6,
        0.15,
      );
      const composer = instance.postProcessingComposer();
      composer.addPass(bloomPass);
      instance.resumeAnimation();
      stage.dataset.bloomEnabled = "true";
      stage.dataset.nodeCount = String(filteredData.nodes.length);
      stage.dataset.linkCount = String(filteredData.links.length);

      instance.cameraPosition({ x: 0, y: 36, z: ORBIT_RADIUS });
      aimGraphCamera(instance, { x: 0, y: 0, z: 0 });

      const recordRenderState = () => {
        if (destroyed) return;
        let sceneObjects = 0;
        let meshObjects = 0;
        let visibleMeshObjects = 0;
        instance.scene().traverse((object) => {
          sceneObjects += 1;
          if ("isMesh" in object && object.isMesh) {
            meshObjects += 1;
            if (object.visible) visibleMeshObjects += 1;
          }
        });
        const liveNodes = instance.graphData().nodes;
        const positionedNodes = liveNodes.filter(
          (node) => Number.isFinite(node.x) && Number.isFinite(node.y) && Number.isFinite(node.z),
        );
        const maxNodeRadius = positionedNodes.reduce(
          (maximum, node) => Math.max(maximum, Math.hypot(node.x ?? 0, node.y ?? 0, node.z ?? 0)),
          0,
        );
        const camera = instance.cameraPosition();
        const cameraWithTarget = camera as typeof camera & { lookAt?: { x: number; y: number; z: number } };
        const projectedNodes = positionedNodes.map((node) => instance.graph2ScreenCoords(node.x!, node.y!, node.z!));
        const onScreenNodes = projectedNodes.filter(
          (point) => Number.isFinite(point.x) && Number.isFinite(point.y) && point.x >= 0 && point.x <= stage.clientWidth && point.y >= 0 && point.y <= stage.clientHeight,
        ).length;
        const nodesInFrustum = positionedNodes.filter((node) => {
          const projected = new Vector3(node.x!, node.y!, node.z!).project(instance.camera());
          return projected.x >= -1 && projected.x <= 1 && projected.y >= -1 && projected.y <= 1 && projected.z >= -1 && projected.z <= 1;
        }).length;
        const contextLost = renderer.getContext().isContextLost();
        stage.dataset.sceneObjects = String(sceneObjects);
        stage.dataset.sceneVisible = String(instance.scene().visible);
        stage.dataset.meshObjects = String(meshObjects);
        stage.dataset.visibleMeshObjects = String(visibleMeshObjects);
        stage.dataset.sceneChildren = instance.scene().children.map((child) => `${child.type}:${child.visible}`).join(",");
        stage.dataset.positionedNodes = String(positionedNodes.length);
        stage.dataset.onScreenNodes = String(onScreenNodes);
        stage.dataset.nodesInFrustum = String(nodesInFrustum);
        stage.dataset.maxNodeRadius = maxNodeRadius.toFixed(2);
        stage.dataset.cameraDistance = Math.hypot(camera.x, camera.y, camera.z).toFixed(2);
        stage.dataset.cameraTarget = cameraWithTarget.lookAt ? `${cameraWithTarget.lookAt.x.toFixed(2)},${cameraWithTarget.lookAt.y.toFixed(2)},${cameraWithTarget.lookAt.z.toFixed(2)}` : "unknown";
        stage.dataset.renderCalls = String(renderer.info.render.calls);
        stage.dataset.renderTriangles = String(renderer.info.render.triangles);
        stage.dataset.contextLost = String(contextLost);
        stage.dataset.ready = sceneObjects > 100 && positionedNodes.length === liveNodes.length && renderer.info.render.calls > 0 && !contextLost ? "true" : "false";
      };
      const renderTimers = [
        window.setTimeout(recordRenderState, 1800),
        window.setTimeout(recordRenderState, 3600),
      ];

      const resizeObserver = new ResizeObserver(([entry]) => {
        const width = Math.max(640, entry.contentRect.width);
        const height = Math.max(560, entry.contentRect.height);
        instance.width(width).height(height);
      });
      resizeObserver.observe(stage);

      const stopOrbit = () => {
        if (!orbitingRef.current) return;
        orbitingRef.current = false;
        setOrbiting(false);
      };
      stage.addEventListener("pointerdown", stopOrbit);
      stage.addEventListener("wheel", stopOrbit, { passive: true });

      const orbitTimer = window.setInterval(() => {
        if (!orbitingRef.current || reduceMotion) return;
        instance.cameraPosition({
          x: ORBIT_RADIUS * Math.sin(orbitAngle),
          y: 92 * Math.sin(orbitAngle * 0.35),
          z: ORBIT_RADIUS * Math.cos(orbitAngle),
        });
        aimGraphCamera(instance, { x: 0, y: 0, z: 0 });
        orbitAngle += Math.PI / 700;
      }, 25);

      return () => {
        destroyed = true;
        renderTimers.forEach(window.clearTimeout);
        window.clearInterval(orbitTimer);
        resizeObserver.disconnect();
        stage.removeEventListener("pointerdown", stopOrbit);
        stage.removeEventListener("wheel", stopOrbit);
        if (bloomPass) {
          instance.postProcessingComposer().removePass(bloomPass);
          bloomPass.dispose();
        }
        instance._destructor();
        graphRef.current = null;
        stage.replaceChildren();
      };
    } catch (error) {
      graphRef.current = null;
      setRenderError(error instanceof Error ? error.message : "圖譜渲染器未能啟動");
      return undefined;
    }
  }, [graph.data?.snapshotId, resolvedTheme]);

  useEffect(() => {
    const instance = graphRef.current;
    const stage = stageRef.current;
    if (!instance || !stage) return;
    instance.graphData(filteredData);
    applyGraphStyling(instance, domainById, nodeById, particlesEnabled && !reduceMotion, hoveredId ?? selectedId);
    stage.dataset.nodeCount = String(filteredData.nodes.length);
    stage.dataset.linkCount = String(filteredData.links.length);
    const reheatTimer = window.setTimeout(() => {
      if (graphRef.current === instance) instance.d3ReheatSimulation();
    }, 30);
    const fitTimer = window.setTimeout(() => {
      if (!orbitingRef.current && filteredData.nodes.length) instance.zoomToFit(700, 72);
    }, 550);
    return () => {
      window.clearTimeout(reheatTimer);
      window.clearTimeout(fitTimer);
    };
  }, [domainById, filteredData, nodeById, particlesEnabled, reduceMotion]);

  useEffect(() => {
    if (!selectedId || !graphRef.current) return;
    orbitingRef.current = false;
    setOrbiting(false);
    const timer = window.setTimeout(() => {
      const node = visualGraph.nodes.find((item) => item.id === selectedId);
      if (node?.x == null || node.y == null || node.z == null) return;
      focusNode(node, graphRef.current!);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [selectedId, visualGraph.nodes]);

  const resetView = () => {
    setSelectedId(null);
    setSelectedRelationId(null);
    setSelectedDomain(null);
    setQuery("");
    if (!reduceMotion) {
      orbitingRef.current = true;
      setOrbiting(true);
    } else {
      graphRef.current?.zoomToFit(700, 72);
    }
  };

  const fitView = () => {
    orbitingRef.current = false;
    setOrbiting(false);
    graphRef.current?.zoomToFit(700, 72);
  };

  const panelOpen = Boolean(selectedId || selectedRelationId);
  return (
    <div className={`graph-page graph-page--${resolvedTheme}${panelOpen ? " graph-page--panel" : ""}`}>
      <div className="graph-stage" ref={stageRef} aria-label="三維知識關係圖譜" />
      <div className="graph-stars" aria-hidden="true" />
      <div className="graph-scanline" aria-hidden="true" />

      {graph.isLoading ? <div className="graph-state"><LoadingState label="正在載入知識關係" /></div> : null}
      {graph.isError ? <div className="graph-state"><ErrorState message={graph.error.message} onRetry={() => graph.refetch()} /></div> : null}
      {renderError ? <div className="graph-state"><ErrorState message={renderError} /></div> : null}
      {!graph.isLoading && !graph.isError && graph.data && graph.data.nodes.length === 0 ? (
        <div className="graph-state">
          <EmptyState
            icon={<Network size={22} />}
            title="此工作區尚無知識圖譜"
            description="請先前往資料管理匯入原始檔案並確認發佈知識版本，系統將自動建立三維關聯圖譜。"
            action={
              <button className="button button--primary" type="button" onClick={() => navigate("/sources")}>
                前往資料管理
              </button>
            }
          />
        </div>
      ) : null}

      <header className="graph-hud graph-hud--top">
        <div className="graph-title">
          <span className="graph-kicker">目前知識版本 · 關係視覺化</span>
          <h1>知識關係<em>圖譜</em></h1>
          <p>拖曳旋轉視角，滾輪縮放；選擇節點可閱讀知識內容、檢視來源依據或繼續提問。</p>
        </div>
        <div className="graph-hud__tools">
          <label className="graph-search">
            <Search size={15} />
            <input
              aria-label="搜尋知識節點"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜尋節點或內容"
            />
            {query ? <button onClick={() => setQuery("")} type="button" aria-label="清除搜尋"><X size={14} /></button> : null}
          </label>
          <div className="graph-toolbar">
            <button onClick={fitView} type="button" title="適應畫布" aria-label="適應畫布"><Maximize2 size={16} /></button>
            <button onClick={resetView} type="button" title="重置視圖" aria-label="重置視圖"><RotateCcw size={16} /></button>
          </div>
        </div>
      </header>

      <div className="graph-legend" aria-label="知識領域篩選">
        <button className={!selectedDomain ? "is-active" : ""} type="button" onClick={() => setSelectedDomain(null)}>
          <i className="graph-legend__all" />全部 <small>{graph.data?.nodes.length ?? 0}</small>
        </button>
        {graph.data?.domains.map((domain) => (
          <button
            className={selectedDomain === domain.id ? "is-active" : ""}
            key={domain.id}
            type="button"
            onClick={() => setSelectedDomain(selectedDomain === domain.id ? null : domain.id)}
            style={{ "--domain-color": domain.color } as React.CSSProperties}
          >
            <i />{domain.name}<small>{graph.data.nodes.filter((node) => node.domainId === domain.id).length}</small>
          </button>
        ))}
      </div>

      <div className="graph-readout">
        <div>
          <strong>{filteredData.nodes.length}</strong> 個節點
          <span>·</span>
          <strong>{filteredData.links.length}</strong> 條關係
          {graph.data?.snapshotId ? <><span>·</span><b>知識版本 {graph.data.snapshotId}</b></> : null}
        </div>
        <div className="graph-controls">
          <button
            className={orbiting ? "is-active" : ""}
            type="button"
            disabled={reduceMotion}
            onClick={() => setOrbiting((value) => !value)}
          >
            {orbiting ? <Pause size={13} /> : <Play size={13} />}{orbiting ? "停止旋轉" : "自動旋轉"}
          </button>
          <button
            className={particlesEnabled ? "is-active" : ""}
            type="button"
            disabled={reduceMotion}
            onClick={() => setParticlesEnabled((value) => !value)}
          >
            <Sparkles size={13} />關係流動
          </button>
        </div>
      </div>

      {!graph.isLoading && !renderError && (graph.data?.nodes.length ?? 0) > 0 && filteredData.nodes.length === 0 ? (
        <div className="graph-empty">
          <Search size={22} />
          <strong>沒有匹配的知識節點</strong>
          <span>調整搜尋內容或領域篩選。</span>
          <button onClick={resetView} type="button">清除篩選</button>
        </div>
      ) : null}

      {panelOpen ? (
        <aside className="graph-detail-panel">
          <button className="graph-detail-panel__close" type="button" onClick={() => { setSelectedId(null); setSelectedRelationId(null); }} aria-label="關閉詳情"><X size={17} /></button>
          {selectedId ? (
            selectedKnowledge.isLoading ? <LoadingState label="正在讀取節點資訊" /> : selectedKnowledge.data ? <NodePanel
              node={nodeById.get(selectedId)}
              domain={domainById.get(nodeById.get(selectedId)?.domainId ?? "")}
              detail={selectedKnowledge.data}
              onFocus={() => { const node = visualGraph.nodes.find((item) => item.id === selectedId); if (node && graphRef.current) focusNode(node, graphRef.current); }}
              onRead={() => navigate(`/knowledge/${selectedId}`)}
              onAsk={() => { setChatDraft(`請結合來源說明“${selectedKnowledge.data.title}”的核心內容、適用範圍和相關規則。`); navigate("/"); }}
              onRelated={(id) => { setSelectedDomain(null); setSelectedId(id); }}
            /> : <ErrorState message={selectedKnowledge.error?.message ?? "節點內容不可用"} />
          ) : null}
          {selectedRelationId ? (
            selectedRelation.isLoading ? <LoadingState label="正在讀取關係依據" /> : selectedRelation.data ? <RelationPanel relation={selectedRelation.data} onSelect={(id) => { setSelectedRelationId(null); setSelectedDomain(null); setSelectedId(id); }} onSource={(sourceId, versionId) => navigate(`/sources?source=${encodeURIComponent(sourceId)}&version=${encodeURIComponent(versionId)}`)} /> : <ErrorState message={selectedRelation.error?.message ?? "關係內容不可用"} />
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}

function applyGraphStyling(
  instance: GraphInstance,
  domainById: Map<string, GraphDomain>,
  nodeById: Map<string, GraphNode>,
  particlesEnabled: boolean,
  focusId: string | null,
) {
  instance
    .nodeColor((node) => domainById.get(node.domainId)?.color ?? "#0891b2")
    .nodeVal((node) => {
      const base = node.hub ? 14 : 1.5 + node.degree * 0.6;
      return node.id === focusId ? base * 1.75 : base;
    })
    .linkColor((link) => {
      const sourceId = endpointId(link.source);
      const source = nodeById.get(sourceId);
      return domainById.get(source?.domainId ?? "")?.color ?? "#0891b2";
    })
    .linkWidth((link) => {
      const connected = focusId && (endpointId(link.source) === focusId || endpointId(link.target) === focusId);
      return connected ? 2.1 : link.weight >= 2 ? 1.2 : 0.4;
    })
    .linkDirectionalParticles((link) => {
      if (!particlesEnabled || !link.directed) return 0;
      const connected = focusId && (endpointId(link.source) === focusId || endpointId(link.target) === focusId);
      return connected ? 5 : link.weight >= 1.5 ? 3 : 1;
    })
    .linkDirectionalParticleColor((link) => {
      const sourceId = endpointId(link.source);
      const source = nodeById.get(sourceId);
      return domainById.get(source?.domainId ?? "")?.color ?? "#0891b2";
    });
}

function NodePanel({ node, domain, detail, onFocus, onRead, onAsk, onRelated }: { node?: GraphNode; domain?: GraphDomain; detail: Awaited<ReturnType<typeof api.knowledgeDetail>>; onFocus: () => void; onRead: () => void; onAsk: () => void; onRelated: (id: string) => void }) {
  return <div className="node-panel"><div className="node-panel__symbol" style={{ color: domain?.color, boxShadow: `0 0 40px ${domain?.color ?? "transparent"}` }}><Network size={24} /></div><span className="eyebrow">{domain?.name ?? detail.domain} · {detail.type}</span><h2>{detail.title}</h2><p>{detail.summary}</p><div className="node-panel__meta"><StatusBadge status={detail.reviewStatus} /><span>{node?.degree ?? detail.relations.length} 條關係</span><span>{detail.sourceCount} 個來源</span></div><div className="node-panel__actions"><button className="button button--primary" onClick={onRead} type="button"><BookOpenText size={15} />閱讀知識頁面</button><button className="button button--secondary" onClick={onAsk} type="button"><MessageSquareText size={15} />圍繞它提問</button><button className="button button--ghost" onClick={onFocus} type="button"><Focus size={15} />聚焦節點</button></div><section><header><strong>來源依據</strong><span>{detail.evidence.length}</span></header>{detail.evidence.slice(0, 3).map((evidence) => <div className="node-evidence" key={evidence.evidenceId}><FileText size={14} /><div><strong>{evidence.sourceTitle}</strong><p>{evidence.quote}</p></div></div>)}</section><section><header><strong>直接關聯</strong><span>{detail.relations.length}</span></header><div className="node-relations">{detail.relations.slice(0, 10).map((relation) => relation.relatedKnowledge ? <button key={relation.relationId} onClick={() => onRelated(relation.relatedKnowledge!.knowledgeId)} type="button"><i style={{ backgroundColor: domain?.color ?? "#0891b2" }} /><div><strong>{relation.relatedKnowledge.title}</strong><small>{relation.type}</small></div><ArrowRight size={13} /></button> : null)}</div></section></div>;
}

function RelationPanel({ relation, onSelect, onSource }: { relation: Awaited<ReturnType<typeof api.relation>>; onSelect: (id: string) => void; onSource: (sourceId: string, versionId: string) => void }) {
  return <div className="relation-panel"><div className="relation-panel__icon"><Network size={23} /></div><span className="eyebrow">知識關係</span><h2>{relation.type}</h2><div className="relation-endpoints"><button onClick={() => onSelect(relation.source.knowledgeId)} type="button"><span>起點</span><strong>{relation.source.title}</strong></button><div><i />{relation.directed ? <ArrowRight size={17} /> : <Network size={17} />}<small>{relation.directed ? "有向關係" : "雙向關係"}</small></div><button onClick={() => onSelect(relation.target.knowledgeId)} type="button"><span>終點</span><strong>{relation.target.title}</strong></button></div><div className="node-panel__meta"><StatusBadge status={relation.reviewStatus} /><span>權重 {relation.weight.toFixed(1)}</span><span>{relation.evidence.length} 個依據</span></div><section><header><strong>關係依據</strong><span>{relation.evidence.length}</span></header>{relation.evidence.map((evidence) => <button className="relation-evidence" key={evidence.evidenceId} type="button" onClick={() => onSource(evidence.sourceId, evidence.sourceVersionId)}><FileText size={15} /><div><strong>{evidence.sourceTitle}</strong><p>{evidence.quote}</p></div><ArrowRight size={13} /></button>)}</section></div>;
}

function focusNode(node: VisualNode, graph: GraphInstance) {
  const distance = 92;
  const x = node.x ?? 0;
  const y = node.y ?? 0;
  const z = node.z ?? 0;
  const length = Math.hypot(x, y, z);
  const camera = length < 1
    ? { x: 0, y: 0, z: distance }
    : { x: x * (1 + distance / length), y: y * (1 + distance / length), z: z * (1 + distance / length) };
  aimGraphCamera(graph, { x, y, z });
  graph.cameraPosition(camera, { x, y, z }, 1200);
}

function aimGraphCamera(graph: GraphInstance, target: { x: number; y: number; z: number }) {
  const controls = graph.controls() as { target?: Vector3; update?: () => void };
  if (controls.target) controls.target.set(target.x, target.y, target.z);
  graph.camera().lookAt(target.x, target.y, target.z);
  graph.camera().updateMatrixWorld();
  controls.update?.();
}

function nodeTooltip(node: VisualNode, domain?: GraphDomain) {
  return `<div class="graph-node-tip" style="--tip-color:${domain?.color ?? "#0891b2"}"><b>${escapeHtml(node.name)}</b><small>${escapeHtml(domain?.name ?? node.domainId)} · ${node.degree} 條關係 · ${node.sourceCount} 個來源</small><p>${escapeHtml(node.summary)}</p></div>`;
}

function linkTooltip(link: VisualLink) {
  return `<div class="graph-node-tip graph-link-tip"><b>${escapeHtml(link.type)}</b><small>${link.evidenceCount} 個來源依據 · 權重 ${link.weight.toFixed(1)}</small></div>`;
}

function seededFraction(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function endpointId(value: string | number | GraphNode | VisualNode | undefined) {
  return typeof value === "object" && value ? value.id : String(value ?? "");
}

function escapeHtml(value: string) {
  return value.replace(/[&<>\"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;" })[character]!);
}
