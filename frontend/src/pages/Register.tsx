import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, login } from '../api/client';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) });
      await login(email, password);
      navigate('/dashboard');
    } catch {
      setError('Registration failed. Try a different email.');
    }
  }

  return <div className="auth-card">
    <h1>Create account</h1>
    <p>Save favorite games and compare line movement.</p>
    <form onSubmit={submit}>
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" />
      <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" type="password" />
      {error && <div className="error">{error}</div>}
      <button>Register</button>
    </form>
    <p className="muted">Already have an account? <Link to="/login">Login</Link></p>
  </div>;
}
