-- ==============================================================================
-- SUPABASE DYNAMIC SUBJECT TRIGGER & REVIEWS SCHEMA REFACTOR
-- ==============================================================================

-- 1. Ensure 'subject' column exists in reviews table
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS subject TEXT;

-- 2. Clear out old placeholder subjects from professors so they start fresh
UPDATE professors SET subjects = NULL;

-- 3. Create robust trigger function to automatically update professors.subjects
--    Runs as SECURITY DEFINER so student reviews can update professors even with RLS enabled.
CREATE OR REPLACE FUNCTION append_professor_subject()
RETURNS TRIGGER AS $$
DECLARE
    current_subjects TEXT;
    new_subject TEXT;
    subject_array TEXT[];
    s TEXT;
    already_exists BOOLEAN := FALSE;
BEGIN
    -- Prefer NEW.subject, fallback to NEW.course_code if subject is empty
    IF NEW.subject IS NOT NULL AND TRIM(NEW.subject) <> '' THEN
        new_subject := TRIM(NEW.subject);
    ELSIF NEW.course_code IS NOT NULL AND TRIM(NEW.course_code) <> '' THEN
        new_subject := TRIM(NEW.course_code);
    ELSE
        RETURN NEW;
    END IF;

    -- Fetch existing subjects for the reviewed professor
    SELECT subjects INTO current_subjects FROM professors WHERE id = NEW.professor_id;

    IF current_subjects IS NULL OR TRIM(current_subjects) = '' THEN
        -- If professor has no subjects yet, set it directly
        UPDATE professors SET subjects = new_subject WHERE id = NEW.professor_id;
    ELSE
        -- Split comma-separated list and check for case-insensitive duplicates
        subject_array := string_to_array(current_subjects, ',');
        FOREACH s IN ARRAY subject_array LOOP
            IF LOWER(TRIM(s)) = LOWER(new_subject) THEN
                already_exists := TRUE;
            END IF;
        END LOOP;

        -- If not already present, cleanly append with a comma
        IF NOT already_exists THEN
            UPDATE professors SET subjects = current_subjects || ', ' || new_subject WHERE id = NEW.professor_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 4. Attach trigger to reviews table (fires after every review insertion)
DROP TRIGGER IF EXISTS trigger_append_subject ON reviews;
CREATE TRIGGER trigger_append_subject
AFTER INSERT ON reviews
FOR EACH ROW
EXECUTE FUNCTION append_professor_subject();

-- ==============================================================================
-- 5. PRODUCTION SECURITY & ROW LEVEL SECURITY (RLS) HARDENING
-- ==============================================================================

-- A. Enable RLS on both tables
ALTER TABLE professors ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- B. Professors: Public Read-Only, strictly no public INSERT/UPDATE/DELETE
DROP POLICY IF EXISTS "Professors public read" ON professors;
CREATE POLICY "Professors public read" ON professors
    FOR SELECT USING (true);

-- C. Reviews: Public Read (allows students to view reviews)
DROP POLICY IF EXISTS "Reviews public read" ON reviews;
CREATE POLICY "Reviews public read" ON reviews
    FOR SELECT USING (true);

-- D. Reviews: Authenticated UMT students INSERT only (must match auth.uid and UMT domain)
DROP POLICY IF EXISTS "Reviews student insert" ON reviews;
CREATE POLICY "Reviews student insert" ON reviews
    FOR INSERT WITH CHECK (
        auth.role() = 'authenticated' AND
        auth.uid() = user_id AND (
            LOWER(auth.jwt() ->> 'email') LIKE '%@umt.edu.pk' OR
            LOWER(auth.jwt() ->> 'email') LIKE '%@my.umt.edu.pk'
        )
    );

-- E. Reviews: Strictly deny all direct client UPDATE and DELETE
DROP POLICY IF EXISTS "Reviews client update" ON reviews;
DROP POLICY IF EXISTS "Reviews client delete" ON reviews;

-- F. Prevent Astroturfing per Course: Allow multiple reviews for same professor only across different courses
-- 1. Ensure course_id column exists (mirrored to course_code for compatibility)
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS course_id TEXT;
UPDATE reviews SET course_id = course_code WHERE course_id IS NULL;

-- 2. Drop the single-review-per-professor constraint
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS unique_user_professor_review;
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS unique_user_professor_course_review;

-- 3. Add composite constraint enforcing uniqueness on (user_id, professor_id, course_code)
ALTER TABLE reviews ADD CONSTRAINT unique_user_professor_course_review UNIQUE (user_id, professor_id, course_code);

-- G. Restrict Auth Registration to UMT domain at database root
CREATE OR REPLACE FUNCTION public.check_umt_email_domain()
RETURNS TRIGGER AS $$
BEGIN
    IF LOWER(NEW.email) NOT LIKE '%@umt.edu.pk' AND LOWER(NEW.email) NOT LIKE '%@my.umt.edu.pk' THEN
        RAISE EXCEPTION 'Registration restricted to official @umt.edu.pk and @my.umt.edu.pk accounts only.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_check_umt_email ON auth.users;
CREATE TRIGGER tr_check_umt_email
BEFORE INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.check_umt_email_domain();

-- ==============================================================================
-- 6. RESET & CLEAN UP MOCK / TEST DATA
-- ==============================================================================

-- A. Delete test reviews for "Civics", "Artificial Intelligence", and "Digital Logic Design"
DELETE FROM reviews 
WHERE course_code ILIKE '%Civics%'
   OR subject ILIKE '%Civics%'
   OR course_code ILIKE '%Artificial Intelligence%'
   OR subject ILIKE '%Artificial Intelligence%'
   OR course_code ILIKE '%Digital Logic Design%'
   OR subject ILIKE '%Digital Logic Design%';

-- B. Reset all static subjects from professors so course tags are purely dynamic
UPDATE professors SET subjects = NULL;

