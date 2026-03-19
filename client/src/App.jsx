import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoginForm from './components/auth/LoginForm';
import RegistrationForm from './components/registration/RegistrationForm';
import DashboardLayout from './components/shared/DashboardLayout';
import NationalSummary from './components/dashboard/NationalSummary';
import DepartmentDetail from './components/dashboard/DepartmentDetail';
import ProvinceDetail from './components/dashboard/ProvinceDetail';
import DistrictDetail from './components/dashboard/DistrictDetail';
import CoverageMapView from './components/map/CoverageMapView';
import PersoneroList from './components/dashboard/PersoneroList';
import ReservasView from './components/dashboard/ReservasView';
import RegistroAsistidoView from './components/dashboard/RegistroAsistidoView';
import AsignacionForzadaView from './components/dashboard/AsignacionForzadaView';
import AssignmentPanel from './components/dashboard/AssignmentPanel';
import DirectivosView from './components/admin/DirectivosView';
import CargosView from './components/admin/CargosView';
import InvitacionesView from './components/admin/InvitacionesView';
import ParametrosView from './components/admin/ParametrosView';
import './App.css';

function Page({ children }) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Publicas */}
          <Route path="/login"    element={<LoginForm />} />
          <Route path="/registro" element={<RegistrationForm />} />

          {/* Dashboard principal */}
          <Route path="/dashboard"             element={<Page><NationalSummary /></Page>} />
          <Route path="/dashboard/mapa"        element={<Page><CoverageMapView /></Page>} />
          <Route path="/dashboard/personeros"  element={<Page><PersoneroList /></Page>} />
          <Route path="/dashboard/reservas"    element={<Page><ReservasView /></Page>} />
          <Route path="/dashboard/asignaciones"element={<Page><AssignmentPanel /></Page>} />
          <Route path="/dashboard/asignacion-forzada" element={<Page><AsignacionForzadaView /></Page>} />
          <Route path="/dashboard/registro-asistido"  element={<Page><RegistroAsistidoView /></Page>} />

          {/* Administracion (solo admin) */}
          <Route path="/dashboard/directivos"  element={<Page><DirectivosView /></Page>} />
          <Route path="/dashboard/cargos"      element={<Page><CargosView /></Page>} />
          <Route path="/dashboard/invitaciones"element={<Page><InvitacionesView /></Page>} />
          <Route path="/dashboard/parametros"  element={<Page><ParametrosView /></Page>} />

          {/* Drill-down geografico */}
          <Route path="/dashboard/departamento/:code" element={<Page><DepartmentDetail /></Page>} />
          <Route path="/dashboard/provincia/:code"    element={<Page><ProvinceDetail /></Page>} />
          <Route path="/dashboard/distrito/:ubigeo"   element={<Page><DistrictDetail /></Page>} />

          <Route path="/"  element={<Navigate to="/dashboard" replace />} />
          <Route path="*"  element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
