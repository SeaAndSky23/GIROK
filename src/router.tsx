import { createBrowserRouter } from 'react-router'
import { Layout } from './components/layout/Layout'
import CatalogPage from './pages/CatalogPage'
import LibraryPage from './pages/LibraryPage'
import ManhwaDetailPage from './pages/ManhwaDetailPage'
import ProfilePage from './pages/ProfilePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import AdminPage from './pages/AdminPage'
import NotFoundPage from './pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <CatalogPage /> },
      { path: '/manhwa/:slug', element: <ManhwaDetailPage /> },
      { path: '/biblioteca', element: <LibraryPage /> },
      { path: '/u/:username', element: <ProfilePage /> },
      { path: '/ingresar', element: <LoginPage /> },
      { path: '/registro', element: <RegisterPage /> },
      { path: '/recuperar', element: <ForgotPasswordPage /> },
      { path: '/admin', element: <AdminPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
