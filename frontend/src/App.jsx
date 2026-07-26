import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'

import Landing from './pages/public/Landing'
import Login from './pages/public/Login'
import RoleHome from './pages/RoleHome'
import Applications from './pages/admin/Applications'
import Players from './pages/players/Players'
import PlayerDetail from './pages/players/PlayerDetail'
import AgeGroups from './pages/admin/AgeGroups'
import Seasons from './pages/admin/Seasons'
import Trainings from './pages/trainings/Trainings'
import TrainingDetail from './pages/trainings/TrainingDetail'
import Matches from './pages/matches/Matches'
import MatchDetail from './pages/matches/MatchDetail'
import Calendar from './pages/Calendar'
import Chat from './pages/Chat'
import Media from './pages/Media'
import Payments from './pages/admin/Payments'
import Users from './pages/admin/Users'
import Notifications from './pages/Notifications'
import ParentDashboard from './pages/parent/ParentDashboard'
import VideoSessions from './pages/VideoSessions'
import VideoAnalysis from './pages/VideoAnalysis'
import Profile from './pages/Profile'

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/apliko" element={<Landing applyOpen />} />
      <Route path="/login" element={<Login />} />

      {/* Authenticated app */}
      <Route path="/app" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<RoleHome />} />
        <Route path="parent" element={<ProtectedRoute roles={['Parent', 'Player']}><ParentDashboard /></ProtectedRoute>} />
        <Route path="applications" element={<ProtectedRoute roles={['Admin']}><Applications /></ProtectedRoute>} />
        <Route path="players" element={<ProtectedRoute roles={['Admin', 'Trainer']}><Players /></ProtectedRoute>} />
        <Route path="players/:id" element={<PlayerDetail />} />
        <Route path="age-groups" element={<ProtectedRoute roles={['Admin']}><AgeGroups /></ProtectedRoute>} />
        <Route path="seasons" element={<ProtectedRoute roles={['Admin']}><Seasons /></ProtectedRoute>} />
        <Route path="trainings" element={<Trainings />} />
        <Route path="trainings/:id" element={<TrainingDetail />} />
        <Route path="matches" element={<Matches />} />
        <Route path="matches/:id" element={<MatchDetail />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="chat" element={<Chat />} />
        <Route path="media" element={<Media />} />
        <Route path="payments" element={<ProtectedRoute roles={['Admin']}><Payments /></ProtectedRoute>} />
        <Route path="users" element={<ProtectedRoute roles={['Admin']}><Users /></ProtectedRoute>} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="video" element={<VideoSessions />} />
        <Route path="video-analysis" element={<ProtectedRoute roles={['Admin', 'Trainer']}><VideoAnalysis /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
