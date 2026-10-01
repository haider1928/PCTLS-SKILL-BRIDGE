import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Talent from './pages/Talent'
import ProfilePage from './pages/ProfilePage'
import Services from './pages/Services'
import ServicePage from './pages/ServicePage'
import Swaps from './pages/Swaps'
import Opportunities from './pages/Opportunities'
import About from './pages/About'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import AdminConsole from './pages/AdminConsole'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/talent" element={<Talent />} />
        <Route path="/talent/:id" element={<ProfilePage />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:id" element={<ServicePage />} />
        <Route path="/skill-swaps" element={<Swaps />} />
        <Route path="/opportunities" element={<Opportunities />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute adminOnly><AdminConsole /></ProtectedRoute>} />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  )
}
