import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Unlock,
  Trash2,
  AlertTriangle,
  Clock,
  FileText,
  Bot,
  ArrowRight,
  HardDrive,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { api, extractApiError } from '../api/client';
import type { DashboardStats } from '../types';
import { formatBytes, formatDateTime, humanizeLabel, statusBadgeClass } from '../utils/format';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get<DashboardStats>('/dashboard/stats')
      .then(({ data }) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-500" /> Loading dashboard metrics from database...
      </div>
    );
  }

  const kpis = [
    { label: 'Encryption Ops', value: stats?.totalEncryptionOperations ?? 0, icon: Lock, color: 'text-cyan-400 bg-cyan-500/10' },
    { label: 'Decryption Ops', value: stats?.totalDecryptionOperations ?? 0, icon: Unlock, color: 'text-emerald-400 bg-emerald-500/10' },
    { label: 'Logical Deletes', value: stats?.totalLogicalDeleteOperations ?? 0, icon: Trash2, color: 'text-amber-400 bg-amber-500/10' },
    { label: 'Failed Ops', value: stats?.totalFailedOperations ?? 0, icon: AlertTriangle, color: 'text-rose-400 bg-rose-500/10' },
    { label: 'Pending Ops', value: stats?.totalPendingOperations ?? 0, icon: Clock, color: 'text-sky-400 bg-sky-500/10' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Security Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live metrics backed by MySQL — browser-side AES-256-GCM encryption & honest sanitization workflows.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/encrypt" className="btn-primary">
            <Lock className="h-4 w-4" /> Encrypt File
          </Link>
          <Link to="/ai-assistant" className="btn-secondary">
            <Bot className="h-4 w-4" /> Ask AI Assistant
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
          Failed to load dashboard stats: {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card-panel p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label}
              </span>
              <span className={`rounded-lg p-2 ${color}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 card-panel overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-cyber-border">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Operations</h2>
            <Link to="/history" className="text-xs font-semibold text-cyan-500 hover:text-cyan-400 flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {stats && stats.recentActivity.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-cyber-bg/60 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">File</th>
                    <th className="px-4 py-3">Operation</th>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-cyber-border">
                  {stats.recentActivity.map((op) => (
                    <tr key={op.id} className="hover:bg-slate-50 dark:hover:bg-cyber-elevated/50 transition">
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100 max-w-[200px] truncate">
                        {op.fileDisplayName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {humanizeLabel(op.operationType)}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-500">{formatBytes(op.fileSizeBytes)}</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${statusBadgeClass(op.status)}`}>{humanizeLabel(op.status)}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(op.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              No operations recorded yet. Encrypt a file or run the disposable overwrite demo to see live records.
            </div>
          )}
        </div>

        {/* Right Column: Reports + Knowledge Cards */}
        <div className="space-y-6">
          <div className="card-panel p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="h-4 w-4 text-cyan-400" /> Recent Reports
              </h2>
              <Link to="/reports" className="text-xs font-semibold text-cyan-500 hover:text-cyan-400">
                All ({stats?.totalReports ?? 0})
              </Link>
            </div>
            {stats && stats.recentReports.length > 0 ? (
              <ul className="space-y-2.5">
                {stats.recentReports.map((r) => (
                  <li key={r.id} className="rounded-lg border border-slate-200 dark:border-cyber-border p-3">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{r.title}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{formatDateTime(r.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No PDF reports generated yet.</p>
            )}
          </div>

          <div className="card-panel p-5 bg-gradient-to-br from-cyber-surface to-cyan-950/30 border-cyan-500/20">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-cyan-400" /> Storage Security Reminder
            </h2>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              SSDs, NVMe drives, USB pendrives, and SD cards use wear leveling and Flash Translation Layers (FTL).
              Normal deletion or quick formatting does <strong>not</strong> guarantee permanent physical erasure.
            </p>
            <Link
              to="/sanitization-guide"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-500 hover:text-cyan-400"
            >
              Open Sanitization Guide <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="card-panel p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" /> Active Temp Server Files
            </h2>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
              {stats?.totalTempUploadsActive ?? 0}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Files currently inside isolated server temporary storage.
            </p>
            <Link to="/secure-delete" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-500 hover:text-cyan-400">
              Manage cleanup <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
