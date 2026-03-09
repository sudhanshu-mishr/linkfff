import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token from localStorage as fallback
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      // Don't redirect here - let context handle it
    }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);
export const logout = () => api.post('/auth/logout');
export const getMe = () => api.get('/auth/me');

// Users
export const searchUsers = (params) => api.get('/users/search', { params });
export const getSuggestedUsers = () => api.get('/users/suggested');
export const getProfile = (username) => api.get(`/users/${username}`);
export const getLinkInBio = (username) => api.get(`/users/${username}/linkinbio`);
export const updateProfile = (data) => api.patch('/users/me', data);
export const updateLinks = (data) => api.patch('/users/me/links', data);
export const reportUser = (id, data) => api.post(`/users/${id}/report`, data);

// Connections
export const followUser = (id) => api.post(`/connections/follow/${id}`);
export const unfollowUser = (id) => api.delete(`/connections/unfollow/${id}`);
export const acceptFollow = (id) => api.patch(`/connections/accept/${id}`);
export const rejectFollow = (id) => api.delete(`/connections/reject/${id}`);
export const blockUser = (id) => api.post(`/connections/block/${id}`);
export const unblockUser = (id) => api.delete(`/connections/unblock/${id}`);
export const getFollowers = () => api.get('/connections/followers');
export const getFollowing = () => api.get('/connections/following');
export const getPendingRequests = () => api.get('/connections/pending');

// Messages
export const getConversations = () => api.get('/messages/conversations');
export const getMessages = (userId, params) => api.get(`/messages/${userId}`, { params });
export const sendMessage = (userId, data) => api.post(`/messages/${userId}`, data);
export const reactToMessage = (msgId, emoji) => api.post(`/messages/${msgId}/react`, { emoji });

// Stickers
export const getStickers = () => api.get('/stickers');

// Posts
export const getFeedPosts = (page = 1) => api.get('/posts/feed', { params: { page } });
export const getExplorePosts = (page = 1) => api.get('/posts/explore', { params: { page } });
export const getUserPosts = (userId) => api.get(`/posts/user/${userId}`);
export const createPost = (formData) => api.post('/posts', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
export const likePost = (id) => api.post(`/posts/${id}/like`);
export const deletePost = (id) => api.delete(`/posts/${id}`);
