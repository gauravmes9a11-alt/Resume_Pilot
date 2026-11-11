import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FileText,
  UploadCloud,
  Sparkles,
  GitPullRequest,
  CheckCircle2,
  History,
  Download,
  UserCheck,
  ShieldCheck,
  Server,
  Database,
  Cpu,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  FileCode,
  Check,
} from 'lucide-react';
import { checkSystemHealth, getSystemOverview } from './services/api';

const MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: 'Ready' },
  { id: 'resume', label: 'My Resume', icon: FileText, badge: 'Phase 2' },
  { id: 'upload', label: 'Achievement Upload', icon: UploadCloud, badge: 'Phase 3' },
  { id: 'analysis', label: 'AI Analysis', icon: Sparkles, badge: 'Phase 4' },
  { id: 'proposals', label: 'Proposed Changes', icon: GitPullRequest, badge: 'Phase 5' },
  { id: 'approvals', label: 'Approval Workflow', icon: CheckCircle2, badge: 'Phase 5' },
  { id: 'history', label: 'Version History', icon: History, badge: 'Phase 6' },
  { id: 'export', label: 'PDF & DOCX Export', icon: Download, badge: 'Phase 7' },
  { id: 'profile', label: 'Profile & Skills', icon: UserCheck, badge: 'Phase 8' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [backendHealth, setBackendHealth] = useState(null);
  const [systemOverview, setSystemOverview] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchHealth = async () => {
    setIsRefreshing(true);
    const health = await checkSystemHealth();
    setBackendHealth(health);
    if (health.status === 'ok') {
      const overview = await getSystemOverview();
      setSystemOverview(overview);
    }
    setIsRefreshing(false);
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const activeModule = MODULES.find((m) => m.id === activeTab);

  return (
    <div className="flex h-screen bg-navy-950 text-slate-100 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-navy-900 border-r border-navy-800 flex flex-col shrink-0">
        {/* Brand */}
        <div className="p-5 border-b border-navy-800 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center shadow-md shadow-teal-500/20 text-white">
            <Sparkles className="w-5 h-5 text-navy-950" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-white flex items-center gap-1.5">
              ResumePilot
            </h1>
            <p className="text-[11px] text-teal-400 font-medium tracking-wide uppercase">AI Resume Agent</p>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
            Core Modules
          </div>
          {MODULES.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-navy-800 text-teal-300 border border-teal-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-navy-850'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      item.badge === 'Ready'
                        ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                        : 'bg-navy-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Backend health footer pill */}
        <div className="p-4 border-t border-navy-800 bg-navy-900/60">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
              <Server className="w-3.5 h-3.5 text-teal-400" />
              FastAPI Core
            </span>
            <button
              onClick={fetchHealth}
              disabled={isRefreshing}
              className="text-slate-400 hover:text-teal-300 transition-colors p-1 rounded"
              title="Refresh connection status"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-teal-400' : ''}`} />
            </button>
          </div>
          <div className="flex items-center space-x-2 text-xs">
            <div
              className={`w-2 h-2 rounded-full ${
                backendHealth?.status === 'ok'
                  ? 'bg-emerald-400 animate-pulse'
                  : backendHealth?.status === 'degraded'
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
              }`}
            />
            <span className="text-slate-300 font-mono text-[11px]">
              {backendHealth?.status === 'ok'
                ? `Online (v${backendHealth.version})`
                : backendHealth?.status === 'degraded'
                ? 'Degraded'
                : 'Offline / Connecting'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-navy-900/80 backdrop-blur border-b border-navy-800 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center space-x-3">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Workspace</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              {activeModule?.label}
            </h2>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-navy-850 border border-navy-800 px-3 py-1.5 rounded-lg text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span className="text-slate-300">ATS Verification:</span>
              <span className="text-teal-300 font-medium">Strict Anti-Hallucination</span>
            </div>

            <div className="flex items-center space-x-2 bg-navy-850 border border-navy-800 px-3 py-1.5 rounded-lg text-xs">
              <Database className="w-3.5 h-3.5 text-teal-400" />
              <span className="text-slate-300">Storage:</span>
              <span className="text-slate-200 font-mono">SQLite (Local)</span>
            </div>
          </div>
        </header>

        {/* Workspace body */}
        <main className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' ? (
            <div className="max-w-6xl mx-auto space-y-8">
              {/* Hero Banner */}
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-300 text-xs font-medium mb-3">
                    <Sparkles className="w-3 h-3" />
                    <span>Phase 1 Foundation Setup Complete</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">
                    Welcome to ResumePilot Foundation
                  </h2>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    Upload your existing resume once. When you finish a project, internship, hackathon, course, or paper, simply drop the supporting document. The AI extracts verifiable facts and proposes structured ATS updates—always awaiting your explicit approval.
                  </p>
                </div>
              </div>

              {/* Status & Diagnostic Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Card 1: Backend Foundation */}
                <div className="bg-navy-900 border border-navy-800 rounded-xl p-5 hover:border-navy-700 transition">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2.5 rounded-lg bg-navy-800 border border-navy-700 text-teal-400">
                      <Server className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                        backendHealth?.status === 'ok'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {backendHealth?.status === 'ok' ? 'FastAPI Active' : 'Connecting / Offline'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-base">Backend Foundation</h3>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    FastAPI REST backend with CORS, Pydantic schemas, and modular routing.
                  </p>
                  <div className="border-t border-navy-800 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Framework:</span>
                      <span className="text-slate-200 font-medium">FastAPI + Uvicorn</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>API Endpoint:</span>
                      <span className="text-teal-400 font-mono">/api/v1/system/health</span>
                    </div>
                  </div>
                </div>

                {/* Card 2: Database & Storage */}
                <div className="bg-navy-900 border border-navy-800 rounded-xl p-5 hover:border-navy-700 transition">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2.5 rounded-lg bg-navy-800 border border-navy-700 text-teal-400">
                      <Database className="w-5 h-5" />
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      6 Tables Ready
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-base">Database & Storage</h3>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    SQLite relational schema with document links and version history tracking.
                  </p>
                  <div className="border-t border-navy-800 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Engine:</span>
                      <span className="text-slate-200 font-medium">SQLite (resumepilot.db)</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Storage Folders:</span>
                      <span className="text-teal-400 font-mono">storage/resumes, storage/uploads</span>
                    </div>
                  </div>
                </div>

                {/* Card 3: Document & AI Stack */}
                <div className="bg-navy-900 border border-navy-800 rounded-xl p-5 hover:border-navy-700 transition">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2.5 rounded-lg bg-navy-800 border border-navy-700 text-teal-400">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-teal-500/10 text-teal-400 border border-teal-500/20">
                      Libraries Installed
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-base">Extraction & Generation</h3>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Production parsers for high-fidelity extraction and document generation.
                  </p>
                  <div className="border-t border-navy-800 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Parsers:</span>
                      <span className="text-slate-200 font-medium">PyMuPDF, python-docx</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Generators:</span>
                      <span className="text-slate-200 font-medium">ReportLab, python-docx</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Strict Anti-Hallucination & Architectural Rules */}
              <div className="bg-navy-900 border border-navy-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/20">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Core Agent Safeguards & Rules</h3>
                    <p className="text-xs text-slate-400">Enforced by design across all backend modules</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div className="flex items-start space-x-3 p-3.5 rounded-lg bg-navy-850/60 border border-navy-800">
                    <div className="p-1 rounded bg-teal-500/20 text-teal-400 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">Never Fabricate Information</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        No hallucinated skills, metrics, dates, or responsibilities. Everything must trace to evidence in an uploaded document.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3.5 rounded-lg bg-navy-850/60 border border-navy-800">
                    <div className="p-1 rounded bg-teal-500/20 text-teal-400 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">Human Approval Workflow</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        The AI proposes changes in a diff-style view. The active resume is never modified until the user approves.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3.5 rounded-lg bg-navy-850/60 border border-navy-800">
                    <div className="p-1 rounded bg-teal-500/20 text-teal-400 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">Linked Source Documents</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Every achievement maintains an immutable link to its original certificate, paper, repository report, or document.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3.5 rounded-lg bg-navy-850/60 border border-navy-800">
                    <div className="p-1 rounded bg-teal-500/20 text-teal-400 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">Complete Version History</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Each approved set of updates creates a new version (v1, v2, v3), allowing rollback and audit comparison anytime.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Module Roadmap Preview */}
              <div className="bg-navy-900 border border-navy-800 rounded-xl p-6">
                <h3 className="font-bold text-white text-base mb-1">Development Roadmap Pipeline</h3>
                <p className="text-xs text-slate-400 mb-5">
                  Foundations are in place. Subsequent phases will be implemented sequentially upon approval.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {MODULES.map((mod, idx) => {
                    const Icon = mod.icon;
                    return (
                      <div
                        key={mod.id}
                        className={`p-3.5 rounded-lg border text-left flex items-start space-x-3 ${
                          mod.badge === 'Ready'
                            ? 'bg-navy-800/80 border-teal-500/30'
                            : 'bg-navy-850/40 border-navy-800'
                        }`}
                      >
                        <div
                          className={`p-2 rounded-md ${
                            mod.badge === 'Ready'
                              ? 'bg-teal-500/20 text-teal-300'
                              : 'bg-navy-800 text-slate-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-semibold text-white truncate">
                              {idx + 1}. {mod.label}
                            </h4>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                                mod.badge === 'Ready'
                                  ? 'text-teal-400 bg-teal-500/10'
                                  : 'text-slate-400 bg-navy-800'
                              }`}
                            >
                              {mod.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                            {mod.id === 'dashboard' && 'System status & active pipeline overview'}
                            {mod.id === 'resume' && 'Initial resume upload, parsing & view'}
                            {mod.id === 'upload' && 'Supporting documents ingestion'}
                            {mod.id === 'analysis' && 'Extraction & fact verification'}
                            {mod.id === 'proposals' && 'ATS-tailored content generation'}
                            {mod.id === 'approvals' && 'User diff review & accept/reject'}
                            {mod.id === 'history' && 'Audit trail & version snapshots'}
                            {mod.id === 'export' && 'Export to styled PDF & DOCX'}
                            {mod.id === 'profile' && 'Target roles & verified skills'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Module Placeholder for Non-Dashboard Tabs */
            <div className="max-w-4xl mx-auto py-12 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-navy-850 border border-navy-700 flex items-center justify-center text-teal-400 shadow-lg">
                {React.createElement(activeModule.icon, { className: 'w-8 h-8' })}
              </div>
              <div>
                <span className="text-xs font-semibold text-teal-400 uppercase tracking-wider bg-teal-500/10 px-3 py-1 rounded-full border border-teal-500/20">
                  {activeModule.badge}
                </span>
                <h3 className="text-2xl font-bold text-white mt-3">{activeModule.label} Module</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto mt-2 leading-relaxed">
                  This module foundation is registered in the architecture and ready to be implemented in the next phase upon approval.
                </p>
              </div>
              <div className="pt-4">
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className="px-4 py-2 bg-navy-800 hover:bg-navy-700 text-teal-300 rounded-lg text-xs font-medium border border-navy-700 transition"
                >
                  Return to Dashboard
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
