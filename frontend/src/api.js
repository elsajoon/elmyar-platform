const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const getAuthHeaders = (token) => {
  return token && token !== 'cookie-session'
    ? { 'Authorization': `Bearer ${token}` }
    : {};
};

export class ApiResponseError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiResponseError';
    this.status = status;
  }
}

const request = async (path, options) => {
  const response = await fetch(`${API_BASE}${path}`, {
    ...(options || {}),
    credentials: 'include'
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiResponseError(
      data?.error || `درخواست با خطا مواجه شد (${response.status}).`,
      response.status
    );
  }
  if (!data || typeof data !== 'object') {
    throw new Error('پاسخ نامعتبر از سرور دریافت شد.');
  }
  return data;
};

export const api = {
  async getCurrentUser() {
    return await request('/auth/me');
  },

  async logout() {
    return await request('/auth/logout', { method: 'POST' });
  },

  async getResources() {
    const data = await request('/resources');
    return data.resources || [];
  },

  async getSettings() {
    const data = await request('/settings');
    return data.settings || {};
  },

  async getForumPosts() {
    const data = await request('/forum');
    return data.posts || [];
  },

  async login(email, password, adminSecret) {
    return await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, adminSecret })
    });
  },

  async register(name, email, password, adminSecret) {
    return await request('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, adminSecret })
    });
  },

  async forgotPassword(email) {
    return await request('/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
  },

  async resetPassword(email, token, newPassword) {
    return await request('/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, token, newPassword })
    });
  },

  async getAdminUsers(token) {
    return await request('/admin/users', {
      headers: getAuthHeaders(token)
    });
  },

  async updateUserRole(userId, role, token) {
    return await request(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ role })
    });
  },

  async resetAdminUserPassword(userId, newPassword, token) {
    return await request(`/admin/users/${userId}/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ newPassword })
    });
  },

  async uploadResource(formData, token) {
    return await request('/resources', {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: formData
    });
  },

  async getDownloadUrl(resourceId, token) {
    return await request(`/resources/${resourceId}/download`, {
      headers: getAuthHeaders(token)
    });
  },

  async requestPayment(resourceId, token) {
    return await request('/payment/request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ resourceId })
    });
  },

  async verifyPayment(authority, token) {
    return await request('/payment/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ authority })
    });
  },

  async updateResourceStatus(id, status, token) {
    return await request(`/resources/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ status })
    });
  },

  async addForumPost(postData, token) {
    return await request('/forum', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify(postData)
    });
  },

  async updateSettings(settings, token) {
    return await request('/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ settings })
    });
  },

  async getUserDashboard(token) {
    return await request('/user/dashboard', {
      headers: getAuthHeaders(token)
    });
  },

  async getTickets(token) {
    const data = await request('/tickets', { headers: getAuthHeaders(token) });
    return data.tickets || [];
  },

  async createTicket(ticketData, token) {
    return await request('/tickets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify(ticketData)
    });
  },

  async sendSupportMessage(messages) {
    return await request('/support/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages })
    });
  }
};
