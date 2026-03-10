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
import AssignmentPanel from './components/dashboard/AssignmentPanel';
import './App.css';

function DashboardPage({ children }) {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        {children}
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginForm />} />
          <Route path="/registro" element={<RegistrationForm />} />

          {/* Protected dashboard routes */}
          <Route path="/dashboard" element={<DashboardPage><NationalSummary /></DashboardPage>} />
          <Route path="/dashboard/mapa" element={<DashboardPage><CoverageMapView /></DashboardPage>} />
          <Route path="/dashboard/personeros" element={<DashboardPage><PersoneroList /></DashboardPage>} />
          <Route path="/dashboard/asignaciones" element={<DashboardPage><AssignmentPanel /></DashboardPage>} />

          {/* Drill-down routes */}
          <Route path="/dashboard/departamento/:code" element={<DashboardPage><DepartmentDetail /></DashboardPage>} />
          <Route path="/dashboard/provincia/:code" element={<DashboardPage><ProvinceDetail /></DashboardPage>} />
          <Route path="/dashboard/distrito/:ubigeo" element={<DashboardPage><DistrictDetail /></DashboardPage>} />

          {/* Redirect root to dashboard */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
