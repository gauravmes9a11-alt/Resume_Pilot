const API_BASE = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000/api/v1' : '/api/v1');

// Health & System
export async function checkSystemHealth() {
  try {
    const res = await fetch(`${API_BASE}/system/health`);
    if (!res.ok) {
      throw new Error(`Health check failed with status: ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return {
      status: 'offline',
      error: error.message,
      database_connected: false,
      storage_directories_ready: false,
      openai_configured: false,
    };
  }
}

export async function getSystemOverview() {
  try {
    const res = await fetch(`${API_BASE}/system/overview`);
    if (!res.ok) {
      throw new Error(`Overview fetch failed with status: ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return null;
  }
}

// Resumes
export async function uploadResume(file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/resumes/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Upload failed with status: ${res.status}`);
  }

  return await res.json();
}

export async function getActiveResume() {
  try {
    const res = await fetch(`${API_BASE}/resumes/active`);
    if (!res.ok) {
      throw new Error(`Active resume fetch failed: ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error('Error fetching active resume:', error);
    return { has_active: false, resume: null };
  }
}

export async function getAllResumes() {
  try {
    const res = await fetch(`${API_BASE}/resumes`);
    if (!res.ok) {
      throw new Error(`Resumes list failed: ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error('Error listing resumes:', error);
    return { resumes: [], total: 0 };
  }
}

export async function getResumeDetails(resumeId) {
  const res = await fetch(`${API_BASE}/resumes/${resumeId}`);
  if (!res.ok) throw new Error('Failed to fetch resume details');
  return await res.json();
}

export async function restoreResumeVersion(resumeId, versionId) {
  const res = await fetch(`${API_BASE}/resumes/${resumeId}/versions/${versionId}/restore`, {
    method: 'POST',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to restore version');
  }
  return await res.json();
}

export function getResumeDownloadUrl(resumeId) {
  return `${API_BASE}/resumes/${resumeId}/download`;
}

export function getResumePdfExportUrl(resumeId, versionId) {
  return versionId
    ? `${API_BASE}/resumes/${resumeId}/export/pdf?version_id=${versionId}`
    : `${API_BASE}/resumes/${resumeId}/export/pdf`;
}

export async function deleteResume(resumeId) {
  const res = await fetch(`${API_BASE}/resumes/${resumeId}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Delete failed');
  }
  return await res.json();
}

// Achievements
export async function getAchievements() {
  try {
    const res = await fetch(`${API_BASE}/achievements`);
    if (!res.ok) throw new Error('Failed to list achievements');
    return await res.json();
  } catch (error) {
    console.error('Error listing achievements:', error);
    return { achievements: [], total: 0 };
  }
}

export async function createAchievement(formData) {
  const res = await fetch(`${API_BASE}/achievements`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to create achievement');
  }
  return await res.json();
}

export async function deleteAchievement(id) {
  const res = await fetch(`${API_BASE}/achievements/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete achievement');
  return await res.json();
}

// AI Analysis
export async function analyzeAchievement(achievementId) {
  const res = await fetch(`${API_BASE}/analysis/${achievementId}`, {
    method: 'POST',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to analyze achievement');
  }
  return await res.json();
}

export async function getAnalysisOverview() {
  try {
    const res = await fetch(`${API_BASE}/analysis/overview`);
    if (!res.ok) throw new Error('Failed to fetch analysis overview');
    return await res.json();
  } catch (error) {
    return { achievements_count: 0, analyzed_count: 0, pending_proposals_count: 0, approved_proposals_count: 0 };
  }
}

// Proposals & Approvals
export async function getProposals(statusFilter = null) {
  try {
    const url = statusFilter ? `${API_BASE}/proposals?status_filter=${statusFilter}` : `${API_BASE}/proposals`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to list proposals');
    return await res.json();
  } catch (error) {
    console.error('Error listing proposals:', error);
    return { proposals: [], total: 0 };
  }
}

export async function approveProposal(proposalId) {
  const res = await fetch(`${API_BASE}/proposals/${proposalId}/approve`, {
    method: 'POST',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to approve proposal');
  }
  return await res.json();
}

export async function rejectProposal(proposalId, reason = '') {
  const res = await fetch(`${API_BASE}/proposals/${proposalId}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rejection_reason: reason }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to reject proposal');
  }
  return await res.json();
}

// Candidate Profile & Skills
export async function getProfile() {
  try {
    const res = await fetch(`${API_BASE}/profile`);
    if (!res.ok) throw new Error('Failed to get profile');
    return await res.json();
  } catch (error) {
    console.error('Error getting profile:', error);
    return null;
  }
}

export async function updateProfile(data) {
  const res = await fetch(`${API_BASE}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to update profile');
  }
  return await res.json();
}

export async function addProfileSkill(skill) {
  const res = await fetch(`${API_BASE}/profile/skills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skill }),
  });
  if (!res.ok) throw new Error('Failed to add skill');
  return await res.json();
}

export async function removeProfileSkill(skill) {
  const res = await fetch(`${API_BASE}/profile/skills/${encodeURIComponent(skill)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to remove skill');
  return await res.json();
}
