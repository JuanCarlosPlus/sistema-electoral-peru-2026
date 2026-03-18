import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/dashboard/mapa', label: 'Mapa Cobertura', icon: '🗺️' },
  { path: '/dashboard/personeros', label: 'Personeros', icon: '👥' },
  { path: '/dashboard/asignaciones', label: 'Asignaciones', icon: '📋' },
];

const ADMIN_ITEMS = [
  { path: '/dashboard/directivos', label: 'Directivos', icon: '🏛️' },
  { path: '/dashboard/cargos', label: 'Cargos', icon: '🏷️' },
  { path: '/dashboard/invitaciones', label: 'Invitaciones', icon: '✉️' },
  { path: '/dashboard/parametros', label: 'Parámetros', icon: '⚙️' },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <aside style={{ ...styles.sidebar, width: sidebarOpen ? '250px' : '60px' }}>
        <div style={styles.sidebarHeader}>
          <span style={styles.logo}>{sidebarOpen ? '🗳️ Elecciones 2026' : '🗳️'}</span>
        </div>

        <nav style={styles.nav}>
          {NAV_ITEMS.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                ...styles.navItem,
                ...(location.pathname === item.path ? styles.navItemActive : {}),
              }}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}

          {user?.role === 'admin' && (
            <>
              {sidebarOpen && <div style={styles.navDivider}>Administración</div>}
              {ADMIN_ITEMS.map(item => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  style={{
                    ...styles.navItem,
                    ...(location.pathname === item.path ? styles.navItemActive : {}),
                  }}
                >
                  <span style={styles.navIcon}>{item.icon}</span>
                  {sidebarOpen && <span>{item.label}</span>}
                </button>
              ))}
            </>
          )}
        </nav>

        <div style={styles.sidebarFooter}>
          {sidebarOpen && (
            <div style={styles.userInfo}>
              <div style={styles.userName}>{user?.name}</div>
              <div style={styles.userRole}>{user?.role}</div>
            </div>
          )}
          <button onClick={logout} style={styles.logoutBtn}>
            {sidebarOpen ? '🚪 Cerrar sesión' : '🚪'}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ ...styles.main, marginLeft: sidebarOpen ? '250px' : '60px' }}>
        {/* Top bar */}
        <header style={styles.topBar}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={styles.toggleBtn}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
          <h2 style={styles.pageTitle}>
            {[...NAV_ITEMS, ...ADMIN_ITEMS].find(n => n.path === location.pathname)?.label || 'Dashboard'}
          </h2>
        </header>

        <div style={styles.content}>
          {children}
        </div>
      </main>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: '#f1f5f9',
  },
  sidebar: {
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    background: 'linear-gradient(180deg, #1e3a5f 0%, #0f2440 100%)',
    color: '#fff',
    display: 'flex',
    flexDirection: 'column',
    transition: 'width 0.3s',
    overflow: 'hidden',
    zIndex: 100,
  },
  sidebarHeader: {
    padding: '1.25rem',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
  },
  logo: {
    fontWeight: 700,
    fontSize: '1.1rem',
    whiteSpace: 'nowrap',
  },
  nav: {
    flex: 1,
    padding: '1rem 0.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    background: 'transparent',
    border: 'none',
    color: 'rgba(255,255,255,0.7)',
    cursor: 'pointer',
    borderRadius: '8px',
    fontSize: '0.9rem',
    textAlign: 'left',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s',
  },
  navItemActive: {
    background: 'rgba(255,255,255,0.15)',
    color: '#fff',
    fontWeight: 600,
  },
  navIcon: {
    fontSize: '1.1rem',
  },
  sidebarFooter: {
    padding: '1rem',
    borderTop: '1px solid rgba(255,255,255,0.1)',
  },
  userInfo: {
    marginBottom: '0.75rem',
    paddingBottom: '0.75rem',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
  },
  userName: {
    fontWeight: 600,
    fontSize: '0.9rem',
  },
  userRole: {
    fontSize: '0.75rem',
    color: 'rgba(255,255,255,0.5)',
    textTransform: 'capitalize',
  },
  logoutBtn: {
    background: 'rgba(239,68,68,0.2)',
    color: '#fca5a5',
    border: 'none',
    padding: '0.5rem 1rem',
    borderRadius: '6px',
    cursor: 'pointer',
    width: '100%',
    fontSize: '0.85rem',
    whiteSpace: 'nowrap',
  },
  main: {
    transition: 'margin-left 0.3s',
    minHeight: '100vh',
  },
  topBar: {
    background: '#fff',
    padding: '0.75rem 1.5rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    borderBottom: '1px solid #e2e8f0',
    position: 'sticky',
    top: 0,
    zIndex: 50,
  },
  toggleBtn: {
    background: '#f1f5f9',
    border: 'none',
    borderRadius: '6px',
    padding: '0.5rem 0.75rem',
    cursor: 'pointer',
    fontSize: '0.8rem',
  },
  pageTitle: {
    fontSize: '1.15rem',
    fontWeight: 600,
    color: '#1e293b',
    margin: 0,
  },
  navDivider: {
    fontSize: '0.65rem',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    color: 'rgba(255,255,255,0.35)',
    padding: '0.75rem 1rem 0.25rem',
    fontWeight: 600,
    borderTop: '1px solid rgba(255,255,255,0.08)',
    marginTop: '0.5rem',
  },
  content: {
    padding: '1.5rem',
  },
};
