import React, { useEffect, useState } from 'react';
import { BookOpen, Cpu, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { api, extractApiError } from '../api/client';
import type { SanitizationAnalyzeResponse, SanitizationMethodInfo } from '../types';

const deviceComparison = [
  { device: 'HDD (Magnetic)', clear: 'Full-media overwrite', purge: 'ATA Secure Erase / Sanitize (if supported)', destroy: 'Shred / Degauss', note: 'Remapped bad sectors & HPA/DCO caveats' },
  { device: 'SATA SSD', clear: 'Insufficient for Purge', purge: 'ATA Sanitize / Crypto Erase (if supported)', destroy: 'Disintegrate / Shred', note: 'FTL, wear leveling, overprovisioning, TRIM != sanitize' },
  { device: 'NVMe SSD', clear: 'Insufficient for Purge', purge: 'NVMe Sanitize (check SANICAP)', destroy: 'Disintegrate / Shred', note: 'Verify Sanitize Log Page (0x81)' },
  { device: 'USB Pendrive', clear: 'Quick format fails', purge: 'Often unavailable on consumer drives', destroy: 'Crush / Shred NAND', note: 'Encrypt BEFORE storing sensitive data' },
  { device: 'SD Card', clear: 'Quick format fails', purge: 'Vendor-specific only', destroy: 'Crush / Shred NAND', note: 'Hidden flash blocks & wear leveling' },
  { device: 'External HDD', clear: 'Full-media overwrite', purge: 'Depends on USB bridge pass-through', destroy: 'Shred / Degauss', note: 'USB bridges often block ATA commands' },
  { device: 'External SSD', clear: 'Insufficient for Purge', purge: 'Depends on USB bridge pass-through', destroy: 'Disintegrate / Shred', note: 'USB bridge may filter NVMe/ATA sanitize' },
];

export function SanitizationGuidePage() {
  const [methods, setMethods] = useState<SanitizationMethodInfo[]>([]);
  const [deviceCategory, setDeviceCategory] = useState('NVME_SSD');
  const [storageTechnology, setStorageTechnology] = useState('NVMe NAND Flash');
  const [intendedOutcome, setIntendedOutcome] = useState('REUSE');
  const [assuranceRequirement, setAssuranceRequirement] = useState('HIGH_PURGE');
  const [hasExternalUsbBridge, setHasExternalUsbBridge] = useState(false);
  const [hardwareEncryptionEnabled, setHardwareEncryptionEnabled] = useState(false);
  const [analysis, setAnalysis] = useState<SanitizationAnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<SanitizationMethodInfo[]>('/sanitization/methods')
      .then(({ data }) => setMethods(data))
      .catch(() => {});
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post<SanitizationAnalyzeResponse>('/sanitization/analyze', {
        deviceCategory,
        storageTechnology,
        intendedOutcome,
        assuranceRequirement,
        reportedHardwareCapabilities: [],
        hasExternalUsbBridge,
        hardwareEncryptionEnabled,
      });
      setAnalysis(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Storage Sanitization Guide & Guidance Engine
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Understand Clear, Purge, Destroy, flash limitations, and run our deterministic Java sanitization rules engine.
        </p>
      </div>

      {/* Comparison Table */}
      <div className="card-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-cyber-border">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-cyan-400" /> Media Category Comparison Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-cyber-bg/60 uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Clear</th>
                <th className="px-4 py-3">Purge</th>
                <th className="px-4 py-3">Destroy</th>
                <th className="px-4 py-3">Key Limitation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-cyber-border">
              {deviceComparison.map((row) => (
                <tr key={row.device}>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{row.device}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.clear}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.purge}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.destroy}</td>
                  <td className="px-4 py-3 text-amber-700 dark:text-amber-300">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deterministic Guidance Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form onSubmit={handleAnalyze} className="lg:col-span-2 card-panel p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" /> Deterministic Guidance Engine
          </h2>
          <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5">
            All inputs below are <strong>user-provided</strong>, not automatically detected from hardware.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Device Category</label>
            <select
              value={deviceCategory}
              onChange={(e) => {
                setDeviceCategory(e.target.value);
                if (e.target.value.includes('HDD')) setStorageTechnology('Magnetic HDD');
                else if (e.target.value.includes('NVME')) setStorageTechnology('NVMe NAND Flash');
                else if (e.target.value.includes('SATA')) setStorageTechnology('SATA SSD NAND Flash');
                else setStorageTechnology('Removable USB/SD Flash');
              }}
              className="input-field"
            >
              <option value="HDD">Internal HDD</option>
              <option value="SATA_SSD">SATA SSD</option>
              <option value="NVME_SSD">NVMe SSD</option>
              <option value="USB_PENDRIVE">USB Pendrive</option>
              <option value="SD_CARD">SD Card</option>
              <option value="EXTERNAL_HDD">External HDD</option>
              <option value="EXTERNAL_SSD">External SSD</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Intended Outcome</label>
            <select value={intendedOutcome} onChange={(e) => setIntendedOutcome(e.target.value)} className="input-field">
              <option value="REUSE">Internal Reuse / Transfer</option>
              <option value="DISPOSAL">Disposal / Recycling / Decommission</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Assurance Requirement</label>
            <select
              value={assuranceRequirement}
              onChange={(e) => setAssuranceRequirement(e.target.value)}
              className="input-field"
            >
              <option value="STANDARD_CLEAR">Standard (Clear)</option>
              <option value="HIGH_PURGE">High (Purge)</option>
              <option value="MAXIMUM_DESTROY">Maximum (Destroy)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={hasExternalUsbBridge}
              onChange={(e) => setHasExternalUsbBridge(e.target.checked)}
              className="rounded border-slate-400"
            />
            Connected via external USB bridge / enclosure
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={hardwareEncryptionEnabled}
              onChange={(e) => setHardwareEncryptionEnabled(e.target.checked)}
              className="rounded border-slate-400"
            />
            Hardware encryption enabled before first sensitive write
          </label>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Evaluating Rules...' : 'Analyze Sanitization Guidance'}
          </button>
        </form>

        <div className="lg:col-span-3 card-panel p-6">
          {!analysis ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-sm text-slate-500">
              Select a storage device category and run the deterministic rules engine to inspect applicable methods,
              capability checks, limitations, and verification requirements.
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-cyber-border">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  Target Category: <span className="text-cyan-500">{analysis.nistTargetCategory}</span>
                </span>
                <span className="badge bg-amber-500/15 text-amber-600 dark:text-amber-300">
                  {analysis.inputSourceLabel}
                </span>
              </div>

              <SectionList title="Potentially Applicable Methods" items={analysis.potentiallyApplicableMethods} icon="check" />
              <SectionList title="Required Capability Checks" items={analysis.requiredCapabilityChecks} icon="alert" />
              <SectionList title="Known Limitations" items={analysis.knownLimitations} icon="warn" />
              <SectionList title="Verification Requirements" items={analysis.verificationRequirements} icon="check" />
              <SectionList title="Recommended Next Steps" items={analysis.recommendedNextSteps} icon="check" />

              <div className="rounded-lg border border-slate-200 dark:border-cyber-border bg-slate-50 dark:bg-cyber-bg/60 p-3 text-[11px] text-slate-500 leading-relaxed">
                {analysis.honestyDisclaimer}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Methods Catalog */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {methods.map((m) => (
          <div key={m.id} className="card-panel p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{m.name}</h3>
              <span className="badge bg-cyan-500/10 text-cyan-500 shrink-0 text-[10px]">
                {m.webBrowserCapable ? 'Browser' : 'OS/HW'}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">{m.nistCategory}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionList({ title, items, icon }: { title: string; items: string[]; icon: 'check' | 'alert' | 'warn' }) {
  return (
    <div>
      <h4 className="font-semibold text-slate-900 dark:text-white mb-1.5 flex items-center gap-1.5">
        {icon === 'check' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
        {icon === 'alert' && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
        {icon === 'warn' && <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />}
        {title}
      </h4>
      <ul className="space-y-1 pl-5 list-disc text-slate-600 dark:text-slate-300 leading-relaxed">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
