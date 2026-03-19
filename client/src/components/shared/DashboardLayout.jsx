import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import OnboardingGuide, { useOnboarding } from './OnboardingGuide';

const NAV_ITEMS = [
  { path: '/dashboard',                   label: 'Dashboard',           icon: '📊' },
  { path: '/dashboard/mapa',              label: 'Mapa Cobertura',      icon: '🗺️' },
  { path: '/dashboard/personeros',        label: 'Personeros',          icon: '👥' },
  { path: '/dashboard/reservas',          label: 'Reservas',            icon: '⚡' },
  { path: '/dashboard/asignaciones',      label: 'Asignaciones',        icon: '📋' },
  { path: '/dashboard/asignacion-forzada',label: 'Asignar forzado',     icon: '🔧' },
  { path: '/dashboard/registro-asistido', label: 'Registro asistido',   icon: '📝' },
];

const ADMIN_ITEMS = [
  { path: '/dashboard/directivos',  label: 'Directivos',  icon: '🏛️' },
  { path: '/dashboard/cargos',      label: 'Cargos',      icon: '🏷️' },
  { path: '/dashboard/invitaciones',label: 'Invitaciones',icon: '✉️' },
  { path: '/dashboard/parametros',  label: 'Parametros',  icon: '⚙️' },
];

const ALL_ITEMS = [...NAV_ITEMS, ...ADMIN_ITEMS];

export default function DashboardLayout({ children }) {
  const { user, logout }    = useAuth();
  const navigate            = useNavigate();
  const location            = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { show: showGuide, dismiss: dismissGuide, reopen: reopenGuide } = useOnboarding();

  const currentLabel = ALL_ITEMS.find(n => n.path === location.pathname)?.label || 'Dashboard';

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <aside style={{ ...styles.sidebar, width: sidebarOpen ? '256px' : '60px' }}>
        <div style={styles.sidebarHeader}>
          <span style={styles.logo}>{sidebarOpen ? '🗳️ Elecciones 2026' : '🗳️'}</span>
        </div>

        <nav style={styles.nav}>
          {sidebarOpen && <div style={styles.navSection}>Operaciones</div>}
          {NAV_ITEMS.map(item => (
            <NavBtn key={item.path} item={item} active={location.pathname === item.path}
              open={sidebarOpen} onClick={() => navigate(item.path)} />
          ))}

          {user?.role === 'admin' && (
            <>
              {sidebarOpen && <div style={styles.navSection}>Administracion</div>}
              {ADMIN_ITEMS.map(item => (
                <NavBtn key={item.path} item={item} active={location.pathname === item.path}
                  open={sidebarOpen} onClick={() => navigate(item.path)} />
              ))}
            </>
          )}

          {/* Boton guia de inicio */}
          <button onClick={reopenGuide} title="Guia de inicio"
            style={{ ...styles.navItem, marginTop: '0.5rem', color: 'rgba(255,255,255,0.45)',
              borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.75rem' }}>
            <span style={styles.navIcon}>❓</span>
            {sidebarOpen && <span>Guia de inicio</span>}
          </button>
        </nav>

        <div style={styles.sidebarFooter}>
          {sidebarOpen && (
            <div style={styles.userInfo}>
              <div style={styles.userName}>{user?.name}</div>
              <div style={styles.userRole}>{user?.role}</div>
            </div>
          )}
          <button onClick={logout} style={styles.logoutBtn}>
            {sidebarOpen ? '🚪 Cerrar sesion' : '🚪'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ ...styles.main, marginLeft: sidebarOpen ? '256px' : '60px' }}>
        <header style={styles.topBar}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={styles.toggleBtn}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
          <h2 style={styles.pageTitle}>{currentLabel}</h2>
        </header>
        <div style={styles.content}>{children}</div>
      </main>

      {/* Guia onboarding */}
      {showGuide && <OnboardingGuide onClose={dismissGuide} />}
    </div>
  );
}

function NavBtn({ item, active, open, onClick }) {
  return (
    <button onClick={onClick}
      style={{ ...styles.navItem, ...(active ? styles.navItemActive : {}) }}>
      <span style={styles.navIcon}>{item.icon}</span>
      {open && <span>{item.label}</span>}
    </button>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#f1f5f9' },
  sidebar: {
    position: 'fixed', top: 0, left: 0, bottom: 0,
    background: 'linear-gradient(180deg, #1e3a5f 0%, #0f2440 100%)',
    color: '#fff', display: 'flex', flexDirection: 'column',
    transition: 'width 0.3s', overflow: 'hidden', zIndex: 100,
  },
  sidebarHeader: { padding: '1.1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.1)' },
  logo: { fontWeight: 700, fontSize: '1rem', whiteSpace: 'nowrap' },
  nav: { flex: 1, padding: '0.75rem 0.5rem', display: 'flex', flexDirection: 'column',
    gap: '0.15rem', overflowY: 'auto' },
  navSection: {
    fontSize: '0.62rem', textTransform: 'uppercase', letterSpacing: '0.1em',
    color: 'rgba(255,255,255,0.35)', padding: '0.6rem 1rem 0.2rem',
    fontWeight: 600, borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: '0.35rem',
  },
  navItem: {
    display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '0.6rem 1rem',
    background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.68)',
    cursor: 'pointer', borderRadius: '8px', fontSize: '0.87rem',
    textAlign: 'left', whiteSpace: 'nowrap', transition: 'all 0.15s', width: '100%',
  },
  navItemActive: { background: 'rgba(255,255,255,0.15)', color: '#fff', fontWeight: 600 },
  navIcon: { fontSize: '1rem', minWidth: 20, textAlign: 'center' },
  sidebarFooter: { padding: '0.85rem', borderTop: '1px solid rgba(255,255,255,0.1)' },
  userInfo: { marginBottom: '0.6rem', paddingBottom: '0.6rem',
    borderBottom: '1px solid rgba(255,255,255,0.1)' },
  userName: { fontWeight: 600, fontSize: '0.88rem' },
  userRole: { fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)', textTransform: 'capitalize' },
  logoutBtn: {
    background: 'rgba(239,68,68,0.2)', color: '#fca5a5', border: 'none',
    padding: '0.45rem 1rem', borderRadius: '6px', cursor: 'pointer',
    width: '100%', fontSize: '0.83rem', whiteSpace: 'nowrap',
  },
  main: { transition: 'margin-left 0.3s', minHeight: '100vh' },
  topBar: {
    background: '#fff', padding: '0.7rem 1.5rem', display: 'flex', alignItems: 'center',
    gap: '1rem', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 50,
  },
  toggleBtn: { background: '#f1f5f9', border: 'none', borderRadius: '6px',
    padding: '0.45rem 0.7rem', cursor: 'pointer', fontSize: '0.78rem' },
  pageTitle: { fontSize: '1.1rem', fontWeight: 600, color: '#1e293b', margin: 0 },
  content: { padding: '1.5rem' },
};
