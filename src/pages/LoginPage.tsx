import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GraduationCap, Eye, EyeOff, LogIn, ShieldCheck, QrCode, Users, Briefcase, BookOpen, BedDouble, Bus } from 'lucide-react';
import { Button, Input, Select, Badge } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const IS_DEV_MODE = import.meta.env.DEV;

const DEMO_ACCOUNTS = IS_DEV_MODE ? [
  { username: 'admin', password: 'admin123', role: 'Admin', icon: ShieldCheck, color: 'bg-navy-700' },
  { username: 'principal', password: 'principal123', role: 'Principal', icon: Users, color: 'bg-royal-600' },
  { username: 'chairman', password: 'chairman123', role: 'Chairman', icon: Users, color: 'bg-navy-800' },
  { username: 'hr001', password: 'hr123', role: 'HR / Placement', icon: Briefcase, color: 'bg-gold-600' },
  { username: 'faculty001', password: 'faculty123', role: 'Faculty', icon: GraduationCap, color: 'bg-royal-500' },
  { username: 'TSAMS23CSE001', password: 'student123', role: 'Student', icon: GraduationCap, color: 'bg-success-600', student: true },
  { username: 'parent001', password: 'parent123', role: 'Parent', icon: Users, color: 'bg-warning-600' },
  { username: 'library001', password: 'library123', role: 'Librarian', icon: BookOpen, color: 'bg-success-500' },
  { username: 'warden001', password: 'warden123', role: 'Hostel Warden', icon: BedDouble, color: 'bg-error-600' },
  { username: 'transport001', password: 'transport123', role: 'Transport Manager', icon: Bus, color: 'bg-royal-400' },
] : [];

export function LoginPage() {
  const { login } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { user, error: loginError } = await login(username, password, role || undefined, remember);
    setLoading(false);
    if (user) {
      show('success', `Welcome back, ${user.name}!`);
      navigate(user.role === 'parent' ? '/dashboard/parents' : '/dashboard');
    } else {
      setError(loginError || 'Invalid credentials.');
      show('error', loginError || 'Login failed. Check credentials.');
    }
  };

  const quickLogin = async (u: string, p: string, student = false) => {
    if (student) {
      navigate('/student/login', { state: { registrationNumber: u, password: p } });
      return;
    }
    setUsername(u);
    setPassword(p);
    setError('');
    setLoading(true);
    const { user, error: loginError } = await login(u, p, undefined, remember);
    setLoading(false);
    if (user) {
      show('success', `Logged in as ${user.name}`);
      navigate(user.role === 'parent' ? '/dashboard/parents' : '/dashboard');
    } else {
      setError(loginError || 'Unable to sign in.');
      show('error', loginError || 'Unable to sign in.');
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-navy-950 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900 to-royal-950/40" />
        <img src="https://images.pexels.com/photos/35427325/pexels-photo-35427325.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Campus" className="absolute inset-0 w-full h-full object-cover opacity-15" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <Link to="/" className="flex items-center gap-3 w-fit">
            <div className="w-12 h-12 rounded-xl bg-navy-800 flex items-center justify-center">
              <GraduationCap className="w-7 h-7 text-gold-400" />
            </div>
            <div>
              <p className="font-display font-extrabold text-xl">THE SMART AMS</p>
              <p className="text-xs text-navy-300">Smart Academic Management System</p>
            </div>
          </Link>
          <div>
            <h1 className="font-display text-4xl font-bold mb-4 leading-tight">One Campus.<br />One Identity.<br />One Smart System.</h1>
            <p className="text-navy-300 max-w-md leading-relaxed">Secure role-based access for students, faculty, administrators and management. Every login connects to the centralized Student 360° platform.</p>
            <div className="flex gap-6 mt-8">
              <div className="flex items-center gap-2 text-sm text-navy-200"><QrCode className="w-5 h-5 text-gold-400" /> QR Smart ID</div>
              <div className="flex items-center gap-2 text-sm text-navy-200"><ShieldCheck className="w-5 h-5 text-gold-400" /> Secure Access</div>
            </div>
          </div>
          <p className="text-xs text-navy-400">© 2026 THE SMART AMS. All Rights Reserved.</p>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-canvas dark:bg-navy-950 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          <Link to="/" className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-10 h-10 rounded-xl bg-navy-800 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-gold-400" />
            </div>
            <div><p className="font-display font-extrabold text-navy-900 dark:text-white">THE SMART AMS</p><p className="text-[10px] text-gray-500 dark:text-navy-300">Smart Academic Management System</p></div>
          </Link>

          <h2 className="font-display text-2xl font-bold text-navy-900 dark:text-white mb-1">Sign In</h2>
          <p className="text-gray-500 dark:text-navy-300 text-sm mb-6">Enter your credentials to access your dashboard.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="User ID" placeholder="Enter your username" value={username} onChange={e => setUsername(e.target.value)} required autoFocus autoComplete="username" />
            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-navy-700 dark:text-navy-200 mb-1.5">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-gray-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-navy-900 dark:text-navy-50 placeholder:text-gray-400 dark:placeholder:text-navy-400 transition focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-navy-200"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Select label="Role" value={role} onChange={e => setRole(e.target.value)}>
              <option value="">Select role (optional)</option>
              <option value="admin">Admin</option>
              <option value="principal">Principal</option>
              <option value="chairman">Chairman</option>
              <option value="hr_placement">HR / Placement Officer</option>
              <option value="faculty">Faculty</option>
              <option value="student">Student</option>
              <option value="parent">Parent</option>
              <option value="librarian">Librarian</option>
              <option value="hostel_warden">Hostel Warden</option>
              <option value="transport_manager">Transport Manager</option>
            </Select>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-navy-300 cursor-pointer">
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="w-4 h-4 rounded accent-royal-600" />
                Remember Me
              </label>
              <button
                type="button"
                onClick={() => show('info', 'Please contact your system administrator to reset your password.')}
                className="text-sm text-royal-600 dark:text-royal-400 hover:text-royal-700 font-medium"
              >
                Forgot Password?
              </button>
            </div>
            {error && <div role="alert" className="text-sm text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/50 rounded-xl px-3 py-2">{error}</div>}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading} icon={<LogIn className="w-4 h-4" />}>
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
            <Link to="/student/login" className="block text-center text-sm font-medium text-royal-600 dark:text-royal-400 hover:text-royal-700">
              Student Sign In
            </Link>
          </form>

          {IS_DEV_MODE && DEMO_ACCOUNTS.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 h-px bg-gray-200 dark:bg-navy-800" />
                <Badge variant="warning">Demo Credentials (Dev Only) — Click to Login</Badge>
                <div className="flex-1 h-px bg-gray-200 dark:bg-navy-800" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map(a => (
                  <button
                    type="button"
                    key={a.username}
                    onClick={() => quickLogin(a.username, a.password, 'student' in a && a.student)}
                    className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 dark:border-navy-800 bg-white dark:bg-navy-900 hover:border-royal-300 dark:hover:border-royal-500 hover:bg-royal-50/50 dark:hover:bg-navy-800 transition text-left group"
                  >
                    <div className={`w-8 h-8 rounded-lg ${a.color} flex items-center justify-center flex-shrink-0`}>
                      <a.icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900 dark:text-white truncate">{a.role}</p>
                      <p className="text-[10px] text-gray-500 dark:text-navy-300 truncate">{a.username}</p>
                    </div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 dark:text-navy-400 mt-4 text-center">Development preview only — automatically excluded from production bundles.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
