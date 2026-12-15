import { useEffect, useState } from 'react';
import {
  Brain, TrendingUp, AlertTriangle, CheckCircle2, BookOpen, Award,
  Target, Sparkles, RefreshCw, Info,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell,
} from 'recharts';
import { db } from '@/lib/store';
import {
  Card, Badge, Button, Input, Select, StatCard, SectionHeader, DataTable, ProgressBar, EmptyState, LoadingState,
} from '@/components/ui';
import { ChartCard } from '@/components/charts';
import { useToast } from '@/context/ToastContext';
import { ACADEMIC_STAFF_ROLES, useAuth } from '@/context/AuthContext';

export function StudentPredictionPanel({ registerNo }: { registerNo: string }) {
  const { user } = useAuth();
  const isStaff = Boolean(user && ACADEMIC_STAFF_ROLES.includes(user.role));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adjConducted, setAdjConducted] = useState('');
  const [adjRemaining, setAdjRemaining] = useState('');

  const fetchPrediction = (cond?: number, rem?: number) => {
    setLoading(true);
    setError('');
    return db.ai.getStudentPrediction(registerNo, cond, rem)
      .then(res => {
        setData(res);
        setAdjConducted(String(res.attendancePrediction?.conductedClasses ?? 45));
        setAdjRemaining(String(res.attendancePrediction?.remainingClasses ?? 15));
      })
      .catch(err => { setError(err?.message || 'Unable to load predictions'); })
      .finally(() => { setLoading(false); });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    db.ai.getStudentPrediction(registerNo)
      .then(res => {
        if (active) {
          setData(res);
          setAdjConducted(String(res.attendancePrediction?.conductedClasses ?? 45));
          setAdjRemaining(String(res.attendancePrediction?.remainingClasses ?? 15));
        }
      })
      .catch(err => { if (active) setError(err?.message || 'Unable to load predictions'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [registerNo]);

  if (loading) return <LoadingState message="Computing explainable ML predictions..." />;
  if (error || !data) return <EmptyState icon={<Brain className="w-6 h-6" />} title="Prediction Unavailable" message={error || 'No prediction data.'} />;

  const acad = data.academicPrediction;
  const att = data.attendancePrediction;
  const meta = data.modelMetadata;
  const synthCv = meta.syntheticValidation || meta.validation;
  const cal = meta.institutionalCalibration;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <span className="font-semibold">Synthetic Model Notice (Not Institutionally Validated):</span>{' '}
            Trained on <strong>{meta.syntheticSampleCount} synthetic records</strong> ({meta.trainingDataSource}) and evaluated on your <strong>real student record</strong> ({data.dataSource}). Synthetic Bootstrap CV: R² = {synthCv.gpaR2}, MAE = {synthCv.gpaMae}, Risk ROC-AUC = {synthCv.riskRocAuc}.
          </p>
          {cal && <p className="text-amber-800">{cal.biasWarning}</p>}
          <p className="text-amber-800">
            <span className="font-semibold">Attendance Projection Method:</span> {meta.models?.attendanceProjection || 'Deterministic Trajectory & Threshold Rules'}.{' '}
            {att.estimationNote}
          </p>
        </div>
      </div>

      {isStaff && (
        <div className="rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 flex flex-wrap items-end justify-between gap-3">
          <div className="text-xs text-gray-600">
            <p className="font-semibold text-navy-900">
              Session Class Basis:{' '}
              <Badge variant={att.sessionCountSource === 'attendance_sessions' ? 'success' : att.sessionCountSource === 'user_specified' ? 'info' : 'warning'}>
                {att.sessionCountSource === 'attendance_sessions' ? 'Derived from DB Sessions' : att.sessionCountSource === 'user_specified' ? 'Staff Adjusted' : 'Estimated Default'}
              </Badge>
            </p>
            <p className="mt-0.5">Actual completed sessions recorded in DB: {att.actualSessionsRecorded ?? 0}</p>
          </div>
          <div className="flex items-end gap-2">
            <Input label="Conducted" type="number" min={1} max={200} value={adjConducted} onChange={e => setAdjConducted(e.target.value)} className="w-24" />
            <Input label="Remaining" type="number" min={0} max={100} value={adjRemaining} onChange={e => setAdjRemaining(e.target.value)} className="w-24" />
            <Button
              size="sm"
              variant="outline"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void fetchPrediction(Math.max(1, parseInt(adjConducted, 10) || 45), Math.max(0, parseInt(adjRemaining, 10) || 0))}
            >
              Recalculate
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Predicted Next GPA" value={acad.predictedNextGpa} trend={`Current CGPA: ${acad.currentCgpa}`} color="royal" />
        <StatCard icon={<AlertTriangle className="w-5 h-5" />} label="Academic Risk" value={acad.riskLevel} trend={`Risk Prob: ${Math.round(acad.passRiskProbability * 100)}%`} color={acad.riskLevel === 'HIGH' ? 'error' : acad.riskLevel === 'MEDIUM' ? 'warning' : 'success'} />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Projected Attendance" value={`${att.projectedAttendancePct}%`} trend={`Current: ${att.currentAttendancePct}%`} color={att.shortageRisk === 'HIGH' ? 'error' : att.shortageRisk === 'MEDIUM' ? 'warning' : 'success'} />
        <StatCard icon={<Target className="w-5 h-5" />} label={att.classesNeededFor75 > 0 ? 'Classes Needed (75%)' : 'Safe Absences Left'} value={att.classesNeededFor75 > 0 ? att.classesNeededFor75 : att.safeAbsencesRemaining} trend={`Of ${att.remainingClasses} remaining`} color={att.shortageRisk === 'HIGH' ? 'error' : 'navy'} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-4">
          <SectionHeader title="Explainable Feature Contributions" subtitle="Top factors influencing predicted GPA" />
          <div className="space-y-3">
            {acad.topFactors.map((f: any) => (
              <div key={f.feature} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 text-sm">
                <span className="text-navy-900 font-medium">{f.label}</span>
                <Badge variant={f.direction === 'positive' ? 'success' : 'error'}>
                  {f.gpaImpact >= 0 ? `+${f.gpaImpact}` : f.gpaImpact} GPA
                </Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <SectionHeader title="Actionable Recommendations" subtitle="Generated from academic & attendance risk signals" />
          <div className="space-y-2.5">
            {data.recommendations.map((rec: string, i: number) => (
              <div key={i} className="p-3 rounded-xl bg-royal-50/50 border border-royal-100 text-sm text-navy-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-royal-600 flex-shrink-0 mt-0.5" />
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function BookRecommendationsPanel({ registerNo }: { registerNo: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!registerNo) return;
    let active = true;
    setLoading(true);
    db.ai.getLibraryRecommendations(registerNo, 6)
      .then(res => { if (active) setData(res); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [registerNo]);

  if (loading) return <LoadingState message="Generating personalized book recommendations..." />;
  if (!data?.recommendations?.length) return null;

  return (
    <Card className="p-5">
      <SectionHeader
        title="Smart Library Recommendations"
        subtitle={`Personalized for ${data.studentName} (${data.departmentCode}) using skills, coursework & borrowing history`}
      />
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {data.recommendations.map((b: any) => (
          <div key={b.bookId} className="p-4 rounded-xl border border-royal-100 bg-royal-50/20 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Badge variant="info">{b.category}</Badge>
                <Badge variant="gold">{b.matchScore}% match</Badge>
              </div>
              <p className="font-semibold text-navy-900 text-sm">{b.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">{b.author} · Shelf {b.shelf}</p>
              <div className="mt-2 space-y-1">
                {b.reasons.map((r: string, idx: number) => (
                  <p key={idx} className="text-[11px] text-royal-700 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 flex-shrink-0" /> {r}
                  </p>
                ))}
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-gray-100 flex justify-between items-center text-xs">
              <span className="text-gray-400">{b.bookId}</span>
              <Badge variant={b.available > 0 ? 'success' : 'error'}>{b.available > 0 ? `${b.available} available` : 'Out of stock'}</Badge>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function CoAttainmentPage() {
  const { show } = useToast();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('CS703');
  const [threshold, setThreshold] = useState('60');
  const [directWeight, setDirectWeight] = useState('0.8');
  const [indirectPct, setIndirectPct] = useState('75');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runAnalysis = async (subj = selectedSubject) => {
    setLoading(true);
    try {
      const dw = parseFloat(directWeight);
      const res = await db.ai.analyzeCoAttainment({
        subjectCode: subj,
        targetThresholdPct: parseFloat(threshold),
        directWeight: dw,
        indirectWeight: parseFloat((1 - dw).toFixed(2)),
        indirectAttainmentPct: parseFloat(indirectPct),
      });
      setReport(res);
    } catch (err: any) {
      show('error', err?.message || 'Failed to compute CO attainment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    db.ai.getCoSubjects().then(list => {
      setSubjects(list);
      const initial = list[0]?.subjectCode || 'CS703';
      setSelectedSubject(initial);
      void runAnalysis(initial);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 flex items-center gap-2"><Award className="w-6 h-6 text-royal-600" /> Course Outcome (CO) & PO Attainment</h1>
          <p className="text-sm text-gray-500 mt-1">NBA/NAAC attainment analysis from question-to-CO assessment scores with configurable thresholds.</p>
        </div>
      </div>

      <Card className="p-5">
        <div className="grid md:grid-cols-5 gap-3 items-end">
          <Select label="Subject" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
            {(subjects.length ? subjects : [{ subjectCode: 'CS703', subjectName: 'Artificial Intelligence' }]).map(s => (
              <option key={s.subjectCode} value={s.subjectCode}>{s.subjectCode} — {s.subjectName}</option>
            ))}
          </Select>
          <Input label="Student Threshold %" type="number" min={30} max={90} value={threshold} onChange={e => setThreshold(e.target.value)} />
          <Input label="Direct Weight (0–1)" type="number" step="0.1" min={0} max={1} value={directWeight} onChange={e => setDirectWeight(e.target.value)} />
          <Input label="Indirect Survey %" type="number" min={0} max={100} value={indirectPct} onChange={e => setIndirectPct(e.target.value)} />
          <Button variant="primary" loading={loading} icon={<RefreshCw className="w-4 h-4" />} onClick={() => void runAnalysis()}>Compute Attainment</Button>
        </div>
      </Card>

      {report && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon={<Award className="w-5 h-5" />} label="Avg Final Attainment" value={`${report.summary.avgAttainmentPct}%`} color="royal" />
            <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="COs Met Target" value={`${report.summary.cosMetTarget}/${report.summary.totalCos}`} color="success" />
            <StatCard icon={<Target className="w-5 h-5" />} label="Threshold Used" value={`${report.config.targetThresholdPct}%`} color="gold" />
            <StatCard icon={<BookOpen className="w-5 h-5" />} label="POs Mapped" value={report.poAttainment.length} color="navy" />
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <ChartCard title="CO Attainment Breakdown (%)" subtitle={`${report.subjectCode} — Direct vs Final`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.cos}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="coCode" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="directAttainmentPct" fill="#3366ff" name="Direct %" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="finalAttainmentPct" fill="#16a34a" name="Final %" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="PO Attainment Level (0–3 Scale)" subtitle="Weighted by CO-PO correlation matrix">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.poAttainment}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="poCode" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 3]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="attainmentLevel" fill="#d29613" name="PO Level" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <Card className="p-4">
            <SectionHeader title="Course Outcome Details & Attainment Levels" />
            <DataTable
              columns={[
                { key: 'coCode', label: 'CO' },
                { key: 'description', label: 'Outcome Description' },
                { key: 'bloomLevel', label: 'Bloom' },
                { key: 'studentsAboveThreshold', label: 'Students >= Target', render: (r: any) => `${r.studentsAboveThreshold}/${r.totalStudents}` },
                { key: 'directAttainmentPct', label: 'Direct %', render: (r: any) => `${r.directAttainmentPct}%` },
                { key: 'finalAttainmentPct', label: 'Final %', render: (r: any) => <span className="font-bold">{r.finalAttainmentPct}%</span> },
                { key: 'attainmentLevel', label: 'Level', render: (r: any) => <Badge variant={r.attainmentLevel >= 2 ? 'success' : r.attainmentLevel === 1 ? 'warning' : 'error'}>Level {r.attainmentLevel}</Badge> },
              ]}
              data={report.cos}
            />
          </Card>
        </>
      )}
    </div>
  );
}

export function PredictionsPage() {
  const { show } = useToast();
  const [dept, setDept] = useState('');
  const [cohort, setCohort] = useState<any>(null);
  const [selectedReg, setSelectedReg] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const loadCohort = async (deptCode = dept) => {
    setLoading(true);
    try {
      const res = await db.ai.getCohortPredictions(deptCode || undefined, 60);
      setCohort(res);
      if (res.predictions?.length && !selectedReg) {
        setSelectedReg(res.predictions[0].registerNo);
      }
    } catch (err: any) {
      show('error', err?.message || 'Failed to load ML predictions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCohort('');
  }, []);

  const meta = cohort?.modelMetadata;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 flex items-center gap-2"><Brain className="w-6 h-6 text-royal-600" /> Predictive ML Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Academic Performance Prediction & Attendance Shortage Early Warning with explainable risk factors.</p>
        </div>
        <div className="flex gap-2">
          <Select value={dept} onChange={e => { setDept(e.target.value); void loadCohort(e.target.value); }} className="w-40">
            <option value="">All Departments</option>
            {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
          </Select>
          <Button variant="outline" icon={<RefreshCw className="w-4 h-4" />} onClick={() => void loadCohort()}>Refresh</Button>
        </div>
      </div>

      {meta && (
        <Card className="p-4 border-amber-200 bg-amber-50/60">
          <div className="flex items-start gap-3 text-xs text-amber-900">
            <Info className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold">Training Provenance & Limitations ({meta.trainingDataSource} · Institutional Validation: {meta.isInstitutionallyValidated ? 'Validated' : 'Not Validated'})</p>
              <p>{meta.disclaimer}</p>
              <p className="font-medium">
                Synthetic Bootstrap 5-Fold CV ({meta.syntheticSampleCount} synthetic samples only): GPA R² = {(meta.syntheticValidation || meta.validation).gpaR2} · GPA MAE = {(meta.syntheticValidation || meta.validation).gpaMae} · Risk Accuracy = {Math.round((meta.syntheticValidation || meta.validation).riskAccuracy * 100)}% · ROC-AUC = {(meta.syntheticValidation || meta.validation).riskRocAuc}
              </p>
              {meta.institutionalCalibration && (
                <p className="font-medium text-amber-800">{meta.institutionalCalibration.biasWarning}</p>
              )}
              <p className="text-amber-800">Attendance Shortage Engine: {meta.models?.attendanceProjection}</p>
            </div>
          </div>
        </Card>
      )}

      {cohort && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon={<Brain className="w-5 h-5" />} label="Students Analyzed" value={cohort.count} color="royal" />
            <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Avg Predicted GPA" value={cohort.summary.avgPredictedGpa} color="navy" />
            <StatCard icon={<AlertTriangle className="w-5 h-5" />} label="High Academic Risk" value={cohort.summary.highAcademicRisk} color="error" />
            <StatCard icon={<AlertTriangle className="w-5 h-5" />} label="Attendance Shortage Risk" value={cohort.summary.highAttendanceShortageRisk + cohort.summary.mediumAttendanceShortageRisk} color="warning" />
          </div>

          <Card className="p-4">
            <SectionHeader title="Cohort Risk Predictions" subtitle="Click any student to inspect explainable risk factors below" />
            <DataTable
              columns={[
                { key: 'studentName', label: 'Student', render: (r: any) => <div><p className="font-medium text-navy-900">{r.studentName}</p><p className="text-xs text-gray-500">{r.registerNo} · {r.departmentCode}</p></div> },
                { key: 'currentCgpa', label: 'Current CGPA', render: (r: any) => r.academicPrediction.currentCgpa },
                { key: 'predictedNextGpa', label: 'Predicted GPA', render: (r: any) => <span className="font-bold text-royal-600">{r.academicPrediction.predictedNextGpa}</span> },
                { key: 'academicRisk', label: 'Academic Risk', render: (r: any) => <Badge variant={r.academicPrediction.riskLevel === 'HIGH' ? 'error' : r.academicPrediction.riskLevel === 'MEDIUM' ? 'warning' : 'success'}>{r.academicPrediction.riskLevel}</Badge> },
                { key: 'attPct', label: 'Current Att%', render: (r: any) => `${r.attendancePrediction.currentAttendancePct}%` },
                { key: 'attRisk', label: 'Shortage Risk', render: (r: any) => <Badge variant={r.attendancePrediction.shortageRisk === 'HIGH' ? 'error' : r.attendancePrediction.shortageRisk === 'MEDIUM' ? 'warning' : 'success'}>{r.attendancePrediction.shortageRisk}</Badge> },
                { key: 'classesNeeded', label: 'Classes Needed (75%)', render: (r: any) => r.attendancePrediction.classesNeededFor75 },
              ]}
              data={cohort.predictions.slice(0, 25)}
              onRowClick={(r: any) => setSelectedReg(r.registerNo)}
            />
          </Card>

          {selectedReg && (
            <Card className="p-5">
              <SectionHeader title={`Explainable Profile — ${selectedReg}`} />
              <StudentPredictionPanel registerNo={selectedReg} />
            </Card>
          )}
        </>
      )}
      {loading && !cohort && <div className="py-10 text-center text-sm text-gray-500">Loading ML predictions...</div>}
    </div>
  );
}
