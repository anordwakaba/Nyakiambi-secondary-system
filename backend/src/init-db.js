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


CREATE TABLE IF NOT EXISTS fee_structures (
  id BIGSERIAL PRIMARY KEY,
  academic_year INT NOT NULL,
  term TEXT NOT NULL,
  class_name TEXT NOT NULL,
  stream TEXT NOT NULL CHECK (stream IN ('North','South')),
  fee_name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (academic_year, term, class_name, stream, fee_name)
);

CREATE TABLE IF NOT EXISTS student_fee_charges (
  id BIGSERIAL PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES students(id),
  fee_structure_id BIGINT REFERENCES fee_structures(id),
  academic_year INT NOT NULL,
  term TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  charged_by BIGINT REFERENCES staff(id),
  charged_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, fee_structure_id)
);

CREATE TABLE IF NOT EXISTS student_fee_opening_balances (
  id BIGSERIAL PRIMARY KEY,
  student_id BIGINT NOT NULL UNIQUE REFERENCES students(id),
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  notes TEXT DEFAULT 'Opening balance migrated from previous fee records',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO student_fee_opening_balances (student_id, amount)
SELECT s.id, s.fee_balance + COALESCE(SUM(p.amount), 0)
FROM students s
LEFT JOIN payments p ON p.student_id = s.id
GROUP BY s.id, s.fee_balance
ON CONFLICT (student_id) DO NOTHING;


CREATE TABLE IF NOT EXISTS ledger_accounts (
  id BIGSERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (
    account_type IN ('asset','liability','equity','income','expense')
  ),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id BIGSERIAL PRIMARY KEY,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT NOT NULL,
  reference TEXT,
  source_type TEXT NOT NULL,
  source_id BIGINT,
  created_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS journal_lines (
  id BIGSERIAL PRIMARY KEY,
  journal_entry_id BIGINT NOT NULL REFERENCES journal_entries(id),
  account_id BIGINT NOT NULL REFERENCES ledger_accounts(id),
  student_id BIGINT REFERENCES students(id),
  description TEXT,
  debit NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  CHECK (
    (debit > 0 AND credit = 0) OR
    (credit > 0 AND debit = 0)
  )
);

CREATE INDEX IF NOT EXISTS journal_entries_date_idx
ON journal_entries(entry_date);

CREATE INDEX IF NOT EXISTS journal_lines_account_idx
ON journal_lines(account_id);

CREATE INDEX IF NOT EXISTS journal_lines_student_idx
ON journal_lines(student_id);

INSERT INTO ledger_accounts(code,name,account_type) VALUES
('1000','Cash and Bank','asset'),
('1100','Student Accounts Receivable','asset'),
('2000','Accounts Payable','liability'),
('3000','School Fees Income','income'),
('3100','Lunch Programme Income','income'),
('3200','Other School Income','income'),
('4000','Lunch Programme Expenses','expense'),
('4100','Staff Salaries','expense'),
('4200','Utilities','expense'),
('4300','Repairs and Maintenance','expense'),
('4400','School Supplies','expense'),
('4900','Other School Expenses','expense'),
('3900','Opening Balances Equity','equity')
ON CONFLICT (code) DO NOTHING;

INSERT INTO journal_entries(entry_date,description,source_type,source_id)
SELECT CURRENT_DATE,'Migrated opening balance for student '||b.student_id,
       'opening_balance',b.student_id
FROM student_fee_opening_balances b
WHERE b.amount > 0
AND NOT EXISTS (
  SELECT 1 FROM journal_entries j
  WHERE j.source_type='opening_balance' AND j.source_id=b.student_id
);

INSERT INTO journal_lines(journal_entry_id,account_id,student_id,description,debit,credit)
SELECT j.id,a.id,b.student_id,'Opening student receivable',b.amount,0
FROM journal_entries j
JOIN student_fee_opening_balances b ON b.student_id=j.source_id
JOIN ledger_accounts a ON a.code='1100'
WHERE j.source_type='opening_balance'
AND NOT EXISTS (
  SELECT 1 FROM journal_lines l WHERE l.journal_entry_id=j.id
)
UNION ALL
SELECT j.id,a.id,b.student_id,'Opening balance equity',0,b.amount
FROM journal_entries j
JOIN student_fee_opening_balances b ON b.student_id=j.source_id
JOIN ledger_accounts a ON a.code='3900'
WHERE j.source_type='opening_balance'
AND NOT EXISTS (
  SELECT 1 FROM journal_lines l WHERE l.journal_entry_id=j.id
);



INSERT INTO journal_entries(entry_date,description,reference,source_type,source_id,created_by)
SELECT p.paid_at::date,'Historical student payment: '||p.student_id,
       p.reference,'historical_payment',p.id,p.received_by
FROM payments p
WHERE NOT EXISTS (
  SELECT 1 FROM journal_entries j
  WHERE j.source_type='historical_payment' AND j.source_id=p.id
);

INSERT INTO journal_lines(journal_entry_id,account_id,student_id,description,debit,credit)
SELECT j.id,a.id,p.student_id,'Historical payment received',p.amount,0
FROM journal_entries j
JOIN payments p ON p.id=j.source_id
JOIN ledger_accounts a ON a.code='1000'
WHERE j.source_type='historical_payment'
AND NOT EXISTS (
  SELECT 1 FROM journal_lines l WHERE l.journal_entry_id=j.id
)
UNION ALL
SELECT j.id,a.id,p.student_id,'Historical fee payment',0,p.amount
FROM journal_entries j
JOIN payments p ON p.id=j.source_id
JOIN ledger_accounts a ON a.code='1100'
WHERE j.source_type='historical_payment'
AND NOT EXISTS (
  SELECT 1 FROM journal_lines l WHERE l.journal_entry_id=j.id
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
