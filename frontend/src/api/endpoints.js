import client from './client'

// Thin wrappers around the API grouped by feature area.
export const authApi = {
  login: (data) => client.post('/auth/login', data).then((r) => r.data),
  register: (data) => client.post('/auth/register', data).then((r) => r.data),
  me: () => client.get('/auth/me').then((r) => r.data),
  changePassword: (data) => client.post('/auth/change-password', data).then((r) => r.data),
  createUser: (data) => client.post('/auth/users', data).then((r) => r.data),
  uploadUserPhoto: (userId, file) => {
    const fd = new FormData();

    fd.append("file", file);

    return client.post(`/files/upload?coachId=${userId}`, fd)
        .then((r) => r.data);
  },
}

export const ageGroupsApi = {
  all: () => client.get('/agegroups').then((r) => r.data),
  mine: () => client.get('/agegroups/mine').then((r) => r.data),
  create: (data) => client.post('/agegroups', data).then((r) => r.data),
  update: (id, data) => client.put(`/agegroups/${id}`, data),
  remove: (id) => client.delete(`/agegroups/${id}`),
  assignTrainer: (id, trainerUserId) => client.put(`/agegroups/${id}/trainer`, { trainerUserId }),
}

export const playersApi = {
  paged: (params) => client.get('/players', { params }).then((r) => r.data),
  get: (id) => client.get(`/players/${id}`).then((r) => r.data),
  myChildren: () => client.get('/players/my-children').then((r) => r.data),
  myProfile: () => client.get('/players/my-profile').then((r) => r.data),
  myStats: (seasonId) => client.get('/players/my-stats', { params: seasonId ? { seasonId } : undefined }).then((r) => r.data),
  create: (data) => client.post('/players', data).then((r) => r.data),
  update: (id, data) => client.put(`/players/${id}`, data),
  uploadPhoto: (playerId, file) => {
    const fd = new FormData();

    fd.append("file", file);

    return client.post(`/files/upload?playerId=${playerId}`, fd)
        .then((r) => r.data);
  },
  transfer: (id, data) => client.post(`/players/${id}/transfer`, data),
  history: (id) => client.get(`/players/${id}/history`).then((r) => r.data),
  stats: (id, seasonId) => client.get(`/players/${id}/stats`, { params: seasonId ? { seasonId } : undefined }).then((r) => r.data),
  chatCoach: () =>
    client.get('/players/chat-coach').then(r => r.data)
}

export const applicationsApi = {
  submit: (data) => client.post('/applications', data).then((r) => r.data),
  paged: (params) => client.get('/applications', { params }).then((r) => r.data),
  get: (id) => client.get(`/applications/${id}`).then((r) => r.data),
  review: (id, data) => client.post(`/applications/${id}/review`, data).then((r) => r.data),
}

export const trainingsApi = {
  upcoming: (ageGroupId, status = 'upcoming') => client.get('/trainings/upcoming', { params: { ageGroupId, status } }).then((r) => r.data),
  mine: (status = 'upcoming') => client.get('/trainings/mine', { params: { status } }).then((r) => r.data),               // parent/player
  myGroups: (status = 'upcoming') => client.get('/trainings/my-groups', { params: { status } }).then((r) => r.data),      // trainer
  range: (from, to, ageGroupId) => client.get('/trainings', { params: { from, to, ageGroupId } }).then((r) => r.data),
  get: (id) => client.get(`/trainings/${id}`).then((r) => r.data),
  create: (data) => client.post('/trainings', data).then((r) => r.data),
  update: (id, data) => client.put(`/trainings/${id}`, data),
  remove: (id) => client.delete(`/trainings/${id}`),
  confirm: (id, data) => client.post(`/trainings/${id}/confirm`, data),
  confirmations: (id) => client.get(`/trainings/${id}/confirmations`).then((r) => r.data),
  saveSummary: (id, data) => client.post(`/trainings/${id}/summary`, data).then((r) => r.data),
}

export const attendanceApi = {
  record: (data) => client.post('/attendance', data),
  session: (sessionId) => client.get(`/attendance/session/${sessionId}`).then((r) => r.data),
  player: (playerId) => client.get(`/attendance/player/${playerId}`).then((r) => r.data),
  summary: (playerId, year, month) => client.get(`/attendance/player/${playerId}/summary`, { params: { year, month } }).then((r) => r.data),
}

export const seasonsApi = {
  all: () => client.get('/seasons').then((r) => r.data),
  active: () => client.get('/seasons/active').then((r) => r.data),
  create: (data) => client.post('/seasons', data).then((r) => r.data),
  activate: (id) => client.put(`/seasons/${id}/activate`),
  remove: (id) => client.delete(`/seasons/${id}`),
}

export const matchesApi = {
  list: (params) => client.get('/matches', { params }).then((r) => r.data),
  mine: (seasonId, status = 'upcoming') => client.get('/matches/mine', { params: { seasonId, status } }).then((r) => r.data),
  myGroups: (seasonId, status = 'upcoming') => client.get('/matches/my-groups', { params: { seasonId, status } }).then((r) => r.data),
  get: (id) => client.get(`/matches/${id}`).then((r) => r.data),
  create: (data) => client.post('/matches', data).then((r) => r.data),
  updateResult: (id, data) => client.put(`/matches/${id}/result`, data),
  remove: (id) => client.delete(`/matches/${id}`),
  saveLineup: (id, data) => client.post(`/matches/${id}/lineup`, data),
  lineup: (id) => client.get(`/matches/${id}/lineup`).then((r) => r.data),
  confirmAttendance: (id, data) => client.post(`/matches/${id}/confirm-attendance`, data).then((r) => r.data),
}

export const evaluationsApi = {
  create: (data) => client.post('/evaluations', data).then((r) => r.data),
  forPlayer: (playerId) => client.get(`/evaluations/player/${playerId}`).then((r) => r.data),
  trend: (playerId) => client.get(`/evaluations/player/${playerId}/trend`).then((r) => r.data),
  remove: (id) => client.delete(`/evaluations/${id}`),
}

export const notificationsApi = {
  list: (unreadOnly) => client.get('/notifications', { params: { unreadOnly } }).then((r) => r.data),
  unreadCount: () => client.get('/notifications/unread-count').then((r) => r.data),
  markRead: (id) => client.post(`/notifications/${id}/read`),
  markAllRead: () => client.post('/notifications/read-all'),
  send: (data) => client.post('/notifications/send', data),
}

export const pushApi = {
  publicKey: () => client.get('/PushNotifications/public-key').then((r) => r.data),
  subscribe: (data) => client.post('/PushNotifications/subscribe', data).then((r) => r.data),
  unsubscribe: (data) => client.post('/PushNotifications/unsubscribe', data).then((r) => r.data),
}

export const calendarApi = {
  feed: (from, to, ageGroupId) => client.get('/calendar', { params: { from, to, ageGroupId } }).then((r) => r.data),
  create: (data) => client.post('/calendar', data).then((r) => r.data),
  remove: (id) => client.delete(`/calendar/${id}`),
}

export const chatApi = {
  conversations: () => client.get('/chat/conversations').then((r) => r.data),
  start: (data) => client.post('/chat/conversations', data).then((r) => r.data),
  withTrainer: () => client.post('/chat/conversations/with-trainer').then((r) => r.data),
  messages: (id) => client.get(`/chat/conversations/${id}/messages`).then((r) => r.data),
  send: (data) => client.post('/chat/messages', data).then((r) => r.data),
}

export const badgesApi = {
  catalog: () => client.get('/badges/catalog').then((r) => r.data),
  forPlayer: (playerId) => client.get(`/badges/player/${playerId}`).then((r) => r.data),
  award: (data) => client.post('/badges/award', data).then((r) => r.data),
  revoke: (id) => client.delete(`/badges/${id}`),
}

export const mediaApi = {
  // folders
  folders: (parentFolderId) => client.get('/media/folders', { params: parentFolderId != null ? { parentFolderId } : undefined }).then((r) => r.data),
  breadcrumb: (folderId) => client.get(`/media/folders/${folderId}/breadcrumb`).then((r) => r.data),
  createFolder: (data) => client.post('/media/folders', data).then((r) => r.data),
  deleteFolder: (id) => client.delete(`/media/folders/${id}`),
  // items
  list: (params) => client.get('/media', { params }).then((r) => r.data),
  create: (data) => client.post('/media', data).then((r) => r.data),
  upload: (form) => {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => v != null && fd.append(k, v))
    return client.post('/media/upload', fd).then((r) => r.data)
  },
  move: (id, folderId) => client.put(`/media/${id}/move`, { folderId }),
  remove: (id) => client.delete(`/media/${id}`),
}

export const paymentsApi = {
  forPlayer:        (playerId)       => client.get(`/payments/player/${playerId}`).then((r) => r.data),
  byStatus:         ({ status, ageGroupId, month, year } = {}) => client.get('/payments', { params: { status, ageGroupId, month, year } }).then((r) => r.data),
  adminStats:       ()               => client.get('/payments/stats').then((r) => r.data),
  yearSummary:      (playerId, year) => client.get(`/payments/player/${playerId}/year/${year}`).then((r) => r.data),
  create:           (data)           => client.post('/payments', data).then((r) => r.data),
  bulkCreate:       (data)           => client.post('/payments/bulk', data).then((r) => r.data),
  bulkCreateGroup:  (data)           => client.post('/payments/bulk-group', data).then((r) => r.data),
  markPaid:         (id, data)       => client.post(`/payments/${id}/pay`, data),
  processReminders: ()               => client.post('/payments/process-reminders').then((r) => r.data),
}

export const dashboardApi = {
  stats: () => client.get('/dashboard/stats').then((r) => r.data),
  ageGroups: () => client.get('/dashboard/age-groups').then((r) => r.data),
  topScorers: (take = 10) => client.get('/dashboard/top-scorers', { params: { take } }).then((r) => r.data),
  recentMatches: (take = 6) => client.get('/dashboard/recent-matches', { params: { take } }).then((r) => r.data),
  recentPlayers: (take = 6) => client.get('/dashboard/recent-players', { params: { take } }).then((r) => r.data),
  positionDistribution: () => client.get('/dashboard/position-distribution').then((r) => r.data),
}

export const usersApi = {
  byRole: (role) => client.get('/users', { params: { role } }).then((r) => r.data),
}

export const videoApi = {
  all:      ()     => client.get('/videosessions').then((r) => r.data),
  mine:     ()     => client.get('/videosessions/mine').then((r) => r.data),
  myGroups: ()     => client.get('/videosessions/my-groups').then((r) => r.data),
  create:   (data) => client.post('/videosessions', data).then((r) => r.data),
  setStatus:(id, status) => client.put(`/videosessions/${id}/status`, JSON.stringify(status), { headers: { 'Content-Type': 'application/json' } }),
  remove:   (id)   => client.delete(`/videosessions/${id}`),
}

export const videoAnalysisApi = {
  uploadVideo: (form) => {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => v != null && fd.append(k, v))
    return client.post('/video-analysis/videos/upload', fd).then((r) => r.data)
  },
  listVideos: () => client.get('/video-analysis/videos').then((r) => r.data),
  timeline: (videoId) => client.get(`/video-analysis/videos/${videoId}/timeline`).then((r) => r.data),
  createClip: (data) => client.post('/video-analysis/clips', data).then((r) => r.data),
  searchClips: (params) => client.get('/video-analysis/clips/search', { params }).then((r) => r.data),
  createOverlay: (data) => client.post('/video-analysis/overlays', data).then((r) => r.data),
}
