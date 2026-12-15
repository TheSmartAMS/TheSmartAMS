import { type ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { GraduationCap, Menu, X, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Academics', path: '/academics' },
  { label: 'Departments', path: '/departments' },
  { label: 'Admissions', path: '/admissions' },
  { label: 'Campus Life', path: '/campus-life' },
  { label: 'Facilities', path: '/facilities' },
  { label: 'Research', path: '/research' },
  { label: 'Placements', path: '/placements' },
  { label: 'Library', path: '/library' },
  { label: 'Hostel', path: '/hostel' },
  { label: 'Transport', path: '/transport' },
  { label: 'Sports', path: '/sports' },
  { label: 'Clubs', path: '/clubs' },
  { label: 'Events', path: '/events' },
  { label: 'News', path: '/news' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Alumni', path: '/alumni' },
  { label: 'Contact', path: '/contact' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen bg-white">
      {/* Top bar */}
      <div className="bg-navy-950 text-navy-100 text-xs py-2 px-4 hidden md:block">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <span>Admissions Open 2026–27 · Apply before August 31, 2026</span>
          <div className="flex items-center gap-4">
            <span>contact@smartams.edu.in</span>
            <span>+91 427 405 2300</span>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-navy-800 flex items-center justify-center group-hover:bg-navy-700 transition">
                <GraduationCap className="w-6 h-6 text-gold-400" />
              </div>
              <div>
                <p className="font-display font-extrabold text-navy-900 text-lg leading-none">THE SMART AMS</p>
                <p className="text-[10px] text-gray-500 tracking-wide">Smart Academic Management System</p>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.slice(0, 10).map(link => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition ${location.pathname === link.path ? 'text-royal-600 bg-royal-50' : 'text-navy-700 hover:bg-gray-50'}`}
                >
                  {link.label}
                </Link>
              ))}
              <div className="relative group">
                <button type="button" aria-haspopup="true" className="px-3 py-2 text-sm font-medium rounded-lg text-navy-700 hover:bg-gray-50 flex items-center gap-1">
                  More <ChevronRight className="w-3 h-3 rotate-90" />
                </button>
                <div className="absolute right-0 top-full pt-2 hidden group-hover:block group-focus-within:block">
                  <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-48 columns-2 gap-1">
                    {NAV_LINKS.slice(10).map(link => (
                      <Link key={link.path} to={link.path} className={`block px-3 py-1.5 text-sm rounded-lg ${location.pathname === link.path ? 'text-royal-600 bg-royal-50' : 'text-navy-700 hover:bg-gray-50'}`}>
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </nav>

            <div className="flex items-center gap-2">
              <Link to="/login"><Button size="sm" variant="primary">Institution Login</Button></Link>
              <button
                type="button"
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white max-h-[70vh] overflow-y-auto">
            <nav className="px-4 py-2 grid grid-cols-2 gap-1">
              {NAV_LINKS.map(link => (
                <Link key={link.path} to={link.path} onClick={() => setMenuOpen(false)}
                  className={`px-3 py-2 text-sm font-medium rounded-lg ${location.pathname === link.path ? 'text-royal-600 bg-royal-50' : 'text-navy-700 hover:bg-gray-50'}`}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main>{children}</main>

      {/* Footer */}
      <footer className="bg-navy-950 text-navy-200 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-10 h-10 rounded-xl bg-navy-800 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-gold-400" />
                </div>
                <div>
                  <p className="font-display font-extrabold text-white text-lg leading-none">THE SMART AMS</p>
                  <p className="text-[10px] text-navy-400">Smart Academic Management System</p>
                </div>
              </div>
              <p className="text-sm text-navy-300 leading-relaxed">Building Smarter Institutions Through Connected Academic Technology.</p>
            </div>
            <div>
              <h4 className="font-display font-bold text-white mb-3 text-sm uppercase tracking-wide">Platform</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/" className="hover:text-gold-400 transition">Home</Link></li>
                <li><Link to="/academics" className="hover:text-gold-400 transition">Academics</Link></li>
                <li><Link to="/admissions" className="hover:text-gold-400 transition">Admissions</Link></li>
                <li><Link to="/login" className="hover:text-gold-400 transition">Institution Login</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-bold text-white mb-3 text-sm uppercase tracking-wide">Students & Faculty</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/departments" className="hover:text-gold-400 transition">Departments</Link></li>
                <li><Link to="/placements" className="hover:text-gold-400 transition">Placements</Link></li>
                <li><Link to="/library" className="hover:text-gold-400 transition">Library</Link></li>
                <li><Link to="/events" className="hover:text-gold-400 transition">Events</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-bold text-white mb-3 text-sm uppercase tracking-wide">Administration</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/about" className="hover:text-gold-400 transition">About</Link></li>
                <li><Link to="/research" className="hover:text-gold-400 transition">Research</Link></li>
                <li><Link to="/contact" className="hover:text-gold-400 transition">Contact</Link></li>
                <li><Link to="/alumni" className="hover:text-gold-400 transition">Alumni</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-navy-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-3 text-sm text-navy-400">
            <p>© 2026 THE SMART AMS. All Rights Reserved.</p>
            <div className="flex gap-4">
              <Link to="/contact" className="hover:text-gold-400">Privacy</Link>
              <Link to="/contact" className="hover:text-gold-400">Security</Link>
              <Link to="/contact" className="hover:text-gold-400">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
