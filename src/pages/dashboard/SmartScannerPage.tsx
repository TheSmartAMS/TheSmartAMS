import { useState, useRef, useEffect, useCallback } from 'react';
import {
  QrCode, Camera, CameraOff, SwitchCamera, Keyboard, Play, StopCircle,
  MapPin, Clock, CheckCircle2, AlertCircle, Activity, Monitor, RefreshCw,
  ScanLine, UserCheck,
} from 'lucide-react';
import { Card, Badge, Button, Select, Input, SectionHeader, StatCard, EmptyState, Avatar } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { db, staticData } from '@/lib/store';
import { formatDateTime, formatTime } from '@/lib/crypto';
import type { ScanEvent } from '@/types';

const SCAN_LOCATIONS = [
  'Campus Gate', 'Bus', 'Hostel', 'Library', 'Classroom', 'Laboratory',
  'Mess', 'Examination Hall', 'Placement Drive', 'Events', 'Seminar Hall', 'Sports Facility', 'Auditorium',
];

const SCAN_DEVICES_MAP: Record<string, string> = {
  'Campus Gate': 'SCAN-GATE-01', 'Bus': 'SCAN-BUS-07', 'Library': 'SCAN-LIB-01',
  'Hostel': 'SCAN-HOSTEL-A01', 'Classroom': 'SCAN-CLASS-CSE', 'Laboratory': 'SCAN-LAB-01',
  'Mess': 'SCAN-MESS-01', 'Examination Hall': 'SCAN-EXAM-01', 'Placement Drive': 'SCAN-PLACE-01',
  'Events': 'SCAN-EVT-01', 'Seminar Hall': 'SCAN-SEM-01', 'Sports Facility': 'SCAN-SPT-01', 'Auditorium': 'SCAN-AUD-01',
};

const ACTIONS_BY_LOCATION: Record<string, string[]> = {
  'Campus Gate': ['CAMPUS ENTRY', 'CAMPUS EXIT'],
  'Bus': ['BOARDING', 'EXIT'],
  'Hostel': ['HOSTEL ENTRY', 'HOSTEL EXIT'],
  'Library': ['ENTRY', 'EXIT'],
  'Classroom': ['ATTENDANCE'],
  'Laboratory': ['LAB ATTENDANCE'],
  'Mess': ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'],
  'Examination Hall': ['EXAM ENTRY'],
  'Placement Drive': ['PLACEMENT CHECK-IN'],
  'Events': ['EVENT CHECK-IN'],
  'Seminar Hall': ['SEMINAR CHECK-IN'],
  'Sports Facility': ['SPORTS CHECK-IN'],
  'Auditorium': ['AUDITORIUM ENTRY'],
};

export function SmartScannerPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [location, setLocation] = useState('Campus Gate');
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualReg, setManualReg] = useState('');
  const [recentScans, setRecentScans] = useState<ScanEvent[]>(db.getScanEvents().slice(0, 8));
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLineRef = useRef<HTMLDivElement>(null);

  const deviceId = SCAN_DEVICES_MAP[location];
  const actions = ACTIONS_BY_LOCATION[location] || ['SCAN'];

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setScanning(false);
  }, []);

  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      show('success', 'Camera started. Point at a SMART ID QR code to scan.');
    } catch (err: any) {
      setCameraError(err?.message || 'Camera access denied. Use Simulate Scan or Manual Entry.');
      show('error', 'Camera access denied. Use Simulate Scan or Manual Entry instead.');
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const recordScan = (regNo: string): ScanEvent | null => {
    const student = db.getStudents().find(s => s.registerNo === regNo);
    if (!student) {
      const ev: ScanEvent = {
        id: `SE${Date.now()}`,
        studentRegNo: regNo,
        studentName: 'Unknown',
        module: location,
        location: location,
        deviceId,
        timestamp: new Date().toISOString(),
        action: actions[0],
        status: 'invalid',
      };
      db.addScanEvent(ev);
      setRecentScans(prev => [ev, ...prev].slice(0, 8));
      db.addAuditLog({ user: user?.username || '', role: user?.role || 'admin', action: 'Smart Scan — Invalid ID', module: location, target: regNo });
      show('error', `Invalid ID: ${regNo}. Student not found.`);
      return ev;
    }

    if (!student.cardActive) {
      const ev: ScanEvent = { id: `SE${Date.now()}`, studentRegNo: regNo, studentName: student.name, module: location, location, deviceId, timestamp: new Date().toISOString(), action: actions[0], details: 'Card deactivated', status: 'invalid' };
      db.addScanEvent(ev);
      setRecentScans(prev => [ev, ...prev].slice(0, 8));
      show('error', `Card deactivated for ${student.name}.`);
      return ev;
    }

    // Check for duplicate within same session
    const recent = db.getScanEvents().find(e =>
      e.studentRegNo === regNo && e.module === location &&
      e.action === actions[0] &&
      e.timestamp.slice(0, 10) === new Date().toISOString().slice(0, 10) &&
      e.status === 'success'
    );

    if (recent && location !== 'Campus Gate' && location !== 'Bus') {
      const ev: ScanEvent = { id: `SE${Date.now()}`, studentRegNo: regNo, studentName: student.name, module: location, location, deviceId, timestamp: new Date().toISOString(), action: actions[0], details: 'Duplicate scan', status: 'duplicate' };
      db.addScanEvent(ev);
      setRecentScans(prev => [ev, ...prev].slice(0, 8));
      show('warning', `ATTENDANCE ALREADY RECORDED for ${student.name} at ${location}.`);
      return ev;
    }

    const ev: ScanEvent = {
      id: `SE${Date.now()}`,
      studentRegNo: regNo,
      studentName: student.name,
      module: location,
      location,
      deviceId,
      timestamp: new Date().toISOString(),
      action: actions[0],
      details: `${student.departmentCode} · ${student.section}`,
      status: 'success',
    };
    db.addScanEvent(ev);
    db.addAuditLog({ user: user?.username || '', role: user?.role || 'admin', action: `Smart Scan: ${actions[0]}`, module: location, target: regNo });
    setRecentScans(prev => [ev, ...prev].slice(0, 8));
    show('success', `Scan successful: ${student.name} (${regNo}) — ${actions[0]} at ${location}`);
    return ev;
  };

  const simulateScan = () => {
    const students = db.getStudents();
    const random = students[Math.floor(Math.random() * Math.min(20, students.length))];
    if (random) recordScan(random.registerNo);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualReg.trim()) return;
    recordScan(manualReg.trim().toUpperCase());
    setManualReg('');
  };

  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 flex items-center gap-2"><QrCode className="w-6 h-6 text-royal-600" /> THE SMART AMS — Smart ID Scanner</h1>
          <p className="text-sm text-gray-500 mt-1">Scan student SMART ID QR codes for campus access, attendance and tracking.</p>
        </div>
        <Badge variant="warning"><Activity className="w-3 h-3" /> Demo Mode Active</Badge>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Scanner panel */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <Select value={location} onChange={e => { setLocation(e.target.value); stopCamera(); }} className="w-48">
                  {SCAN_LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
                </Select>
                <Badge variant="navy">Device: {deviceId}</Badge>
              </div>
              <div className="text-right text-sm">
                <p className="flex items-center gap-1 text-gray-500"><MapPin className="w-3 h-3" /> {location}</p>
                <p className="flex items-center gap-1 text-gray-500"><Clock className="w-3 h-3" /> {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>

            {/* Camera view */}
            <div className="relative aspect-video bg-navy-950 rounded-2xl overflow-hidden flex items-center justify-center">
              {cameraActive ? (
                <>
                  <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                  {/* Scan frame overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="relative w-56 h-56">
                      <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-gold-400 rounded-tl-lg" />
                      <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-gold-400 rounded-tr-lg" />
                      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-gold-400 rounded-bl-lg" />
                      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-gold-400 rounded-br-lg" />
                      {scanning && (
                        <div ref={scanLineRef} className="absolute left-0 right-0 h-0.5 bg-gold-400 shadow-lg" style={{ animation: 'scan-line 2s linear infinite alternate', top: '0%' }} />
                      )}
                    </div>
                  </div>
                  <div className="absolute top-3 left-3 flex items-center gap-2"><Badge variant="success"><span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /> LIVE</Badge></div>
                </>
              ) : (
                <div className="text-center text-navy-400">
                  <CameraOff className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Camera is off</p>
                  <p className="text-xs mt-1">Click "Start Camera" or use "Simulate Scan"</p>
                </div>
              )}
              {cameraError && (
                <div className="absolute bottom-3 left-3 right-3 bg-red-500/90 text-white text-xs p-2 rounded-lg">{cameraError}</div>
              )}
            </div>

            {/* Controls */}
            <div className="flex flex-wrap gap-2 mt-4">
              {!cameraActive ? (
                <Button variant="primary" icon={<Camera className="w-4 h-4" />} onClick={startCamera}>Start Camera</Button>
              ) : (
                <Button variant="danger" icon={<StopCircle className="w-4 h-4" />} onClick={stopCamera}>Stop Camera</Button>
              )}
              <Button variant="outline" icon={<RefreshCw className="w-4 h-4" />} onClick={() => { stopCamera(); setTimeout(startCamera, 100); }} disabled={!cameraActive}>Switch Camera</Button>
              <Button variant="gold" icon={<Play className="w-4 h-4" />} onClick={simulateScan}>Simulate Scan (Demo)</Button>
            </div>
            <p className="text-xs text-gray-400 mt-2">Simulate Scan is clearly marked as Demo Mode. In production, the webcam scans the QR code on the student's Smart ID.</p>
          </Card>

          {/* Manual entry */}
          <Card className="p-5">
            <SectionHeader title="Manual Entry" subtitle="Enter Register Number manually if QR scan is not available" />
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <Input placeholder="Enter Register Number (e.g. TSAMS23CSE001)" value={manualReg} onChange={e => setManualReg(e.target.value)} className="flex-1" />
              <Button type="submit" variant="primary" icon={<Keyboard className="w-4 h-4" />}>Submit</Button>
            </form>
          </Card>
        </div>

        {/* Side panel */}
        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="font-display font-bold text-navy-900 text-sm mb-3 flex items-center gap-2"><ScanLine className="w-4 h-4 text-royal-600" /> Scanner Status</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Location</span><span className="font-medium text-navy-900">{location}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Device ID</span><span className="font-medium text-navy-900">{deviceId}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Action</span><span className="font-medium text-navy-900">{actions[0]}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Camera</span><Badge variant={cameraActive ? 'success' : 'default'}>{cameraActive ? 'Active' : 'Off'}</Badge></div>
              <div className="flex justify-between"><span className="text-gray-500">Operator</span><span className="font-medium text-navy-900">{user?.name}</span></div>
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeader title="Recent Scans" />
            {recentScans.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {recentScans.map(s => (
                  <div key={s.id} className={`p-3 rounded-xl border ${s.status === 'success' ? 'border-green-100 bg-green-50/30' : s.status === 'duplicate' ? 'border-amber-100 bg-amber-50/30' : 'border-red-100 bg-red-50/30'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {s.status === 'success' ? <CheckCircle2 className="w-4 h-4 text-success-500" /> : s.status === 'duplicate' ? <AlertCircle className="w-4 h-4 text-warning-500" /> : <AlertCircle className="w-4 h-4 text-error-500" />}
                        <div><p className="text-sm font-medium text-navy-900">{s.studentName}</p><p className="text-xs text-gray-500">{s.studentRegNo} · {s.action}</p></div>
                      </div>
                      <span className="text-xs text-gray-400">{formatTime(s.timestamp)}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{s.module} · {s.location}</p>
                  </div>
                ))}
              </div>
            ) : <EmptyState icon={<QrCode className="w-6 h-6" />} title="No Scans Yet" message="Start scanning to see recent activity." />}
          </Card>
        </div>
      </div>

      {/* Scanner devices */}
      <Card className="p-5">
        <SectionHeader title="Scanner Devices" subtitle="All registered scanner devices across campus" />
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {staticData.SCAN_DEVICES.map(d => (
            <Card key={d.id} hover className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2"><Monitor className="w-4 h-4 text-royal-600" /><p className="font-medium text-navy-900 text-sm">{d.id}</p></div>
                <Badge variant={d.status === 'online' ? 'success' : 'default'}>{d.status}</Badge>
              </div>
              <p className="text-xs text-gray-500">{d.name}</p>
              <p className="text-xs text-gray-400 mt-1">{d.module} · {d.location}</p>
              <p className="text-xs text-gray-400 mt-1">Last: {d.lastOnline}</p>
            </Card>
          ))}
        </div>
      </Card>
    </div>
  );
}
