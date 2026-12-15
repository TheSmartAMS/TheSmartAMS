import { Link } from 'react-router-dom';
import {
  GraduationCap, Users, Building2, BookOpen, Award, Briefcase, FlaskConical,
  Trophy, TrendingUp, ShieldCheck, Cpu, QrCode, ArrowRight, Star,
  Calendar, MapPin, Phone, Mail, CheckCircle2, Lightbulb, Rocket,
  Monitor, Tablet, Presentation, Coffee, Dumbbell, CreditCard, Wifi,
  CircleParking, Camera, Bus, Mic, HeartPulse,
} from 'lucide-react';
import { Button, Card, Badge, SectionHeader } from '@/components/ui';
import { staticData } from '@/lib/store';

const STATS = [
  { icon: Users, label: 'Students', value: '5,248', color: 'royal' },
  { icon: GraduationCap, label: 'Faculty', value: '368', color: 'navy' },
  { icon: Building2, label: 'Departments', value: '12', color: 'gold' },
  { icon: BookOpen, label: 'Programs', value: '26', color: 'success' },
  { icon: Award, label: 'Placement Rate', value: '92%', color: 'warning' },
  { icon: Briefcase, label: 'Recruiters', value: '120+', color: 'error' },
  { icon: FlaskConical, label: 'Laboratories', value: '45+', color: 'royal' },
  { icon: Trophy, label: 'Alumni', value: '15,000+', color: 'navy' },
];

const WHY_CHOOSE = [
  { icon: QrCode, title: 'QR-Based Smart ID System', desc: 'One secure Smart ID connects every campus service — gate entry, bus boarding, hostel, library, attendance and placements.' },
  { icon: ShieldCheck, title: 'Secure & Private', desc: 'Role-based access control ensures students, faculty and administrators see only what they are authorized to see.' },
  { icon: Cpu, title: 'Student 360° Analytics', desc: 'A complete digital journey — academics, attendance, projects, placements and scan history — linked to one Register Number.' },
  { icon: TrendingUp, title: 'Placement Management', desc: 'Automated eligibility checks, drive management, round tracking and placement readiness scoring for every student.' },
  { icon: BookOpen, title: 'Integrated Library', desc: '50,000+ books, digital library, smart scan-based entry and automated issue/return tracking with fine management.' },
  { icon: Building2, title: 'Complete Campus ERP', desc: 'Hostel, transport, mess, fees, inventory, maintenance, events and clubs — all managed from one connected platform.' },
];

const JOURNEY = [
  'Admission', 'Unique Register Number', 'SMART ID', 'Academics', 'Attendance',
  'Transport', 'Campus', 'Library', 'Hostel', 'Placement', 'Graduation', 'Alumni',
];

const FACILITY_ICONS: Record<string, any> = {
  Monitor: Monitor, BookOpen: BookOpen, Tablet: Tablet, FlaskConical: FlaskConical,
  Mic: Mic, Presentation: Presentation, Lightbulb: Lightbulb, Rocket: Rocket,
  Coffee: Coffee, Building: Building2, HeartPulse: HeartPulse, Dumbbell: Dumbbell,
  Trophy: Trophy, CreditCard: CreditCard, Wifi: Wifi, CircleParking: CircleParking,
  ShieldCheck: ShieldCheck, Camera: Camera, Bus: Bus,
};

export function HomePage() {
  const { DEPARTMENTS, NEWS, EVENTS, TESTIMONIALS, COMPANIES, FACILITIES } = staticData;
  const heroImg = 'https://images.pexels.com/photos/35427325/pexels-photo-35427325.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
  const upcomingEvents = EVENTS.filter(e => e.status === 'upcoming').slice(0, 3);
  const latestNews = NEWS.slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950">
        <div className="absolute inset-0">
          <img src={heroImg} alt="Campus" className="w-full h-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900/95 to-navy-800/90" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 py-20 md:py-28">
          <div className="max-w-3xl">
            <Badge variant="gold" className="mb-4 text-sm px-3 py-1">
              <Star className="w-3.5 h-3.5" /> Admissions Open 2026–27
            </Badge>
            <h1 className="font-display text-4xl md:text-6xl font-extrabold text-white leading-tight mb-5">
              Transforming Education Through <span className="text-gold-400">Smart Campus Technology</span>
            </h1>
            <p className="text-lg text-navy-200 leading-relaxed mb-8 max-w-2xl">
              THE SMART AMS is an integrated digital ecosystem connecting students, faculty, academics, administration and institutional services through one secure platform.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/academics"><Button size="lg" variant="gold">Explore Platform</Button></Link>
              <Link to="/login"><Button size="lg" variant="secondary" className="border border-navy-600 text-white hover:bg-navy-800">Institution Login</Button></Link>
            </div>
          </div>
        </div>
        <div className="relative h-12 bg-gradient-to-b from-transparent to-canvas" />
      </section>

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-4 -mt-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((s, i) => (
            <Card key={s.label} className="p-5 text-center animate-fade-up" hover>
              <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-3 ${
                s.color === 'royal' ? 'bg-royal-50 text-royal-600' :
                s.color === 'navy' ? 'bg-navy-100 text-navy-700' :
                s.color === 'gold' ? 'bg-gold-50 text-gold-600' :
                s.color === 'success' ? 'bg-green-50 text-green-600' :
                s.color === 'warning' ? 'bg-amber-50 text-amber-600' :
                'bg-red-50 text-red-600'
              }`}>
                <s.icon className="w-6 h-6" />
              </div>
              <p className="text-2xl font-bold text-navy-900 font-display">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* About */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <Badge variant="navy" className="mb-3">About the Institution</Badge>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-navy-900 mb-4">One Campus. One Identity. One Smart System.</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              THE SMART AMS — Smart Academic Management System — is a comprehensive digital platform that unifies every aspect of campus life. From admission to graduation, every student's journey is connected through a single unique Register Number and a secure QR-based Smart ID.
            </p>
            <p className="text-gray-600 leading-relaxed mb-6">
              Our system connects academics, attendance, transport, hostel, library, placements and administration into one seamless ecosystem — providing real-time insights through Student 360° analytics while maintaining strict privacy and role-based access control.
            </p>
            <Link to="/about"><Button variant="outline" icon={<ArrowRight className="w-4 h-4" />}>Learn More</Button></Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img src="https://images.pexels.com/photos/8199558/pexels-photo-8199558.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Library" className="rounded-2xl shadow-lg h-48 object-cover w-full" />
            <img src="https://images.pexels.com/photos/31085769/pexels-photo-31085769.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Campus" className="rounded-2xl shadow-lg h-48 object-cover w-full mt-8" />
          </div>
        </div>
      </section>

      {/* Academic Programs / Departments */}
      <section className="bg-canvas py-20">
        <div className="max-w-7xl mx-auto px-4">
          <SectionHeader title="Academic Departments" subtitle="8 cutting-edge engineering departments driving innovation" />
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {DEPARTMENTS.map(dept => (
              <Link key={dept.code} to={`/departments/${dept.code}`}>
                <Card hover className="p-5 h-full">
                  <div className="w-12 h-12 rounded-xl bg-navy-800 flex items-center justify-center mb-3">
                    <Cpu className="w-6 h-6 text-gold-400" />
                  </div>
                  <h3 className="font-display font-bold text-navy-900 text-sm leading-snug mb-1">{dept.fullName}</h3>
                  <p className="text-xs text-gray-500 mb-3">Est. {dept.established}</p>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{dept.studentCount}</span>
                    <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" />{dept.facultyCount}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <SectionHeader title="Why Choose THE SMART AMS?" subtitle="A connected ecosystem built for modern institutions" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {WHY_CHOOSE.map(w => (
            <Card key={w.title} hover className="p-6">
              <div className="w-12 h-12 rounded-xl bg-royal-50 flex items-center justify-center mb-4">
                <w.icon className="w-6 h-6 text-royal-600" />
              </div>
              <h3 className="font-display font-bold text-navy-900 mb-2">{w.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{w.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* One Student journey */}
      <section className="bg-navy-950 py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900 to-royal-950/40" />
        <div className="relative max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-3">One Student. One Register Number. One Digital Journey.</h2>
            <p className="text-navy-300 max-w-2xl mx-auto">Every step of a student's college life connects to one authorized Student 360° profile.</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {JOURNEY.map((step, i) => (
              <div key={step} className="flex items-center gap-3">
                <div className={`px-4 py-2.5 rounded-xl text-sm font-medium animate-fade-up ${i === 0 ? 'bg-gold-400 text-navy-900' : 'bg-navy-800 text-white border border-navy-700'}`}>
                  {step}
                </div>
                {i < JOURNEY.length - 1 && <ArrowRight className="w-4 h-4 text-navy-500" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Campus Facilities */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <SectionHeader title="Campus Facilities" subtitle="World-class infrastructure for a complete learning experience" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {FACILITIES.slice(0, 12).map(f => {
            const Icon = FACILITY_ICONS[f.icon] || Building2;
            return (
              <Card key={f.name} hover className="p-5">
                <div className="w-10 h-10 rounded-lg bg-royal-50 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-royal-600" />
                </div>
                <h3 className="font-display font-bold text-navy-900 text-sm mb-1">{f.name}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
              </Card>
            );
          })}
        </div>
        <div className="text-center mt-8">
          <Link to="/facilities"><Button variant="outline" icon={<ArrowRight className="w-4 h-4" />}>View All Facilities</Button></Link>
        </div>
      </section>

      {/* Placement Stats */}
      <section className="bg-canvas py-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="success" className="mb-3">Placement Statistics</Badge>
              <h2 className="font-display text-3xl font-bold text-navy-900 mb-4">92% Placement Rate with 120+ Recruiters</h2>
              <p className="text-gray-600 mb-6">Our dedicated HR & Placement Cell ensures every eligible student gets the opportunity to launch their career with top companies.</p>
              <div className="grid grid-cols-3 gap-4">
                <div><p className="text-3xl font-bold text-navy-900 font-display">₹15 LPA</p><p className="text-sm text-gray-500">Highest Package</p></div>
                <div><p className="text-3xl font-bold text-navy-900 font-display">₹7.2 LPA</p><p className="text-sm text-gray-500">Average Package</p></div>
                <div><p className="text-3xl font-bold text-navy-900 font-display">850+</p><p className="text-sm text-gray-500">Offers (2026)</p></div>
              </div>
              <div className="mt-6">
                <Link to="/placements"><Button variant="primary" icon={<ArrowRight className="w-4 h-4" />}>View Placement Details</Button></Link>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-700 mb-3">Our Recruiters</p>
              <div className="grid grid-cols-2 gap-3">
                {COMPANIES.map(c => (
                  <Card key={c.id} className="p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white text-sm" style={{ backgroundColor: c.logoColor }}>
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-navy-900 text-sm">{c.name}</p>
                      <p className="text-xs text-gray-500">{c.industry}</p>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* News & Events */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="grid lg:grid-cols-2 gap-12">
          <div>
            <SectionHeader title="Latest News" action={<Link to="/news"><Button size="sm" variant="ghost">View All</Button></Link>} />
            <div className="space-y-4">
              {latestNews.map(n => (
                <Card key={n.id} hover className="p-4 flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-royal-50 flex flex-col items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-royal-600" />
                  </div>
                  <div>
                    <Badge variant="info" className="mb-1">{n.category}</Badge>
                    <h3 className="font-semibold text-navy-900 text-sm">{n.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">{n.excerpt}</p>
                    <p className="text-xs text-gray-400 mt-1">{n.date}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
          <div>
            <SectionHeader title="Upcoming Events" action={<Link to="/events"><Button size="sm" variant="ghost">View All</Button></Link>} />
            <div className="space-y-4">
              {upcomingEvents.map(e => (
                <Card key={e.id} hover className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <Badge variant="gold" className="mb-1">{e.type}</Badge>
                      <h3 className="font-semibold text-navy-900">{e.title}</h3>
                      <div className="flex items-center gap-3 text-xs text-gray-500 mt-2">
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{e.date}</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{e.venue}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-canvas py-20">
        <div className="max-w-7xl mx-auto px-4">
          <SectionHeader title="Student Testimonials" subtitle="Hear from our graduates who are shaping the future" />
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {TESTIMONIALS.map(t => (
              <Card key={t.id} hover className="p-6">
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-gold-400 text-gold-400" />)}
                </div>
                <p className="text-sm text-gray-600 leading-relaxed mb-4 italic">"{t.quote}"</p>
                <div className="border-t border-gray-100 pt-3">
                  <p className="font-semibold text-navy-900 text-sm">{t.name}</p>
                  <p className="text-xs text-gray-500">{t.role}</p>
                  <p className="text-xs text-gray-400">Batch {t.batch}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <Card className="p-10 md:p-16 bg-navy-900 border-navy-800 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-navy-900 via-navy-800 to-royal-900/40" />
          <div className="relative">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-4">Ready to Experience the Smart Campus?</h2>
            <p className="text-navy-300 mb-8 max-w-xl mx-auto">Explore the demo with role-based logins for Admin, Principal, Faculty, Student, HR and more.</p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/login"><Button size="lg" variant="gold">Try Demo Login</Button></Link>
              <Link to="/contact"><Button size="lg" variant="outline" className="border-navy-600 text-white hover:bg-navy-800">Contact Us</Button></Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
