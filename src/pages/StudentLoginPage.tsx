import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, LogIn } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export function StudentLoginPage() {
  const { loginStudent } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const demoCredentials = location.state as { registrationNumber?: string; password?: string } | null;
  const [registrationNumber, setRegistrationNumber] = useState(demoCredentials?.registrationNumber || '');
  const [password, setPassword] = useState(demoCredentials?.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    const { user, error: loginError } = await loginStudent(registrationNumber, password, rememberMe);
    setLoading(false);
    if (!user) {
      setError(loginError || 'Invalid registration number or password.');
      show('error', loginError || 'Student login failed.');
      return;
    }
    show('success', `Welcome, ${user.name}`);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen bg-canvas dark:bg-navy-950 flex items-center justify-center px-4 py-10">
      <main className="w-full max-w-md">
        <div className="bg-white dark:bg-navy-900 border border-gray-200 dark:border-navy-800 rounded-3xl shadow-xl shadow-navy-900/10 dark:shadow-none overflow-hidden">
          <div className="px-7 pt-8 pb-5 text-center border-b border-gray-100 dark:border-navy-800">
            <div className="w-16 h-16 rounded-2xl bg-navy-900 dark:bg-navy-800 text-white flex items-center justify-center mx-auto mb-4 shadow-lg">
              <GraduationCap className="w-9 h-9 text-gold-400" />
            </div>
            <p className="font-display font-bold text-lg text-navy-950 dark:text-white leading-tight">
              THE SMART AMS
            </p>
            <h1 className="font-display text-2xl font-bold text-royal-600 dark:text-royal-400 mt-5">Student Sign In</h1>
            <p className="text-sm text-gray-500 dark:text-navy-300 mt-1">Access your secured Student Portal & 360° profile</p>
          </div>

          <form onSubmit={handleSubmit} className="p-7 space-y-5">
            <Input
              label="Student Registration Number"
              placeholder="Enter registration number"
              value={registrationNumber}
              onChange={event => setRegistrationNumber(event.target.value)}
              required
              autoFocus
              autoComplete="username"
            />
            <div>
              <label htmlFor="student-password" className="block text-sm font-medium text-navy-700 dark:text-navy-200 mb-1.5">Password</label>
              <div className="relative">
                <input
                  id="student-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-gray-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-navy-50 placeholder:text-gray-400 dark:placeholder:text-navy-400 transition focus:outline-none focus:ring-2 focus:ring-royal-500/25 focus:border-royal-400"
                />
                <button type="button" onClick={() => setShowPassword(current => !current)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-navy-200">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-navy-300 cursor-pointer">
                <input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} className="w-4 h-4 rounded accent-royal-600" />
                Remember Me
              </label>
              <button type="button" onClick={() => show('info', 'Please contact the college office to reset your password.')} className="text-sm font-medium text-royal-600 dark:text-royal-400 hover:text-royal-700">
                Forgot Password?
              </button>
            </div>

            {error && <div role="alert" className="text-sm text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-100 dark:border-red-900 rounded-xl px-3 py-2.5">{error}</div>}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading} icon={<LogIn className="w-4 h-4" />}>
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          <div className="px-7 pb-7 text-center">
            <Link to="/login" className="text-sm font-medium text-gray-500 dark:text-navy-300 hover:text-royal-600 dark:hover:text-royal-400">Sign in with a staff or administrator account</Link>
          </div>
        </div>
        <p className="text-center text-xs text-gray-500 dark:text-navy-400 mt-5">© 2026 THE SMART AMS. All Rights Reserved.</p>
      </main>
    </div>
  );
}
