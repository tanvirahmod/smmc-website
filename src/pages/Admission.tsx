import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  GraduationCap,
  Info,
  Mail,
  Phone,
  Wallet,
  XCircle,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { useSEO } from '@/lib/useSEO';

type Program = 'hsc' | 'degree' | 'honours';

const PROGRAMS: { id: Program; label: string; short: string }[] = [
  { id: 'hsc', label: 'HSC (XI Class)', short: 'Sylhet Board' },
  { id: 'degree', label: 'Degree (Pass)', short: 'National University' },
  { id: 'honours', label: 'Honours', short: 'National University' },
];

function SectionCard({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="card p-6 md:p-8">
      <h2 className="flex items-center gap-3 font-display text-xl font-bold text-gray-900 mb-5">
        <span className="inline-flex p-2.5 rounded-xl bg-green-50 text-green-700 flex-shrink-0">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function StepList({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="space-y-5">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-4">
          <span className="flex-shrink-0 w-8 h-8 rounded-full bg-green-700 text-white text-sm font-bold flex items-center justify-center mt-0.5">
            {index + 1}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 mb-1">{step.title}</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">{label}</dt>
      <dd className="text-sm text-gray-800 leading-relaxed">{value}</dd>
    </div>
  );
}

function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warn' | 'success';
  children: ReactNode;
}) {
  const styles = {
    info: 'bg-blue-50 border-blue-200 text-blue-900',
    warn: 'bg-amber-50 border-amber-200 text-amber-900',
    success: 'bg-green-50 border-green-200 text-green-900',
  }[tone];
  const Icon = tone === 'warn' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div className={`flex gap-3 rounded-xl border p-4 text-sm leading-relaxed ${styles}`}>
      <Icon size={18} className="flex-shrink-0 mt-0.5" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function PortalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 font-semibold text-green-700 hover:text-green-900 underline decoration-green-300 underline-offset-4 break-all"
    >
      {children}
      <ExternalLink size={14} className="flex-shrink-0" />
    </a>
  );
}

function HscInstructions() {
  return (
    <div className="space-y-6">
      <Notice tone="warn">
        <strong>You apply yourself.</strong> XI class admission is completely online and centralised through the
        Sylhet Board / inter-board portal. No teacher or college office can submit the application for you, and no
        paper application is accepted — you must apply, submit your college preference and confirm your own seat.
      </Notice>

      <SectionCard icon={<ClipboardList size={20} />} title="At a glance">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Fact label="Eligibility" value="Passed SSC (or equivalent) in the current year, from Sylhet Board or any other board." />
          <Fact label="Portal" value={<PortalLink href="https://xiclassadmission.gov.bd/">xiclassadmission.gov.bd</PortalLink>} />
          <Fact label="Who applies" value="The student, from any phone or computer, using her own SSC roll and registration number." />
          <Fact label="College preference" value="Minimum 5 and maximum 10 colleges, in your own order of choice." />
          <Fact label="Application fee" value="Paid in advance through bKash / Nagad / Rocket / Sonali Seba (≈ Tk 220, as fixed by the board)." />
          <Fact label="Confirmation fee" value="Paid only after you are selected (≈ Tk 335). Selection is cancelled if you miss the deadline." />
        </dl>
      </SectionCard>

      <SectionCard icon={<FileText size={20} />} title="Step-by-step: applying for XI class">
        <StepList
          steps={[
            {
              title: 'Pay the application fee first',
              body:
                'Open bKash, Nagad, Rocket or Sonali Seba → Education Fee / Bill Pay → select “XI Class Admission”. Enter the board (Sylhet), pass year, SSC roll number and an active mobile number. Confirm with your PIN and save the Transaction ID — you cannot apply without it.',
            },
            {
              title: 'Open the official portal and sign up',
              body:
                'Go to xiclassadmission.gov.bd and choose Apply Online / Sign Up. Enter your SSC roll number, registration number, board and pass year exactly as printed on your registration card, then type the captcha.',
            },
            {
              title: 'Check the information shown',
              body:
                'Your name, father’s name and GPA appear automatically from the board database. If anything is wrong, stop and contact the college office or the board helpline before continuing — a wrong entry cannot be corrected later by the college.',
            },
            {
              title: 'Log in with the SMS user ID and password',
              body:
                'The portal sends a user ID and password to the mobile number you registered. Use them to open your dashboard, and change the password to something you will remember. Never share the password or OTP with anyone.',
            },
            {
              title: 'Build your college preference list',
              body: `Choose minimum 5 and maximum 10 colleges in the exact order you want them. Search for “Sufia Motin Mohila College” and put it first if it is your first choice. The list is considered in order — you will be placed in the highest-preference college where your merit qualifies.`,
            },
            {
              title: 'Select group and submit',
              body:
                'Select the group you want (Science, Business Studies or Humanities), with the subject combination allowed for that group, and submit the final application. Download or print the submitted form and keep the Transaction ID with it.',
            },
            {
              title: 'Check the merit result',
              body:
                'Results are published on the portal and sent by SMS. Log in and open your result — it shows the college and group you have been allotted. If you are not selected in the first list, wait for the next list or release slip announced on the portal.',
            },
            {
              title: 'Confirm your seat within the deadline',
              body:
                'If you are selected, pay the confirmation fee through bKash / Nagad / Rocket before the last date and time. This step is compulsory: without confirmation your selection is cancelled and your seat goes to the next candidate.',
            },
            {
              title: 'Wait for the migration result',
              body:
                'After confirmation, auto-migration stays active. If a seat opens in a college above your allotted one in your own preference list, you are moved up automatically. The portal shows your final college and group — that is the college you report to.',
            },
            {
              title: 'Report to the college for registration',
              body:
                'Bring your documents to the college office within the announced dates. The college then completes your XI class registration with the Sylhet Board online — you cannot register yourself, so do not miss this step.',
            },
          ]}
        />
      </SectionCard>

      <SectionCard icon={<CalendarDays size={20} />} title="Dates for the 2026–27 session">
        <ul className="space-y-2 text-sm text-gray-700">
          <li className="flex flex-wrap gap-x-2">
            <span className="font-semibold w-44">Online application</span>
            <span>2 – 10 September 2026 (single window, no separate second phase)</span>
          </li>
          <li className="flex flex-wrap gap-x-2">
            <span className="font-semibold w-44">Merit result</span>
            <span>30 October 2026</span>
          </li>
          <li className="flex flex-wrap gap-x-2">
            <span className="font-semibold w-44">Migration result</span>
            <span>1 November 2026</span>
          </li>
          <li className="flex flex-wrap gap-x-2">
            <span className="font-semibold w-44">XI class registration</span>
            <span>12 – 26 November 2026</span>
          </li>
        </ul>
        <p className="text-sm text-gray-500 mt-4">
          Dates and fees are fixed by the board every year. For the current circular and any extension, always use the
          board portal and the college notice board — old Facebook posts and YouTube videos are frequently wrong.
        </p>
      </SectionCard>

      <Notice tone="info">
        Minimum GPA, subject-wise requirements and the seat count of each group are set in the board circular for the
        year. Call the college office before you finalise your preference list if you are unsure whether your GPA
        qualifies for Science, Business Studies or Humanities.
      </Notice>
    </div>
  );
}

function DegreeInstructions() {
  return (
    <div className="space-y-6">
      <Notice tone="warn">
        <strong>Two steps, both compulsory.</strong> You fill the online form yourself, then print it and submit it to
        the college with the fee. The college verifies your information and confirms the application online. Without
        the college’s confirmation you will not be placed in any merit list.
      </Notice>

      <SectionCard icon={<ClipboardList size={20} />} title="At a glance">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Fact label="Eligibility" value="Passed HSC (or equivalent) from any board; subject eligibility as per the National University circular." />
          <Fact label="Portal" value={<PortalLink href="https://nu.ac.bd/admissions">nu.ac.bd/admissions → Degree Pass</PortalLink>} />
          <Fact label="Who applies" value="The student fills the online form; the college office confirms it after receiving the printed form and fee." />
          <Fact label="Application fee" value="Tk 1,000 preliminary application fee, paid to the college (mobile banking as the college instructs, or in person)." />
          <Fact label="College & subject choice" value="Up to five colleges, with subject preferences for each — pick Sufia Motin Mohila College and the subjects you want." />
          <Fact label="Merit list" value="Prepared by the National University from confirmed applications only." />
        </dl>
      </SectionCard>

      <SectionCard icon={<FileText size={20} />} title="Step-by-step: Degree (Pass) admission">
        <StepList
          steps={[
            {
              title: 'Open the National University admission website',
              body:
                'Go to nu.ac.bd/admissions and choose the Degree Pass tab, then Applicant Login → Apply Now. Do not use any third-party link sent on social media.',
            },
            {
              title: 'Enter your SSC and HSC details',
              body:
                'Type your SSC and HSC roll numbers, registration numbers, board, pass year and an active mobile number (yours or your guardian’s). Your name and results are then loaded from the board database — check every line.',
            },
            {
              title: 'Choose the college and subjects',
              body:
                'Select division (Sylhet) and district (Habiganj), then search for “Sufia Motin Mohila College”. The portal shows the subjects with vacant seats at the college; set your subject preferences and add up to five colleges in order of preference.',
            },
            {
              title: 'Download and print the form',
              body:
                'After submitting, download the application form and print it on white offset paper (or keep a clear PDF copy). Do not edit the printed form by hand.',
            },
            {
              title: 'Submit the form and fee to the college',
              body:
                'Bring the printed form to the college office with the Tk 1,000 application fee, paid by the mobile banking method the college specifies or in cash at the office. Collect a receipt.',
            },
            {
              title: 'Wait for the college to confirm online',
              body:
                'The college checks your documents and confirms the application on the National University portal. Confirm the status yourself by logging in again — an unconfirmed application never appears in the merit list.',
            },
            {
              title: 'Check the merit list and complete admission',
              body:
                'When the merit list is published, check your name and subject on the portal. If selected, complete the final admission form and pay the admission and registration fees within the announced deadline, otherwise the seat is forfeited.',
            },
            {
              title: 'Download your registration card',
              body:
                'After admission, the college receives your registration number and registration card from the National University. Keep the printed card safe — it is required in every examination.',
            },
          ]}
        />
      </SectionCard>

      <Notice tone="info">
        A student who was admitted to any programme in the previous academic year must cancel that admission before
        taking a new one. Dual admission is detected by the National University and cancels both registrations.
      </Notice>
    </div>
  );
}

function HonoursInstructions() {
  return (
    <div className="space-y-6">
      <Notice tone="warn">
        <strong>You apply and you confirm — the college only verifies.</strong> The online application is filled by the
        student, the printed form and preliminary fee are submitted to the college, the college confirms it on the
        National University portal, and the student then completes the final admission form and payment herself.
      </Notice>

      <SectionCard icon={<ClipboardList size={20} />} title="At a glance">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Fact label="Eligibility" value="HSC (or equivalent) passed with the GPA and subject requirements of the year’s Honours circular." />
          <Fact label="Portal" value={<PortalLink href="https://nu.ac.bd/admissions">nu.ac.bd/admissions → Honours</PortalLink>} />
          <Fact label="Preliminary application fee" value="Tk 1,000, paid to the college after printing the online form." />
          <Fact label="Merit list" value="Based on HSC results and, when announced, the National University admission test." />
          <Fact label="Subject change" value="Possible only through the “subject change: Yes” option in the final admission form, subject to vacant seats and merit." />
          <Fact label="Total admission cost (2025–26)" value="About Tk 15,145 — admission Tk 2,000, registration Tk 2,000, six months’ tuition Tk 6,000, session Tk 2,000, refundable library caution Tk 3,000 and small sports/BNCC/Rover fees." />
        </dl>
      </SectionCard>

      <SectionCard icon={<FileText size={20} />} title="Step-by-step: Honours admission">
        <StepList
          steps={[
            {
              title: 'Fill the online application yourself',
              body:
                'Go to nu.ac.bd/admissions → Honours → Apply Now. Enter SSC and HSC roll numbers, registration numbers, board, pass year and a mobile number that will stay active for the whole admission season.',
            },
            {
              title: 'Choose college and subject',
              body:
                'Select Sylhet division and Habiganj district, find “Sufia Motin Mohila College”, and arrange your subject preferences from the subjects with vacant seats. You may list more than one college, in order of preference.',
            },
            {
              title: 'Print the form and pay the preliminary fee',
              body:
                'Download the application form and submit the printed copy with the Tk 1,000 preliminary fee at the college office within the deadline announced by the National University. Keep the receipt and the form’s PDF.',
            },
            {
              title: 'Get the application confirmed by the college',
              body:
                'The college verifies your certificates and confirms the application online. Log in to the portal afterwards and make sure the status shows confirmed — unconfirmed applicants are excluded from the merit list.',
            },
            {
              title: 'Download the admit card if a test is held',
              body:
                'When the National University announces an admission test, download the admit card from the portal before the deadline and carry it with your SSC/HSC registration cards to the test centre.',
            },
            {
              title: 'Check the merit list',
              body:
                'Results, second lists and release slips are published on the portal. If your name appears, note the allotted college and subject; if it does not, wait for the release slip notice and apply within its dates.',
            },
            {
              title: 'Complete the final admission online',
              body:
                'Fill the final admission form on the portal and pay the admission, registration and tuition fees within the deadline. This is where you mark “subject change: Yes” if you want to be considered for another subject.',
            },
            {
              title: 'Bring the paid form to the college',
              body:
                'Submit the printed final admission form and payment slip at the college office, and collect your receipt. The college then forwards everything to the National University for registration.',
            },
            {
              title: 'Download the registration card',
              body:
                'Your registration card is issued by the National University and printed through the college. Collect it, check your name, subject and session, and keep it for all examinations.',
            },
          ]}
        />
      </SectionCard>

      <Notice tone="info">
        If you were admitted to any programme in the previous academic year, cancel that admission before filling the
        final form. Otherwise the National University cancels your new Honours admission and registration for dual
        admission.
      </Notice>
    </div>
  );
}

export default function Admission() {
  const [program, setProgram] = useState<Program>('hsc');

  useSEO({
    title: 'Admission Instructions',
    description:
      'Step-by-step admission instructions for Sufia Motin Mohila College: HSC (XI class) through the Sylhet Board online system, and Degree (Pass) and Honours through the National University admission portal.',
    path: '/admission',
  });

  return (
    <div className="min-h-screen">
      <PageHeader
        badge="Admission 2026"
        badgeIcon={<GraduationCap size={16} />}
        title="How to Apply for Admission"
        subtitle="HSC, Degree (Pass) and Honours admissions are made online by the student. These are the exact steps, fees and deadlines you need to follow."
        meta={
          <>
            <span className="flex items-center gap-1.5">
              <BadgeCheck size={16} /> Online application only
            </span>
            <span className="flex items-center gap-1.5">
              <Wallet size={16} /> Fees paid by bKash / Nagad / Rocket
            </span>
            <span className="flex items-center gap-1.5">
              <Phone size={16} /> Help: 01716-584863
            </span>
          </>
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12 -mt-6 relative z-10">
        <Notice tone="success">
          <strong>Read this first:</strong> the college cannot apply on your behalf. Every applicant must create the
          application herself on the official government or National University portal, submit it, and confirm her own
          seat by paying the fee within the deadline. Our office helps with guidance and document verification only.
        </Notice>

        {/* Program selector */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3" role="tablist" aria-label="Choose a programme">
          {PROGRAMS.map((item) => {
            const active = program === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                onClick={() => setProgram(item.id)}
                className={`flex-1 text-left px-5 py-4 rounded-2xl border transition-all duration-200 ${
                  active
                    ? 'bg-green-700 border-green-700 text-white shadow-lift'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-green-300 hover:bg-green-50/50'
                }`}
              >
                <span className="block font-display font-bold text-base">{item.label}</span>
                <span className={`block text-xs mt-0.5 ${active ? 'text-green-100' : 'text-gray-500'}`}>
                  {item.short}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 animate-fade-in" role="tabpanel">
          {program === 'hsc' && <HscInstructions />}
          {program === 'degree' && <DegreeInstructions />}
          {program === 'honours' && <HonoursInstructions />}
        </div>

        {/* Documents */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <SectionCard icon={<FileText size={20} />} title="Documents to bring to the college">
            <ul className="space-y-2.5 text-sm text-gray-700">
              {[
                'SSC marksheet and certificate (original, for verification)',
                'SSC registration card and admit card',
                'HSC marksheet, certificate and registration card (Degree and Honours applicants)',
                'Printed application form with the Transaction ID or payment receipt',
                'Three passport-size photographs',
                'Guardian’s National ID photocopy',
                'Quota certificate, if you are applying against a quota seat',
              ].map((doc) => (
                <li key={doc} className="flex gap-2.5">
                  <CheckCircle2 size={16} className="text-green-600 flex-shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-gray-500 mt-4">
              Keep the originals with you — the office returns them after verification. Ask the office for the exact
              checklist of your programme before you travel.
            </p>
          </SectionCard>

          <SectionCard icon={<XCircle size={20} />} title="Mistakes that cost students a seat">
            <ul className="space-y-2.5 text-sm text-gray-700">
              {[
                'Waiting for the college to fill the form — no one can apply for you.',
                'Paying the fee but not saving the Transaction ID.',
                'Missing the confirmation deadline after selection; the seat is cancelled the same day.',
                'Submitting the preference list without our college, or placing it lower than intended.',
                'Giving a mobile number that is switched off during the admission season.',
                'Filling in the board or pass year wrongly, so the result does not load.',
                'Taking a new admission without cancelling last year’s — dual admission cancels both.',
              ].map((mistake) => (
                <li key={mistake} className="flex gap-2.5">
                  <XCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>

        {/* Help */}
        <div className="mt-8 card overflow-hidden">
          <div className="bg-green-950 px-6 py-5">
            <h2 className="font-display text-xl font-bold text-white">Need help with your application?</h2>
            <p className="text-sm text-green-200 mt-1">
              The college office assists with guidance, document checks and confirmation — not with submitting the form
              for you.
            </p>
          </div>
          <div className="p-6 grid gap-4 sm:grid-cols-2">
            <a
              href="tel:01716584863"
              className="flex items-center gap-3 rounded-xl border border-gray-200 p-4 hover:border-green-300 hover:bg-green-50/50 transition-colors"
            >
              <span className="inline-flex p-2.5 rounded-xl bg-green-50 text-green-700 flex-shrink-0">
                <Phone size={18} />
              </span>
              <span>
                <span className="block text-xs uppercase tracking-wide text-gray-500">College office</span>
                <span className="block font-semibold text-gray-900">01716-584863</span>
              </span>
            </a>
            <a
              href="mailto:sufiamotinmohilacollege@gmail.com"
              className="flex items-center gap-3 rounded-xl border border-gray-200 p-4 hover:border-green-300 hover:bg-green-50/50 transition-colors"
            >
              <span className="inline-flex p-2.5 rounded-xl bg-green-50 text-green-700 flex-shrink-0">
                <Mail size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-xs uppercase tracking-wide text-gray-500">Email</span>
                <span className="block font-semibold text-gray-900 break-all">
                  sufiamotinmohilacollege@gmail.com
                </span>
              </span>
            </a>
            <div className="sm:col-span-2 flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href="https://xiclassadmission.gov.bd/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary justify-center"
              >
                XI Class Admission Portal
                <ExternalLink size={16} />
              </a>
              <a
                href="https://nu.ac.bd/admissions"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline justify-center"
              >
                National University Admission
                <ExternalLink size={16} />
              </a>
            </div>
            <Link
              to="/notices"
              className="sm:col-span-2 inline-flex items-center justify-center gap-2 text-sm font-semibold text-green-700 hover:text-green-900"
            >
              Check the notice board for this year’s circular and dates
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
