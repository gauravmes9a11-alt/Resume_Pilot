const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';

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
