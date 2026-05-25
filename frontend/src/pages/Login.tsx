import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../api/client';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch {
      setError('Login failed. Check your email and password.');
    }
  }

  return <div className="auth-card">
    <h1>Welcome back</h1>
    <p>Track moneyline movement across sportsbooks.</p>
    <form onSubmit={submit}>
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" />
      <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" type="password" />
      {error && <div className="error">{error}</div>}
      <button>Login</button>
    </form>
    <p className="muted">No account? <Link to="/register">Register</Link></p>
  </div>;
}
