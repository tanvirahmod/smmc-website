/*
# College Website Schema - Combined Migration for Neon
# Run this on Neon database to create all tables and data
*/

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

/*
# 1. Create teachers table
*/
CREATE TABLE IF NOT EXISTS teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id text UNIQUE NOT NULL,
  password text,
  full_name text,
  fathers_name text,
  mothers_name text,
  dob date,
  mobile_number text,
  email text,
  current_address text,
  permanent_address text,
  nid_number text,
  joining_date date,
  appointment_date date,
  designation text,
  subject text,
  mpo_date date,
  index_number text,
  salary_grade text,
  training_names text,
  education_ssc text,
  education_hsc text,
  education_honours text,
  education_masters text,
  edu_ssc_year text,
  edu_ssc_board text,
  edu_ssc_result text,
  edu_hsc_year text,
  edu_hsc_board text,
  edu_hsc_result text,
  edu_honours_year text,
  edu_honours_board text,
  edu_honours_result text,
  edu_masters_year text,
  edu_masters_board text,
  edu_masters_result text,
  tmis_no text,
  ttis_no text,
  profile_pic_url text,
  is_principal boolean NOT NULL DEFAULT false,
  can_write_notice boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_teacher_info" ON teachers;
CREATE POLICY "public_read_teacher_info" ON teachers FOR SELECT
  TO anon, authenticated USING (true);

/*
# 2. Create notices table
*/
CREATE TABLE IF NOT EXISTS notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  class text,
  author text,
  department text,
  published_date date DEFAULT current_date,
  created_at timestamptz DEFAULT now()
);

-- Older databases created the notices table without these columns.
ALTER TABLE notices ADD COLUMN IF NOT EXISTS department text;

-- Optional notice attachment (one image or PDF, stored as a data URL).
ALTER TABLE notices ADD COLUMN IF NOT EXISTS attachment_url text;
ALTER TABLE notices ADD COLUMN IF NOT EXISTS attachment_name text;
ALTER TABLE notices ADD COLUMN IF NOT EXISTS attachment_type text;

ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_notices" ON notices;
CREATE POLICY "public_read_notices" ON notices FOR SELECT
  TO anon, authenticated USING (true);

/*
# 3. Create students table
*/
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text UNIQUE NOT NULL,
  password text,
  class_roll text,
  session text,
  program text,
  full_name text,
  fathers_name text,
  mothers_name text,
  ssc_gpa text,
  ssc_group text,
  ssc_passing_year text,
  ssc_board text,
  ssc_roll text,
  ssc_regi text,
  ssc_institute text,
  hsc_group text,
  hsc_board text,
  mobile_number text,
  present_address text,
  permanent_address text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_students" ON students;
CREATE POLICY "public_read_students" ON students FOR SELECT
  TO anon, authenticated USING (true);

/*
# 3b. Department staff assignments
Which teacher heads or works in each department page. Managed from the
principal dashboard's Manage Departments tab.
*/
CREATE TABLE IF NOT EXISTS department_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_slug text NOT NULL,
  teacher_id text NOT NULL REFERENCES teachers(teacher_id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('head', 'member')),
  created_at timestamptz DEFAULT now(),
  UNIQUE (department_slug, teacher_id)
);

/*
# 4. Seed initial data
*/
INSERT INTO teachers (teacher_id, password, full_name, designation, is_principal)
VALUES ('principal', 'principal123', 'Principal', 'Principal', true)
ON CONFLICT (teacher_id) DO NOTHING;

INSERT INTO notices (title, content, category) VALUES
  ('Admission Notice 2026', 'Admission for HSC 1st year 2026-2027 session will start from 15 September 2026. Interested students are requested to collect admission forms from the college office.', 'admission'),
  ('Exam Routine Published', 'The HSC Final Examination 2026 routine has been published. Students can collect it from the college office or download from the notice board section.', 'exam'),
  ('Holiday Notice', 'The college will remain closed on 16 December 2026 on the occasion of Victory Day. Classes will resume on 17 December 2026.', 'holiday'),
  ('Result Publication', 'HSC Examination 2025 result has been published. Our college achieved 98.5% pass rate this year. Congratulations to all successful students!', 'result')
ON CONFLICT DO NOTHING;

/*
# 5. Exams and exam marks
*/
CREATE TABLE IF NOT EXISTS exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  program text NOT NULL,
  session text NOT NULL,
  subjects text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_by text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS exam_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id text NOT NULL,
  subject text NOT NULL,
  cq numeric(5,2) NOT NULL DEFAULT 0,
  mcq numeric(5,2) NOT NULL DEFAULT 0,
  entered_by text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(exam_id, student_id, subject)
);