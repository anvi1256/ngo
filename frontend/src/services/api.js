import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Don't auto redirect on 401 if it's the /auth/me call to check session initially
      if (err.config.url !== '/auth/me') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// =====================
// AUTH
// =====================
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
};

// =====================
// NGOS
// =====================
export const ngoAPI = {
  getAll: (params) => api.get('/ngos', { params }),
  getNearby: (params) => api.get('/ngos/nearby', { params }),
  getById: (id) => api.get(`/ngos/${id}`),
  create: (data) => api.post('/ngos', data),
  update: (id, data) => api.put(`/ngos/${id}`, data),
  delete: (id) => api.delete(`/ngos/${id}`),
  uploadDocuments: (id, formData) =>
    api.post(`/ngos/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  uploadGalleryImages: (id, formData) =>
    api.post(`/ngos/${id}/gallery`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getDashboard: (id) => api.get(`/ngos/${id}/dashboard`),
};

// =====================
// REVIEWS
// =====================
export const reviewAPI = {
  add: (ngoId, data) => api.post(`/reviews/${ngoId}`, data),
  delete: (ngoId, reviewId) => api.delete(`/reviews/${ngoId}/${reviewId}`),
};

// =====================
// DONATIONS
// =====================
export const donationAPI = {
  donate: (data) => api.post('/donations', data),
  getMyDonations: (params) => api.get('/donations/my', { params }),
  getNGODonations: (ngoId, params) => api.get(`/donations/ngo/${ngoId}`, { params }),
};

// =====================
// ADMIN
// =====================
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getNGOs: (params) => api.get('/admin/ngos', { params }),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateVerification: (id, data) => api.patch(`/admin/ngos/${id}/verify`, data),
  toggleFlag: (id, data) => api.patch(`/admin/ngos/${id}/flag`, data),
  deleteNGO: (id) => api.delete(`/admin/ngos/${id}`),
  verifyDocument: (ngoId, docId, data) => api.patch(`/admin/ngos/${ngoId}/documents/${docId}/verify`, data),
  getReports: (params) => api.get('/admin/reports', { params }),
  resolveReport: (id, data) => api.patch(`/admin/reports/${id}`, data),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getPendingGalleryImages: (params) => api.get('/admin/gallery/pending', { params }),
  verifyGalleryImage: (ngoId, imageId, data) => api.patch(`/admin/ngos/${ngoId}/gallery/${imageId}/verify`, data),
};

// =====================
// POSTS (Social Feed)
// =====================
export const postAPI = {
  getGlobalFeed: (params) => api.get('/posts', { params }),
  getNGOPosts: (ngoId, params) => api.get(`/posts/${ngoId}`, { params }),
  createPost: (formData) =>
    api.post('/posts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  toggleLike: (id) => api.post(`/posts/${id}/like`),
  addComment: (id, data) => api.post(`/posts/${id}/comments`, data),
  deletePost: (id) => api.delete(`/posts/${id}`),
};

// =====================
// REPORTS
// =====================
export const reportAPI = {
  submit: (data) => api.post('/reports', data),
  getMyReports: (params) => api.get('/reports/mine', { params }),
};

export default api;
