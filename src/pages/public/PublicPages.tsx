import { Link, useParams } from 'react-router-dom';
import {
  GraduationCap, Users, Building2, BookOpen, Award, FlaskConical,
  Trophy, Target, Eye, Compass, ArrowRight, Calendar, MapPin, Phone, Mail,
  Briefcase, CheckCircle2, Bus, BedDouble, Dumbbell, Lightbulb, Rocket,
  Mic, Presentation, Coffee, HeartPulse, CreditCard, Wifi, CircleParking,
  ShieldCheck, Camera, Monitor, Tablet, Star,
} from 'lucide-react';
import { Button, Card, Badge, SectionHeader, Input, Select, Textarea } from '@/components/ui';
import { staticData } from '@/lib/store';

const FACILITY_ICONS: Record<string, any> = {
  Monitor, BookOpen, Tablet, FlaskConical, Mic, Presentation, Lightbulb, Rocket,
  Coffee, Building: Building2, HeartPulse, Dumbbell, Trophy, CreditCard, Wifi,
  CircleParking, ShieldCheck, Camera, Bus,
};

function PageHero({ title, subtitle, badge }: { title: string; subtitle: string; badge?: string }) {
  return (
    <section className="bg-navy-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900 to-royal-950/40" />
      <div className="relative max-w-7xl mx-auto px-4 py-16">
        {badge && <Badge variant="gold" className="mb-3">{badge}</Badge>}
        <h1 className="font-display text-3xl md:text-5xl font-bold text-white mb-3">{title}</h1>
        <p className="text-navy-300 max-w-2xl">{subtitle}</p>
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <div>
      <PageHero title="About THE SMART AMS" subtitle="Building smarter institutions through connected academic technology." badge="About Us" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {[
            { icon: Target, title: 'Our Mission', desc: 'To empower institutions with a unified digital platform that connects every aspect of campus life — from admission to graduation — through one secure, student-centric system.' },
            { icon: Eye, title: 'Our Vision', desc: 'To be the gold standard for smart academic management, where technology seamlessly bridges students, faculty and administration for a transformative educational experience.' },
            { icon: Compass, title: 'Our Values', desc: 'Innovation, integrity, privacy and student-first thinking drive everything we build. Every feature serves the student journey.' },
          ].map(v => (
            <Card key={v.title} hover className="p-6">
              <div className="w-12 h-12 rounded-xl bg-royal-50 flex items-center justify-center mb-4"><v.icon className="w-6 h-6 text-royal-600" /></div>
              <h3 className="font-display font-bold text-navy-900 mb-2">{v.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{v.desc}</p>
            </Card>
          ))}
        </div>
        <Card className="p-8">
          <h2 className="font-display text-2xl font-bold text-navy-900 mb-4">Institution Overview</h2>
          <p className="text-gray-600 leading-relaxed mb-4">
            THE SMART AMS is a premier engineering institution offering undergraduate and postgraduate programs across 8 departments. With over 5,200 students, 368 faculty members and 15,000+ alumni, we are committed to academic excellence, innovation and holistic student development.
          </p>
          <p className="text-gray-600 leading-relaxed">
            Our Smart Academic Management System digitizes and connects every campus operation — academics, attendance, transport, hostel, library, placements, research and administration — through one unified platform with QR-based Smart ID access and Student 360° analytics.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function AcademicsPage() {
  const { DEPARTMENTS, SUBJECTS } = staticData;
  return (
    <div>
      <PageHero title="Academics" subtitle="Comprehensive programs designed for industry-ready graduates." badge="Academics" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {[
            { label: 'Undergraduate Programs', value: '18', icon: GraduationCap },
            { label: 'Postgraduate Programs', value: '8', icon: Award },
            { label: 'Research Programs', value: '12+', icon: FlaskConical },
            { label: 'Total Subjects', value: '40+', icon: BookOpen },
          ].map(s => (
            <Card key={s.label} className="p-5 text-center">
              <s.icon className="w-8 h-8 text-royal-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-navy-900 font-display">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
            </Card>
          ))}
        </div>
        <SectionHeader title="Programs by Department" />
        <div className="space-y-4">
          {DEPARTMENTS.map(d => (
            <Card key={d.code} hover className="p-5">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="flex-1 min-w-[200px]">
                  <h3 className="font-display font-bold text-navy-900">{d.fullName}</h3>
                  <p className="text-sm text-gray-500 mt-1">{d.description}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {d.programs.map(p => <Badge key={p} variant="navy">{p}</Badge>)}
                  </div>
                </div>
                <Link to={`/departments/${d.code}`}><Button size="sm" variant="outline">View Department</Button></Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DepartmentsPage() {
  const { DEPARTMENTS } = staticData;
  return (
    <div>
      <PageHero title="Departments" subtitle="8 engineering departments driving innovation and excellence." badge="Departments" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {DEPARTMENTS.map(d => (
            <Link key={d.code} to={`/departments/${d.code}`}>
              <Card hover className="p-6 h-full">
                <div className="w-12 h-12 rounded-xl bg-navy-800 flex items-center justify-center mb-4">
                  <Cpu className="w-6 h-6 text-gold-400" />
                </div>
                <h3 className="font-display font-bold text-navy-900 mb-1">{d.fullName}</h3>
                <p className="text-xs text-gray-500 mb-3">Est. {d.established}</p>
                <div className="space-y-1 text-xs text-gray-500">
                  <p className="flex items-center gap-1"><Users className="w-3 h-3" /> {d.studentCount} Students</p>
                  <p className="flex items-center gap-1"><GraduationCap className="w-3 h-3" /> {d.facultyCount} Faculty</p>
                  <p className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> HOD: {d.hod}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

import { Cpu } from 'lucide-react';

export function DepartmentDetailPage() {
  const { code } = useParams();
  const { DEPARTMENTS, FACULTY } = staticData;
  const dept = DEPARTMENTS.find(d => d.code === code);
  if (!dept) return <PageHero title="Department Not Found" subtitle="The department you are looking for does not exist." />;
  const faculty = FACULTY.filter(f => f.departmentCode === dept.code);

  return (
    <div>
      <PageHero title={dept.fullName} subtitle={dept.description} badge={dept.code} />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-5"><p className="text-sm text-gray-500">Head of Department</p><p className="font-bold text-navy-900">{dept.hod}</p></Card>
          <Card className="p-5"><p className="text-sm text-gray-500">Established</p><p className="font-bold text-navy-900">{dept.established}</p></Card>
          <Card className="p-5"><p className="text-sm text-gray-500">Students & Faculty</p><p className="font-bold text-navy-900">{dept.studentCount} / {dept.facultyCount}</p></Card>
        </div>
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="p-6"><h3 className="font-display font-bold text-navy-900 mb-2 flex items-center gap-2"><Eye className="w-5 h-5 text-royal-600" /> Vision</h3><p className="text-sm text-gray-600">{dept.vision}</p></Card>
          <Card className="p-6"><h3 className="font-display font-bold text-navy-900 mb-2 flex items-center gap-2"><Target className="w-5 h-5 text-royal-600" /> Mission</h3><p className="text-sm text-gray-600">{dept.mission}</p></Card>
        </div>
        <SectionHeader title="Programs Offered" />
        <div className="flex flex-wrap gap-2 mb-8">{dept.programs.map(p => <Badge key={p} variant="navy" className="text-sm px-3 py-1.5">{p}</Badge>)}</div>
        <SectionHeader title="Faculty" subtitle={`${faculty.length} faculty members`} />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {faculty.map(f => (
            <Card key={f.id} hover className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-royal-500 flex items-center justify-center text-white font-bold text-sm">{f.name.split(' ').map(n => n[0]).slice(0, 2).join('')}</div>
                <div>
                  <p className="font-semibold text-navy-900 text-sm">{f.name}</p>
                  <p className="text-xs text-gray-500">{f.designation}</p>
                  <p className="text-xs text-gray-400">{f.specialization}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdmissionsPage() {
  return (
    <div>
      <PageHero title="Admissions 2026–27" subtitle="Admissions open for all undergraduate and postgraduate programs." badge="Admissions Open" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          <Card className="p-6">
            <h3 className="font-display font-bold text-navy-900 mb-4">Eligibility Criteria</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              {['Pass in 10+2 with Physics, Chemistry and Mathematics', 'Minimum 60% aggregate in 10+2 (55% for reserved categories)', 'Valid TNEA/JEE Main score for B.E./B.Tech programs', 'GATE score for M.E./M.Tech programs', "Bachelor's degree with 60% for PG programs"].map(i => (
                <li key={i} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />{i}</li>
              ))}
            </ul>
          </Card>
          <Card className="p-6">
            <h3 className="font-display font-bold text-navy-900 mb-4">Admission Process</h3>
            <ol className="space-y-3 text-sm text-gray-600">
              {['Online application submission', 'Document verification', 'Merit list publication', 'Counselling and seat allotment', 'Fee payment and confirmation', 'SMART ID issuance and onboarding'].map((s, i) => (
                <li key={s} className="flex items-start gap-3"><span className="w-6 h-6 rounded-full bg-royal-100 text-royal-700 font-bold flex items-center justify-center text-xs flex-shrink-0">{i + 1}</span>{s}</li>
              ))}
            </ol>
          </Card>
        </div>
        <Card className="p-8">
          <h3 className="font-display font-bold text-navy-900 mb-4">Quick Enquiry</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <Input label="Full Name" placeholder="Enter your name" />
            <Input label="Email" type="email" placeholder="Enter your email" />
            <Input label="Phone" placeholder="Enter your phone number" />
            <Select label="Program of Interest"><option>Select...</option><option>B.E. CSE</option><option>B.E. ECE</option><option>B.E. MECH</option><option>B.E. CIVIL</option><option>B.Tech IT</option><option>B.E. AIDS</option><option>B.E. AIML</option><option>B.E. EEE</option></Select>
            <div className="md:col-span-2"><Textarea label="Message" rows={3} placeholder="Tell us about your query" /></div>
            <div className="md:col-span-2"><Button variant="primary" icon={<ArrowRight className="w-4 h-4" />}>Submit Enquiry</Button></div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function CampusLifePage() {
  const { CLUBS, SPORTS } = staticData;
  return (
    <div>
      <PageHero title="Campus Life" subtitle="Vibrant, engaging and full of opportunities beyond the classroom." badge="Campus Life" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
          {[
            { icon: Lightbulb, title: 'Innovation & Startups', desc: 'Incubation centre supporting student startups with mentorship and funding.' },
            { icon: Trophy, title: 'Sports & Athletics', desc: '9 sports with dedicated coaches and inter-college competition teams.' },
            { icon: Mic, title: 'Cultural Events', desc: 'Annual cultural festival, music, dance and drama performances.' },
            { icon: Rocket, title: 'Technical Symposia', desc: 'Department-wise technical symposia and hackathons throughout the year.' },
            { icon: Users, title: 'Clubs & Societies', desc: '11+ active clubs spanning technology, arts, social service and more.' },
            { icon: ShieldCheck, title: 'Safe & Secure Campus', desc: '24/7 security, CCTV surveillance and QR-based campus access control.' },
          ].map(c => (
            <Card key={c.title} hover className="p-6">
              <div className="w-12 h-12 rounded-xl bg-gold-50 flex items-center justify-center mb-4"><c.icon className="w-6 h-6 text-gold-600" /></div>
              <h3 className="font-display font-bold text-navy-900 mb-2">{c.title}</h3>
              <p className="text-sm text-gray-600">{c.desc}</p>
            </Card>
          ))}
        </div>
        <SectionHeader title="Student Clubs" />
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {CLUBS.map(c => (
            <Card key={c.id} hover className="p-4">
              <Badge variant="info" className="mb-2">{c.category}</Badge>
              <h3 className="font-display font-bold text-navy-900 text-sm">{c.name}</h3>
              <p className="text-xs text-gray-500 mt-1">{c.members} members</p>
            </Card>
          ))}
        </div>
        <SectionHeader title="Sports" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {SPORTS.map(s => (
            <Card key={s.name} hover className="p-4 text-center">
              <Dumbbell className="w-6 h-6 text-royal-600 mx-auto mb-2" />
              <p className="font-semibold text-navy-900 text-sm">{s.name}</p>
              <p className="text-xs text-gray-500 mt-1">Captain: {s.captain}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FacilitiesPage() {
  const { FACILITIES } = staticData;
  return (
    <div>
      <PageHero title="Campus Facilities" subtitle="World-class infrastructure for a complete learning experience." badge="Facilities" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FACILITIES.map(f => {
            const Icon = FACILITY_ICONS[f.icon] || Building2;
            return (
              <Card key={f.name} hover className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-royal-50 flex items-center justify-center flex-shrink-0"><Icon className="w-6 h-6 text-royal-600" /></div>
                  <div><h3 className="font-display font-bold text-navy-900 mb-1">{f.name}</h3><p className="text-sm text-gray-600">{f.desc}</p></div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ResearchPage() {
  const { RESEARCH } = staticData;
  return (
    <div>
      <PageHero title="Research & Innovation" subtitle="Advancing knowledge through cutting-edge research and innovation." badge="Research" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-4 gap-4 mb-12">
          {[{ v: '120+', l: 'Publications' }, { v: '15', l: 'Patents' }, { v: '30+', l: 'Research Projects' }, { v: '45+', l: 'Research Scholars' }].map(s => (
            <Card key={s.l} className="p-5 text-center"><p className="text-2xl font-bold text-navy-900 font-display">{s.v}</p><p className="text-sm text-gray-500">{s.l}</p></Card>
          ))}
        </div>
        <SectionHeader title="Recent Research" />
        <div className="space-y-3">
          {RESEARCH.map((r, i) => (
            <Card key={i} hover className="p-4 flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <Badge variant={r.type === 'Patent' ? 'gold' : 'info'} className="mb-1">{r.type}</Badge>
                <h3 className="font-semibold text-navy-900">{r.title}</h3>
                <p className="text-xs text-gray-500 mt-1">{r.author} · {r.department} · {r.year}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PlacementsPage() {
  const { COMPANIES } = staticData;
  return (
    <div>
      <PageHero title="Placements" subtitle="92% placement rate with 120+ top recruiters and industry-leading packages." badge="Placements" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-4 gap-4 mb-12">
          {[{ v: '92%', l: 'Placement Rate' }, { v: '₹15 LPA', l: 'Highest Package' }, { v: '₹7.2 LPA', l: 'Average Package' }, { v: '850+', l: 'Offers (2026)' }].map(s => (
            <Card key={s.l} className="p-5 text-center"><p className="text-2xl font-bold text-navy-900 font-display">{s.v}</p><p className="text-sm text-gray-500">{s.l}</p></Card>
          ))}
        </div>
        <SectionHeader title="Our Recruiters" subtitle="120+ companies recruit from our campus annually" />
        <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4">
          {COMPANIES.map(c => (
            <Card key={c.id} hover className="p-4 text-center">
              <div className="w-14 h-14 rounded-xl mx-auto flex items-center justify-center font-bold text-white mb-2" style={{ backgroundColor: c.logoColor }}>{c.name.slice(0, 2).toUpperCase()}</div>
              <p className="font-semibold text-navy-900 text-sm">{c.name}</p>
              <p className="text-xs text-gray-500">{c.industry}</p>
              <p className="text-xs text-royal-600 mt-1">{c.packageRange}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LibraryPage() {
  const { BOOKS } = staticData;
  return (
    <div>
      <PageHero title="Central Library" subtitle="50,000+ books, digital library and smart scan-based access." badge="Library" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-4 gap-4 mb-12">
          {[{ v: '50,000+', l: 'Books' }, { v: '10,000+', l: 'E-Books' }, { v: '120', l: 'Journals' }, { v: '24/7', l: 'Digital Access' }].map(s => (
            <Card key={s.l} className="p-5 text-center"><p className="text-2xl font-bold text-navy-900 font-display">{s.v}</p><p className="text-sm text-gray-500">{s.l}</p></Card>
          ))}
        </div>
        <SectionHeader title="Featured Books" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BOOKS.slice(0, 12).map(b => (
            <Card key={b.id} hover className="p-4">
              <Badge variant="info" className="mb-2">{b.category}</Badge>
              <h3 className="font-semibold text-navy-900 text-sm">{b.title}</h3>
              <p className="text-xs text-gray-500 mt-1">by {b.author}</p>
              <p className="text-xs text-gray-400 mt-1">ISBN: {b.isbn} · Shelf {b.shelf}</p>
              <p className="text-xs mt-1"><span className="text-success-600 font-medium">{b.available} available</span> of {b.copies}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HostelPage() {
  const { HOSTELS } = staticData;
  return (
    <div>
      <PageHero title="Hostel" subtitle="Separate boys and girls hostels with all modern amenities." badge="Hostel" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-6">
          {HOSTELS.map(h => (
            <Card key={h.block} hover className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant={h.type === 'Boys' ? 'navy' : 'error'}>{h.type} Hostel</Badge>
                  <h3 className="font-display font-bold text-navy-900 text-lg mt-2">{h.block}</h3>
                  <p className="text-sm text-gray-500 mt-1">Warden: {h.warden}</p>
                </div>
                <BedDouble className="w-8 h-8 text-royal-600" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-xl p-3 text-center"><p className="font-bold text-navy-900">{h.capacity}</p><p className="text-xs text-gray-500">Capacity</p></div>
                <div className="bg-gray-50 rounded-xl p-3 text-center"><p className="font-bold text-navy-900">{h.occupied}</p><p className="text-xs text-gray-500">Occupied</p></div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TransportPage() {
  const { BUSES } = staticData;
  return (
    <div>
      <PageHero title="Transport" subtitle="8 bus routes covering 30+ stops across the region." badge="Transport" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="space-y-4">
          {BUSES.map(b => (
            <Card key={b.busNo} hover className="p-5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-royal-50 flex items-center justify-center"><Bus className="w-6 h-6 text-royal-600" /></div>
                  <div>
                    <p className="font-bold text-navy-900">{b.busNo}</p>
                    <p className="text-sm text-gray-500">{b.route}</p>
                    <p className="text-xs text-gray-400">Driver: {b.driver}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {b.stops.map(s => <Badge key={s} variant="default">{s}</Badge>)}
                </div>
                <div className="text-right">
                  <p className="font-bold text-navy-900">{b.occupied}/{b.capacity}</p>
                  <p className="text-xs text-gray-500">Occupancy</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SportsPage() {
  const { SPORTS } = staticData;
  return (
    <div>
      <PageHero title="Sports" subtitle="9 sports with dedicated coaches and competitive teams." badge="Sports" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-5">
          {SPORTS.map(s => (
            <Card key={s.name} hover className="p-6">
              <div className="w-12 h-12 rounded-xl bg-gold-50 flex items-center justify-center mb-4"><Trophy className="w-6 h-6 text-gold-600" /></div>
              <h3 className="font-display font-bold text-navy-900 mb-1">{s.name}</h3>
              <p className="text-xs text-gray-500">Coach: {s.coach}</p>
              <p className="text-xs text-gray-500">Captain: {s.captain}</p>
              <p className="text-xs text-success-600 mt-2 font-medium">{s.achievements}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ClubsPage() {
  const { CLUBS } = staticData;
  return (
    <div>
      <PageHero title="Clubs & Societies" subtitle="11+ active clubs spanning technology, arts, culture and social service." badge="Clubs" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CLUBS.map(c => (
            <Card key={c.id} hover className="p-6">
              <div className="flex items-start justify-between mb-2">
                <Badge variant="info">{c.category}</Badge>
                <span className="text-xs text-gray-500">{c.members} members</span>
              </div>
              <h3 className="font-display font-bold text-navy-900 mb-1">{c.name}</h3>
              <p className="text-sm text-gray-600">{c.description}</p>
              <p className="text-xs text-gray-400 mt-2">Coordinator: {c.coordinator}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EventsPage() {
  const { EVENTS } = staticData;
  return (
    <div>
      <PageHero title="Events" subtitle="Hackathons, symposiums, cultural events and workshops throughout the year." badge="Events" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="space-y-4">
          {EVENTS.map(e => (
            <Card key={e.id} hover className="p-5">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={e.status === 'upcoming' ? 'gold' : 'default'}>{e.status}</Badge>
                    <Badge variant="info">{e.type}</Badge>
                  </div>
                  <h3 className="font-display font-bold text-navy-900">{e.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">{e.description}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-500 mt-2">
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
  );
}

export function NewsPage() {
  const { NEWS } = staticData;
  return (
    <div>
      <PageHero title="News" subtitle="Latest updates and achievements from our campus." badge="News" />
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="space-y-6">
          {NEWS.map(n => (
            <Card key={n.id} hover className="p-6">
              <Badge variant="info" className="mb-2">{n.category}</Badge>
              <h2 className="font-display font-bold text-navy-900 text-lg mb-2">{n.title}</h2>
              <p className="text-sm text-gray-500 mb-3">{n.date}</p>
              <p className="text-gray-600 leading-relaxed">{n.content}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function GalleryPage() {
  const images = [
    'https://images.pexels.com/photos/35427325/pexels-photo-35427325.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/8199558/pexels-photo-8199558.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/31085769/pexels-photo-31085769.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/31039027/pexels-photo-31039027.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/30562665/pexels-photo-30562665.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/9159042/pexels-photo-9159042.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/159775/library-la-trobe-study-students-159775.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/31085770/pexels-photo-31085770.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    'https://images.pexels.com/photos/7972741/pexels-photo-7972741.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  ];
  return (
    <div>
      <PageHero title="Gallery" subtitle="A glimpse into life at THE SMART AMS campus." badge="Gallery" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {images.map((src, i) => (
            <Card key={i} hover className="overflow-hidden">
              <img src={src} alt={`Campus ${i + 1}`} className="w-full h-56 object-cover hover:scale-105 transition-transform duration-500" loading="lazy" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AlumniPage() {
  const { TESTIMONIALS } = staticData;
  return (
    <div>
      <PageHero title="Alumni" subtitle="15,000+ alumni making an impact across the globe." badge="Alumni" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-4 gap-4 mb-12">
          {[{ v: '15,000+', l: 'Total Alumni' }, { v: '40+', l: 'Countries' }, { v: '500+', l: 'Entrepreneurs' }, { v: '120+', l: 'Companies Founded' }].map(s => (
            <Card key={s.l} className="p-5 text-center"><p className="text-2xl font-bold text-navy-900 font-display">{s.v}</p><p className="text-sm text-gray-500">{s.l}</p></Card>
          ))}
        </div>
        <SectionHeader title="Notable Alumni" />
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {TESTIMONIALS.map(t => (
            <Card key={t.id} hover className="p-6">
              <div className="flex gap-1 mb-3">{[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-gold-400 text-gold-400" />)}</div>
              <p className="text-sm text-gray-600 italic mb-3">"{t.quote}"</p>
              <p className="font-semibold text-navy-900 text-sm">{t.name}</p>
              <p className="text-xs text-gray-500">{t.role}</p>
              <p className="text-xs text-gray-400">Batch {t.batch}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div>
      <PageHero title="Contact Us" subtitle="Get in touch with our admissions office or administration." badge="Contact" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <Card className="p-6"><div className="flex items-start gap-4"><MapPin className="w-6 h-6 text-royal-600 flex-shrink-0" /><div><h3 className="font-bold text-navy-900">Address</h3><p className="text-sm text-gray-600">THE SMART AMS Campus, Salem - Dharmapuri Highway, Salem, Tamil Nadu 636001, India</p></div></div></Card>
            <Card className="p-6"><div className="flex items-start gap-4"><Phone className="w-6 h-6 text-royal-600 flex-shrink-0" /><div><h3 className="font-bold text-navy-900">Phone</h3><p className="text-sm text-gray-600">+91 427 405 2300</p><p className="text-sm text-gray-600">+91 98765 43210 (Admissions)</p></div></div></Card>
            <Card className="p-6"><div className="flex items-start gap-4"><Mail className="w-6 h-6 text-royal-600 flex-shrink-0" /><div><h3 className="font-bold text-navy-900">Email</h3><p className="text-sm text-gray-600">contact@smartams.edu.in</p><p className="text-sm text-gray-600">admissions@smartams.edu.in</p></div></div></Card>
          </div>
          <Card className="p-6">
            <h3 className="font-display font-bold text-navy-900 mb-4">Send a Message</h3>
            <div className="space-y-4">
              <Input label="Name" placeholder="Your name" />
              <Input label="Email" type="email" placeholder="Your email" />
              <Input label="Subject" placeholder="Subject" />
              <Textarea label="Message" rows={5} placeholder="Your message" />
              <Button variant="primary" icon={<ArrowRight className="w-4 h-4" />}>Send Message</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
