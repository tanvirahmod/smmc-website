import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  XCircle,
  Printer,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { useSEO } from '@/lib/useSEO';
import {
  fetchPublicHSCResult,
  fetchPublicResultOptions,
  getStudentFails,
  getSubjectPassMarks,
  isTotalOnlySubject,
  type ExamMark,
  type PublicResultExam,
  type PublicResultOptions,
  type PublicResultPayload,
  type Student,
} from '@/lib/apiClient';
import {
  buildExamResultRows,
  studentHasSubjectName,
  subjectFullMarks,
  SUMMARY_GRADE_BANDS,
} from '@/pages/PrincipalDashboard';
import { inferExamGroup } from '@/lib/subjects';

const GROUPS = ['Science', 'Business Studies', 'Humanities'];

type ResultRow = ReturnType<typeof buildExamResultRows>[number];
type PublicExam = PublicResultExam['exam'];

function makeCaptcha(): { a: number; b: number } {
  return { a: 1 + Math.floor(Math.random() * 8), b: 1 + Math.floor(Math.random() * 8) };
}

function fmtMark(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

function gradeTone(label: string): string {
  if (label === 'F') return 'bg-red-100 text-red-700 border-red-200';
  if (label === 'C' || label === 'D') return 'bg-amber-100 text-amber-800 border-amber-200';
  if (label === 'B') return 'bg-blue-100 text-blue-700 border-blue-200';
  return 'bg-green-100 text-green-800 border-green-200';
}

/** Grade letter for a subject total, read against its configured full marks. */
function gradeFor(total: number, full: number | undefined): { label: string; tone: string } | null {
  if (!full || full <= 0) return null;
  const pct = (total / full) * 100;
  const band = SUMMARY_GRADE_BANDS.find((b) => pct >= b.min);
  return band ? { label: band.label, tone: gradeTone(band.label) } : null;
}

function formatDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function MarksheetCard({
  exam,
  row,
  publishedAt,
}: {
  exam: PublicExam;
  row: ResultRow;
  publishedAt: string | null;
}) {
  const subjects = exam.subjects.flatMap((subject, index) => {
    const mark = row.studentMarks[index];
    // Show only the subjects this student actually sits (their profile lists
    // them, or a saved mark proves it) — a mixed exam lists every group's
    // electives.
    if (!mark && !studentHasSubjectName(row.student, subject)) return [];
    const totalOnly = isTotalOnlySubject(exam, subject);
    const full = subjectFullMarks(exam, subject);
    const special = mark?.status === 'absent' ? 'A' : mark?.status === 'expelled' ? 'E' : null;
    const total = mark && mark.status === 'present' ? Number(mark.cq) + Number(mark.mcq) : null;
    const isFourth = index === row.fourthSubjectIndex;
    return [
      {
        subject,
        mark,
        totalOnly,
        full,
        special,
        total,
        isFourth,
        bonus: isFourth && total != null && total > 40 ? total - 40 : 0,
        grade: total != null ? gradeFor(total, full) : null,
        fails: getStudentFails(exam, subject, mark),
        cqFail: getStudentFails(exam, subject, mark).some((f) => f.component === 'CQ'),
        mcqFail: getStudentFails(exam, subject, mark).some((f) => f.component === 'MCQ'),
      },
    ];
  });

  // A student can be absent in one subject and fail another, so every problem
  // is reported together instead of only the first one found.
  const failedSubjects = subjects.filter((s) => s.fails.length > 0).map((s) => s.subject);
  const absentSubjects = subjects.filter((s) => s.special === 'A').map((s) => s.subject);
  const expelledSubjects = subjects.filter((s) => s.special === 'E').map((s) => s.subject);
  const hasRows = row.studentMarks.some(Boolean);
  const plural = (list: string[]) => `subject${list.length > 1 ? 's' : ''}`;

  const problems: string[] = [];
  if (expelledSubjects.length) problems.push(`Expelled in ${expelledSubjects.length} ${plural(expelledSubjects)}`);
  if (absentSubjects.length) problems.push(`Absent in ${absentSubjects.length} ${plural(absentSubjects)}`);
  if (failedSubjects.length) problems.push(`Failed in ${failedSubjects.length} ${plural(failedSubjects)}`);

  const status = !hasRows
    ? { label: 'No marks published', tone: 'muted' as const }
    : problems.length > 0
      ? {
          label: problems.join(' · '),
          tone: failedSubjects.length > 0 ? ('bad' as const) : ('warn' as const),
        }
      : row.complete
        ? { label: 'Passed', tone: 'good' as const }
        : { label: 'Awaiting marks', tone: 'warn' as const };

  const statusStyles = {
    good: 'bg-green-100 text-green-800 border-green-200',
    warn: 'bg-amber-100 text-amber-800 border-amber-200',
    bad: 'bg-red-100 text-red-700 border-red-200',
    muted: 'bg-gray-100 text-gray-600 border-gray-200',
  }[status.tone];

  const percent = row.maxTotal ? Math.round((row.mainTotal / row.maxTotal) * 1000) / 10 : null;
  const published = formatDate(publishedAt);

  return (
    <article className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-soft animate-fade-in">
      {/* Marksheet masthead */}
      <div className="relative overflow-hidden bg-gradient-to-br from-green-800 via-green-900 to-green-950 text-white px-5 sm:px-8 py-6">
        <div className="absolute inset-0 hero-pattern opacity-50" aria-hidden="true" />
        <div className="absolute -top-16 -right-10 w-52 h-52 bg-amber-400/10 rounded-full blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <img
            src="/logo.png"
            alt="Sufia Motin Mohila College crest"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white p-1 object-cover flex-shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-amber-300">
              Sufia Motin Mohila College
            </p>
            <h2 className="hsc-exam-title font-display text-lg sm:text-2xl font-bold leading-tight break-words">{exam.name}</h2>
            <p className="text-xs sm:text-sm text-green-100">
              {exam.program} · Session {exam.session}
            </p>
          </div>
          {published && (
            <span className="hidden sm:inline-flex ml-auto items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs text-green-100 flex-shrink-0">
              <BadgeCheck size={14} className="text-amber-300" />
              Published {published}
            </span>
          )}
        </div>
      </div>

      {/* Student strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-gray-100 border-b border-gray-100">
        {[
          { label: 'Student', value: row.student.full_name || '—' },
          { label: 'Roll', value: row.student.class_roll || '—' },
          { label: 'Group', value: row.group || '—' },
          { label: 'Session', value: exam.session },
        ].map((item) => (
          <div key={item.label} className="bg-white px-4 py-3 min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-gray-400">{item.label}</p>
            <p className="mt-0.5 text-sm font-semibold text-gray-900 truncate">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Marks */}
      <div className="px-4 sm:px-8 py-5">
        {subjects.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">No subject marks are published for this result.</p>
        ) : (
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <table className="w-full table-fixed text-[13px] sm:text-sm">
              <colgroup>
                <col className="w-auto" />
                <col className="w-12 sm:w-20" />
                <col className="w-12 sm:w-20" />
                <col className="w-14 sm:w-20" />
                <col className="w-16 sm:w-24" />
              </colgroup>
              <thead>
                <tr className="text-[10px] sm:text-[11px] uppercase tracking-wide text-gray-500 border-b border-gray-200">
                  <th className="text-left font-semibold py-2.5 pr-2">Subject</th>
                  <th className="text-center font-semibold py-2.5 px-1 sm:px-2">CQ</th>
                  <th className="text-center font-semibold py-2.5 px-1 sm:px-2">MCQ</th>
                  <th className="text-center font-semibold py-2.5 px-1 sm:px-2">Total</th>
                  <th className="text-center font-semibold py-2.5 pl-1 sm:pl-2">Grade</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.subject} className="border-b border-gray-100 last:border-0">
                    <td className="py-2.5 pr-2 break-words">
                      <span className="font-medium text-gray-900">{s.subject}</span>
                      <span className="block text-[10px] sm:text-[11px] text-gray-400 leading-snug">
                        {s.full ? `Full marks ${s.full}` : 'Full marks not set'}
                        {s.bonus > 0 && ` · +${fmtMark(s.bonus)} fourth-subject bonus`}
                      </span>
                    </td>
                    <td
                      className={`py-2.5 px-1 sm:px-2 text-center ${s.cqFail && !s.totalOnly ? 'text-red-700 font-bold' : 'text-gray-700'}`}
                      title={s.cqFail && !s.totalOnly ? 'CQ below the pass mark' : undefined}
                    >
                      {s.special || s.totalOnly ? '—' : s.mark ? fmtMark(s.mark.cq) : '—'}
                    </td>
                    <td
                      className={`py-2.5 px-1 sm:px-2 text-center ${s.mcqFail && !s.totalOnly ? 'text-red-700 font-bold' : 'text-gray-700'}`}
                      title={s.mcqFail && !s.totalOnly ? 'MCQ below the pass mark' : undefined}
                    >
                      {s.special || s.totalOnly ? '—' : s.mark ? fmtMark(s.mark.mcq) : '—'}
                    </td>
                    <td
                      className={`py-2.5 px-1 sm:px-2 text-center font-bold ${
                        s.totalOnly && s.fails.length > 0 ? 'text-red-700' : 'text-gray-900'
                      }`}
                    >
                      {s.special ?? (s.total != null ? fmtMark(s.total) : '—')}
                    </td>
                    <td className="py-2.5 pl-1 sm:pl-2 text-center">
                      {s.special ? (
                        <span className="text-[10px] sm:text-xs font-medium text-amber-700">
                          {s.special === 'A' ? 'Absent' : 'Expelled'}
                        </span>
                      ) : s.grade ? (
                        <span
                          className={`inline-flex min-w-[2rem] sm:min-w-[2.5rem] justify-center px-1.5 sm:px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-bold border ${s.grade.tone}`}
                        >
                          {s.grade.label}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Result summary */}
      <div className="grid gap-4 sm:grid-cols-3 border-t border-gray-100 bg-gray-50/70 px-5 sm:px-8 py-5">
        <div>
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-gray-500">Total obtained</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 leading-none">
            {fmtMark(row.mainTotal)}
            {row.maxTotal != null && (
              <span className="text-sm font-medium text-gray-500"> / {fmtMark(row.maxTotal)}</span>
            )}
          </p>
          {percent != null && <p className="text-xs text-gray-500 mt-1">{percent}% of full marks</p>}
        </div>
        <div>
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-gray-500">Result</p>
          <p className="mt-1">
            <span
              className={`inline-flex flex-wrap items-center gap-1.5 px-3 py-1 rounded-full border text-xs sm:text-sm font-bold leading-snug ${statusStyles}`}
            >
              {status.tone === 'bad' ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
              {status.label}
            </span>
          </p>
        </div>
        <div className="text-xs text-gray-500 leading-relaxed">
          {row.hasPractical && <p>Practical marks are included in the total.</p>}
          {row.fourthBonus > 0 && <p>Fourth subject: marks above 40 are added as bonus.</p>}
          {!row.hasPractical && row.fourthBonus === 0 && (
            <p>Marks are shown exactly as published by the college.</p>
          )}
        </div>
      </div>
    </article>
  );
}

export default function HSCResult() {
  useSEO({
    title: 'College Internal Exam Result',
    description:
      'Check a college internal exam result of Sufia Motin Mohila College by session, class roll and group. Published results are open to students and guardians — no sign-in needed.',
    path: '/hsc-result',
  });

  const [options, setOptions] = useState<PublicResultOptions | null>(null);
  const [optionsError, setOptionsError] = useState('');
  const [session, setSession] = useState('');
  const [examId, setExamId] = useState('');
  const [roll, setRoll] = useState('');
  const [group, setGroup] = useState('');
  const [captcha, setCaptcha] = useState(makeCaptcha);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ data: PublicResultPayload; group: string } | null>(null);

  // Sessions and published exam names both come from the server, so the form
  // only offers what the college has actually published.
  useEffect(() => {
    let cancelled = false;
    fetchPublicResultOptions()
      .then((data) => {
        if (cancelled) return;
        setOptions(data);
        // Start on the session that actually has a published result (the newest
        // session may only have new students), falling back to the newest one.
        const firstExam = data.exams[0];
        const initialSession = firstExam ? firstExam.session : data.sessions[0] || '';
        setSession(initialSession);
        setExamId(firstExam ? firstExam.id : '');
      })
      .catch(() => {
        if (!cancelled) setOptionsError('Could not load the published results. Please refresh the page.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const examChoices = (options?.exams || []).filter(
    (exam) => !session || exam.session === session
  );

  const newCaptcha = () => {
    setCaptcha(makeCaptcha());
    setAnswer('');
  };

  const handleSessionChange = (value: string) => {
    setSession(value);
    const first = (options?.exams || []).find((e) => e.session === value);
    setExamId(first ? first.id : '');
    setResult(null);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!session || !examId) {
      setError('Choose the session and the published exam first.');
      return;
    }
    if (!roll.trim() || !group) {
      setError('Enter the roll number and group first.');
      return;
    }
    if (Number(answer) !== captcha.a + captcha.b) {
      setError(`The captcha answer is not correct. Try the new sum: ${captcha.a} + ${captcha.b}.`);
      newCaptcha();
      return;
    }

    setLoading(true);
    try {
      const data = await fetchPublicHSCResult(session, roll.trim(), group, examId);
      setResult({ data, group });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the result. Please try again.');
    } finally {
      setLoading(false);
      newCaptcha();
    }
  };

  const studentForRow = result
    ? ({ ...result.data.student, student_id: 'self' } as unknown as Student)
    : null;

  const cards =
    result && studentForRow
      ? result.data.exams
          .filter(({ exam }) => {
            const scope = inferExamGroup(exam.subjects);
            return !scope || scope === result.group;
          })
          .map(({ exam, marks, practical }) => ({
            exam,
            publishedAt: exam.published_at,
            row: buildExamResultRows(exam, {
              students: [studentForRow],
              marks: marks as ExamMark[],
              practical: practical != null ? [{ student_id: 'self', marks: practical }] : [],
            })[0],
            markCount: marks.length,
          }))
          .filter((card) => card.row && card.markCount > 0)
      : [];

  return (
    <div className="min-h-screen hsc-result-page">
      <div className="hsc-hero">
        <PageHeader
        badge="Examination Result"
        badgeIcon={<GraduationCap size={16} />}
        title="College Internal Exam Result"
        subtitle="Enter the session, your class roll and group to see the result published by the college. No login is needed."
        meta={
          <>
            <span className="flex items-center gap-1.5">
              <Lock size={16} /> Published by the college
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={16} /> One student's own result only
            </span>
            <span className="flex items-center gap-1.5">
              <Users size={16} /> Results for students and guardians
            </span>
          </>
          }
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12 -mt-6 relative z-10 hsc-result-body">
        <form onSubmit={handleSubmit} className="card p-6 md:p-8">
          <h2 className="font-display text-xl font-bold text-gray-900 flex items-center gap-2 mb-1">
            <Search size={20} className="text-green-700" />
            Find a result
          </h2>
          <p className="text-sm text-gray-500 mb-6">
            Choose the published exam, then enter the roll and group from the college register and admit card.
          </p>

          {optionsError && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800" role="alert">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <span>{optionsError}</span>
            </div>
          )}

          {options && options.exams.length === 0 && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
              <CalendarDays size={16} className="flex-shrink-0 mt-0.5" />
              <span>The college has not published any HSC result yet. Please check back after the result is published.</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="form-group">
              <label className="label" htmlFor="resultSession">
                Session
              </label>
              <select
                id="resultSession"
                value={session}
                onChange={(e) => handleSessionChange(e.target.value)}
                className="input"
                required
                disabled={!options}
              >
                {!options && <option value="">Loading sessions…</option>}
                {options && options.sessions.length === 0 && <option value="">No sessions yet</option>}
                {options?.sessions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="resultExam">
                Published exam
              </label>
              <select
                id="resultExam"
                value={examId}
                onChange={(e) => setExamId(e.target.value)}
                className="input"
                required
                disabled={examChoices.length === 0}
              >
                {examChoices.length === 0 ? (
                  <option value="">No published exam in this session</option>
                ) : (
                  examChoices.map((exam) => (
                    <option key={exam.id} value={exam.id}>
                      {exam.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="resultRoll">
                Class roll
              </label>
              <input
                id="resultRoll"
                type="text"
                inputMode="text"
                value={roll}
                onChange={(e) => setRoll(e.target.value)}
                placeholder="e.g. 1125"
                aria-describedby="resultRollHelp"
                className="input"
                autoComplete="off"
                required
              />
              <p id="resultRollHelp" className="mt-1 text-xs text-gray-400">
                Written as 1, 01 or 1/01/001 — all mean roll 1.
              </p>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="resultGroup">
                Group
              </label>
              <select
                id="resultGroup"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                className="input"
                required
              >
                <option value="">Select group</option>
                {GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50/70 p-4 flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="form-group flex-1">
              <label className="label" htmlFor="resultCaptcha">
                Human check — what is{' '}
                <span className="text-lg sm:text-xl font-bold text-gray-900 align-middle">
                  {captcha.a} + {captcha.b}
                </span>
                ?
              </label>
              <input
                id="resultCaptcha"
                type="text"
                inputMode="numeric"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type the answer"
                className="input max-w-[10rem]"
                autoComplete="off"
                required
              />
            </div>
            <button
              type="button"
              onClick={newCaptcha}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:border-green-300 hover:text-green-800 transition-colors"
            >
              <RefreshCw size={15} />
              New sum
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary btn-lg w-full mt-6">
            {loading ? (
              'Checking the result...'
            ) : (
              <>
                <Search size={18} />
                Show Result
              </>
            )}
          </button>
        </form>

        {result && (
          <div className="mt-8 space-y-6 hsc-result-results">
            {cards.length === 0 ? (
              <div className="card p-8 text-center">
                <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-4">
                  <CalendarDays size={26} className="text-amber-500" />
                </div>
                <h2 className="font-display text-lg font-bold text-gray-900 mb-2">No published result yet</h2>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  {result.data.exams.length === 0
                    ? `The college has not published an HSC result for session ${result.data.student.session || session} yet. `
                    : `No marks are published for this roll in session ${result.data.student.session || session}. `}
                  Please check the notice board, or ask the college office.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between no-print">
                  <p className="text-sm text-gray-500">
                    Showing {cards.length} published result{cards.length > 1 ? 's' : ''} for{' '}
                    <span className="font-semibold text-gray-800">
                      {result.data.student.full_name || `Roll ${result.data.student.class_roll}`}
                    </span>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-secondary justify-center"
                  >
                    <Printer size={16} />
                    Print / Save as PDF
                  </button>
                </div>
                <div className="hsc-print-area space-y-6">
                  {cards.map((card) => (
                    <MarksheetCard
                      key={card.exam.id}
                      exam={card.exam}
                      row={card.row}
                      publishedAt={card.publishedAt}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <p className="mt-8 text-xs text-gray-400 text-center leading-relaxed">
          Results are published by the college office. A subject with no pass marks configured is shown with its marks
          only. For corrections, contact the college office with your admit card.
        </p>
      </div>
    </div>
  );
}
