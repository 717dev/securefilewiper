import { useEffect, useState } from 'react';
import { Settings, Sun, Moon, ShieldCheck, Info } from 'lucide-react';
import { api } from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { formatBytes } from '../utils/format';

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const [settings, setSettings] = useState<Record<string, unknown>>({});

  useEffect(() => {
    api
      .get<Record<string, unknown>>('/settings')
      .then(({ data }) => setSettings(data))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Settings className="h-6 w-6 text-cyan-400" /> Platform Settings & Policies
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review active security configuration, RAG assistant mode, privacy policy, and theme preferences.
        </p>
      </div>

      <div className="card-panel p-6 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Appearance Theme</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Currently using <strong>{theme === 'dark' ? 'Dark Cybersecurity Theme' : 'Light Theme'}</strong>
          </p>
        </div>
        <button type="button" onClick={toggleTheme} className="btn-secondary">
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          Toggle Theme
        </button>
      </div>

      <div className="card-panel p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" /> Active Backend Configuration
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-cyber-border text-xs">
          <Row label="Browser Encryption Algorithm" value={String(settings.browserEncryptionAlgorithm || 'AES-256-GCM')} />
          <Row label="Encrypted Container Format" value={String(settings.encryptedContainerFormat || 'SFW1')} />
          <Row
            label="Max Temp Upload Size"
            value={settings.maxUploadSizeBytes ? formatBytes(Number(settings.maxUploadSizeBytes)) : '25 MB'}
          />
          <Row label="AI Assistant Mode" value={String(settings.aiAssistantMode || 'Loading...')} />
          <Row label="AI Advisory-Only Guardrail" value="Enabled (cannot execute destructive actions)" />
        </div>
      </div>

      <div className="card-panel p-6 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Info className="h-4 w-4 text-cyan-400" /> Privacy, Retention & Acceptable Use
        </h2>
        <p>
          <strong>Privacy:</strong> Raw encryption keys and local file contents processed by the encryption/decryption modules are never transmitted to the backend or stored in MySQL or localStorage.
        </p>
        <p>
          <strong>Retention:</strong> Files explicitly uploaded to isolated server temporary storage are assigned UUID references and should be cleaned up promptly via the Secure Delete page.
        </p>
        <p>
          <strong>Acceptable Use:</strong> This platform is designed for lawful personal data protection, educational exploration, and portfolio demonstration. Do not upload regulated secrets to ephemeral public demo hosts.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
      <span className="text-slate-500">{label}</span>
      <span className="font-mono text-slate-900 dark:text-slate-100">{value}</span>
    </div>
  );
}
