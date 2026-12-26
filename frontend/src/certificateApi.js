export const CERT_API_BASE = import.meta.env.VITE_BACKEND_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000/api' : 'https://t-a-d.onrender.com/api');

const ADMIN_TOKEN_STORAGE_KEY = 'haited_cert_admin_token';
export const ADMIN_PASSCODE_FALLBACK = 'nur1438nur';

export const getAdminToken = () => {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export const setAdminToken = (token) => {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    else sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors (private mode etc.)
  }
};

export const clearAdminToken = () => setAdminToken('');

async function parseJsonResponse(res) {
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const error = new Error(data?.error || data?.message || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export async function adminLogin(passcode) {
  const res = await fetch(`${CERT_API_BASE}/admin/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode })
  });
  const data = await parseJsonResponse(res);
  if (data?.token) setAdminToken(data.token);
  return data;
}

export async function verifyAdminSession() {
  const token = getAdminToken();
  if (!token) return false;
  const res = await fetch(`${CERT_API_BASE}/admin/auth/verify`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (res.status === 401) {
    clearAdminToken();
    return false;
  }
  if (!res.ok) throw new Error('Unable to validate administrator session.');
  return true;
}

async function adminRequest(path, options = {}) {
  const token = getAdminToken();
  const headers = { ...(options.headers || {}), Authorization: `Bearer ${token}` };
  const res = await fetch(`${CERT_API_BASE}${path}`, { ...options, headers });
  if (res.status === 401) clearAdminToken();
  return parseJsonResponse(res);
}

export async function fetchAdminCertificates({ search = '', status = '' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status) params.set('status', status);
  const query = params.toString();
  return adminRequest(`/admin/certificates${query ? `?${query}` : ''}`);
}

export async function createAdminCertificate(formData) {
  return adminRequest('/admin/certificates', {
    method: 'POST',
    body: formData
  });
}

export async function updateAdminCertificate(id, formData) {
  return adminRequest(`/admin/certificates/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: formData
  });
}

export async function updateAdminCertificateStatus(id, status) {
  return adminRequest(`/admin/certificates/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
}

export async function deleteAdminCertificate(id) {
  return adminRequest(`/admin/certificates/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function downloadAdminCertificateImage(id, filename = 'certificate') {
  const token = getAdminToken();
  const res = await fetch(`${CERT_API_BASE}/admin/certificates/${encodeURIComponent(id)}/image?download=true`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (res.status === 401) clearAdminToken();
  if (!res.ok) {
    throw new Error(data?.error || data?.message || 'Failed to download certificate image.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function verifyPublicCertificate(certificateNumber) {
  const res = await fetch(`${CERT_API_BASE}/verify-certificate?number=${encodeURIComponent(certificateNumber)}`);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (res.status === 404) {
    return {
      found: false,
      message: data?.message || 'Certificate Not Found. Please check the certificate number and try again.'
    };
  }
  if (!res.ok) {
    throw new Error(data?.error || data?.message || 'Unable to verify the certificate right now. Please try again later.');
  }
  return data;
}

export function getPublicCertificateImageUrl(certificate, { download = false } = {}) {
  if (!certificate?.certificateNumber) return '';
  const params = new URLSearchParams();
  params.set('number', certificate.certificateNumber);
  if (download) params.set('download', 'true');
  const version = certificate.imageUpdatedAt || certificate.updatedAt;
  if (version) {
    const stamp = new Date(version).getTime();
    if (!Number.isNaN(stamp)) params.set('v', String(stamp));
  }
  return `${CERT_API_BASE}/verify-certificate/image?${params.toString()}`;
}

export function isPdfContentType(contentType) {
  return String(contentType || '').toLowerCase().includes('pdf');
}
