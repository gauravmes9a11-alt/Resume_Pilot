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
  Plus,
  X,
  Clock,
  RotateCcw,
  CheckCheck,
  XCircle,
  TrendingUp,
} from 'lucide-react';
import {
  checkSystemHealth,
  getSystemOverview,
  uploadResume,
  getActiveResume,
  getAllResumes,
  getResumeDetails,
  restoreResumeVersion,
  getResumeDownloadUrl,
  getResumePdfExportUrl,
  deleteResume,
  getAchievements,
  createAchievement,
  deleteAchievement,
  analyzeAchievement,
  getAnalysisOverview,
  getProposals,
  approveProposal,
  rejectProposal,
  getProfile,
  updateProfile,
  addProfileSkill,
  removeProfileSkill,
} from './services/api';

const MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: 'Ready' },
  { id: 'resume', label: 'My Resume', icon: FileText, badge: 'Active' },
  { id: 'upload', label: 'Achievement Upload', icon: UploadCloud, badge: 'Evidence' },
  { id: 'analysis', label: 'AI Analysis', icon: Sparkles, badge: 'Verified' },
  { id: 'proposals', label: 'Proposed Changes', icon: GitPullRequest, badge: 'Review' },
  { id: 'approvals', label: 'Approval Workflow', icon: CheckCircle2, badge: 'Audit' },
  { id: 'history', label: 'Version History', icon: History, badge: 'Timeline' },
  { id: 'export', label: 'PDF & DOCX Export', icon: Download, badge: 'Export' },
  { id: 'profile', label: 'Profile & Skills', icon: UserCheck, badge: 'Profile' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [backendHealth, setBackendHealth] = useState(null);
  const [systemOverview, setSystemOverview] = useState(null);
  const [activeResumeData, setActiveResumeData] = useState(null);
  const [allResumes, setAllResumes] = useState([]);
  const [resumeDetails, setResumeDetails] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [analysisOverview, setAnalysisOverview] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [profile, setProfile] = useState(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState(null); // { type: 'success' | 'error', text: '' }
  const [resumeViewMode, setResumeViewMode] = useState('parsed'); // 'parsed' or 'raw'
  const [proposalFilter, setProposalFilter] = useState('all');

  // Form states
  const [achForm, setAchForm] = useState({
    title: '',
    category: 'project',
    organization: '',
    date_start: '',
    date_end: '',
    description: '',
  });
  const [achFile, setAchFile] = useState(null);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    target_role: '',
    email: '',
    phone: '',
    location: '',
    linkedin_url: '',
    github_url: '',
  });

  const fileInputRef = useRef(null);
  const achFileInputRef = useRef(null);

  const showNotification = (text, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 6000);
  };

  const fetchAllData = async () => {
    setIsRefreshing(true);
    try {
      const health = await checkSystemHealth();
      setBackendHealth(health);

      if (health.status === 'ok' || health.status === 'degraded') {
        const [overview, resumeResp, resumesList, achResp, analOverview, propResp, profResp] =
          await Promise.all([
            getSystemOverview(),
            getActiveResume(),
            getAllResumes(),
            getAchievements(),
            getAnalysisOverview(),
            getProposals(),
            getProfile(),
          ]);

        setSystemOverview(overview);
        setAllResumes(resumesList.resumes || []);
        setAchievements(achResp.achievements || []);
        setAnalysisOverview(analOverview);
        setProposals(propResp.proposals || []);

        if (profResp) {
          setProfile(profResp);
          setProfileForm({
            full_name: profResp.full_name || '',
            target_role: profResp.target_role || '',
            email: profResp.email || '',
            phone: profResp.phone || '',
            location: profResp.location || '',
            linkedin_url: profResp.linkedin_url || '',
            github_url: profResp.github_url || '',
          });
        }

        if (resumeResp.has_active && resumeResp.resume) {
          setActiveResumeData(resumeResp.resume);
          const details = await getResumeDetails(resumeResp.resume.id);
          setResumeDetails(details);
        } else {
          setActiveResumeData(null);
          setResumeDetails(null);
        }
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const result = await uploadResume(file);
      showNotification(`Successfully parsed ${result.filename}! (${result.word_count} words extracted)`);
      await fetchAllData();
      setActiveTab('resume');
    } catch (err) {
      showNotification(err.message || 'Failed to upload and parse resume.', 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteResume = async (resumeId) => {
    if (!window.confirm('Are you sure you want to delete this resume?')) return;
    try {
      await deleteResume(resumeId);
      showNotification('Resume deleted successfully.');
      await fetchAllData();
    } catch (err) {
      showNotification(`Error deleting resume: ${err.message}`, 'error');
    }
  };

  const handleCreateAchievement = async (e) => {
    e.preventDefault();
    if (!achForm.title.trim()) {
      showNotification('Please provide an achievement title.', 'error');
      return;
    }

    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', achForm.title);
      formData.append('category', achForm.category);
      formData.append('organization', achForm.organization);
      formData.append('date_start', achForm.date_start);
      formData.append('date_end', achForm.date_end);
      formData.append('description', achForm.description);
      if (achFile) {
        formData.append('file', achFile);
      }

      await createAchievement(formData);
      showNotification('Achievement and evidence uploaded successfully!');
      setAchForm({
        title: '',
        category: 'project',
        organization: '',
        date_start: '',
        date_end: '',
        description: '',
      });
      setAchFile(null);
      if (achFileInputRef.current) achFileInputRef.current.value = '';
      await fetchAllData();
    } catch (err) {
      showNotification(`Failed to create achievement: ${err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAchievement = async (id) => {
    if (!window.confirm('Delete this achievement?')) return;
    try {
      await deleteAchievement(id);
      showNotification('Achievement removed.');
      await fetchAllData();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  const handleAnalyzeAchievement = async (achievementId) => {
    setActionLoading(true);
    try {
      const result = await analyzeAchievement(achievementId);
      showNotification(result.message || 'AI analysis complete! New proposals generated.');
      await fetchAllData();
      setActiveTab('proposals');
    } catch (err) {
      showNotification(`Analysis failed: ${err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveProposal = async (proposalId) => {
    setActionLoading(true);
    try {
      const res = await approveProposal(proposalId);
      showNotification(res.message || 'Change approved! Integrated into new resume version.');
      await fetchAllData();
    } catch (err) {
      showNotification(`Approval failed: ${err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectProposal = async (proposalId) => {
    const reason = window.prompt('Optional: Reason for declining this proposal', 'Declined by user');
    if (reason === null) return;
    setActionLoading(true);
    try {
      await rejectProposal(proposalId, reason);
      showNotification('Proposal rejected.');
      await fetchAllData();
    } catch (err) {
      showNotification(`Rejection failed: ${err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestoreVersion = async (resumeId, versionId) => {
    if (!window.confirm('Set this version as the active baseline resume?')) return;
    setActionLoading(true);
    try {
      const res = await restoreResumeVersion(resumeId, versionId);
      showNotification(res.message || 'Version restored successfully.');
      await fetchAllData();
    } catch (err) {
      showNotification(`Failed to restore version: ${err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await updateProfile(profileForm);
      showNotification('Profile updated successfully!');
      await fetchAllData();
    } catch (err) {
      showNotification(`Update failed: ${err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!newSkillInput.trim()) return;
    try {
      await addProfileSkill(newSkillInput.trim());
      setNewSkillInput('');
      await fetchAllData();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  const handleRemoveSkill = async (skill) => {
    try {
      await removeProfileSkill(skill);
      await fetchAllData();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  // Resume Content shortcuts
  const parsed = activeResumeData?.version?.parsed_content || {};
  const contact = parsed.contact || {};
  const skills = profile?.skills_inventory?.length ? profile.skills_inventory : (parsed.skills || []);
  const categorizedSkills = parsed.skills_categorized || {};
  const experience = parsed.experience || [];
  const education = parsed.education || [];
  const projects = parsed.projects || [];
  const certifications = parsed.certifications || [];

  const pendingProposals = proposals.filter((p) => p.status === 'pending');
  const reviewedProposals = proposals.filter((p) => p.status !== 'pending');
  const filteredProposals = proposalFilter === 'all'
    ? proposals
    : proposals.filter((p) => p.status === proposalFilter);

  return (
    <div className="flex h-screen bg-navy-950 text-slate-100 font-sans overflow-hidden">
      {/* Hidden File Input for Resume */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".pdf,.docx,.doc"
        className="hidden"
      />

      {/* Sidebar Navigation */}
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

        {/* Modules Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
            Agent Modules
          </div>
          {MODULES.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            let badgeCount = null;
            if (item.id === 'proposals' && pendingProposals.length > 0) {
              badgeCount = pendingProposals.length;
            } else if (item.id === 'upload' && achievements.length > 0) {
              badgeCount = achievements.length;
            }

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-navy-800 text-teal-300 border border-teal-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-navy-850'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {badgeCount !== null && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-teal-500 text-navy-950">
                      {badgeCount}
                    </span>
                  )}
                  {item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                        item.badge === 'Ready' || item.badge === 'Active'
                          ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                          : 'bg-navy-800 text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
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
              className="text-slate-400 hover:text-teal-300 transition-colors p-1 rounded cursor-pointer"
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
            <span className="text-xs bg-teal-500/10 text-teal-300 px-2 py-0.5 rounded border border-teal-500/20 font-medium">
              Active System
            </span>
          </div>

          <div className="flex items-center space-x-3">
            {pendingProposals.length > 0 && activeTab !== 'proposals' && (
              <button
                onClick={() => setActiveTab('proposals')}
                className="flex items-center space-x-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                <GitPullRequest className="w-3.5 h-3.5" />
                <span>{pendingProposals.length} Pending Review</span>
              </button>
            )}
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

        {/* Dynamic Notification Banner */}
        {notification && (
          <div
            className={`px-8 py-2.5 text-xs flex items-center justify-between border-b ${
              notification.type === 'error'
                ? 'bg-rose-950/80 border-rose-500/30 text-rose-300'
                : 'bg-emerald-950/80 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <span className="flex items-center gap-2">
              {notification.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-400" />
              ) : (
                <Check className="w-4 h-4 text-emerald-400" />
              )}
              {notification.text}
            </span>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* View Router */}
        <div className="flex-1 overflow-y-auto p-8">
          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 max-w-6xl mx-auto">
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
                    {activeResumeData
                      ? `Version ${activeResumeData.version?.version_number || 1} • ${activeResumeData.file_type.toUpperCase()}`
                      : 'Upload PDF/DOCX to begin'}
                  </div>
                </div>

                <div className="bg-navy-900 border border-navy-800 p-5 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs uppercase font-semibold">Verified Skills</span>
                    <Layers className="w-4 h-4 text-teal-400" />
                  </div>
                  <div className="text-2xl font-bold text-white">{skills.length}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {Object.keys(categorizedSkills).length || 1} Skill categories
                  </div>
                </div>

                <div className="bg-navy-900 border border-navy-800 p-5 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs uppercase font-semibold">Achievements</span>
                    <Award className="w-4 h-4 text-teal-400" />
                  </div>
                  <div className="text-2xl font-bold text-white">{achievements.length}</div>
                  <div className="text-xs text-teal-400 mt-1">
                    {achievements.filter((a) => a.status === 'integrated').length} Integrated
                  </div>
                </div>

                <div className="bg-navy-900 border border-navy-800 p-5 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs uppercase font-semibold">Proposals Review</span>
                    <GitPullRequest className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-bold text-white">{pendingProposals.length}</div>
                  <div className="text-xs text-amber-400 mt-1">Pending user approval</div>
                </div>
              </div>

              {/* Upload Dropzone Hero Card */}
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-8 relative overflow-hidden">
                <div className="max-w-2xl">
                  <span className="text-xs font-semibold text-teal-400 tracking-wider uppercase bg-teal-500/10 px-2.5 py-1 rounded-full border border-teal-500/20">
                    AI Personal Resume Manager
                  </span>
                  <h3 className="text-2xl font-bold text-white mt-3 mb-2">
                    Continuous Resume Evolution Engine
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed mb-6">
                    Upload your baseline resume once. As you finish projects, internships, hackathons, or
                    certifications, upload evidence documents. The AI analyzes your achievements, crafts ATS-optimized
                    bullet points, and only applies changes after your explicit approval.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="flex items-center space-x-2 bg-teal-500 hover:bg-teal-400 text-navy-950 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>{isUploading ? 'Extracting Text...' : 'Upload Resume File'}</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('upload')}
                      className="flex items-center space-x-2 bg-navy-800 hover:bg-navy-750 text-teal-300 border border-teal-500/30 px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-teal-400" />
                      <span>Add Achievement Evidence</span>
                    </button>
                    {activeResumeData && (
                      <button
                        onClick={() => setActiveTab('export')}
                        className="flex items-center space-x-2 bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-teal-400" />
                        <span>Export PDF</span>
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
                    <span className="text-xs text-slate-400">{activeResumeData.original_filename}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-slate-500">Name</div>
                      <div className="text-white font-medium">{contact.full_name || profile?.full_name || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Target Role</div>
                      <div className="text-teal-400 font-medium">{profile?.target_role || 'Software Engineer'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Email</div>
                      <div className="text-white font-medium">{contact.email || profile?.email || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Skills Overview</div>
                      <div className="text-teal-400 font-medium truncate">
                        {skills.slice(0, 5).join(', ')}
                        {skills.length > 5 ? ` +${skills.length - 5} more` : ''}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. MY RESUME */}
          {activeTab === 'resume' && (
            <div className="max-w-5xl mx-auto space-y-6">
              {!activeResumeData ? (
                <div className="bg-navy-900 border-2 border-dashed border-navy-700 hover:border-teal-500/50 transition-colors rounded-2xl p-12 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-4">
                    <UploadCloud className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">No Active Resume Uploaded</h3>
                  <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">
                    Upload your baseline resume (PDF or DOCX). ResumePilot will automatically segment it into contact
                    details, work history, projects, and skills.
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
                <div className="space-y-6">
                  {/* Candidate Header Bar */}
                  <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-navy-800">
                      <div>
                        <div className="flex items-center gap-3">
                          <h2 className="text-2xl font-bold text-white tracking-tight">
                            {contact.full_name || profile?.full_name || 'Candidate Name'}
                          </h2>
                          <span className="text-xs bg-teal-500/10 text-teal-300 border border-teal-500/30 px-2.5 py-0.5 rounded-full font-medium">
                            Active Baseline (v{activeResumeData.version?.version_number || 1})
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Source file:{' '}
                          <span className="text-slate-300 font-mono">{activeResumeData.original_filename}</span> •
                          Uploaded on {new Date(activeResumeData.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="bg-navy-950 p-1 rounded-lg border border-navy-800 flex items-center">
                          <button
                            onClick={() => setResumeViewMode('parsed')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                              resumeViewMode === 'parsed'
                                ? 'bg-teal-500 text-navy-950 font-semibold'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Structured
                          </button>
                          <button
                            onClick={() => setResumeViewMode('raw')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                              resumeViewMode === 'raw'
                                ? 'bg-teal-500 text-navy-950 font-semibold'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Raw Text
                          </button>
                        </div>

                        <a
                          href={getResumePdfExportUrl(activeResumeData.id)}
                          download
                          className="flex items-center space-x-1.5 bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                          title="Export PDF"
                        >
                          <Download className="w-3.5 h-3.5 text-teal-400" />
                          <span>Export PDF</span>
                        </a>

                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center space-x-1.5 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>Replace</span>
                        </button>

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

                  {/* Body Content */}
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
                          <p className="text-sm text-slate-300 leading-relaxed">{parsed.summary}</p>
                        </div>
                      )}

                      {/* Skills Section */}
                      {skills.length > 0 && (
                        <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
                          <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Layers className="w-3.5 h-3.5" />
                            Technical Skills ({skills.length})
                          </h4>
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
                                    {exp.start_date || ''} {exp.start_date && exp.end_date ? '—' : ''}{' '}
                                    {exp.end_date || ''}
                                  </span>
                                </div>
                                {exp.company && (
                                  <div className="text-xs text-slate-400 font-medium mb-3">{exp.company}</div>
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
                                      <span
                                        key={tIdx}
                                        className="text-[10px] bg-navy-900 text-teal-300 px-1.5 py-0.5 rounded border border-navy-800"
                                      >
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
                              <div
                                key={idx}
                                className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-navy-850 pb-3 last:border-0 last:pb-0"
                              >
                                <div>
                                  <div className="text-sm font-semibold text-white">
                                    {edu.degree || edu.institution}
                                  </div>
                                  <div className="text-xs text-slate-400">{edu.institution}</div>
                                </div>
                                <div className="text-xs text-teal-400 sm:text-right mt-1 sm:mt-0">
                                  {edu.start_date || ''} {edu.start_date && edu.end_date ? '—' : ''}{' '}
                                  {edu.end_date || ''}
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
                              <div
                                key={idx}
                                className="bg-navy-950 border border-navy-800 px-3 py-1.5 rounded-lg text-xs text-slate-200"
                              >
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

          {/* 3. ACHIEVEMENT UPLOAD */}
          {activeTab === 'upload' && (
            <div className="max-w-5xl mx-auto space-y-6">
              {/* Upload Form Card */}
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                  <UploadCloud className="w-5 h-5 text-teal-400" />
                  Add Achievement & Evidence Document
                </h3>
                <p className="text-xs text-slate-400 mb-6">
                  Upload certificates, project deliverables, internship reports, or hackathon outcomes.
                  ResumePilot will analyze the evidence and propose verified additions to your resume.
                </p>

                <form onSubmit={handleCreateAchievement} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Achievement Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Built Distributed Cache in Go, AWS Certified Architect"
                        value={achForm.title}
                        onChange={(e) => setAchForm({ ...achForm, title: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                      <select
                        value={achForm.category}
                        onChange={(e) => setAchForm({ ...achForm, category: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      >
                        <option value="project">Project</option>
                        <option value="internship">Internship / Job</option>
                        <option value="hackathon">Hackathon</option>
                        <option value="certification">Certification</option>
                        <option value="course">Course / Workshop</option>
                        <option value="research">Research Paper</option>
                        <option value="award">Award / Recognition</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Organization / Issuer</label>
                      <input
                        type="text"
                        placeholder="e.g. Google, MIT, Independent Lab"
                        value={achForm.organization}
                        onChange={(e) => setAchForm({ ...achForm, organization: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Start Date</label>
                      <input
                        type="text"
                        placeholder="e.g. Jan 2026"
                        value={achForm.date_start}
                        onChange={(e) => setAchForm({ ...achForm, date_start: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">End Date / Completed</label>
                      <input
                        type="text"
                        placeholder="e.g. May 2026 or Present"
                        value={achForm.date_end}
                        onChange={(e) => setAchForm({ ...achForm, date_end: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Description & Quantifiable Outcomes
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Describe what you built or accomplished, key metrics (e.g. reduced latency by 35%), tools used..."
                      value={achForm.description}
                      onChange={(e) => setAchForm({ ...achForm, description: e.target.value })}
                      className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Evidence Document (PDF, DOCX, TXT, or Image)
                    </label>
                    <input
                      type="file"
                      ref={achFileInputRef}
                      onChange={(e) => setAchFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-navy-800 file:text-teal-300 hover:file:bg-navy-750 cursor-pointer"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="bg-teal-500 hover:bg-teal-400 text-navy-950 font-semibold px-6 py-2.5 rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {actionLoading ? 'Uploading...' : 'Save Achievement'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Achievements Table */}
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-base font-bold text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-teal-400" />
                    Uploaded Evidence Log ({achievements.length})
                  </h4>
                </div>

                {achievements.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-xs">
                    No achievements uploaded yet. Fill out the form above to add your first evidence record.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {achievements.map((ach) => (
                      <div
                        key={ach.id}
                        className="bg-navy-950 border border-navy-800 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white text-sm">{ach.title}</span>
                            <span className="text-[10px] bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2 py-0.5 rounded uppercase font-medium">
                              {ach.category}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                                ach.status === 'integrated'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : ach.status === 'changes_proposed'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-navy-800 text-slate-400'
                              }`}
                            >
                              {ach.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">
                            {ach.organization && `${ach.organization} • `}
                            {ach.date_start && `${ach.date_start} - ${ach.date_end || 'Present'}`}
                          </p>
                          {ach.description && (
                            <p className="text-xs text-slate-300 line-clamp-2">{ach.description}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleAnalyzeAchievement(ach.id)}
                            disabled={actionLoading}
                            className="flex items-center space-x-1.5 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-navy-950 font-semibold px-3 py-1.5 rounded-lg text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Analyze with AI</span>
                          </button>
                          <button
                            onClick={() => handleDeleteAchievement(ach.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. AI ANALYSIS */}
          {activeTab === 'analysis' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-teal-400" />
                      Verified Facts & Skill Extraction Hub
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      The AI agent extracts verified technical skills and measurable metrics from your uploaded evidence.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-teal-400 font-mono">
                      {analysisOverview?.analyzed_count || 0} Analyzed / {analysisOverview?.achievements_count || 0} Total
                    </span>
                  </div>
                </div>

                {achievements.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-xs">
                    No achievements available to analyze. Upload evidence in the "Achievement Upload" tab first.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {achievements.map((ach) => {
                      const analysis = ach.ai_analysis || {};
                      const skillsFound = analysis.extracted_skills || [];
                      const metricsFound = analysis.extracted_metrics || [];
                      const bullets = analysis.ats_recommended_bullets || [];

                      return (
                        <div key={ach.id} className="bg-navy-950 border border-navy-800 rounded-xl p-5 space-y-3">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-navy-850 pb-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-white text-base">{ach.title}</h4>
                                <span className="text-[10px] bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2 py-0.5 rounded uppercase font-medium">
                                  {ach.category}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {ach.organization || 'Independent'} • Status:{' '}
                                <span className="text-teal-400 capitalize">{ach.status.replace('_', ' ')}</span>
                              </p>
                            </div>
                            <button
                              onClick={() => handleAnalyzeAchievement(ach.id)}
                              disabled={actionLoading}
                              className="self-start md:self-auto flex items-center space-x-1.5 bg-navy-800 hover:bg-navy-750 text-teal-300 border border-teal-500/30 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                              <span>{ach.ai_analysis?.confidence_score ? 'Re-Run Analysis' : 'Run Analysis'}</span>
                            </button>
                          </div>

                          {analysis.confidence_score ? (
                            <div className="space-y-3 pt-1">
                              {/* Skills Extracted */}
                              <div>
                                <span className="text-xs font-semibold text-slate-300">Verified Technical Skills:</span>
                                <div className="flex flex-wrap gap-1.5 mt-1">
                                  {skillsFound.length > 0 ? (
                                    skillsFound.map((s, idx) => (
                                      <span
                                        key={idx}
                                        className="bg-navy-900 border border-navy-750 text-teal-300 px-2 py-0.5 rounded text-xs font-mono"
                                      >
                                        {s}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-xs text-slate-500">No specific technologies matched.</span>
                                  )}
                                </div>
                              </div>

                              {/* Metrics Extracted */}
                              {metricsFound.length > 0 && (
                                <div>
                                  <span className="text-xs font-semibold text-slate-300">Quantifiable Metrics:</span>
                                  <div className="flex flex-wrap gap-1.5 mt-1">
                                    {metricsFound.map((m, idx) => (
                                      <span
                                        key={idx}
                                        className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-xs"
                                      >
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* ATS Recommended Bullets */}
                              {bullets.length > 0 && (
                                <div className="bg-navy-900 border border-navy-850 p-3 rounded-lg">
                                  <span className="text-xs font-semibold text-teal-400 uppercase tracking-wider block mb-2">
                                    ATS Recommended Bullets:
                                  </span>
                                  <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                    {bullets.map((b, idx) => (
                                      <li key={idx} className="leading-relaxed">
                                        {b}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-xs text-slate-500 py-2">
                              Click "Run Analysis" to extract verified facts and generate ATS resume bullets.
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. PROPOSED CHANGES */}
          {activeTab === 'proposals' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <GitPullRequest className="w-5 h-5 text-amber-400" />
                    Pending Resume Proposals
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Review AI-drafted additions. Nothing is added to your active resume until you explicitly approve it.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-navy-900 border border-navy-800 p-1 rounded-lg">
                  {['all', 'pending', 'approved', 'rejected'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setProposalFilter(st)}
                      className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                        proposalFilter === st
                          ? 'bg-teal-500 text-navy-950 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredProposals.length === 0 ? (
                <div className="bg-navy-900 border border-navy-800 rounded-2xl p-12 text-center">
                  <CheckCircle2 className="w-12 h-12 text-teal-400 mx-auto mb-3" />
                  <h4 className="text-base font-bold text-white mb-1">No Proposals Found</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                    Upload an achievement and run AI Analysis to generate proposed updates for your resume.
                  </p>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="bg-navy-800 hover:bg-navy-750 text-teal-300 border border-teal-500/30 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  >
                    Go to Achievement Upload
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredProposals.map((prop) => (
                    <div
                      key={prop.id}
                      className="bg-navy-900 border border-navy-800 rounded-2xl p-6 space-y-4 shadow-sm"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-navy-800 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs bg-teal-500/10 text-teal-300 border border-teal-500/30 px-2.5 py-0.5 rounded-full font-medium uppercase">
                            Target: {prop.target_section}
                          </span>
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${
                              prop.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : prop.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {prop.status}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400">
                          Origin: <span className="text-slate-300 font-medium">{prop.achievement_title}</span>
                        </span>
                      </div>

                      {/* Rationale & Source Evidence */}
                      <div className="bg-navy-950 p-3.5 rounded-xl border border-navy-800 space-y-1.5 text-xs">
                        <div className="text-slate-300">
                          <span className="font-semibold text-teal-400">AI Rationale: </span>
                          {prop.rationale}
                        </div>
                        {prop.source_evidence && (
                          <div className="text-slate-400 italic">
                            <span className="font-semibold text-slate-300 not-italic">Source Evidence: </span>"
                            {prop.source_evidence}"
                          </div>
                        )}
                      </div>

                      {/* Proposed Content Diff Preview */}
                      <div className="bg-navy-950/60 border border-teal-500/30 rounded-xl p-4">
                        <div className="text-xs font-semibold text-teal-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Plus className="w-3.5 h-3.5" />
                          Proposed Addition to {prop.target_section}:
                        </div>

                        {prop.target_section === 'skills' ? (
                          <div className="flex flex-wrap gap-1.5">
                            {(prop.proposed_content?.new_skills || []).map((s, idx) => (
                              <span
                                key={idx}
                                className="bg-teal-500/20 text-teal-300 border border-teal-500/40 px-2.5 py-1 rounded-md text-xs font-mono"
                              >
                                + {s}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-2 text-xs">
                            <div className="font-bold text-white text-sm">
                              {prop.proposed_content?.title || prop.proposed_content?.name}
                              {prop.proposed_content?.company && (
                                <span className="text-slate-400 font-normal">
                                  {' '}
                                  — {prop.proposed_content.company}
                                </span>
                              )}
                            </div>
                            {prop.proposed_content?.bullets && (
                              <ul className="space-y-1 text-slate-300 list-disc list-inside">
                                {prop.proposed_content.bullets.map((b, idx) => (
                                  <li key={idx} className="leading-relaxed">
                                    {b}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action Buttons for Pending Proposals */}
                      {prop.status === 'pending' && (
                        <div className="flex items-center justify-end gap-3 pt-2">
                          <button
                            onClick={() => handleRejectProposal(prop.id)}
                            disabled={actionLoading}
                            className="flex items-center space-x-1.5 bg-navy-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-navy-700 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                          <button
                            onClick={() => handleApproveProposal(prop.id)}
                            disabled={actionLoading}
                            className="flex items-center space-x-1.5 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-navy-950 font-semibold px-5 py-2 rounded-lg text-xs shadow-md transition-all cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve & Integrate</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 6. APPROVAL WORKFLOW & AUDIT */}
          {activeTab === 'approvals' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-teal-400" />
                  Approval Workflow & Audit Trail
                </h3>
                <p className="text-xs text-slate-400 mb-6">
                  Complete history of all decisions made on proposed resume changes, guaranteeing strict user privacy and consent.
                </p>

                {reviewedProposals.length === 0 ? (
                  <div className="text-center py-10 text-slate-500 text-xs">
                    No approved or rejected proposals yet. Review pending items in the "Proposed Changes" tab.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reviewedProposals.map((item) => (
                      <div
                        key={item.id}
                        className="bg-navy-950 border border-navy-800 p-4 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs px-2 py-0.5 rounded font-medium ${
                                item.status === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {item.status.toUpperCase()}
                            </span>
                            <span className="font-semibold text-white text-sm">
                              {item.target_section.toUpperCase()} update from {item.achievement_title}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{item.rationale}</p>
                          {item.rejection_reason && (
                            <p className="text-xs text-rose-400 mt-1 italic">Reason: {item.rejection_reason}</p>
                          )}
                        </div>
                        <span className="text-xs text-slate-500 shrink-0">
                          {item.reviewed_at ? new Date(item.reviewed_at).toLocaleDateString() : 'Reviewed'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7. VERSION HISTORY */}
          {activeTab === 'history' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-navy-800">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <History className="w-5 h-5 text-teal-400" />
                      Immutable Resume Version Timeline
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Every approved change creates a new immutable version. You can roll back or restore any previous
                      version at any time.
                    </p>
                  </div>
                </div>

                {!resumeDetails?.versions || resumeDetails.versions.length === 0 ? (
                  <div className="text-center py-10 text-slate-500 text-xs">
                    No version history found. Upload a baseline resume to start tracking versions.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {resumeDetails.versions.map((ver) => (
                      <div
                        key={ver.id}
                        className={`bg-navy-950 border p-5 rounded-xl transition-all ${
                          ver.is_active ? 'border-teal-500/50 shadow-md shadow-teal-500/5' : 'border-navy-800'
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-base font-bold text-white">Version {ver.version_number}</span>
                              {ver.is_active && (
                                <span className="text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded-full font-semibold">
                                  Current Baseline
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 mt-1 font-medium">{ver.change_summary}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Created on {new Date(ver.created_at).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={getResumePdfExportUrl(activeResumeData.id, ver.id)}
                              download
                              className="flex items-center space-x-1.5 bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                            >
                              <Download className="w-3.5 h-3.5 text-teal-400" />
                              <span>Download v{ver.version_number}</span>
                            </a>

                            {!ver.is_active && (
                              <button
                                onClick={() => handleRestoreVersion(activeResumeData.id, ver.id)}
                                disabled={actionLoading}
                                className="flex items-center space-x-1.5 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore Baseline</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 8. PDF & DOCX EXPORT */}
          {activeTab === 'export' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-8 shadow-sm">
                <div className="max-w-2xl mb-8">
                  <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                    <Download className="w-6 h-6 text-teal-400" />
                    Export ATS-Optimized Resume
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    ResumePilot generates single-column, parseable ATS-compliant PDFs using ReportLab.
                    The formatting adheres to hiring software standards with zero unparseable graphics or columns.
                  </p>
                </div>

                {!activeResumeData ? (
                  <div className="text-center py-10 text-slate-500 text-xs">
                    Please upload an active resume before exporting.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Format Card 1: ATS PDF */}
                    <div className="bg-navy-950 border border-teal-500/30 rounded-xl p-6 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-bold text-white">Dynamic ATS PDF</span>
                          <span className="text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded font-semibold">
                            Recommended
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed mb-4">
                          Generated dynamically from your latest approved resume version (v{activeResumeData.version?.version_number || 1})
                          including all integrated achievements and skills.
                        </p>
                        <ul className="text-xs text-slate-300 space-y-1.5 mb-6">
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-teal-400" /> 100% Machine-readable single column layout
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-teal-400" /> Keyword & skill optimized headers
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-teal-400" /> Standard bullet typography
                          </li>
                        </ul>
                      </div>
                      <a
                        href={getResumePdfExportUrl(activeResumeData.id)}
                        download
                        className="w-full flex items-center justify-center space-x-2 bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold py-2.5 rounded-lg text-sm transition-colors text-center"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download ATS PDF</span>
                      </a>
                    </div>

                    {/* Format Card 2: Original Upload */}
                    <div className="bg-navy-950 border border-navy-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-bold text-white">Original Document</span>
                          <span className="text-[10px] bg-navy-800 text-slate-400 px-2 py-0.5 rounded font-mono uppercase">
                            {activeResumeData.file_type}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed mb-4">
                          Download the exact baseline file originally uploaded ({activeResumeData.original_filename}).
                        </p>
                      </div>
                      <a
                        href={getResumeDownloadUrl(activeResumeData.id)}
                        download
                        className="w-full flex items-center justify-center space-x-2 bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 font-semibold py-2.5 rounded-lg text-sm transition-colors text-center"
                      >
                        <Download className="w-4 h-4 text-teal-400" />
                        <span>Download Original File</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. PROFILE & SKILLS */}
          {activeTab === 'profile' && (
            <div className="max-w-5xl mx-auto space-y-6">
              {/* Profile Details Form */}
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-teal-400" />
                  Candidate Profile & Target Role
                </h3>
                <p className="text-xs text-slate-400 mb-6">
                  Manage your candidate profile and target job title. This guides AI recommendations and keyword alignment.
                </p>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={profileForm.full_name}
                        onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Target Role / Title</label>
                      <input
                        type="text"
                        value={profileForm.target_role}
                        onChange={(e) => setProfileForm({ ...profileForm, target_role: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Email</label>
                      <input
                        type="email"
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Phone</label>
                      <input
                        type="text"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Location</label>
                      <input
                        type="text"
                        value={profileForm.location}
                        onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">LinkedIn URL</label>
                      <input
                        type="text"
                        value={profileForm.linkedin_url}
                        onChange={(e) => setProfileForm({ ...profileForm, linkedin_url: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">GitHub URL</label>
                      <input
                        type="text"
                        value={profileForm.github_url}
                        onChange={(e) => setProfileForm({ ...profileForm, github_url: e.target.value })}
                        className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="bg-teal-500 hover:bg-teal-400 text-navy-950 font-semibold px-6 py-2 rounded-lg text-sm transition-colors cursor-pointer"
                    >
                      Save Profile
                    </button>
                  </div>
                </form>
              </div>

              {/* Verified Skills Inventory */}
              <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h4 className="text-base font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-teal-400" />
                      Verified Skills Inventory ({skills.length})
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Verified skills extracted from resumes and achievement credentials.
                    </p>
                  </div>

                  {/* Add Skill Input */}
                  <form onSubmit={handleAddSkill} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Add a new skill..."
                      value={newSkillInput}
                      onChange={(e) => setNewSkillInput(e.target.value)}
                      className="bg-navy-950 border border-navy-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 w-44"
                    />
                    <button
                      type="submit"
                      className="bg-teal-500 hover:bg-teal-400 text-navy-950 font-semibold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </form>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {skills.length === 0 ? (
                    <div className="text-xs text-slate-500 py-4">No skills registered in inventory yet.</div>
                  ) : (
                    skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="bg-navy-950 border border-navy-800 text-teal-300 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 group"
                      >
                        <span>{skill}</span>
                        <button
                          onClick={() => handleRemoveSkill(skill)}
                          className="text-slate-500 hover:text-rose-400 cursor-pointer"
                          title="Remove skill"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
