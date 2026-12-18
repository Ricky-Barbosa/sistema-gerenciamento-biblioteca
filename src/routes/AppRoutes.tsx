import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'; import Layout from '../components/layout/Layout'; import { Loading } from '../components/ui'
import Login from '../pages/Login'; import Dashboard from '../pages/Dashboard'; import Clientes from '../pages/Clientes'; import Livros from '../pages/Livros'; import Exemplares from '../pages/Exemplares'; import Emprestimos from '../pages/Emprestimos'; import Advertencias from '../pages/Advertencias'
function PrivateRoute() { const { user, loading } = useAuth(); if (loading) return <Loading />; return user ? <Layout /> : <Navigate to="/login" replace /> }
export default function AppRoutes() {
  return <Routes><Route path="/login" element={<Login />} /><Route element={<PrivateRoute />}>
    <Route path="/" element={<Dashboard />} /><Route path="/clientes" element={<Clientes />} /><Route path="/livros" element={<Livros />} /><Route path="/exemplares" element={<Exemplares />} /><Route path="/emprestimos" element={<Emprestimos />} /><Route path="/advertencias" element={<Advertencias />} /></Route>
    <Route path="*" element={<Navigate to="/" />} /></Routes>
}
