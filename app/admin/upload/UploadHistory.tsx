'use client';
// 上传历史记录组件
import { useEffect, useState } from 'react';
import { History, RotateCcw, FileSpreadsheet, CheckCircle2, XCircle, Loader2, Clock, ChevronDown, ChevronUp } from 'lucide-react';

type HistoryItem = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedBy: string;
  status: string;
  totalRows: number;
  successRows: number;
  failedRows: number;
  snapshotId: string | null;
  errorSummary: string | null;
  affectedWorks: string | null;
  createdAt: string;
  completedAt: string | null;
};

const STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  pending:   { label: '等待中', color: 'text-slate-400',  icon: Clock },
  parsing:   { label: '解析中', color: 'text-neon-cyan',  icon: Loader2 },
  success:   { label: '成功',   color: 'text-neon-green', icon: CheckCircle2 },
  failed:    { label: '失败',   color: 'text-red-400',    icon: XCircle },
  rolled_back: { label: '已回滚', color: 'text-neon-purple', icon: RotateCcw }
};

export function UploadHistory() {
  const [list, setList] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [rolling, setRolling] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'success' | 'failed'>('all');

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/upload/history');
      const data = await res.json();
      setList(data.list || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onRollback = async (id: string) => {
    if (!confirm('确认回滚?此操作将把数据恢复到该上传前的状态,会备份当前数据。')) return;
    setRolling(id);
    try {
      const res = await fetch(`/api/upload/${id}/rollback`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '回滚失败');
      } else {
        alert(`回滚成功:已恢复 ${data.restoredRows} 条数据`);
        load();
      }
    } catch (e: any) {
      alert('网络错误: ' + e.message);
    } finally {
      setRolling(null);
    }
  };

  const filtered = list.filter(item => {
    if (filter === 'all') return true;
    if (filter === 'success') return item.status === 'success' || item.status === 'rolled_back';
    if (filter === 'failed') return item.status === 'failed';
    return true;
  });

  return (
    <div>
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          {(['all', 'success', 'failed'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-md text-xs ${
                filter === f
                  ? 'bg-neon-blue/20 text-neon-blue border border-neon-blue/40'
                  : 'border border-slate-700 text-slate-400 hover:bg-bg-2'
              }`}
            >
              {f === 'all' ? '全部' : f === 'success' ? '成功' : '失败'} ({f === 'all' ? list.length : list.filter(i => f === 'success' ? (i.status === 'success' || i.status === 'rolled_back') : i.status === 'failed').length})
            </button>
          ))}
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="px-3 py-1 rounded-md text-xs border border-slate-700 text-slate-400 hover:bg-bg-2 flex items-center gap-1"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <History className="w-3 h-3" />}
          刷新
        </button>
      </div>

      {loading && list.length === 0 ? (
        <div className="text-center py-10 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> 加载中...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-10 text-slate-500 text-sm border border-dashed border-slate-700 rounded-lg">
          暂无上传记录
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(item => {
            const status = STATUS_MAP[item.status] || STATUS_MAP.pending;
            const StatusIcon = status.icon;
            const isExpanding = expanded === item.id;
            const errorSummary = item.errorSummary ? (() => { try { return JSON.parse(item.errorSummary); } catch { return []; }})() : [];
            const affectedWorks = item.affectedWorks ? (() => { try { return JSON.parse(item.affectedWorks); } catch { return []; }})() : [];

            return (
              <div key={item.id} className="glass-card overflow-hidden">
                <div
                  className="p-3 flex items-center gap-3 cursor-pointer hover:bg-bg-2/30"
                  onClick={() => setExpanded(isExpanding ? null : item.id)}
                >
                  <FileSpreadsheet className="w-4 h-4 text-neon-blue flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{item.fileName}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{item.uploadedBy}</span>
                      <span>·</span>
                      <span>{new Date(item.createdAt).toLocaleString('zh-CN')}</span>
                      <span>·</span>
                      <span>{(item.fileSize / 1024).toFixed(1)} KB</span>
                      {affectedWorks.length > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-neon-purple">影响 {affectedWorks.length} 部作品</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="text-right">
                      <div className={`text-xs font-semibold flex items-center gap-1 ${status.color}`}>
                        <StatusIcon className={`w-3.5 h-3.5 ${item.status === 'parsing' ? 'animate-spin' : ''}`} />
                        {status.label}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        ✓ {item.successRows} · ✗ {item.failedRows}
                      </div>
                    </div>
                    {isExpanding ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </div>

                {isExpanding && (
                  <div className="border-t border-neon-blue/10 p-3 bg-bg-0/30 space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div>
                        <div className="text-slate-500">总行数</div>
                        <div className="text-base font-bold text-neon-blue">{item.totalRows}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">成功</div>
                        <div className="text-base font-bold text-neon-green">{item.successRows}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">失败</div>
                        <div className="text-base font-bold text-red-400">{item.failedRows}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">文件类型</div>
                        <div className="text-base font-bold text-neon-cyan uppercase">{item.fileType}</div>
                      </div>
                    </div>

                    {affectedWorks.length > 0 && (
                      <div>
                        <div className="text-xs text-slate-400 mb-1">受影响作品:</div>
                        <div className="flex flex-wrap gap-1.5">
                          {affectedWorks.map((s: string) => (
                            <span key={s} className="px-2 py-0.5 rounded-md bg-neon-purple/10 text-neon-purple text-[11px]">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {errorSummary.length > 0 && (
                      <div>
                        <div className="text-xs text-slate-400 mb-1">错误/警告 ({errorSummary.length}):</div>
                        <div className="max-h-32 overflow-y-auto space-y-1 text-[11px]">
                          {errorSummary.slice(0, 10).map((e: any, i: number) => (
                            <div key={i} className="px-2 py-1 rounded bg-red-500/5 text-red-300">
                              {e.row > 0 && <span className="text-red-500">第 {e.row} 行: </span>}
                              {e.message}
                            </div>
                          ))}
                          {errorSummary.length > 10 && (
                            <div className="text-slate-500">... 还有 {errorSummary.length - 10} 条</div>
                          )}
                        </div>
                      </div>
                    )}

                    {item.snapshotId && item.status === 'success' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onRollback(item.id); }}
                        disabled={rolling === item.id}
                        className="w-full px-3 py-2 rounded-lg border border-amber-500/30 text-amber-400 text-xs font-semibold hover:bg-amber-500/10 disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {rolling === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                        回滚到此次上传前的数据
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
