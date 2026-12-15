import { createBrowserRouter } from 'react-router'
import { Layout } from './components/layout/Layout'
import { AdminRoute, ProtectedRoute } from './features/auth/ProtectedRoute'
import CatalogPage from './pages/CatalogPage'
import LibraryPage from './pages/LibraryPage'
import ManhwaDetailPage from './pages/ManhwaDetailPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AdminPage from './pages/AdminPage'
import AdminManhwaFormPage from './pages/AdminManhwaFormPage'
import NotFoundPage from './pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <CatalogPage /> },
      { path: '/manhwa/:slug', element: <ManhwaDetailPage /> },
      { path: '/u/:username', element: <ProfilePage /> },
      { path: '/ingresar', element: <LoginPage /> },
      { path: '/registro', element: <RegisterPage /> },
      { path: '/recuperar', element: <ForgotPasswordPage /> },
      { path: '/restablecer', element: <ResetPasswordPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/biblioteca', element: <LibraryPage /> },
          { path: '/ajustes', element: <SettingsPage /> },
        ],
      },
      {
        element: <AdminRoute />,
        children: [
          { path: '/admin', element: <AdminPage /> },
          { path: '/admin/obras/nueva', element: <AdminManhwaFormPage /> },
          { path: '/admin/obras/:id/editar', element: <AdminManhwaFormPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
