import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Layout.css';

export default function Layout() {
  const { logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1>Sunu Live</h1>
          <p className="subtitle">Broadcast Platform</p>
        </div>
        <ul className="nav-menu">
          <li>
            <Link
              to="/"
              className={isActive('/') ? 'active' : ''}
            >
              📊 Dashboard
            </Link>
          </li>
          <li>
            <Link
              to="/streams"
              className={isActive('/streams') ? 'active' : ''}
            >
              🎥 Streams
            </Link>
          </li>
          <li>
            <Link
              to="/recordings"
              className={isActive('/recordings') ? 'active' : ''}
            >
              ⏺️ Enregistrements
            </Link>
          </li>
          <li>
            <Link
              to="/logs"
              className={isActive('/logs') ? 'active' : ''}
            >
              📋 Logs
            </Link>
          </li>
          <li>
            <Link
              to="/monitoring"
              className={isActive('/monitoring') ? 'active' : ''}
            >
              📈 Monitoring
            </Link>
          </li>
          <li>
            <Link
              to="/vps"
              className={isActive('/vps') ? 'active' : ''}
            >
              🖥️ Monitor VPS
            </Link>
          </li>
        </ul>
        <div className="sidebar-footer">
          <button onClick={logout} className="logout-btn">
            Déconnexion
          </button>
        </div>
      </nav>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

