import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  FileStack,
  GitFork,
  MessageSquareText,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { api } from "../api/client";
import { useUIStore } from "../state/ui";
import { ErrorState, LoadingState } from "./AsyncState";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

const navItems = [
  { to: "/", label: "知識問答", icon: MessageSquareText, end: true },
  { to: "/sources", label: "資料管理", icon: FileStack },
  { to: "/knowledge", label: "知識頁面", icon: BookOpenText },
  { to: "/graph", label: "知識圖譜", icon: GitFork },
];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const collapsed = useUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUIStore((state) => state.toggleSidebar);
  const setTheme = useUIStore((state) => state.setTheme);
  const setReduceMotion = useUIStore((state) => state.setReduceMotion);
  const bootstrap = useQuery({ queryKey: ["bootstrap"], queryFn: api.bootstrap, refetchInterval: 12_000 });
  const createConversation = useMutation({
    mutationFn: () => api.createConversation(),
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      navigate(`/conversations/${conversation.conversationId}`);
    },
  });

  useEffect(() => {
    if (!bootstrap.data) return;
    const appearance = bootstrap.data.appearance;
    if (useUIStore.getState().themePreference !== appearance.themePreference) {
      setTheme(appearance.themePreference);
    }
    if (useUIStore.getState().reduceMotion !== appearance.reduceMotion) {
      setReduceMotion(appearance.reduceMotion);
    }
  }, [bootstrap.data, setReduceMotion, setTheme]);

  if (bootstrap.isLoading) return <LoadingState label="正在準備知識工作區" />;
  if (bootstrap.isError || !bootstrap.data) {
    return <ErrorState message={bootstrap.error?.message ?? "系統啟動狀態不可用"} onRetry={() => bootstrap.refetch()} />;
  }

  const data = bootstrap.data;
  const activeCount = data.activeCompileRuns.filter((run) => run.status !== "awaiting_review").length;
  const reviewCount = data.activeCompileRuns.filter((run) => run.status === "awaiting_review").length;
  const graphMode = location.pathname === "/graph";

  return (
    <div className={`app-shell${collapsed ? " app-shell--collapsed" : ""}`}>
      <aside className="sidebar" aria-label="主導航">
        <div className="brand-lockup">
          <img src="/ff-llm-wiki-logo.png" alt="FF - LLM Wiki知識庫 Logo" />
          <AnimatePresence initial={false}>
            {!collapsed ? (
              <motion.div initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: "auto" }} exit={{ opacity: 0, width: 0 }}>
                <strong>FF - LLM Wiki知識庫</strong>
                <span>本機優先知識工作台</span>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <WorkspaceSwitcher data={data} collapsed={collapsed} />

        <button
          className="new-conversation"
          onClick={() => createConversation.mutate()}
          disabled={createConversation.isPending}
          type="button"
          aria-label="新建對話"
        >
          <Plus size={17} />{!collapsed ? <span>新建對話</span> : null}
        </button>

        <nav className="primary-nav">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item${isActive ? " is-active" : ""}`}>
              <Icon size={18} />
              {!collapsed ? <span>{label}</span> : null}
              {!collapsed && label === "資料管理" && activeCount + reviewCount > 0 ? (
                <b className="nav-count" title={`${activeCount} 個處理中，${reviewCount} 個等待確認`}>
                  {activeCount + reviewCount}
                </b>
              ) : null}
            </NavLink>
          ))}
        </nav>

        {!collapsed ? (
          <section className="recent-conversations" aria-label="最近對話">
            <div className="sidebar-section-title"><span>最近對話</span><CircleHelp size={13} /></div>
            <div className="recent-conversations__list">
              {data.recentConversations.length ? data.recentConversations.map((conversation) => (
                <button
                  className={location.pathname.endsWith(conversation.conversationId) ? "is-active" : ""}
                  key={conversation.conversationId}
                  onClick={() => navigate(`/conversations/${conversation.conversationId}`)}
                  type="button"
                >
                  {conversation.title}
                </button>
              )) : <span className="sidebar-empty">問題會在這裡形成對話記錄</span>}
            </div>
          </section>
        ) : null}

        <div className="sidebar-bottom">
          <NavLink to="/settings" className={({ isActive }) => `nav-item${isActive ? " is-active" : ""}`}>
            <Settings size={18} />{!collapsed ? <span>設定</span> : null}
          </NavLink>
          <button className="sidebar-collapse" onClick={toggleSidebar} type="button" aria-label={collapsed ? "展開側邊欄" : "收合側邊欄"}>
            {collapsed ? <ChevronRight size={17} /> : <><ChevronLeft size={17} /><span>收合側邊欄</span></>}
          </button>
          {!collapsed ? <small>@2026 賦範空間 獨家自研</small> : null}
        </div>
      </aside>

      <main className={`workspace${graphMode ? " workspace--graph" : ""}`}>
        {!graphMode ? <div className="workspace-statusbar">
          <div className="global-search" role="search">
            <Search size={15} />
            <input aria-label="搜尋目前知識" placeholder="搜尋知識、資料或來源" onKeyDown={(event) => {
              if (event.key === "Enter" && event.currentTarget.value.trim()) {
                navigate(`/knowledge?query=${encodeURIComponent(event.currentTarget.value.trim())}`);
              }
            }} />
          </div>
          <div className="knowledge-version">
            <span className="status-dot status-dot--ok" />
            <span>{data.snapshot ? `${data.snapshot.knowledgeCount} 條知識 · ${data.snapshot.relationCount} 條關係` : "尚無可用知識"}</span>
            {activeCount ? <b>{activeCount} 個任務處理中</b> : null}
            {reviewCount ? <b>{reviewCount} 個結果待確認</b> : null}
          </div>
        </div> : null}
        <Outlet />
      </main>
    </div>
  );
}
