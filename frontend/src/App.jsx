import React, { useState, useEffect, useRef } from 'react';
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
  Server,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  FileCode,
  Check,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Github,
  Briefcase,
  GraduationCap,
  FolderGit2,
  Award,
  Layers,
  ArrowUpRight,
  Eye,
  Trash2,
} from 'lucide-react';
import {
  checkSystemHealth,
  getSystemOverview,
  uploadResume,
  getActiveResume,
  getResumeDownloadUrl,
  deleteResume,
} from './services/api';

const MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: 'Ready' },
  { id: 'resume', label: 'My Resume', icon: FileText, badge: 'Active' },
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
  const [activeResumeData, setActiveResumeData] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [resumeViewMode, setResumeViewMode] = useState('parsed'); // 'parsed' or 'raw'
  const fileInputRef = useRef(null);

  const fetchAllData = async () => {
    setIsRefreshing(true);
    const health = await checkSystemHealth();
    setBackendHealth(health);

    if (health.status === 'ok' || health.status === 'degraded') {
      const overview = await getSystemOverview();
      setSystemOverview(overview);

      const resumeResp = await getActiveResume();
      if (resumeResp.has_active && resumeResp.resume) {
        setActiveResumeData(resumeResp.resume);
      } else {
        setActiveResumeData(null);
      }
    }
    setIsRefreshing(false);
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const result = await uploadResume(file);
      setUploadSuccess(`Successfully parsed ${result.filename}! (${result.word_count} words extracted)`);
      await fetchAllData();
      setActiveTab('resume');
    } catch (err) {
      setUploadError(err.message || 'Failed to upload and parse resume.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteResume = async (resumeId) => {
    if (!window.confirm('Are you sure you want to delete this resume?')) return;
    try {
      await deleteResume(resumeId);
      await fetchAllData();
    } catch (err) {
      alert(`Error deleting resume: ${err.message}`);
    }
  };

  const parsed = activeResumeData?.version?.parsed_content || {};
  const contact = parsed.contact || {};
  const skills = parsed.skills || [];
  const categorizedSkills = parsed.skills_categorized || {};
  const experience = parsed.experience || [];
  const education = parsed.education || [];
  const projects = parsed.projects || [];
  const certifications = parsed.certifications || [];

  return (
    <div className="flex h-screen bg-navy-950 text-slate-100 font-sans overflow-hidden">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".pdf,.docx,.doc"
        className="hidden"
      />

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
                      item.badge === 'Ready' || item.badge === 'Active'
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

        {/* Backend health footer */}
        <div className="p-4 border-t border-navy-800 bg-navy-900/60">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
              <Server className="w-3.5 h-3.5 text-teal-400" />
              FastAPI Core
            </span>
            <button
              onClick={fetchAllData}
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
            <span className="text-slate-300 font-medium capitalize">
              {backendHealth?.status || 'Connecting...'}
            </span>
            <span className="text-slate-500 text-[11px]">
              {backendHealth ? `v${backendHealth.version}` : ''}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-navy-950">
        {/* Top Header */}
        <header className="h-16 border-b border-navy-800 bg-navy-900/40 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-semibold text-white tracking-tight">
              {MODULES.find((m) => m.id === activeTab)?.label}
            </h2>
            <span className="text-xs bg-navy-800 text-slate-400 px-2 py-0.5 rounded border border-navy-700">
              Phase 2 Active
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="flex items-center space-x-2 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-navy-950 font-semibold px-4 py-2 rounded-lg text-sm shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{isUploading ? 'Parsing Resume...' : 'Upload Resume'}</span>
            </button>
          </div>
        </header>

        {/* Dynamic Notification Banners */}
        {uploadSuccess && (
          <div className="bg-emerald-950/80 border-b border-emerald-500/30 text-emerald-300 px-8 py-2.5 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400" />
              {uploadSuccess}
            </span>
            <button onClick={() => setUploadSuccess(null)} className="text-emerald-400 hover:text-emerald-200">
              ✕
            </button>
          </div>
        )}
        {uploadError && (
          <div className="bg-rose-950/80 border-b border-rose-500/30 text-rose-300 px-8 py-2.5 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400" />
              {uploadError}
            </span>
            <button onClick={() => setUploadError(null)} className="text-rose-400 hover:text-rose-200">
              ✕
            </button>
          </div>
        )}

        {/* View Router */}
        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-6 max-w-6xl mx-auto">
              {/* Stat Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-navy-900 border border-navy-800 p-5 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs uppercase font-semibold">Active Resume</span>
                    <FileText className="w-4 h-4 text-teal-400" />
                  </div>
                  <div className="text-lg font-bold text-white truncate">
                    {activeResumeData ? activeResumeData.title : 'None uploaded'}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {activeResumeData ? `Version ${activeResumeData.version?.version_number || 1} • ${activeResumeData.file_type.toUpperCase()}` : 'Upload PDF/DOCX to begin'}
                  </div>
                </div>

                <div className="bg-navy-900 border border-navy-800 p-5 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs uppercase font-semibold">Verified Skills</span>
                    <Layers className="w-4 h-4 text-teal-400" />
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {skills.length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {Object.keys(categorizedSkills).length} Skill categories
                  </div>
                </div>

                <div className="bg-navy-900 border border-navy-800 p-5 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs uppercase font-semibold">Experience Entries</span>
                    <Briefcase className="w-4 h-4 text-teal-400" />
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {experience.length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {experience.reduce((acc, curr) => acc + (curr.bullets?.length || 0), 0)} Bullet points
                  </div>
                </div>

                <div className="bg-navy-900 border border-navy-800 p-5 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs uppercase font-semibold">System Pipeline</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {backendHealth?.database_connected ? 'Connected' : 'Offline'}
                  </div>
                  <div className="text-xs text-teal-400 mt-1">
                    SQLite + PyMuPDF Active
                  </div>
                </div>
              </div>

              {/* Upload Dropzone Hero Card */}
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-8 relative overflow-hidden">
                <div className="max-w-2xl">
                  <span className="text-xs font-semibold text-teal-400 tracking-wider uppercase bg-teal-500/10 px-2.5 py-1 rounded-full border border-teal-500/20">
                    Phase 2 Core Feature
                  </span>
                  <h3 className="text-2xl font-bold text-white mt-3 mb-2">
                    Intelligent Resume Parser & Storage
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed mb-6">
                    Upload your baseline resume in PDF or DOCX format. ResumePilot extracts contact details, work history, projects, and skills into a structured JSON model ready for AI-assisted updates.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="flex items-center space-x-2 bg-teal-500 hover:bg-teal-400 text-navy-950 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>{isUploading ? 'Extracting Text...' : 'Select Resume File'}</span>
                    </button>
                    {activeResumeData && (
                      <button
                        onClick={() => setActiveTab('resume')}
                        className="flex items-center space-x-2 bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4 text-teal-400" />
                        <span>View Parsed Resume</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Summary Preview if Resume exists */}
              {activeResumeData && (
                <div className="bg-navy-900 border border-navy-800 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-navy-800">
                    <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-400" />
                      Active Candidate Profile
                    </h4>
                    <span className="text-xs text-slate-400">
                      {activeResumeData.original_filename}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-slate-500">Name</div>
                      <div className="text-white font-medium">{contact.full_name || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Email</div>
                      <div className="text-white font-medium">{contact.email || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Detected Skills</div>
                      <div className="text-teal-400 font-medium">{skills.slice(0, 8).join(', ')}{skills.length > 8 ? '...' : ''}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'resume' && (
            <div className="max-w-5xl mx-auto space-y-6">
              {!activeResumeData ? (
                /* Empty State Upload Box */
                <div className="bg-navy-900 border-2 border-dashed border-navy-700 hover:border-teal-500/50 transition-colors rounded-2xl p-12 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-4">
                    <UploadCloud className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">No Active Resume Uploaded</h3>
                  <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">
                    Upload your baseline resume (PDF or DOCX). ResumePilot will automatically segment it into contact details, work history, projects, and skills.
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="inline-flex items-center space-x-2 bg-teal-500 hover:bg-teal-400 text-navy-950 font-semibold px-6 py-3 rounded-xl text-sm transition-all cursor-pointer shadow-lg shadow-teal-500/10 disabled:opacity-50"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>{isUploading ? 'Parsing Document...' : 'Upload PDF / DOCX'}</span>
                  </button>
                </div>
              ) : (
                /* Parsed Resume View */
                <div className="space-y-6">
                  {/* Candidate Header Bar */}
                  <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-navy-800">
                      <div>
                        <div className="flex items-center gap-3">
                          <h2 className="text-2xl font-bold text-white tracking-tight">
                            {contact.full_name || 'Candidate Name'}
                          </h2>
                          <span className="text-xs bg-teal-500/10 text-teal-300 border border-teal-500/30 px-2.5 py-0.5 rounded-full font-medium">
                            Active Baseline (v{activeResumeData.version?.version_number || 1})
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Source file: <span className="text-slate-300 font-mono">{activeResumeData.original_filename}</span> • Uploaded on {new Date(activeResumeData.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* View Mode Toggle */}
                        <div className="bg-navy-950 p-1 rounded-lg border border-navy-800 flex items-center">
                          <button
                            onClick={() => setResumeViewMode('parsed')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                              resumeViewMode === 'parsed'
                                ? 'bg-teal-500 text-navy-950 font-semibold'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Structured
                          </button>
                          <button
                            onClick={() => setResumeViewMode('raw')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                              resumeViewMode === 'raw'
                                ? 'bg-teal-500 text-navy-950 font-semibold'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Raw Text
                          </button>
                        </div>

                        {/* Download Original File */}
                        <a
                          href={getResumeDownloadUrl(activeResumeData.id)}
                          download
                          className="flex items-center space-x-1.5 bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                          title="Download original file"
                        >
                          <Download className="w-3.5 h-3.5 text-teal-400" />
                          <span>Download</span>
                        </a>

                        {/* Replace Button */}
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center space-x-1.5 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>Replace</span>
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteResume(activeResumeData.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                          title="Delete resume"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Contact Pills */}
                    <div className="flex flex-wrap items-center gap-4 pt-4 text-xs text-slate-300">
                      {contact.email && (
                        <div className="flex items-center gap-1.5 bg-navy-950 px-3 py-1.5 rounded-lg border border-navy-800">
                          <Mail className="w-3.5 h-3.5 text-teal-400" />
                          <span>{contact.email}</span>
                        </div>
                      )}
                      {contact.phone && (
                        <div className="flex items-center gap-1.5 bg-navy-950 px-3 py-1.5 rounded-lg border border-navy-800">
                          <Phone className="w-3.5 h-3.5 text-teal-400" />
                          <span>{contact.phone}</span>
                        </div>
                      )}
                      {contact.location && (
                        <div className="flex items-center gap-1.5 bg-navy-950 px-3 py-1.5 rounded-lg border border-navy-800">
                          <MapPin className="w-3.5 h-3.5 text-teal-400" />
                          <span>{contact.location}</span>
                        </div>
                      )}
                      {contact.linkedin_url && (
                        <a
                          href={contact.linkedin_url.startsWith('http') ? contact.linkedin_url : `https://${contact.linkedin_url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 bg-navy-950 hover:bg-navy-850 px-3 py-1.5 rounded-lg border border-navy-800 text-teal-400"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                          <span>LinkedIn</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                      {contact.github_url && (
                        <a
                          href={contact.github_url.startsWith('http') ? contact.github_url : `https://${contact.github_url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 bg-navy-950 hover:bg-navy-850 px-3 py-1.5 rounded-lg border border-navy-800 text-teal-400"
                        >
                          <Github className="w-3.5 h-3.5" />
                          <span>GitHub</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Body Content: Structured vs Raw */}
                  {resumeViewMode === 'raw' ? (
                    <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                        Raw Extracted Document Stream
                      </h4>
                      <pre className="bg-navy-950 p-4 rounded-xl text-xs text-slate-300 font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto border border-navy-800">
                        {activeResumeData.version?.raw_text || 'No raw text available.'}
                      </pre>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Summary Section */}
                      {parsed.summary && (
                        <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
                          <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5" />
                            Professional Summary
                          </h4>
                          <p className="text-sm text-slate-300 leading-relaxed">
                            {parsed.summary}
                          </p>
                        </div>
                      )}

                      {/* Skills Section */}
                      {skills.length > 0 && (
                        <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
                          <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Layers className="w-3.5 h-3.5" />
                            Extracted Skills ({skills.length})
                          </h4>
                          {Object.keys(categorizedSkills).length > 0 ? (
                            <div className="space-y-3">
                              {Object.entries(categorizedSkills).map(([cat, items]) => (
                                <div key={cat} className="flex flex-col md:flex-row md:items-center gap-2 text-xs">
                                  <span className="font-semibold text-slate-300 w-32 shrink-0">{cat}:</span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {items.map((item, idx) => (
                                      <span
                                        key={idx}
                                        className="bg-navy-950 border border-navy-750 text-teal-300 px-2.5 py-1 rounded-md text-xs font-medium"
                                      >
                                        {item}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {skills.map((skill, idx) => (
                                <span
                                  key={idx}
                                  className="bg-navy-950 border border-navy-750 text-teal-300 px-3 py-1 rounded-lg text-xs font-medium"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Work Experience */}
                      {experience.length > 0 && (
                        <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 space-y-5">
                          <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider flex items-center gap-2">
                            <Briefcase className="w-3.5 h-3.5" />
                            Work Experience ({experience.length})
                          </h4>
                          <div className="space-y-6">
                            {experience.map((exp, idx) => (
                              <div key={idx} className="border-l-2 border-teal-500/40 pl-4 py-1">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                                  <h5 className="font-semibold text-white text-base">
                                    {exp.title || 'Role / Position'}
                                  </h5>
                                  <span className="text-xs text-teal-400 font-medium">
                                    {exp.start_date || ''} {exp.start_date && exp.end_date ? '—' : ''} {exp.end_date || ''}
                                  </span>
                                </div>
                                {exp.company && (
                                  <div className="text-xs text-slate-400 font-medium mb-3">
                                    {exp.company}
                                  </div>
                                )}
                                {exp.bullets && exp.bullets.length > 0 && (
                                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                                    {exp.bullets.map((b, bIdx) => (
                                      <li key={bIdx} className="leading-relaxed">
                                        {b}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Projects */}
                      {projects.length > 0 && (
                        <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 space-y-4">
                          <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider flex items-center gap-2">
                            <FolderGit2 className="w-3.5 h-3.5" />
                            Projects ({projects.length})
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {projects.map((proj, idx) => (
                              <div key={idx} className="bg-navy-950 border border-navy-800 p-4 rounded-xl">
                                <h5 className="font-semibold text-white text-sm mb-1">{proj.name}</h5>
                                {proj.technologies && proj.technologies.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mb-2">
                                    {proj.technologies.map((t, tIdx) => (
                                      <span key={tIdx} className="text-[10px] bg-navy-900 text-teal-300 px-1.5 py-0.5 rounded border border-navy-800">
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {proj.bullets && proj.bullets.length > 0 && (
                                  <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                                    {proj.bullets.map((b, bIdx) => (
                                      <li key={bIdx}>{b}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Education */}
                      {education.length > 0 && (
                        <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
                          <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <GraduationCap className="w-3.5 h-3.5" />
                            Education
                          </h4>
                          <div className="space-y-4">
                            {education.map((edu, idx) => (
                              <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-navy-850 pb-3 last:border-0 last:pb-0">
                                <div>
                                  <div className="text-sm font-semibold text-white">{edu.degree || edu.institution}</div>
                                  <div className="text-xs text-slate-400">{edu.institution}</div>
                                </div>
                                <div className="text-xs text-teal-400 sm:text-right mt-1 sm:mt-0">
                                  {edu.start_date || ''} {edu.start_date && edu.end_date ? '—' : ''} {edu.end_date || ''}
                                  {edu.gpa && <div className="text-slate-400">GPA: {edu.gpa}</div>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Certifications */}
                      {certifications.length > 0 && (
                        <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
                          <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Award className="w-3.5 h-3.5" />
                            Certifications & Licenses
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {certifications.map((cert, idx) => (
                              <div key={idx} className="bg-navy-950 border border-navy-800 px-3 py-1.5 rounded-lg text-xs text-slate-200">
                                <span className="font-medium text-white">{cert.name}</span>
                                {cert.issuer && <span className="text-slate-400 ml-1.5">• {cert.issuer}</span>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Placeholders for upcoming phases */}
          {activeTab !== 'dashboard' && activeTab !== 'resume' && (
            <div className="bg-navy-900 border border-navy-800 rounded-2xl p-12 text-center max-w-xl mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                {MODULES.find((m) => m.id === activeTab)?.label}
              </h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                This module belongs to {MODULES.find((m) => m.id === activeTab)?.badge}.
                Phase 2 (Resume Upload & Parsing) is complete and operational in the "My Resume" tab.
              </p>
              <button
                onClick={() => setActiveTab('resume')}
                className="bg-navy-800 hover:bg-navy-750 text-teal-300 border border-teal-500/30 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                Go to My Resume
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
