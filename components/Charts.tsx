'use client';
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell
} from 'recharts';

const COLORS = {
  blue: '#00d4ff',
  purple: '#7c3aed',
  cyan: '#06b6d4',
  pink: '#ec4899',
  green: '#10b981',
  amber: '#f59e0b'
};

interface TrendData {
  date: string;
  views: number;
  likes: number;
  comments: number;
}

export function TrendChart({ data }: { data: TrendData[] }) {
  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 10 }}>
          <defs>
            <linearGradient id="grad-views" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.blue} stopOpacity={0.4} />
              <stop offset="100%" stopColor={COLORS.blue} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="grad-likes" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.pink} stopOpacity={0.4} />
              <stop offset="100%" stopColor={COLORS.pink} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(0,212,255,0.08)" vertical={false} />
          <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
          <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: '#0a0a1a', border: '1px solid rgba(0,212,255,0.3)', borderRadius: 8 }}
            labelStyle={{ color: '#f1f5f9' }}
            itemStyle={{ color: '#94a3b8' }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
          <Area type="monotone" dataKey="views" name="播放(万)" stroke={COLORS.blue} fill="url(#grad-views)" strokeWidth={2} />
          <Area type="monotone" dataKey="likes" name="点赞(万)" stroke={COLORS.pink} fill="url(#grad-likes)" strokeWidth={2} />
          <Line type="monotone" dataKey="comments" name="评论(千)" stroke={COLORS.purple} strokeWidth={2} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface StatusData {
  label: string;
  value: number;
}

export function StatusPie({ data }: { data: StatusData[] }) {
  const colorMap = [COLORS.blue, COLORS.green, COLORS.purple, COLORS.pink, COLORS.amber];
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="w-full h-72 flex items-center">
      <ResponsiveContainer width="60%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={2}
          >
            {data.map((_, i) => <Cell key={i} fill={colorMap[i % colorMap.length]} />)}
          </Pie>
          <Tooltip
            contentStyle={{ background: '#0a0a1a', border: '1px solid rgba(0,212,255,0.3)', borderRadius: 8 }}
            itemStyle={{ color: '#94a3b8' }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="w-2/5 space-y-3">
        {data.map((d, i) => (
          <div key={d.label} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: colorMap[i % colorMap.length] }}></div>
            <div className="flex-1">
              <div className="text-xs text-slate-400">{d.label}</div>
              <div className="text-sm font-bold" style={{ color: colorMap[i % colorMap.length] }}>
                {d.value} <span className="text-xs text-slate-500">({((d.value / total) * 100).toFixed(0)}%)</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface RankData {
  title: string;
  views: number;
}

export function RankBar({ data, color = COLORS.blue }: { data: RankData[]; color?: string }) {
  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 20, left: 60, bottom: 10 }}>
          <CartesianGrid stroke="rgba(0,212,255,0.08)" horizontal={false} />
          <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} />
          <YAxis dataKey="title" type="category" stroke="#64748b" tick={{ fontSize: 11 }} width={80} />
          <Tooltip
            contentStyle={{ background: '#0a0a1a', border: '1px solid rgba(0,212,255,0.3)', borderRadius: 8 }}
            itemStyle={{ color: '#94a3b8' }}
          />
          <Bar dataKey="views" fill={color} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 算力消耗折线图 - 当月每天算力消耗趋势
interface ComputePowerData {
  date: string;       // MM-DD 显示用
  fullDate: string;   // YYYY-MM-DD 用于 tooltip
  compute: number;    // PFLOPS·h
  isWeekend?: boolean;
}

export function ComputePowerLine({ data }: { data: ComputePowerData[] }) {
  // 关键 KPI 计算
  const total = data.reduce((s, d) => s + d.compute, 0);
  const peak = data.length > 0
    ? data.reduce((m, d) => (d.compute > m.compute ? d : m), data[0])
    : null;
  const avg = data.length > 0 ? total / data.length : 0;
  const today = data.length > 0 ? data[data.length - 1].compute : 0;
  // 趋势:对比前半段 vs 后半段平均
  const halfIdx = Math.floor(data.length / 2);
  const firstHalfAvg = data.length > 1
    ? data.slice(0, halfIdx).reduce((s, d) => s + d.compute, 0) / Math.max(1, halfIdx)
    : 0;
  const secondHalfAvg = data.length > 1
    ? data.slice(halfIdx).reduce((s, d) => s + d.compute, 0) / Math.max(1, data.length - halfIdx)
    : 0;
  const trendPct = firstHalfAvg > 0
    ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100
    : 0;

  return (
    <div>
      {/* KPI 摘要 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-bg-2/50 border border-neon-blue/10 rounded-lg p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">今日算力</div>
          <div className="text-xl font-extrabold text-neon-cyan tabular-nums">
            {today.toFixed(1)} <span className="text-xs text-slate-500">PFLOPS·h</span>
          </div>
        </div>
        <div className="bg-bg-2/50 border border-neon-blue/10 rounded-lg p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">当月累计</div>
          <div className="text-xl font-extrabold text-neon-blue tabular-nums">
            {total.toFixed(0)} <span className="text-xs text-slate-500">PFLOPS·h</span>
          </div>
        </div>
        <div className="bg-bg-2/50 border border-neon-blue/10 rounded-lg p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">日均</div>
          <div className="text-xl font-extrabold text-neon-purple tabular-nums">
            {avg.toFixed(1)} <span className="text-xs text-slate-500">PFLOPS·h</span>
          </div>
        </div>
        <div className="bg-bg-2/50 border border-neon-blue/10 rounded-lg p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">环比</div>
          <div className={`text-xl font-extrabold tabular-nums ${trendPct >= 0 ? 'text-neon-pink' : 'text-neon-green'}`}>
            {trendPct >= 0 ? '▲' : '▼'} {Math.abs(trendPct).toFixed(1)}<span className="text-xs">%</span>
          </div>
        </div>
      </div>

      {/* 折线图本体 */}
      <div className="w-full h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
            <defs>
              <linearGradient id="grad-compute" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLORS.amber} stopOpacity={0.5} />
                <stop offset="100%" stopColor={COLORS.amber} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(0,212,255,0.08)" vertical={false} />
            <XAxis
              dataKey="date"
              stroke="#64748b"
              tick={{ fontSize: 10 }}
              interval={Math.max(0, Math.floor(data.length / 10) - 1)}
            />
            <YAxis
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              label={{ value: 'PFLOPS·h', angle: -90, position: 'insideLeft', style: { fill: '#64748b', fontSize: 10 } }}
            />
            <Tooltip
              contentStyle={{ background: '#0a0a1a', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8 }}
              labelStyle={{ color: '#f1f5f9' }}
              itemStyle={{ color: COLORS.amber }}
              formatter={(value: number) => [`${value.toFixed(2)} PFLOPS·h`, '算力消耗']}
              labelFormatter={(_label, payload) => {
                const p = payload && payload[0];
                return p ? p.payload.fullDate : _label;
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
            {/* 平均参考线 */}
            <Line
              type="monotone"
              dataKey="compute"
              name="算力消耗"
              stroke={COLORS.amber}
              strokeWidth={2.5}
              dot={(props: any) => {
                const { cx, cy, payload, index } = props;
                if (peak && payload.fullDate === peak.fullDate) {
                  return <circle key={`peak-${index}`} cx={cx} cy={cy} r={5} fill={COLORS.amber} stroke="#fff" strokeWidth={2} />;
                }
                return <circle key={`dot-${index}`} cx={cx} cy={cy} r={2.5} fill={COLORS.amber} />;
              }}
              activeDot={{ r: 5, fill: COLORS.amber, stroke: '#fff', strokeWidth: 2 }}
              fill="url(#grad-compute)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Peak 标注 */}
      {peak && (
        <div className="mt-3 text-xs text-slate-400 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
          <span>峰值日: <b className="text-amber-400">{peak.fullDate}</b> · 消耗 {peak.compute.toFixed(2)} PFLOPS·h</span>
        </div>
      )}
    </div>
  );
}
