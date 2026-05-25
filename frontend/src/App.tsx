import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Activity, LogOut } from 'lucide-react';
import { clearToken, getToken } from './api/client';

export default function App() {
  const navigate = useNavigate();
  const authed = Boolean(getToken());
  return (
    <div className="app-shell">
      <nav className="navbar">
        <Link to="/dashboard" className="brand"><Activity size={24}/> LineWatch</Link>
        <div className="nav-links">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/games">Games</Link>
          <Link to="/favorites">Favorites</Link>
          <Link to="/preferences">Preferences</Link>
          {authed ? (
            <button className="ghost-button" onClick={() => { clearToken(); navigate('/login'); }}><LogOut size={16}/> Logout</button>
          ) : (
            <Link to="/login">Login</Link>
          )}
        </div>
      </nav>
      <main className="container"><Outlet /></main>
    </div>
  );
}
