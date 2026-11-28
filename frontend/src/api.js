const API_BASE = 'http://localhost:5000/api';

const getAuthHeaders = (token) => {
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const api = {
  async getResources() {
    const res = await fetch(`${API_BASE}/resources`);
    const data = await res.json();
    return data.resources || [];
  },

  async getSettings() {
    const res = await fetch(`${API_BASE}/settings`);
    const data = await res.json();
    return data.settings || {};
  },

  async getForumPosts() {
    const res = await fetch(`${API_BASE}/forum`);
    const data = await res.json();
    return data.posts || [];
  },

  async login(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return await res.json();
  },

  async register(name, email, password) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    return await res.json();
  },

  async uploadResource(formData, token) {
    const res = await fetch(`${API_BASE}/resources`, {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: formData
    });
    return await res.json();
  },

  async getDownloadUrl(resourceId, token) {
    const res = await fetch(`${API_BASE}/resources/${resourceId}/download`, {
      headers: getAuthHeaders(token)
    });
    return await res.json();
  },

  async requestPayment(resourceId, amount, token) {
    const res = await fetch(`${API_BASE}/payment/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ resourceId, amount })
    });
    return await res.json();
  },

  async verifyPayment(authority, amount, resourceId, token) {
    const res = await fetch(`${API_BASE}/payment/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ authority, amount, resourceId })
    });
    return await res.json();
  },

  async updateResourceStatus(id, status, token) {
    const res = await fetch(`${API_BASE}/resources/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ status })
    });
    return await res.json();
  },

  async addForumPost(postData, token) {
    const res = await fetch(`${API_BASE}/forum`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify(postData)
    });
    return await res.json();
  },

  async updateSettings(settings, token) {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify({ settings })
    });
    return await res.json();
  },

  async getUserDashboard(token) {
    const res = await fetch(`${API_BASE}/user/dashboard`, {
      headers: getAuthHeaders(token)
    });
    return await res.json();
  },

  async getTickets(token) {
    const res = await fetch(`${API_BASE}/tickets`, {
      headers: getAuthHeaders(token)
    });
    const data = await res.json();
    return data.tickets || [];
  },

  async createTicket(ticketData, token) {
    const res = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(token)
      },
      body: JSON.stringify(ticketData)
    });
    return await res.json();
  }
};
