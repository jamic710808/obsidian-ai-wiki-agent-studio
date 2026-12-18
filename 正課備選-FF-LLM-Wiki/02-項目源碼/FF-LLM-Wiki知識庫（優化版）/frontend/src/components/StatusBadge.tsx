import { CheckCircle2, CircleAlert, Clock3, LoaderCircle } from "lucide-react";

const labels: Record<string, string> = {
  ready: "可用",
  imported: "已入庫",
  extracted: "已讀取",
  update_pending: "待生成知識",
  queued: "等待處理",
  running: "處理中",
  publishing: "正在發佈",
  awaiting_review: "等待確認",
  completed: "已完成",
  superseded: "已由後續完成",
  failed: "未完成",
  interrupted: "已中斷",
  accepted: "已確認",
  available: "連線可用",
  unavailable: "連線不可用",
  untested: "等待測試",
  incomplete: "設定不完整",
  sufficient: "證據充分",
  limited: "證據有限",
  insufficient: "證據不足",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const busy = ["queued", "running", "publishing"].includes(status);
  const error = ["failed", "interrupted", "unavailable", "incomplete"].includes(status);
  const success = ["ready", "completed", "accepted", "available", "sufficient"].includes(status);
  const Icon = busy ? LoaderCircle : error ? CircleAlert : success ? CheckCircle2 : Clock3;
  return (
    <span className={`status-badge status-badge--${error ? "error" : success ? "success" : busy ? "busy" : "neutral"}`}>
      <Icon className={busy ? "spin" : ""} size={12} />
      {label ?? labels[status] ?? status}
    </span>
  );
}
