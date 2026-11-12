const API_BASE = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000/api/v1' : '/api/v1');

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

export function getResumeDownloadUrl(resumeId) {
  return `${API_BASE}/resumes/${resumeId}/download`;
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
