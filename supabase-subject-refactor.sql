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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Attach trigger to reviews table (fires after every review insertion)
DROP TRIGGER IF EXISTS trigger_append_subject ON reviews;
CREATE TRIGGER trigger_append_subject
AFTER INSERT ON reviews
FOR EACH ROW
EXECUTE FUNCTION append_professor_subject();
