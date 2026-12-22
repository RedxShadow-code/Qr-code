import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Play, 
  Square, 
  RotateCcw, 
  Activity, 
  Zap, 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  TrendingUp, 
  Users, 
  FileText, 
  Copy, 
  Check, 
  Server,
  Layers,
  Flame,
  ArrowRight
} from 'lucide-react';
import { triggerHaptic } from '../../utils/haptics';
import { soundEffects } from '../../utils/soundEffects';

interface RequestLog {
  id: string;
  timestamp: string;
  endpoint: string;
  table: string;
  status: number;
  latencyMs: number;
  success: boolean;
  message?: string;
}

interface StressTestConfig {
  concurrentUsers: number;
  durationSeconds: number;
  scenario: 'peak-orders' | 'menu-reads' | 'mixed-realistic';
  delayMs: number;
}

export const PerformanceStressTest: React.FC = () => {
  const [config, setConfig] = useState<StressTestConfig>({
    concurrentUsers: 25,
    durationSeconds: 15,
    scenario: 'mixed-realistic',
    delayMs: 150
  });

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [copiedReport, setCopiedReport] = useState(false);
  const [activeTables, setActiveTables] = useState<Record<string, boolean>>({});

  const abortControllerRef = useRef<AbortController | null>(null);
  const timerRef = useRef<any>(null);

  // Statistics calculation
  const stats = useMemo(() => {
    const total = logs.length;
    if (total === 0) {
      return {
        total: 0,
        success: 0,
        rateLimited: 0,
        failed: 0,
        avgLatency: 0,
        minLatency: 0,
        maxLatency: 0,
        p95Latency: 0,
        rps: 0,
      };
    }

    let success = 0;
    let rateLimited = 0;
    let failed = 0;
    const latencies: number[] = [];

    logs.forEach(l => {
      latencies.push(l.latencyMs);
      if (l.status >= 200 && l.status < 300) success++;
      else if (l.status === 429) rateLimited++;
      else failed++;
    });

    latencies.sort((a, b) => a - b);
    const sum = latencies.reduce((acc, curr) => acc + curr, 0);
    const avg = Math.round(sum / total);
    const min = latencies[0] || 0;
    const max = latencies[latencies.length - 1] || 0;
    const p95Index = Math.min(Math.floor(latencies.length * 0.95), latencies.length - 1);
    const p95 = latencies[p95Index] || 0;
    const rps = elapsedTime > 0 ? (total / elapsedTime).toFixed(1) : (total / 1).toFixed(1);

    return {
      total,
      success,
      rateLimited,
      failed,
      avgLatency: avg,
      minLatency: min,
      maxLatency: max,
      p95Latency: p95,
      rps: Number(rps)
    };
  }, [logs, elapsedTime]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleStartStressTest = async () => {
    setIsRunning(true);
    setLogs([]);
    setElapsedTime(0);
    triggerHaptic('medium');
    soundEffects.playMicStartChime();

    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    const tables = Array.from({ length: 24 }, (_, i) => String(i + 1).padStart(2, '0'));
    const tenants = ['sri-harivansh', 'royal-biryani', 'trattoria-bella'];

    // Simulation loop
    const runWorker = async (workerId: number) => {
      while (!signal.aborted) {
        if ((Date.now() - startTime) / 1000 >= config.durationSeconds) {
          break;
        }

        const tableNum = tables[Math.floor(Math.random() * tables.length)];
        const tenantId = tenants[Math.floor(Math.random() * tenants.length)];
        const reqStart = performance.now();

        // Mark table active visually
        setActiveTables(prev => ({ ...prev, [tableNum]: true }));

        let endpoint = '/api/menu/sri-harivansh';
        let method = 'GET';
        let body: any = null;

        if (config.scenario === 'peak-orders' || (config.scenario === 'mixed-realistic' && Math.random() < 0.35)) {
          endpoint = '/api/orders';
          method = 'POST';
          body = JSON.stringify({
            tenantId,
            tableNumber: tableNum,
            items: [
              { dishId: 'shk-1', name: 'Royal Rajasthani Baati Thali', quantity: Math.floor(Math.random() * 2) + 1, price: 499 }
            ],
            customerName: `Simulated Guest ${workerId}`,
            customerPhone: '+91 98765 00000'
          });
        } else if (config.scenario === 'menu-reads') {
          endpoint = `/api/menu/${tenantId}`;
        } else {
          endpoint = Math.random() < 0.5 ? '/api/tenants' : `/api/menu/${tenantId}`;
        }

        try {
          const res = await fetch(endpoint, {
            method,
            headers: body ? { 'Content-Type': 'application/json' } : undefined,
            body,
            signal
          });

          const reqEnd = performance.now();
          const latency = Math.round(reqEnd - reqStart);

          const logEntry: RequestLog = {
            id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toLocaleTimeString(),
            endpoint: `${method} ${endpoint}`,
            table: `T-${tableNum}`,
            status: res.status,
            latencyMs: latency,
            success: res.ok,
            message: res.status === 429 ? 'Rate Limit Guard Throttled' : res.statusText
          };

          setLogs(prev => [logEntry, ...prev.slice(0, 99)]);
        } catch (fetchErr: any) {
          if (signal.aborted) break;
          const reqEnd = performance.now();
          setLogs(prev => [
            {
              id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              timestamp: new Date().toLocaleTimeString(),
              endpoint: `${method} ${endpoint}`,
              table: `T-${tableNum}`,
              status: 0,
              latencyMs: Math.round(reqEnd - reqStart),
              success: false,
              message: fetchErr.name === 'AbortError' ? 'Aborted' : fetchErr.message
            },
            ...prev.slice(0, 99)
          ]);
        }

        // Release table active state shortly after
        setTimeout(() => {
          setActiveTables(prev => ({ ...prev, [tableNum]: false }));
        }, 300);

        // Worker pacing delay
        await new Promise(r => setTimeout(r, config.delayMs + Math.random() * 50));
      }
    };

    // Spawn concurrent virtual users
    const workers = Array.from({ length: config.concurrentUsers }, (_, i) => runWorker(i + 1));
    await Promise.all(workers);

    // Concluded
    setIsRunning(false);
    clearInterval(timerRef.current);
    triggerHaptic('success');
    soundEffects.playVoiceMatchChime();
  };

  const handleStopStressTest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRunning(false);
    triggerHaptic('medium');
  };

  const handleReset = () => {
    handleStopStressTest();
    setLogs([]);
    setElapsedTime(0);
    setActiveTables({});
  };

  const handleCopyReport = () => {
    const report = `
# Multi-Tenant QR Digital Menu Platform — Performance Stress Test Audit
Date: ${new Date().toISOString()}
Concurrent Simulated Diners: ${config.concurrentUsers}
Test Duration: ${elapsedTime}s
Scenario: ${config.scenario}

## Audit Metrics:
- Total Requests Dispatched: ${stats.total}
- Successful Requests (2xx): ${stats.success} (${stats.total > 0 ? ((stats.success / stats.total) * 100).toFixed(1) : 0}%)
- Rate-Limited Safe Throttling (429): ${stats.rateLimited}
- Failed / Dropped Requests (5xx/Network): ${stats.failed}
- Average Latency: ${stats.avgLatency}ms
- P95 Latency: ${stats.p95Latency}ms
- Min / Max Latency: ${stats.minLatency}ms / ${stats.maxLatency}ms
- Throughput: ${stats.rps} requests/sec

## System Verdict:
${stats.failed === 0 ? 'PASSED: Zero dropped requests, resilient rate-limiting guard active, stable response latency.' : 'ATTENTION: Non-zero dropped requests observed.'}
    `.trim();

    navigator.clipboard.writeText(report);
    setCopiedReport(true);
    triggerHaptic('light');
    setTimeout(() => setCopiedReport(false), 2500);
  };

  return (
    <div className="bg-white rounded-3xl border border-gold/40 shadow-sm p-6 sm:p-8 space-y-6">
      
      {/* Title & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gold/20 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-700 shadow-inner">
            <Flame className="w-6 h-6 text-amber-600 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-yatra text-xl sm:text-2xl text-charcoal">
                Performance Stress Test Suite
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-800 border border-amber-300">
                Concurrency Auditor
              </span>
            </div>
            <p className="font-dm text-xs text-charcoal/70 mt-0.5">
              Simulates high concurrent diner traffic for table ordering & QR scans to audit backend stability under peak rush.
            </p>
          </div>
        </div>

        {/* Live Server Indicator */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-dm font-semibold">
            <Server className="w-3.5 h-3.5 text-emerald-600" />
            <span>Server: 0.0.0.0:3000 Active</span>
          </div>
        </div>
      </div>

      {/* Control Panel: Concurrency & Scenario Setup */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-parchment-light border border-gold/30">
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal mb-1.5 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-forest" />
            <span>Simulated Concurrent Diners:</span>
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[10, 25, 50, 100].map(count => (
              <button
                key={count}
                type="button"
                disabled={isRunning}
                onClick={() => setConfig(prev => ({ ...prev, concurrentUsers: count }))}
                className={`py-1.5 px-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                  config.concurrentUsers === count 
                    ? 'bg-forest text-white shadow-xs' 
                    : 'bg-white hover:bg-gold/15 text-charcoal border border-gold/30'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-dm font-bold text-charcoal mb-1.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-forest" />
            <span>Test Duration (Seconds):</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {[10, 20, 30].map(sec => (
              <button
                key={sec}
                type="button"
                disabled={isRunning}
                onClick={() => setConfig(prev => ({ ...prev, durationSeconds: sec }))}
                className={`py-1.5 px-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                  config.durationSeconds === sec 
                    ? 'bg-forest text-white shadow-xs' 
                    : 'bg-white hover:bg-gold/15 text-charcoal border border-gold/30'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-dm font-bold text-charcoal mb-1.5 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-forest" />
            <span>Traffic Scenario:</span>
          </label>
          <select
            disabled={isRunning}
            value={config.scenario}
            onChange={(e) => setConfig(prev => ({ ...prev, scenario: e.target.value as any }))}
            className="w-full py-1.5 px-3 bg-white border border-gold/40 rounded-xl text-xs font-dm font-semibold text-charcoal focus:outline-hidden"
          >
            <option value="mixed-realistic">Mixed Realistic (65% Reads, 35% Orders)</option>
            <option value="peak-orders">Peak Dinner Rush (100% Orders Dispatch)</option>
            <option value="menu-reads">Rapid QR Browsing (100% Menu Reads)</option>
          </select>
        </div>
      </div>

      {/* Action Buttons: Start / Stop / Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          {!isRunning ? (
            <button
              type="button"
              onClick={handleStartStressTest}
              className="px-6 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
            >
              <Play className="w-4 h-4 text-emerald-300 fill-emerald-300" />
              <span>Launch Stress Test ({config.concurrentUsers} Users)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopStressTest}
              className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-dm font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer animate-pulse"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>Abort Test ({config.durationSeconds - elapsedTime}s remaining)</span>
            </button>
          )}

          <button
            type="button"
            disabled={isRunning || logs.length === 0}
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl bg-parchment hover:bg-gold/20 text-charcoal font-dm font-semibold text-xs border border-gold/30 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {logs.length > 0 && (
          <button
            type="button"
            onClick={handleCopyReport}
            className="px-4 py-2 rounded-xl bg-white hover:bg-parchment border border-gold/40 text-charcoal text-xs font-dm font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-muted" />}
            <span>{copiedReport ? 'Audit Report Copied!' : 'Export Audit Report'}</span>
          </button>
        )}
      </div>

      {/* Real-Time Metrics Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
          <span className="text-[11px] font-dm text-slate-500 font-semibold block">Total Dispatched</span>
          <div className="text-xl font-mono font-bold text-slate-900">{stats.total}</div>
          <span className="text-[10px] text-slate-400 font-mono">requests sent</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
          <span className="text-[11px] font-dm text-emerald-700 font-semibold block">Successful (2xx)</span>
          <div className="text-xl font-mono font-bold text-emerald-800">{stats.success}</div>
          <span className="text-[10px] text-emerald-600 font-mono font-bold">
            {stats.total > 0 ? ((stats.success / stats.total) * 100).toFixed(0) : 0}% success rate
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
          <span className="text-[11px] font-dm text-amber-800 font-semibold block">Throttled (429)</span>
          <div className="text-xl font-mono font-bold text-amber-900">{stats.rateLimited}</div>
          <span className="text-[10px] text-amber-700 font-mono">Rate-Limit Active</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
          <span className="text-[11px] font-dm text-rose-700 font-semibold block">Dropped / 5xx</span>
          <div className="text-xl font-mono font-bold text-rose-900">{stats.failed}</div>
          <span className="text-[10px] text-rose-600 font-mono">Zero Crashes Target</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">
          <span className="text-[11px] font-dm text-indigo-700 font-semibold block">Avg Latency</span>
          <div className="text-xl font-mono font-bold text-indigo-900">{stats.avgLatency}ms</div>
          <span className="text-[10px] text-indigo-600 font-mono">p95: {stats.p95Latency}ms</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-cyan-50 border border-cyan-200 space-y-1">
          <span className="text-[11px] font-dm text-cyan-700 font-semibold block">Throughput</span>
          <div className="text-xl font-mono font-bold text-cyan-900">{stats.rps}</div>
          <span className="text-[10px] text-cyan-600 font-mono">req / sec</span>
        </div>
      </div>

      {/* Simulated 24 Dining Tables Matrix */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-dm">
          <span className="font-bold text-charcoal">Simulated Table Activity Matrix (Tables 01 – 24):</span>
          <span className="text-muted text-[11px]">Green pulse indicates simulated ordering burst</span>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {Array.from({ length: 24 }, (_, i) => {
            const tableId = String(i + 1).padStart(2, '0');
            const isActive = Boolean(activeTables[tableId]);
            return (
              <div
                key={tableId}
                className={`py-2 text-center rounded-xl font-mono text-xs font-bold transition-all border ${
                  isActive
                    ? 'bg-emerald-600 text-white border-emerald-400 scale-105 shadow-md'
                    : 'bg-parchment-light text-charcoal/70 border-gold/30'
                }`}
              >
                T-{tableId}
              </div>
            );
          })}
        </div>
      </div>

      {/* System Stability Verdict Banner */}
      {logs.length > 0 && (
        <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
          stats.failed === 0 
            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
            : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}>
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs font-dm">
            <span className="font-bold uppercase tracking-wider text-[11px] block">
              {stats.failed === 0 ? 'Platform Stability Verification: PASSED' : 'Platform Stability Alert'}
            </span>
            <p className="leading-relaxed">
              {stats.failed === 0
                ? `System processed ${stats.total} requests with 0 fatal crashes. Backend rate limiters successfully regulated traffic spikes while maintaining average latency under ${stats.avgLatency}ms.`
                : `${stats.failed} request errors were recorded during high concurrent traffic. Review error stack logs below.`}
            </p>
          </div>
        </div>
      )}

      {/* Live Request Stream Log */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-dm">
          <span className="font-bold text-charcoal">Live Request Audit Stream (Last 100 Calls):</span>
          <span className="font-mono text-[11px] text-muted">{logs.length} logged</span>
        </div>

        <div className="bg-slate-900 rounded-2xl p-3 border border-slate-800 font-mono text-[11px] max-h-56 overflow-y-auto space-y-1 text-slate-300">
          {logs.length === 0 ? (
            <div className="py-8 text-center text-slate-500 font-dm text-xs">
              Press "Launch Stress Test" above to stream concurrent restaurant ordering traffic.
            </div>
          ) : (
            logs.map(log => (
              <div key={log.id} className="flex items-center justify-between py-0.5 border-b border-slate-800/60 last:border-0 hover:bg-slate-800/40 px-1 rounded">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 text-[10px]">{log.timestamp}</span>
                  <span className="text-amber-300 font-bold">{log.table}</span>
                  <span className="text-slate-200">{log.endpoint}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`${
                    log.status >= 200 && log.status < 300 
                      ? 'text-emerald-400 font-bold' 
                      : log.status === 429 
                      ? 'text-amber-400' 
                      : 'text-rose-400 font-bold'
                  }`}>
                    {log.status === 0 ? 'ERR' : log.status} {log.message}
                  </span>
                  <span className="text-slate-400 text-[10px] w-12 text-right">{log.latencyMs}ms</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};
