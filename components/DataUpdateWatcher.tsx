'use client';
// 监听数据更新事件,触发页面软刷新
import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';

export function DataUpdateWatcher() {
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const check = () => {
      try {
        const ts = localStorage.getItem('mantuozhe:dataUpdated');
        if (ts && ts !== updatedAt) {
          setUpdatedAt(ts);
          setRefreshing(true);
          setTimeout(() => {
            window.location.reload();
          }, 800);
        }
      } catch {}
    };
    const interval = setInterval(check, 3000);
    window.addEventListener('storage', check);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', check);
    };
  }, [updatedAt]);

  if (!refreshing) return null;

  return (
    <div className="fixed top-20 right-6 z-50 px-4 py-2 rounded-lg bg-neon-blue/20 border border-neon-blue/50 backdrop-blur-xl text-neon-blue text-sm flex items-center gap-2 animate-pulse">
      <Activity className="w-4 h-4" />
      数据已更新,正在刷新看板...
    </div>
  );
}
