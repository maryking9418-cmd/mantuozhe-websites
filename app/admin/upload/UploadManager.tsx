'use client';
// 数据上传管理组件 V2 - 显式"上传"按钮 + 单/多文件 + 实时进度条 + 文件列表
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Loader2, X,
  Download, Info, FileText, File as FileIcon, Trash2, Plus, RefreshCw
} from 'lucide-react';

const ACCEPT = '.xlsx,.xls,.csv';
const ACCEPT_MIME = [
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
  'application/csv',
  ''
];
const MAX_SIZE = 20 * 1024 * 1024;       // 服务端限制 20MB
const CLIENT_MAX_SIZE = 5 * 1024 * 1024;  // 客户端早期拒绝 5MB+

type Status = 'pending' | 'uploading' | 'success' | 'error' | 'cancelled';

type FileItem = {
  id: string;
  file: File;
  status: Status;
  progress: number;          // 0-100
  uploaded: number;          // bytes
  speed: number;             // bytes/s
  error?: string;
  result?: {
    totalRows: number;
    successRows: number;
    failedRows: number;
    affectedWorkCount: number;
  };
  controller?: XMLHttpRequest;
  startedAt?: number;
};

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

function getFileIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith('.csv')) return FileText;
  return FileSpreadsheet;
}

function validateFile(f: File): string | null {
  const lower = f.name.toLowerCase();
  if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls') && !lower.endsWith('.csv')) {
    return `不支持的文件类型 "${f.name}",仅支持 .xlsx / .xls / .csv`;
  }
  if (f.size === 0) return '文件为空';
  if (f.size > MAX_SIZE) return `文件过大 (${formatBytes(f.size)}),上限 ${formatBytes(MAX_SIZE)}`;
  return null;
}

export function UploadManager() {
  const [items, setItems] = useState<FileItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const [allowMulti, setAllowMulti] = useState(true);
  const [globalBusy, setGlobalBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // 提示信息自动消失
  useEffect(() => {
    if (!tip) return;
    const t = setTimeout(() => setTip(null), 4000);
    return () => clearTimeout(t);
  }, [tip]);

  // 新增文件到列表
  const addFiles = useCallback((files: FileList | File[] | null) => {
    if (!files || (files as FileList).length === 0) return;
    const list = Array.from(files as FileList);
    setItems(prev => {
      const newItems: FileItem[] = [];
      for (const f of list) {
        // 校验
        const err = validateFile(f);
        if (err) {
          setTip(err);
          newItems.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file: f,
            status: 'error',
            progress: 0,
            uploaded: 0,
            speed: 0,
            error: err
          });
          continue;
        }
        // 重复检查
        if (prev.some(p => p.file.name === f.name && p.file.size === f.size && p.status === 'pending')) {
          setTip(`"${f.name}" 已在队列中`);
          continue;
        }
        newItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: f,
          status: 'pending',
          progress: 0,
          uploaded: 0,
          speed: 0
        });
      }
      if (!allowMulti) {
        // 单文件模式:替换除 uploading 之外的所有项
        const uploading = prev.filter(p => p.status === 'uploading');
        return [...uploading, ...newItems.slice(0, 1)];
      }
      return [...prev, ...newItems];
    });
  }, [allowMulti]);

  // 触发文件选择
  const triggerSelect = () => inputRef.current?.click();

  // 删除某项
  const removeItem = (id: string) => {
    setItems(prev => {
      const target = prev.find(p => p.id === id);
      if (target?.status === 'uploading' && target.controller) {
        target.controller.abort();
        setTip(`已取消: ${target.file.name}`);
      }
      return prev.filter(p => p.id !== id);
    });
  };

  // 清空已完成/失败
  const clearFinished = () => {
    setItems(prev => prev.filter(p => p.status === 'uploading' || p.status === 'pending'));
  };

  // 上传单个文件(带进度)
  const uploadOne = (item: FileItem): Promise<void> => {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      const fd = new FormData();
      fd.append('file', item.file);
      fd.append('dryRun', 'false');
      const startedAt = Date.now();

      xhr.upload.onprogress = (e) => {
        if (!e.lengthComputable) return;
        const elapsed = (Date.now() - startedAt) / 1000;
        const speed = elapsed > 0 ? e.loaded / elapsed : 0;
        setItems(prev => prev.map(p =>
          p.id === item.id
            ? { ...p, progress: Math.round((e.loaded / e.total) * 100), uploaded: e.loaded, speed }
            : p
        ));
      };

      xhr.onload = () => {
        let data: any = {};
        try { data = JSON.parse(xhr.responseText); } catch {}
        if (xhr.status >= 200 && xhr.status < 300 && data.success) {
          setItems(prev => prev.map(p =>
            p.id === item.id
              ? {
                  ...p,
                  status: 'success',
                  progress: 100,
                  uploaded: p.file.size,
                  result: data.summary ? {
                    totalRows: data.summary.totalRows,
                    successRows: data.summary.successRows,
                    failedRows: data.summary.failedRows,
                    affectedWorkCount: data.summary.affectedWorkCount
                  } : undefined
                }
              : p
          ));
        } else {
          setItems(prev => prev.map(p =>
            p.id === item.id
              ? { ...p, status: 'error', error: data.error || `HTTP ${xhr.status}` }
              : p
          ));
        }
        resolve();
      };

      xhr.onerror = () => {
        setItems(prev => prev.map(p =>
          p.id === item.id
            ? { ...p, status: 'error', error: '网络错误' }
            : p
        ));
        resolve();
      };

      xhr.onabort = () => {
        setItems(prev => prev.map(p =>
          p.id === item.id
            ? { ...p, status: 'cancelled' }
            : p
        ));
        resolve();
      };

      // 关联 controller
      setItems(prev => prev.map(p =>
        p.id === item.id
          ? { ...p, status: 'uploading', controller: xhr, startedAt }
          : p
      ));

      xhr.open('POST', '/api/upload');
      xhr.send(fd);
    });
  };

  // 上传所有 pending
  const uploadAll = async () => {
    const pending = items.filter(p => p.status === 'pending');
    if (pending.length === 0) {
      setTip('没有可上传的文件');
      return;
    }
    setGlobalBusy(true);
    // 顺序上传,避免过大并发
    for (const item of pending) {
      await uploadOne(item);
    }
    setGlobalBusy(false);
    // 全部完成后通知首页刷新
    const allSuccess = items.every(p => p.status === 'success' || p.status === 'error' || p.status === 'cancelled');
    if (allSuccess) {
      try { localStorage.setItem('mantuozhe:dataUpdated', String(Date.now())); } catch {}
      const successCount = items.filter(p => p.status === 'success').length;
      setTip(`✅ 全部上传完成,${successCount}/${items.length} 个文件成功`);
    }
  };

  // 重试失败项
  const retryItem = (id: string) => {
    const item = items.find(p => p.id === id);
    if (!item) return;
    setItems(prev => prev.map(p =>
      p.id === id
        ? { ...p, status: 'pending', progress: 0, uploaded: 0, speed: 0, error: undefined }
        : p
    ));
    setGlobalBusy(true);
    uploadOne({ ...item, status: 'pending' }).finally(() => setGlobalBusy(false));
  };

  // 拖拽
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, [addFiles]);

  // 拖拽 + 阻止默认
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    window.addEventListener('dragover', stop);
    window.addEventListener('drop', stop);
    return () => {
      window.removeEventListener('dragover', stop);
      window.removeEventListener('drop', stop);
    };
  }, []);

  // 统计
  const totalSize = items.reduce((s, i) => s + i.file.size, 0);
  const pendingCount = items.filter(p => p.status === 'pending').length;
  const successCount = items.filter(p => p.status === 'success').length;
  const errorCount = items.filter(p => p.status === 'error' || p.status === 'cancelled').length;
  const uploadingCount = items.filter(p => p.status === 'uploading').length;

  // 下载模板
  const downloadTemplate = (type: 'xlsx' | 'csv') => {
    window.open(`/api/upload/template?type=${type}`, '_blank');
  };

  return (
    <div className="space-y-5">
      {/* === 操作区:上传按钮 + 模式切换 + 全局状态 === */}
      <div className="glass-card p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={triggerSelect}
              disabled={globalBusy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-neon-blue text-bg-0 text-sm font-bold hover:opacity-90 disabled:opacity-50 shadow-lg shadow-neon-blue/20 transition-all"
            >
              <Upload className="w-4 h-4" />
              上传文件
            </button>
            <button
              onClick={triggerSelect}
              disabled={globalBusy}
              className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg border border-neon-blue/30 text-neon-blue text-sm hover:bg-neon-blue/10 disabled:opacity-50"
              title="继续添加"
            >
              <Plus className="w-4 h-4" />
              添加
            </button>
            <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allowMulti}
                onChange={(e) => setAllowMulti(e.target.checked)}
                className="accent-neon-blue"
              />
              多文件模式
            </label>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-500">队列 {items.length}</span>
            {pendingCount > 0 && <span className="text-slate-300">待传 {pendingCount}</span>}
            {uploadingCount > 0 && <span className="text-neon-blue animate-pulse">上传中 {uploadingCount}</span>}
            {successCount > 0 && <span className="text-neon-green">成功 {successCount}</span>}
            {errorCount > 0 && <span className="text-red-400">失败 {errorCount}</span>}
            {items.length > 0 && (
              <button
                onClick={clearFinished}
                className="text-slate-500 hover:text-slate-300"
                title="清空已完成/失败项"
              >
                <Trash2 className="w-3.5 h-3.5 inline" /> 清空已完成
              </button>
            )}
          </div>
        </div>

        {/* 提示条 */}
        {tip && (
          <div className="mt-3 p-2.5 rounded-lg bg-neon-blue/10 border border-neon-blue/30 text-xs text-neon-blue flex items-center gap-2 animate-in">
            <Info className="w-3.5 h-3.5 flex-shrink-0" />
            {tip}
          </div>
        )}

        {/* 拖拽区(也可作为补充入口) */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-4 border-2 border-dashed rounded-lg p-4 text-center transition-all text-xs ${
            dragging
              ? 'border-neon-blue bg-neon-blue/5 text-neon-blue'
              : 'border-slate-700/50 text-slate-500 hover:border-neon-blue/30'
          }`}
        >
          {dragging ? '松开鼠标即可添加' : '或将文件拖拽到此处 · 支持 .xlsx / .xls / .csv · 单文件上限 20MB'}
        </div>
      </div>

      {/* === 文件输入 === */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple={allowMulti}
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';  // 允许选择相同文件
        }}
      />

      {/* === 文件列表 === */}
      {items.length === 0 ? (
        <EmptyState onAdd={triggerSelect} />
      ) : (
        <div className="space-y-2.5">
          {/* 列表头 */}
          <div className="flex items-center justify-between px-2">
            <div className="text-xs text-slate-500">
              共 <b className="text-slate-300">{items.length}</b> 个文件 · 总大小 <b className="text-slate-300">{formatBytes(totalSize)}</b>
            </div>
            {pendingCount > 0 && (
              <button
                onClick={uploadAll}
                disabled={globalBusy}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-neon-blue text-bg-0 text-xs font-bold hover:opacity-90 disabled:opacity-50"
              >
                {globalBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                开始上传 ({pendingCount})
              </button>
            )}
          </div>

          {items.map(item => (
            <FileRow
              key={item.id}
              item={item}
              onRemove={() => removeItem(item.id)}
              onRetry={() => retryItem(item.id)}
            />
          ))}
        </div>
      )}

      {/* === 字段说明(底部) === */}
      <div className="glass-card p-4 text-xs text-slate-400">
        <div className="flex items-center gap-2 mb-2 text-slate-300 font-semibold">
          <Info className="w-3.5 h-3.5" />
          文件格式要求
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
          <div>• <b className="text-neon-blue">必填列</b>:作品标识(slug) · 日期</div>
          <div>• <b className="text-slate-300">可选列</b>:播放 · 点赞 · 评论 · 分享 · 算力</div>
          <div>• 日期支持 YYYY-MM-DD / YYYY/MM/DD / Excel 序列日期</div>
          <div>• slug 仅允许字母/数字/连字符(如 fuxue-xing)</div>
        </div>
        <div className="mt-3 flex gap-2 flex-wrap">
          <button onClick={() => downloadTemplate('xlsx')} className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-neon-blue/10 text-neon-blue hover:bg-neon-blue/20">
            <Download className="w-3 h-3" /> Excel 模板
          </button>
          <button onClick={() => downloadTemplate('csv')} className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20">
            <Download className="w-3 h-3" /> CSV 模板
          </button>
        </div>
      </div>
    </div>
  );
}

// ===== 子组件:文件行 =====
function FileRow({ item, onRemove, onRetry }: {
  item: FileItem;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const Icon = getFileIcon(item.file.name);
  const isUploading = item.status === 'uploading';
  const isError = item.status === 'error' || item.status === 'cancelled';
  const isSuccess = item.status === 'success';

  return (
    <div className={`glass-card p-3 md:p-4 transition-all ${
      isError ? 'border-red-500/30' :
      isSuccess ? 'border-neon-green/30' :
      isUploading ? 'border-neon-blue/50' : ''
    }`}>
      <div className="flex items-start gap-3">
        {/* 文件图标 */}
        <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
          isError ? 'bg-red-500/10 text-red-400' :
          isSuccess ? 'bg-neon-green/10 text-neon-green' :
          'bg-neon-blue/10 text-neon-blue'
        }`}>
          <Icon className="w-5 h-5" />
        </div>

        {/* 文件信息 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="text-sm font-medium truncate" title={item.file.name}>
                {item.file.name}
              </div>
              <StatusBadge status={item.status} />
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {isError && (
                <button
                  onClick={onRetry}
                  className="p-1 rounded text-slate-400 hover:text-neon-blue"
                  title="重试"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={onRemove}
                disabled={isUploading}
                className="p-1 rounded text-slate-500 hover:text-red-400 disabled:opacity-30"
                title={isUploading ? '上传中,请先取消' : '删除'}
              >
                {isUploading ? <X className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-500 mb-2">
            <span>{formatBytes(item.file.size)}</span>
            {isUploading && (
              <>
                <span className="text-neon-blue">{item.progress}%</span>
                <span>{formatBytes(item.uploaded)} / {formatBytes(item.file.size)}</span>
                {item.speed > 0 && <span className="text-slate-600">{formatBytes(item.speed)}/s</span>}
              </>
            )}
            {isSuccess && item.result && (
              <span className="text-neon-green">
                成功 {item.result.successRows}/{item.result.totalRows} 行
                {item.result.failedRows > 0 && ` · 失败 ${item.result.failedRows}`}
                {item.result.affectedWorkCount > 0 && ` · 影响 ${item.result.affectedWorkCount} 部作品`}
              </span>
            )}
            {isError && item.error && (
              <span className="text-red-400 truncate" title={item.error}>{item.error}</span>
            )}
          </div>

          {/* 进度条 */}
          <div className="h-1 rounded-full bg-bg-0 overflow-hidden">
            {isUploading ? (
              <div
                className="h-full bg-gradient-to-r from-neon-blue to-neon-cyan transition-all duration-300"
                style={{ width: `${item.progress}%` }}
              />
            ) : isSuccess ? (
              <div className="h-full w-full bg-neon-green" />
            ) : isError ? (
              <div className="h-full w-1/3 bg-red-500/60" />
            ) : (
              <div className="h-full w-0 bg-neon-blue/30" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== 子组件:状态徽标 =====
function StatusBadge({ status }: { status: Status }) {
  const map: Record<Status, { text: string; cls: string; icon?: any }> = {
    pending:     { text: '待上传', cls: 'bg-slate-700/30 text-slate-400' },
    uploading:   { text: '上传中', cls: 'bg-neon-blue/20 text-neon-blue', icon: Loader2 },
    success:     { text: '已成功', cls: 'bg-neon-green/20 text-neon-green', icon: CheckCircle2 },
    error:       { text: '失败',  cls: 'bg-red-500/20 text-red-400',  icon: AlertTriangle },
    cancelled:   { text: '已取消', cls: 'bg-slate-600/30 text-slate-500' }
  };
  const cfg = map[status];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${cfg.cls}`}>
      {Icon && <Icon className={`w-2.5 h-2.5 ${status === 'uploading' ? 'animate-spin' : ''}`} />}
      {cfg.text}
    </span>
  );
}

// ===== 子组件:空状态 =====
function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="glass-card p-10 text-center">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-neon-blue/10 flex items-center justify-center">
        <Upload className="w-8 h-8 text-neon-blue" />
      </div>
      <div className="text-base font-semibold mb-1">还没有文件</div>
      <div className="text-xs text-slate-500 mb-5">点击下方按钮或上方"上传文件"按钮选择本地数据</div>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-neon-blue/10 border border-neon-blue/30 text-neon-blue text-sm font-medium hover:bg-neon-blue/20 transition"
      >
        <Plus className="w-4 h-4" /> 选择文件
      </button>
    </div>
  );
}
