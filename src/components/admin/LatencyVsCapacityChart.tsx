import React, { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, 
  ComposedChart, 
  Area, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ReferenceLine, 
  ReferenceArea 
} from 'recharts';
import { 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Zap, 
  Server, 
  Cpu, 
  Sliders, 
  Info,
  Clock,
  ArrowRight
} from 'lucide-react';

interface LoadPoint {
  qps: number;
  label: string;
  p50: number;
  p95: number;
  p99: number;
  cpuPercent: number;
  zone: 'optimal' | 'scaling' | 'limit';
}

export const LatencyVsCapacityChart: React.FC = () => {
  // Configurable peak capacity range view
  const [loadProfile, setLoadProfile] = useState<'standard' | 'peak' | 'extreme'>('peak');
  const [currentLoadQps, setCurrentLoadQps] = useState<number>(3500);

  // Generate curve data based on load profile
  const chartData: LoadPoint[] = useMemo(() => {
    const maxQps = loadProfile === 'standard' ? 12000 : loadProfile === 'peak' ? 30000 : 50000;
    const steps = 15;
    const points: LoadPoint[] = [];

    for (let i = 0; i <= steps; i++) {
      const qps = Math.round((i / steps) * maxQps);
      const ratio = qps / maxQps;

      // Realistic queueing theory model (M/M/1 knee curve)
      let p50 = 22 + Math.pow(ratio, 1.8) * 45;
      let p95 = 45 + Math.pow(ratio, 2.1) * 85;
      let p99 = 75 + Math.pow(ratio, 2.4) * 160;
      let cpuPercent = Math.min(100, Math.round(15 + ratio * 80));

      if (ratio > 0.85) {
        // Queue saturation steepening
        const overflow = (ratio - 0.85) / 0.15;
        p50 += overflow * 60;
        p95 += overflow * 140;
        p99 += overflow * 280;
      }

      let zone: 'optimal' | 'scaling' | 'limit' = 'optimal';
      if (ratio >= 0.75) zone = 'limit';
      else if (ratio >= 0.5) zone = 'scaling';

      points.push({
        qps,
        label: `${(qps / 1000).toFixed(1)}k QPS`,
        p50: Math.round(p50),
        p95: Math.round(p95),
        p99: Math.round(p99),
        cpuPercent,
        zone
      });
    }

    return points;
  }, [loadProfile]);

  // Current operating status derived from user load slider
  const currentMetric = useMemo(() => {
    const maxQps = loadProfile === 'standard' ? 12000 : loadProfile === 'peak' ? 30000 : 50000;
    const ratio = currentLoadQps / maxQps;
    
    let p50 = 22 + Math.pow(ratio, 1.8) * 45;
    let p95 = 45 + Math.pow(ratio, 2.1) * 85;
    let p99 = 75 + Math.pow(ratio, 2.4) * 160;
    let cpuPercent = Math.min(100, Math.round(15 + ratio * 80));

    if (ratio > 0.85) {
      const overflow = (ratio - 0.85) / 0.15;
      p50 += overflow * 60;
      p95 += overflow * 140;
      p99 += overflow * 280;
    }

    const status = ratio >= 0.75 
      ? 'critical' 
      : ratio >= 0.5 
      ? 'warning' 
      : 'optimal';

    return {
      p50: Math.round(p50),
      p95: Math.round(p95),
      p99: Math.round(p99),
      cpu: cpuPercent,
      status,
      ratio
    };
  }, [currentLoadQps, loadProfile]);

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-gold/20 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest/10 text-forest text-xs font-bold mb-2">
            <Activity className="w-3.5 h-3.5" />
            <span>Interactive Capacity &amp; Latency Profiler</span>
          </div>
          <h3 className="font-yatra text-xl sm:text-2xl text-charcoal">
            Request Latency vs. Peak Load Capacity
          </h3>
          <p className="text-xs text-muted font-dm max-w-2xl mt-0.5">
            Visualize how diner browsing response times scale under peak rush hour concurrency and pinpoint the exact threshold to adjust resource limits.
          </p>
        </div>

        {/* Range Selector Buttons */}
        <div className="flex items-center gap-1.5 bg-parchment-light p-1.5 rounded-2xl border border-gold/30 shrink-0">
          <button
            type="button"
            onClick={() => {
              setLoadProfile('standard');
              setCurrentLoadQps(Math.min(currentLoadQps, 12000));
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
              loadProfile === 'standard'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal/70 hover:bg-gold/15'
            }`}
          >
            12k QPS (Boutique)
          </button>

          <button
            type="button"
            onClick={() => {
              setLoadProfile('peak');
              setCurrentLoadQps(Math.min(currentLoadQps, 30000));
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
              loadProfile === 'peak'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal/70 hover:bg-gold/15'
            }`}
          >
            30k QPS (Rush Hour)
          </button>

          <button
            type="button"
            onClick={() => {
              setLoadProfile('extreme');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
              loadProfile === 'extreme'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal/70 hover:bg-gold/15'
            }`}
          >
            50k QPS (Multi-Chain)
          </button>
        </div>
      </div>

      {/* Slider: Live Concurrency Point */}
      <div className="bg-parchment-light p-4 rounded-2xl border border-gold/25 space-y-2">
        <div className="flex items-center justify-between text-xs font-dm font-bold text-charcoal">
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-forest" />
            <span>Simulate Active Diner Load:</span>
          </span>
          <span className="font-mono text-forest text-sm font-bold">
            {currentLoadQps.toLocaleString()} QPS (~{(currentLoadQps * 2.2).toLocaleString()} concurrent diners)
          </span>
        </div>
        <input 
          type="range"
          min={500}
          max={loadProfile === 'standard' ? 12000 : loadProfile === 'peak' ? 30000 : 50000}
          step={500}
          value={currentLoadQps}
          onChange={(e) => setCurrentLoadQps(Number(e.target.value))}
          className="w-full accent-forest cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-muted font-dm">
          <span>500 QPS (Afternoon tea)</span>
          <span>15,000 QPS (Weekend dinner rush)</span>
          <span>{loadProfile === 'standard' ? '12,000 QPS' : loadProfile === 'peak' ? '30,000 QPS' : '50,000 QPS'} (Scale ceiling)</span>
        </div>
      </div>

      {/* Recharts Chart */}
      <div className="h-[360px] w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1EAD8" />
            
            <XAxis 
              dataKey="qps" 
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}k QPS`}
              stroke="#8C7E6C"
              tick={{ fontSize: 11 }}
            />
            
            <YAxis 
              yAxisId="latency"
              unit="ms" 
              stroke="#1E3D2F"
              tick={{ fontSize: 11 }}
              label={{ value: 'Response Latency (ms)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#1E3D2F', fontSize: 11, fontWeight: 700 } }}
            />

            <YAxis 
              yAxisId="cpu"
              orientation="right"
              unit="%" 
              stroke="#D97706"
              domain={[0, 100]}
              tick={{ fontSize: 11 }}
              label={{ value: 'Server CPU %', angle: 90, position: 'insideRight', style: { textAnchor: 'middle', fill: '#D97706', fontSize: 11, fontWeight: 700 } }}
            />

            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#FFFDF9', 
                border: '1px solid #D4AF37', 
                borderRadius: '12px', 
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
              }}
              formatter={(value: any, name: any) => {
                if (name === 'cpuPercent') return [`${value}%`, 'CPU Utilization'];
                if (name === 'p50') return [`${value} ms`, 'p50 Median Latency'];
                if (name === 'p95') return [`${value} ms`, 'p95 Tail Latency'];
                if (name === 'p99') return [`${value} ms`, 'p99 Max Tail Latency'];
                return [value, name];
              }}
              labelFormatter={(label) => `Throughput: ${label.toLocaleString()} QPS`}
            />

            <Legend 
              verticalAlign="top" 
              height={36} 
              formatter={(value) => {
                if (value === 'p50') return <span className="text-xs font-dm font-semibold text-emerald-800">p50 Latency</span>;
                if (value === 'p95') return <span className="text-xs font-dm font-semibold text-amber-700">p95 Latency</span>;
                if (value === 'p99') return <span className="text-xs font-dm font-semibold text-rose-700">p99 Tail Latency</span>;
                if (value === 'cpuPercent') return <span className="text-xs font-dm font-semibold text-indigo-700">CPU Load %</span>;
                return value;
              }}
            />

            {/* Threshold Reference Line for Current Simulated Load */}
            <ReferenceLine 
              x={currentLoadQps} 
              yAxisId="latency" 
              stroke="#2E6B48" 
              strokeDasharray="4 4" 
              strokeWidth={2}
              label={{ value: 'Current Simulated Load', position: 'top', fill: '#2E6B48', fontSize: 10, fontWeight: 700 }}
            />

            {/* Latency Curves */}
            <Area 
              yAxisId="latency"
              type="monotone" 
              dataKey="p50" 
              stroke="#10B981" 
              fill="#D1FAE5" 
              fillOpacity={0.4} 
              name="p50"
            />
            
            <Line 
              yAxisId="latency"
              type="monotone" 
              dataKey="p95" 
              stroke="#F59E0B" 
              strokeWidth={2.5} 
              dot={{ r: 3 }}
              name="p95"
            />

            <Line 
              yAxisId="latency"
              type="monotone" 
              dataKey="p99" 
              stroke="#EF4444" 
              strokeWidth={2} 
              strokeDasharray="3 3"
              name="p99"
            />

            <Line 
              yAxisId="cpu"
              type="monotone" 
              dataKey="cpuPercent" 
              stroke="#6366F1" 
              strokeWidth={2} 
              name="cpuPercent"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Real-time Status Card & Resource Adjustment Advisory */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        
        {/* Metric 1: Median Latency */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
          <div className="flex items-center justify-between text-xs font-dm">
            <span className="font-bold text-emerald-900">p50 Median Latency</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200 text-emerald-900">
              Optimal
            </span>
          </div>
          <div className="text-2xl font-bold font-dm text-emerald-950">
            {currentMetric.p50} ms
          </div>
          <p className="text-[11px] text-emerald-800 leading-tight">
            Instantaneous dish filtering and category navigation.
          </p>
        </div>

        {/* Metric 2: p95 Tail Latency */}
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1">
          <div className="flex items-center justify-between text-xs font-dm">
            <span className="font-bold text-amber-900">p95 Response Latency</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              currentMetric.p95 > 120 ? 'bg-rose-200 text-rose-900' : 'bg-amber-200 text-amber-900'
            }`}>
              {currentMetric.p95 > 120 ? 'Action Needed' : 'Good Headroom'}
            </span>
          </div>
          <div className="text-2xl font-bold font-dm text-amber-950">
            {currentMetric.p95} ms
          </div>
          <p className="text-[11px] text-amber-800 leading-tight">
            Includes dynamic dietary compliance and real-time 86 stock checks.
          </p>
        </div>

        {/* Metric 3: Resource Advisory */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 space-y-1">
          <div className="flex items-center justify-between text-xs font-dm">
            <span className="font-bold text-indigo-900">Resource Advisory</span>
            <span className="text-[10px] font-bold font-mono text-indigo-700">
              CPU: {currentMetric.cpu}%
            </span>
          </div>
          <div className="text-xs font-bold text-indigo-950 flex items-center gap-1 pt-0.5">
            {currentMetric.status === 'optimal' && (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Zero adjustment required</span>
              </>
            )}
            {currentMetric.status === 'warning' && (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Consider enabling edge stale-while-revalidate</span>
              </>
            )}
            {currentMetric.status === 'critical' && (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>Trigger multi-region Cloud Run container scale-out</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-indigo-800 leading-tight pt-1">
            {currentMetric.status === 'optimal'
              ? 'Your current Firebase quota and edge CDN handle this load effortlessly.'
              : currentMetric.status === 'warning'
              ? 'Recommendation: Increase token bucket window limit from 60 to 120 req/min.'
              : 'Recommendation: Deploy Firebase Multi-Region read replicas.'}
          </p>
        </div>

      </div>

    </div>
  );
};
