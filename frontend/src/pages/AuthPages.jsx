import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../api/client';
import { ImageUploadField } from '../components/common/UI';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.data.access_token, res.data.organization);
      toast.success(`Welcome back, ${res.data.organization.name}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Organization Login</h1>
          <p className="mt-1 text-xs text-slate-500">
            Sign in to manage your organization&apos;s events and registrations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Email Address</label>
            <input
              type="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="team@organization.org"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Signing in...' : 'Log In'}
          </button>
        </form>

        <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
          Don&apos;t have an organization account?{' '}
          <Link to="/signup" className="font-medium text-blue-600 hover:underline">
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SignupPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    logo_url: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/signup', form);
      login(res.data.access_token, res.data.organization);
      toast.success('Organization account created!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Signup failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="card p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Register Your Organization</h1>
          <p className="mt-1 text-xs text-slate-500">
            Create an organizer account to publish event pages and collect free registrations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Organization Name *</label>
            <input
              className="input-field"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="e.g., Apex Tech Community"
              required
              minLength={2}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email *</label>
              <input
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="team@org.com"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone *</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="+91 98765 43210"
                required
                minLength={7}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Password *</label>
            <input
              type="password"
              className="input-field"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              placeholder="Minimum 6 characters"
              required
              minLength={6}
            />
          </div>

          <ImageUploadField
            label="Organization Logo (Optional)"
            value={form.logo_url}
            onChange={(url) => update('logo_url', url)}
            uploadEndpoint="/uploads/public-logo"
          />

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Tell visitors briefly about your organization..."
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Creating Account...' : 'Create Organization Account'}
          </button>
        </form>

        <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-blue-600 hover:underline">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
