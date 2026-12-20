import 'dotenv/config';
import { query, pool } from './db.js';

const sql = `
CREATE TABLE IF NOT EXISTS staff (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (
    role IN (
      'super_admin',
      'principal',
      'deputy_principal',
      'accounts_officer',
      'teacher'
    )
  ),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teacher_duty_roster (
  id BIGSERIAL PRIMARY KEY,
  teacher_id BIGINT NOT NULL REFERENCES staff(id),
  duty_date DATE NOT NULL UNIQUE,
  assigned_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  admission_no TEXT UNIQUE NOT NULL,
  class_name TEXT NOT NULL CHECK (
    class_name IN ('Form 4','Grade 11','Grade 10')
  ),
  stream TEXT NOT NULL CHECK (stream IN ('North','South')),
  fee_balance NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (fee_balance >= 0),
  year_entered INT NOT NULL,
  year_to_finish INT NOT NULL,
  parent_phone TEXT NOT NULL,
  curriculum TEXT NOT NULL CHECK (curriculum IN ('CBC','8-4-4')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teacher_subject_assignments (
  id BIGSERIAL PRIMARY KEY,
  teacher_id BIGINT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  class_name TEXT NOT NULL CHECK (class_name IN ('Form 4','Grade 11','Grade 10')),
  stream TEXT NOT NULL CHECK (stream IN ('North','South')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (teacher_id, subject, class_name, stream)
);

CREATE TABLE IF NOT EXISTS timetables (
  id BIGSERIAL PRIMARY KEY,
  class_name TEXT NOT NULL CHECK (class_name IN ('Form 4','Grade 11','Grade 10')),
  stream TEXT NOT NULL CHECK (stream IN ('North','South')),
  subject TEXT NOT NULL,
  teacher_id BIGINT NOT NULL REFERENCES staff(id),
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS school_calendar (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (
    entry_type IN ('term','opening','closing','holiday','event')
  ),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  description TEXT DEFAULT '',
  created_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS marks (
  id BIGSERIAL PRIMARY KEY,
  student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
  exam_name TEXT NOT NULL,
  academic_year INT NOT NULL,
  term TEXT NOT NULL,
  curriculum TEXT NOT NULL,
  subject TEXT NOT NULL,
  score NUMERIC(5,2) CHECK (score BETWEEN 0 AND 100),
  teacher_comment TEXT DEFAULT '',
  created_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificates (
  id BIGSERIAL PRIMARY KEY,
  student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
  certificate_type TEXT NOT NULL,
  certificate_number TEXT UNIQUE NOT NULL,
  issue_date DATE NOT NULL,
  academic_year INT NOT NULL,
  remarks TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS inventory (
  id BIGSERIAL PRIMARY KEY,
  item_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('food','stationery','furniture','equipment','other')),
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  unit TEXT NOT NULL DEFAULT 'pcs',
  condition TEXT NOT NULL DEFAULT 'good' CHECK (condition IN ('good','needs_repair','damaged')),
  notes TEXT DEFAULT '',
  updated_by BIGINT REFERENCES staff(id),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id BIGSERIAL PRIMARY KEY,
  inventory_id BIGINT NOT NULL REFERENCES inventory(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('purchase','issue','adjustment')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  supplier TEXT DEFAULT '',
  reason TEXT DEFAULT '',
  movement_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  student_id BIGINT REFERENCES students(id),
  amount NUMERIC(12,2) CHECK (amount > 0),
  method TEXT NOT NULL,
  reference TEXT,
  received_by BIGINT REFERENCES staff(id),
  paid_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff_invitations (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_by BIGINT REFERENCES staff(id)
);

-- Add HOD to the existing staff role constraint.
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'staff'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE staff DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE staff
ADD CONSTRAINT staff_role_check CHECK (
  role IN (
    'super_admin',
    'principal',
    'deputy_principal',
    'hod',
    'accounts_officer',
    'bursar',
    'storekeeper',
    'teacher'
  )
);

-- Examination approval workflow.
ALTER TABLE marks
ADD COLUMN IF NOT EXISTS workflow_status TEXT NOT NULL DEFAULT 'submitted';

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS hod_reviewed_by BIGINT REFERENCES staff(id);

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS hod_reviewed_at TIMESTAMPTZ;

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS deputy_verified_by BIGINT REFERENCES staff(id);

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS deputy_verified_at TIMESTAMPTZ;

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS approved_by BIGINT REFERENCES staff(id);

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS review_note TEXT DEFAULT '';

ALTER TABLE marks
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE marks
DROP CONSTRAINT IF EXISTS marks_workflow_status_check;

ALTER TABLE marks
ADD CONSTRAINT marks_workflow_status_check CHECK (
  workflow_status IN (
    'submitted',
    'hod_reviewed',
    'deputy_verified',
    'returned',
    'published'
  )
);
`;

try {
  await query(sql);
  console.log('Schema and examination workflow ready');
} finally {
  await pool.end();
}
