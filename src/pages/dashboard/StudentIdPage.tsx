import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  GraduationCap, Download, QrCode, ShieldCheck, AlertCircle, RefreshCw,
} from 'lucide-react';
import { db } from '@/lib/store';
import { Card, Badge, Button, Avatar, EmptyState } from '@/components/ui';
import { ConfirmDialog } from '@/components/ui/Toast';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatDate } from '@/lib/crypto';

export function StudentIdPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const student = db.getStudents().find(s => s.registerNo === user?.linkedStudentRegNo);
  const [cardActive, setCardActive] = useState(student?.cardActive ?? false);
  const [cardToken, setCardToken] = useState(student?.cardToken ?? '');
  const [busy, setBusy] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  if (!student) return <Card className="p-10"><EmptyState icon={<QrCode className="w-6 h-6" />} title="Smart ID Unavailable" message="No student profile is linked to this account." /></Card>;

  const handleReplace = async () => {
    setBusy(true);
    try {
      const updated = await db.replaceCard(student.registerNo);
      setCardToken(updated.cardToken);
      setCardActive(updated.cardActive);
      show('success', 'New HMAC-signed Smart ID card token generated. Old card is now invalid.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to replace Smart ID card.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      const updated = await db.deactivateCard(student.registerNo);
      setCardActive(updated.cardActive);
      show('warning', 'Smart ID deactivated.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to deactivate Smart ID card.');
    } finally {
      setBusy(false);
    }
  };

  const activeToken = cardToken || student.cardToken;
  const qrData = JSON.stringify({ token: activeToken, reg: student.registerNo, v: 1 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-900 flex items-center gap-2"><QrCode className="w-6 h-6 text-royal-600" /> Student Smart ID Card</h1>
        <p className="text-sm text-gray-500 mt-1">Your digital campus identity — scan at any campus scanner for access and attendance.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 max-w-4xl">
        {/* ID Card */}
        <Card className="p-0 overflow-hidden">
          <div className="bg-navy-950 p-5 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900 to-royal-950/40" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-lg bg-navy-800 flex items-center justify-center"><GraduationCap className="w-6 h-6 text-gold-400" /></div>
                <div><p className="font-display font-extrabold text-white text-sm">THE SMART AMS</p><p className="text-[9px] text-navy-300">Smart Academic Management System</p></div>
              </div>
              <Badge variant="gold">SMART ID</Badge>
            </div>
          </div>
          <div className="p-6">
            <div className="flex items-start gap-5">
              <Avatar name={student.name} color={student.photoColor} size="xl" />
              <div className="flex-1">
                <h2 className="font-display text-xl font-bold text-navy-900">{student.name}</h2>
                <p className="text-sm text-gray-500">{student.registerNo}</p>
                <p className="text-xs text-gray-400 mt-1">{student.departmentName}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-5 text-sm">
              {[['Batch', student.batch], ['Year/Sem', `Y${student.year} / S${student.semester}`], ['Section', student.section], ['Blood Group', student.bloodGroup], ['Validity', 'Jun 2027']].map(([l, v]) => (
                <div key={l}><p className="text-xs text-gray-500">{l}</p><p className="font-medium text-navy-900">{v}</p></div>
              ))}
            </div>
            <div className="mt-5 pt-5 border-t border-gray-100 flex items-center justify-between">
              <div className="text-center">
                <div className="bg-white p-2 rounded-lg border border-gray-100"><QRCodeSVG value={qrData} size={90} level="M" /></div>
                <p className="text-[10px] text-gray-400 mt-1">Scan at any campus scanner</p>
              </div>
              <div className="text-right">
                <Badge variant={cardActive ? 'success' : 'error'}>{cardActive ? 'ACTIVE' : 'DEACTIVATED'}</Badge>
                <p className="text-[10px] text-gray-400 mt-2">Token: {activeToken.slice(0, 16)}...</p>
                <p className="text-[10px] text-gray-400">Issued: {formatDate(new Date().toISOString())}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Info */}
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-display font-bold text-navy-900 mb-3 flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-success-500" /> Security Information</h3>
            <div className="space-y-3 text-sm text-gray-600">
              <p>Your Smart ID contains a secure QR token linked to your student record. No private information is stored in the QR code itself.</p>
              <p>When scanned, the system verifies the token against the backend database to identify you and record your activity.</p>
              <p>Each scan records: your identity, location, device, timestamp and action — all linked to your Student 360° profile.</p>
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-display font-bold text-navy-900 mb-3 flex items-center gap-2"><AlertCircle className="w-5 h-5 text-warning-500" /> Lost Your ID?</h3>
            <p className="text-sm text-gray-600 mb-4">If your Smart ID card is lost or stolen, you can deactivate it and generate a replacement. The old card immediately becomes invalid.</p>
            <p className="text-xs text-gray-400 mb-4">Your Register Number will NOT change. Only the card token is regenerated.</p>
            <div className="flex gap-2 flex-wrap">
              {cardActive ? (
                <Button variant="danger" size="sm" loading={busy} onClick={() => setConfirmDeactivate(true)}>Deactivate Card</Button>
              ) : (
                <Button variant="primary" size="sm" loading={busy} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={handleReplace}>Generate Replacement</Button>
              )}
              <Button variant="outline" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={() => window.print()}>Print Smart ID</Button>
            </div>
          </Card>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={() => void handleDeactivate()}
        title="Deactivate Smart ID Card?"
        message={`Your current Smart ID token for ${student.registerNo} will immediately become invalid at all campus scanners until a replacement is issued.`}
        confirmLabel="Deactivate Card"
        danger
      />
    </div>
  );
}
