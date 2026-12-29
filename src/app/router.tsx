import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { ClassFeedPage } from '../pages/ClassFeedPage'
import { LandingPage } from '../pages/LandingPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProfilePage } from '../pages/ProfilePage'
import { RequireAuth } from '../components/auth/RequireAuth'
import { AdminClassesPage } from '../pages/AdminClassesPage'
import { ClassSelectionPage } from '../pages/ClassSelectionPage'
import { JoinClassPage } from '../pages/JoinClassPage'
import { PostDetailPage } from '../pages/PostDetailPage'
import { AdminModerationPage } from '../pages/AdminModerationPage'

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<LandingPage />} />
        <Route element={<RequireAuth />}>
          <Route path="feed" element={<ClassFeedPage />} />
          <Route path="posts/:postId" element={<PostDetailPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="classes" element={<ClassSelectionPage />} />
          <Route path="join" element={<JoinClassPage />} />
          <Route path="admin/classes" element={<AdminClassesPage />} />
          <Route path="admin/moderation" element={<AdminModerationPage />} />
        </Route>
      </Route>
      <Route path="home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
