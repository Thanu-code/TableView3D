import AdminRoute from './components/AdminRoute'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Book from './pages/Book'
import Confirmation from './pages/Confirmation'
import Admin from './pages/Admin'
import Home from './pages/Home'
import ForgotPassword from './pages/ForgotPassword'
import Login from './pages/Login'
import MyReservations from './pages/MyReservations'
import Register from './pages/Register'
import ResetPassword from './pages/ResetPassword'
import Restaurants from './pages/Restaurants'
import RestaurantPage from './pages/RestaurantPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurants/:id" element={<RestaurantPage />} />
        <Route path="/search" element={<Navigate to="/restaurants" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/my-reservations" element={<MyReservations />} />
          <Route path="/book" element={<Book />} />
          <Route path="/reservations/:id" element={<Confirmation />} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>
    </Routes>
  )
}
