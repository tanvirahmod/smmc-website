import { useEffect, useMemo, useState } from 'react';
import {
  FileText, Download, MessageCircle, GraduationCap, PenSquare, RotateCcw,
  CheckCircle2, AlertCircle, UserRound, Users, CalendarDays, Hash, Building2, Mail, Globe,
  BadgeCheck, Languages, FileSignature,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { DEPARTMENTS } from '@/lib/departments';
import { useSEO } from '@/lib/useSEO';
import {
  COLLEGE_ADDRESS,
  COLLEGE_CODE,
  COLLEGE_EIIN,
  COLLEGE_EMAIL,
  COLLEGE_NAME,
  COLLEGE_PHONE,
  COLLEGE_WEBSITE,
  COLLEGE_WHATSAPP_DISPLAY,
  EMPTY_FIELDS,
  HSC_BOARDS,
  HSC_GROUPS,
  TESTIMONIAL_PROGRAMS,
  TESTIMONIAL_PURPOSES,
  buildTestimonialBody,
  downloadTestimonialPDF,
  isTestimonialReady,
  testimonialDepartmentLine,
  testimonialDetailRows,
  testimonialHighlights,
  testimonialWhatsAppLink,
  type TestimonialData,
  type TestimonialFields,
  type TestimonialProgram,
  type TestimonialStatus,
} from '@/lib/testimonial';
import { shareTestimonialPDF } from '@/lib/testimonialShare';
import { CREST_JPEG_DATA_URL } from '@/lib/crest';

const PROGRAM_HINT: Record<TestimonialProgram, string> = {
  Honours: 'Four-year Honours degree under the National University, Bangladesh.',
  'Degree (Pass)': 'Three-year Degree (Pass) programme under the National University, Bangladesh.',
  HSC: 'Higher Secondary Certificate under the Board of Intermediate and Secondary Education, Sylhet.',
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default function Testimonial() {
  const [program, setProgram] = useState<TestimonialProgram>('Honours');
  // A testimonial is issued to students who have completed the programme.
  const status: TestimonialStatus = 'completed';
  const [purpose, setPurpose] = useState(TESTIMONIAL_PURPOSES[0]);
  const [fields, setFields] = useState<TestimonialFields>(() => ({
    ...EMPTY_FIELDS,
    // The college office fills the serial; the year prefix is ready for them.
    refNo: `SMMC/${new Date().getFullYear()}/`,
  }));
  const [body, setBody] = useState('');
  const [bodyEdited, setBodyEdited] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useSEO({
    title: 'Student Testimonial',
    description:
      'Create your student testimonial online — preview it, download the PDF, or send the details to the college office on WhatsApp.',
    path: '/testimonial',
  });

  const departmentOptions = useMemo(() => {
    if (program === 'HSC') return HSC_GROUPS;
    const group = program === 'Honours' ? 'Honours' : 'Degree (Pass)';
    return Object.values(DEPARTMENTS)
      .filter((d) => d.group === group)
      .map((d) => d.title);
  }, [program]);

  const generatedBody = useMemo(
    () => buildTestimonialBody(program, status, fields, purpose),
    [program, fields, purpose, status]
  );

  // The wording follows the form until the student edits it by hand.
  useEffect(() => {
    if (!bodyEdited) setBody(generatedBody);
  }, [generatedBody, bodyEdited]);

  const data: TestimonialData = { program, status, purpose, fields, body };
  const ready = isTestimonialReady(data);
  const rows = testimonialDetailRows(data);
  const departmentLine = testimonialDepartmentLine(program, fields.department);
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const highlights = testimonialHighlights(data);
  const highlightPattern = highlights.length
    ? new RegExp(`(${highlights.map(escapeRegExp).join('|')})`, 'g')
    : null;

  /** Bolds roll/registration/session/year inside whatever wording is shown. */
  const renderBody = (text: string) => {
    if (!highlightPattern) return text;
    return text.split(highlightPattern).map((part, i) =>
      highlights.includes(part) ? (
        <strong key={i} className="font-semibold text-gray-900 whitespace-nowrap">{part}</strong>
      ) : (
        part
      )
    );
  };

  const setField = (key: keyof TestimonialFields, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const changeProgram = (next: TestimonialProgram) => {
    setProgram(next);
    // The department/board lists differ per programme, so clear the old choice.
    setFields((prev) => ({ ...prev, department: '', board: '' }));
  };

  const missing: string[] = [];
  if (!fields.name.trim()) missing.push('name');
  if (!fields.roll.trim()) missing.push('roll number');
  if (!fields.session.trim()) missing.push('session');
  if (!fields.department.trim()) missing.push(program === 'HSC' ? 'group' : 'department');
  if (!fields.passingYear.trim()) missing.push('passing year');

  /**
   * Sends the certificate itself: the PDF is uploaded for a one-time link, which
   * is appended to the WhatsApp message. The chat tab is opened while the click
   * is still a user gesture, then pointed at the filled-in chat once the upload
   * finishes — a window opened after an await would be blocked as a popup.
   */
  const handleWhatsApp = async () => {
    if (!ready || sending) return;
    setError('');
    setSending(true);
    const tab = window.open('', '_blank');
    let link = testimonialWhatsAppLink(data);
    try {
      const share = await shareTestimonialPDF(data);
      link = testimonialWhatsAppLink(data, share.url);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'The certificate link could not be created.';
      setError(`${reason} Sending your details without the PDF link this time.`);
    } finally {
      setSending(false);
    }
    if (tab) tab.location.href = link;
    else window.location.href = link;
  };

  const handleDownload = async () => {
    setError('');
    setDownloading(true);
    try {
      await downloadTestimonialPDF(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <PageHeader
        badge="Student Services"
        badgeIcon={<FileText size={16} />}
        title="Student Testimonial"
        subtitle="Build your testimonial, check the preview, then download it or send it to the college office on WhatsApp."
        meta={
          <>
            <span className="flex items-center gap-1">
              <GraduationCap size={16} /> EIIN No: {COLLEGE_EIIN}
            </span>
            <span className="flex items-center gap-1">
              <FileText size={16} /> College Code: {COLLEGE_CODE}
            </span>
            <span className="flex items-center gap-1">
              <MessageCircle size={16} /> {COLLEGE_PHONE}
            </span>
            <span className="flex items-center gap-1">
              <Mail size={16} /> {COLLEGE_EMAIL}
            </span>
            <span className="flex items-center gap-1">
              <Globe size={16} /> {COLLEGE_WEBSITE}
            </span>
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12 -mt-6 relative z-10">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] gap-6 lg:gap-8 items-start">
          {/* Builder */}
          <form className="card p-6 md:p-8" onSubmit={(e) => e.preventDefault()}>
            <h2 className="font-display text-xl md:text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
              <PenSquare size={20} className="text-green-700" />
              Your details
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Fill in what you know — everything can be changed before you download.
            </p>

            {/* Programme */}
            <div className="form-group">
              <span className="label">Programme</span>
              <div className="grid grid-cols-3 gap-2">
                {TESTIMONIAL_PROGRAMS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => changeProgram(option)}
                    aria-pressed={program === option}
                    className={`px-2 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                      program === option
                        ? 'bg-green-700 text-white border-green-700 shadow-soft'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-green-300 hover:text-green-800'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">{PROGRAM_HINT[program]}</p>
            </div>

            <p className="text-xs text-gray-500 mt-2 mb-4">
              Testimonials are issued to students who have completed the programme.
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="form-group sm:col-span-2">
                <label className="label" htmlFor="t-ref">Reference number</label>
                <input
                  id="t-ref"
                  className="input"
                  value={fields.refNo}
                  onChange={(e) => setField('refNo', e.target.value)}
                  placeholder="SMMC/2026/012"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Printed at the top of the testimonial. The serial number is assigned by the college office.
                </p>
              </div>
              <div className="form-group sm:col-span-2">
                <label className="label" htmlFor="t-name">Full name</label>
                <input
                  id="t-name"
                  className="input"
                  value={fields.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="e.g. Ayesha Siddika"
                  autoComplete="name"
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-father">Father's name</label>
                <input
                  id="t-father"
                  className="input"
                  value={fields.fatherName}
                  onChange={(e) => setField('fatherName', e.target.value)}
                  placeholder="e.g. Md. Abdul Karim"
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-mother">Mother's name</label>
                <input
                  id="t-mother"
                  className="input"
                  value={fields.motherName}
                  onChange={(e) => setField('motherName', e.target.value)}
                  placeholder="e.g. Mst. Rahima Begum"
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-session">Session</label>
                <input
                  id="t-session"
                  className="input"
                  value={fields.session}
                  onChange={(e) => setField('session', e.target.value)}
                  placeholder="e.g. 2021-2022"
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-year">Passing year</label>
                <input
                  id="t-year"
                  className="input"
                  value={fields.passingYear}
                  onChange={(e) => setField('passingYear', e.target.value)}
                  placeholder="e.g. 2025"
                  inputMode="numeric"
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-cgpa">
                  {program === 'HSC' ? 'GPA (optional)' : 'CGPA (optional)'}
                </label>
                <input
                  id="t-cgpa"
                  className="input"
                  value={fields.cgpa}
                  onChange={(e) => setField('cgpa', e.target.value)}
                  placeholder={program === 'HSC' ? 'e.g. 4.58' : 'e.g. 3.45'}
                  inputMode="decimal"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {program === 'HSC' ? 'Out of 5.00' : 'Out of 4.00'} — leave blank if not known yet.
                </p>
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-roll">Roll number</label>
                <input
                  id="t-roll"
                  className="input"
                  value={fields.roll}
                  onChange={(e) => setField('roll', e.target.value)}
                  placeholder="e.g. 123456"
                  inputMode="numeric"
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-reg">Registration number</label>
                <input
                  id="t-reg"
                  className="input"
                  value={fields.registration}
                  onChange={(e) => setField('registration', e.target.value)}
                  placeholder="e.g. 1502113405"
                  inputMode="numeric"
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="t-dept">
                  {program === 'HSC' ? 'Group / Department' : 'Department'}
                </label>
                <select
                  id="t-dept"
                  className="input"
                  value={fields.department}
                  onChange={(e) => setField('department', e.target.value)}
                >
                  <option value="">Select {program === 'HSC' ? 'a group' : 'a department'}</option>
                  {departmentOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              {program === 'HSC' ? (
                <div className="form-group">
                  <label className="label" htmlFor="t-board">Board</label>
                  <select
                    id="t-board"
                    className="input"
                    value={fields.board}
                    onChange={(e) => setField('board', e.target.value)}
                  >
                    <option value="">Select a board</option>
                    {HSC_BOARDS.map((board) => (
                      <option key={board} value={board}>{board}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="form-group">
                  <label className="label" htmlFor="t-purpose">Purpose</label>
                  <select
                    id="t-purpose"
                    className="input"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                  >
                    {TESTIMONIAL_PURPOSES.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="label" htmlFor="t-medium">Medium of instruction</label>
                <select
                  id="t-medium"
                  className="input"
                  value={fields.medium}
                  onChange={(e) => setField('medium', e.target.value)}
                >
                  <option value="">Not stated</option>
                  <option value="Bengali">Bengali</option>
                  <option value="English">English</option>
                </select>
              </div>
              {program === 'HSC' && (
                <div className="form-group sm:col-span-2">
                  <label className="label" htmlFor="t-purpose-hsc">Purpose</label>
                  <select
                    id="t-purpose-hsc"
                    className="input"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                  >
                    {TESTIMONIAL_PURPOSES.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Wording */}
            <div className="form-group mt-2">
              <div className="flex items-end justify-between gap-3 mb-1">
                <label className="label mb-0" htmlFor="t-body">Certificate wording</label>
                {bodyEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setBodyEdited(false);
                      setBody(generatedBody);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-700 hover:text-green-800"
                  >
                    <RotateCcw size={13} /> Use generated wording
                  </button>
                )}
              </div>
              <textarea
                id="t-body"
                className="input resize-y"
                rows={7}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setBodyEdited(true);
                }}
              />
              <p className="text-xs text-gray-500 mt-1.5">
                This text appears exactly as written on the certificate — edit it freely.
              </p>
            </div>
          </form>

          {/* Preview + actions */}
          <div className="lg:sticky lg:top-28 space-y-4">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gray-50 border-b border-gray-100">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Live preview</p>
                <span className="badge badge-primary">Draft</span>
              </div>

              <div className="p-4 sm:p-6 bg-gray-100">
                <article className="bg-white rounded-lg shadow-soft border border-gray-200 px-4 sm:px-6 py-5 text-gray-800">
                  <header className="text-center">
                    <img
                      src={CREST_JPEG_DATA_URL}
                      alt=""
                      className="w-12 h-12 mx-auto mb-1.5 object-contain"
                    />
                    {departmentLine && (
                      <p className="text-[11px] font-semibold text-green-800 leading-tight">{departmentLine}</p>
                    )}
                    <h3 className="font-display text-[15px] font-bold text-green-950 leading-tight">{COLLEGE_NAME}</h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">{COLLEGE_ADDRESS}</p>
                    <p className="text-[8px] text-gray-500 mt-0.5">
                      Affiliated with the National University, Bangladesh &amp; BISE, Sylhet
                    </p>
                    <div className="mt-1.5 space-y-0.5 text-[8.5px] leading-snug text-gray-600">
                      <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
                        <span><span className="text-gray-400">EIIN:</span> {COLLEGE_EIIN}</span>
                        <span className="text-gray-300" aria-hidden="true">•</span>
                        <span><span className="text-gray-400">College Code:</span> {COLLEGE_CODE}</span>
                        <span className="text-gray-300" aria-hidden="true">•</span>
                        <span><span className="text-gray-400">Phone:</span> {COLLEGE_PHONE}</span>
                      </p>
                      <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
                        <span className="break-all">{COLLEGE_EMAIL}</span>
                        <span className="text-gray-300" aria-hidden="true">•</span>
                        <span className="break-all">{COLLEGE_WEBSITE}</span>
                      </p>
                    </div>
                    <div className="h-px bg-green-800/70 my-2" />
                    <p className="font-display text-sm font-bold tracking-wide text-green-900 uppercase">
                      TESTIMONIAL
                    </p>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-gray-400 mt-0.5">
                      To whom it may concern
                    </p>
                  </header>

                  <div className="mt-2 flex items-start justify-between gap-3 text-[10px] text-gray-500">
                    <p className="min-w-0 break-all">
                      Ref. No.: {fields.refNo.trim() || 'SMMC/……/………'}
                    </p>
                    <p className="flex-shrink-0">Date: {today}</p>
                  </div>

                  <div className="mt-2 space-y-2 text-[12px] leading-relaxed text-gray-700 whitespace-pre-wrap">
                    {body ? renderBody(body) : 'Your certificate text will appear here.'}
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-gray-200 pt-2.5">
                    {rows.map((row) => (
                      <div key={row.label} className="min-w-0">
                        <dt className="text-[9px] font-semibold uppercase tracking-wide text-gray-400">{row.label}</dt>
                        <dd className="text-[12px] font-semibold text-gray-900 break-words">{row.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-5 flex items-end justify-between gap-4">
                    <div className="text-center">
                      <div className="w-14 h-14 rounded-full border border-dashed border-gray-300 flex items-center justify-center">
                        <span className="text-[8px] uppercase tracking-wide text-gray-400">College seal</span>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="w-28">
                        <p className="text-[11px] font-semibold text-gray-800">Principal</p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-[8.5px] leading-snug text-gray-400">
                    Preview only. The signed and sealed copy is issued by the college office.
                  </p>
                </article>
              </div>
            </div>

            <div className="card p-4 sm:p-5">
              {error && (
                <div className="mb-3 bg-red-50 border border-red-100 text-red-600 text-sm p-3 rounded-xl flex items-center gap-2" role="alert">
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              {ready ? (
                <p className="mb-3 text-sm text-green-700 flex items-center gap-2">
                  <CheckCircle2 size={16} /> Ready to download or send.
                </p>
              ) : (
                <p className="mb-3 text-sm text-gray-500 flex items-start gap-2">
                  <AlertCircle size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
                  <span>Add your {missing.join(', ')} to finish the certificate.</span>
                </p>
              )}

              <div className="grid sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!ready || downloading}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download size={18} />
                  {downloading ? 'Creating PDF…' : 'Download PDF'}
                </button>
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  disabled={!ready || sending}
                  className="btn-outline w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MessageCircle size={18} />
                  {sending ? 'Preparing the link…' : 'Send on WhatsApp'}
                </button>
              </div>
              <p className="mt-3 text-xs text-gray-500 leading-relaxed">
                WhatsApp opens a chat with <span className="font-semibold text-gray-700">{COLLEGE_WHATSAPP_DISPLAY}</span> with your details and a
                one-time link to the certificate. The college can open the PDF from that link; it is deleted once downloaded
                and expires after 48 hours if it is never opened.
              </p>
            </div>

            <div className="card p-4 sm:p-5">
              <h3 className="font-semibold text-gray-800 text-sm mb-3 flex items-center gap-2">
                <UserRound size={16} className="text-green-700" />
                Checklist
              </h3>
              <ul className="space-y-2 text-xs text-gray-600">
                <li className="flex items-start gap-2"><Users size={13} className="text-gray-400 mt-0.5" /> Name spelled exactly as on your registration card.</li>
                <li className="flex items-start gap-2"><Hash size={13} className="text-gray-400 mt-0.5" /> Roll and registration numbers from your admit/registration card.</li>
                <li className="flex items-start gap-2"><CalendarDays size={13} className="text-gray-400 mt-0.5" /> Session and passing year as printed on your marksheet.</li>
                <li className="flex items-start gap-2"><BadgeCheck size={13} className="text-gray-400 mt-0.5" /> CGPA/GPA, if you want your result on the testimonial.</li>
                <li className="flex items-start gap-2"><Languages size={13} className="text-gray-400 mt-0.5" /> Medium of instruction for applications abroad.</li>
                <li className="flex items-start gap-2"><FileSignature size={13} className="text-gray-400 mt-0.5" /> The reference number is filled in by the college office.</li>
                <li className="flex items-start gap-2"><Building2 size={13} className="text-gray-400 mt-0.5" /> Department, and board if you are an HSC student.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
