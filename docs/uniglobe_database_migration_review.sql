-- ============================================================================
-- UniGlobe — Database Schema Migration & Security Review Script (REVISED v5)
-- Target Platform: Supabase (PostgreSQL 15+)
-- File: docs/uniglobe_database_migration_review.sql
-- 
-- STATUS: DRAFT FOR REVIEW (DO NOT EXECUTE UNTIL EXPLICITLY APPROVED)
-- 
-- REVISION SUMMARY (AUDITED & ENTERPRISE-HARDENED v5):
-- 1. Standard PostgreSQL Constraint Compliance: Removed unsupported NOT VALID
--    syntax on UNIQUE constraints. Added safe pre-constraint duplicate audit
--    for wishlists and universities without silent deletions or migration crashes.
-- 2. Permissive RLS OR-Combination Audit: Audits all preserved external policies
--    for overly broad access (qual = true or broad role grants) on sensitive tables.
--    Because PostgreSQL combines PERMISSIVE policies with OR, conflicting policies
--    are flagged with explicit security warnings.
-- 3. Null-Safe Role & Authorization Checks: Standardized all authorization checks
--    across triggers, helper functions, and RLS policies using COALESCE(..., 'student')
--    and IS DISTINCT FROM to eliminate NULL evaluation vulnerabilities.
-- 4. Safe University Slug Collision Resolution: Two-pass slug generation backfills
--    missing slugs and automatically resolves duplicate non-null slugs by appending
--    incremental suffixes (-2, -3), ensuring uniqueness before constraint creation.
-- 5. Exact Foreign Key Catalog Verification: Audits foreign keys against exact
--    referenced table AND column using information_schema referential constraints,
--    preventing duplicate or mispointed constraint definitions.
-- 6. Granular CRUD Workflow Verification: Replaced generic policy count check with
--    a comprehensive table-by-table verification matrix checking required commands
--    (SELECT, INSERT, UPDATE, ALL) for student, coordinator, and admin workflows.
-- 7. PostgreSQL 15+ Compatibility & Rerun Safety: Verified idempotent execution,
--    safe advisory locks for admin bootstrap, and explicit search_path on all functions.
-- ============================================================================


-- ============================================================================
-- SECTION 1: EXTENSIONS & HARDENED SECURITY HELPER FUNCTIONS
-- ============================================================================

-- Standard cryptographic UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1.1 Helper Function: Safe User Role Lookup (Probing Protected & Null-Safe)
-- Prevents RLS policy recursion on public.profiles.
-- SECURITY DEFINER runs with creator privileges; explicit search_path prevents search_path injection.
-- PROBING PROTECTION: Callers can only query their own role. Querying another user requires admin privileges.
CREATE OR REPLACE FUNCTION public.get_user_role(check_user_id UUID DEFAULT auth.uid())
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    caller_id UUID;
    caller_role TEXT;
    target_role TEXT;
BEGIN
    caller_id := auth.uid();

    -- Probing guard: authenticated users cannot inspect other accounts unless verified admin
    -- Uses IS DISTINCT FROM for null-safe comparison
    IF caller_id IS NOT NULL AND check_user_id IS NOT NULL AND check_user_id <> caller_id THEN
        SELECT role INTO caller_role FROM public.profiles WHERE id = caller_id;
        IF caller_role IS DISTINCT FROM 'admin' THEN
            RAISE EXCEPTION 'Access Denied: You are not authorized to inspect other users roles.';
        END IF;
    END IF;

    -- Default to caller if parameter is omitted
    IF check_user_id IS NULL THEN
        check_user_id := caller_id;
    END IF;

    -- Fallback for unauthenticated sessions
    IF check_user_id IS NULL THEN
        RETURN 'student';
    END IF;

    SELECT role INTO target_role FROM public.profiles WHERE id = check_user_id;
    RETURN COALESCE(target_role, 'student');
END;
$$;

-- Restrict function execution: prevent anonymous probing of user roles
REVOKE EXECUTE ON FUNCTION public.get_user_role(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_role(UUID) TO authenticated, service_role;


-- 1.2 Helper Function: Check Approved Coordinator Status (Probing Protected & Null-Safe)
-- Verifies that the user holds an 'approved' coordinator record for the specific university.
-- PROBING PROTECTION: Callers can only check their own coordinator assignments unless they are admin.
CREATE OR REPLACE FUNCTION public.is_approved_coordinator(
    check_user_id UUID DEFAULT auth.uid(), 
    check_uni_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    caller_id UUID;
    caller_role TEXT;
BEGIN
    caller_id := auth.uid();

    -- Probing guard: callers can only check their own assignments unless verified admin
    IF caller_id IS NOT NULL AND check_user_id IS NOT NULL AND check_user_id <> caller_id THEN
        SELECT role INTO caller_role FROM public.profiles WHERE id = caller_id;
        IF caller_role IS DISTINCT FROM 'admin' THEN
            RAISE EXCEPTION 'Access Denied: You are not authorized to inspect other users coordinator assignments.';
        END IF;
    END IF;

    IF check_user_id IS NULL THEN
        check_user_id := caller_id;
    END IF;

    IF check_user_id IS NULL OR check_uni_id IS NULL THEN
        RETURN FALSE;
    END IF;

    RETURN EXISTS (
        SELECT 1 FROM public.coordinator_profiles
        WHERE user_id = check_user_id 
          AND university_id = check_uni_id 
          AND status = 'approved'
    );
END;
$$;

-- Restrict function execution
REVOKE EXECUTE ON FUNCTION public.is_approved_coordinator(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_approved_coordinator(UUID, UUID) TO authenticated, service_role;


-- ============================================================================
-- SECTION 2: ALTER EXISTING TABLES, SAFE AUDIT & NON-DESTRUCTIVE CONSTRAINTS
-- ============================================================================

-- 2.1 Table: public.profiles
-- Existing verified columns: id, full_name, role, created_at
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS country TEXT,
    ADD COLUMN IF NOT EXISTS phone TEXT,
    ADD COLUMN IF NOT EXISTS gpa NUMERIC(3,2),
    ADD COLUMN IF NOT EXISTS ielts_score NUMERIC(3,1),
    ADD COLUMN IF NOT EXISTS avatar_url TEXT,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Audit existing roles before adding constraint
DO $$
DECLARE
    invalid_role_count INT;
BEGIN
    SELECT count(*) INTO invalid_role_count
    FROM public.profiles
    WHERE role IS NULL OR role NOT IN ('student', 'coordinator', 'admin');

    IF invalid_role_count > 0 THEN
        RAISE NOTICE 'Profiles Audit: Found % rows with non-conforming role values. Administrator review recommended.', invalid_role_count;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
    ) THEN
        -- CHECK constraints support NOT VALID in PostgreSQL
        ALTER TABLE public.profiles 
            ADD CONSTRAINT profiles_role_check 
            CHECK (role IN ('student', 'coordinator', 'admin')) NOT VALID;
            
        -- Validate if clean
        IF invalid_role_count = 0 THEN
            ALTER TABLE public.profiles VALIDATE CONSTRAINT profiles_role_check;
        END IF;
    END IF;
END $$;


-- 2.2 Table: public.universities
-- Existing verified columns: id, name, country, city, qs_ranking, the_ranking,
--   type, currency, overview, created_at, annual_tuition, cover_image, 
--   degrees_offered, popular_programs, short_name
ALTER TABLE public.universities
    ADD COLUMN IF NOT EXISTS slug TEXT,
    ADD COLUMN IF NOT EXISTS logo_url TEXT,
    ADD COLUMN IF NOT EXISTS website_url TEXT,
    ADD COLUMN IF NOT EXISTS acceptance_rate NUMERIC(4,1),
    ADD COLUMN IF NOT EXISTS avg_living_cost_annual NUMERIC(10,2) DEFAULT 14000.00,
    ADD COLUMN IF NOT EXISTS min_ielts NUMERIC(3,1) DEFAULT 6.5,
    ADD COLUMN IF NOT EXISTS min_gpa TEXT DEFAULT '3.0 / 4.0',
    ADD COLUMN IF NOT EXISTS post_study_work TEXT,
    ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT true;

-- Safe, Collision-Free Slug Generation & De-duplication (Two-Pass):
-- Pass 1: Generates base slugs for records lacking slugs.
-- Pass 2: Audits and resolves ANY duplicate slugs across existing records
--         by appending incremental suffixes (-2, -3), preserving all data safely.
DO $$
DECLARE
    uni_record RECORD;
    dup_record RECORD;
    base_slug TEXT;
    candidate_slug TEXT;
    suffix_counter INT;
    total_dups_resolved INT := 0;
BEGIN
    -- Pass 1: Backfill missing or empty slugs
    FOR uni_record IN 
        SELECT id, name, slug FROM public.universities WHERE slug IS NULL OR trim(slug) = ''
    LOOP
        base_slug := lower(regexp_replace(regexp_replace(COALESCE(uni_record.name, 'university'), '[^a-zA-Z0-9\s-]', '', 'g'), '\s+', '-', 'g'));
        base_slug := trim(both '-' from base_slug);
        IF base_slug = '' THEN
            base_slug := 'university';
        END IF;

        candidate_slug := base_slug;
        suffix_counter := 1;

        WHILE EXISTS (
            SELECT 1 FROM public.universities 
            WHERE slug = candidate_slug AND id <> uni_record.id
        ) LOOP
            suffix_counter := suffix_counter + 1;
            candidate_slug := base_slug || '-' || suffix_counter;
        END LOOP;

        UPDATE public.universities 
        SET slug = candidate_slug 
        WHERE id = uni_record.id;
    END LOOP;

    -- Pass 2: Resolve any pre-existing duplicate non-null slugs across all universities
    FOR dup_record IN
        SELECT u.id, u.name, u.slug
        FROM public.universities u
        WHERE u.slug IN (
            SELECT slug FROM public.universities GROUP BY slug HAVING count(*) > 1
        )
        ORDER BY u.created_at ASC NULLS LAST, u.id ASC
    LOOP
        -- If this record shares a slug with an earlier processed record, assign it a unique suffix
        IF EXISTS (
            SELECT 1 FROM public.universities 
            WHERE slug = dup_record.slug AND id < dup_record.id
        ) THEN
            base_slug := dup_record.slug;
            suffix_counter := 1;
            candidate_slug := base_slug || '-' || suffix_counter;

            WHILE EXISTS (
                SELECT 1 FROM public.universities 
                WHERE slug = candidate_slug AND id <> dup_record.id
            ) LOOP
                suffix_counter := suffix_counter + 1;
                candidate_slug := base_slug || '-' || suffix_counter;
            END LOOP;

            UPDATE public.universities 
            SET slug = candidate_slug 
            WHERE id = dup_record.id;

            total_dups_resolved := total_dups_resolved + 1;
            RAISE NOTICE 'Universities Slug Audit: Resolved duplicate slug for id % ("%") -> new slug: "%"', 
                dup_record.id, dup_record.name, candidate_slug;
        END IF;
    END LOOP;

    IF total_dups_resolved > 0 THEN
        RAISE NOTICE 'Universities Slug Audit: Successfully resolved % duplicate slug(s).', total_dups_resolved;
    END IF;
END $$;

-- Add UNIQUE constraint on slug without NOT VALID (NOT VALID is not supported on UNIQUE in PostgreSQL)
DO $$
DECLARE
    dup_slug_count INT;
BEGIN
    SELECT count(*) INTO dup_slug_count
    FROM (
        SELECT slug FROM public.universities GROUP BY slug HAVING count(*) > 1
    ) sub;

    IF dup_slug_count > 0 THEN
        RAISE EXCEPTION 'Universities Slug Audit Failed: Found % duplicate slugs remaining. Aborting constraint creation.', dup_slug_count;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'universities_slug_unique'
    ) THEN
        ALTER TABLE public.universities 
            ADD CONSTRAINT universities_slug_unique UNIQUE (slug);
    END IF;
END $$;


-- 2.3 Table: public.wishlists
-- Existing verified columns: id, user_id, university_id, created_at
ALTER TABLE public.wishlists
    ADD COLUMN IF NOT EXISTS program_id UUID,
    ADD COLUMN IF NOT EXISTS notes TEXT;

-- Non-Destructive Conflict Audit for Wishlists:
-- Reports duplicate bookmarks and orphan foreign keys without deleting data silently.
DO $$
DECLARE
    dup_count INT;
    orphan_user_count INT;
    orphan_uni_count INT;
BEGIN
    -- Audit duplicates
    SELECT count(*) INTO dup_count
    FROM (
        SELECT user_id, university_id FROM public.wishlists
        GROUP BY user_id, university_id HAVING count(*) > 1
    ) sub;

    IF dup_count > 0 THEN
        RAISE WARNING 'Wishlists Audit: Found % duplicate bookmark pairs for (user_id, university_id). Unique constraint deferred to prevent migration failure. Manual deduplication required.', dup_count;
    END IF;

    -- Audit orphan foreign keys
    SELECT count(*) INTO orphan_user_count
    FROM public.wishlists WHERE user_id NOT IN (SELECT id FROM public.profiles);

    IF orphan_user_count > 0 THEN
        RAISE NOTICE 'Wishlists Audit: Found % orphan user_id references.', orphan_user_count;
    END IF;

    SELECT count(*) INTO orphan_uni_count
    FROM public.wishlists WHERE university_id NOT IN (SELECT id FROM public.universities);

    IF orphan_uni_count > 0 THEN
        RAISE NOTICE 'Wishlists Audit: Found % orphan university_id references.', orphan_uni_count;
    END IF;

    -- Exact Foreign Key Check: wishlists(user_id) -> profiles(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'wishlists' 
          AND kcu.column_name = 'user_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'profiles'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'wishlists_user_id_fkey'
    ) THEN
        ALTER TABLE public.wishlists
            ADD CONSTRAINT wishlists_user_id_fkey 
            FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;

        IF orphan_user_count = 0 THEN
            ALTER TABLE public.wishlists VALIDATE CONSTRAINT wishlists_user_id_fkey;
        END IF;
    END IF;

    -- Exact Foreign Key Check: wishlists(university_id) -> universities(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'wishlists' 
          AND kcu.column_name = 'university_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'universities'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'wishlists_university_id_fkey'
    ) THEN
        ALTER TABLE public.wishlists
            ADD CONSTRAINT wishlists_university_id_fkey 
            FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE NOT VALID;

        IF orphan_uni_count = 0 THEN
            ALTER TABLE public.wishlists VALIDATE CONSTRAINT wishlists_university_id_fkey;
        END IF;
    END IF;

    -- Unique bookmark constraint (applied only when no duplicates exist; NOT VALID is not supported on UNIQUE)
    IF dup_count = 0 THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'unique_user_university_wishlist'
        ) THEN
            ALTER TABLE public.wishlists
                ADD CONSTRAINT unique_user_university_wishlist 
                UNIQUE (user_id, university_id);
        END IF;
    END IF;
END $$;


-- 2.4 Table: public.inquiries
-- Existing verified columns: id, student_id, university_id, subject, message, status, created_at
ALTER TABLE public.inquiries
    ADD COLUMN IF NOT EXISTS program_id UUID,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Non-Destructive Conflict Audit for Inquiries:
DO $$
DECLARE
    orphan_student_count INT;
    orphan_uni_count INT;
    invalid_status_count INT;
BEGIN
    SELECT count(*) INTO orphan_student_count
    FROM public.inquiries WHERE student_id NOT IN (SELECT id FROM public.profiles);

    IF orphan_student_count > 0 THEN
        RAISE NOTICE 'Inquiries Audit: Found % orphan student_id references.', orphan_student_count;
    END IF;

    SELECT count(*) INTO orphan_uni_count
    FROM public.inquiries WHERE university_id NOT IN (SELECT id FROM public.universities);

    IF orphan_uni_count > 0 THEN
        RAISE NOTICE 'Inquiries Audit: Found % orphan university_id references.', orphan_uni_count;
    END IF;

    SELECT count(*) INTO invalid_status_count
    FROM public.inquiries 
    WHERE status NOT IN ('submitted', 'pending', 'open', 'in_progress', 'under_review', 'responded', 'resolved', 'closed');

    IF invalid_status_count > 0 THEN
        RAISE NOTICE 'Inquiries Audit: Found % inquiries with unmapped status values. Constraint added as NOT VALID.', invalid_status_count;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'inquiries_status_check'
    ) THEN
        ALTER TABLE public.inquiries 
            ADD CONSTRAINT inquiries_status_check 
            CHECK (status IN (
                'submitted',    -- initial student inquiry
                'pending',      -- queued
                'open',         -- acknowledged
                'in_progress',  -- actively being processed
                'under_review', -- coordinator evaluating
                'responded',    -- coordinator replied
                'resolved',     -- successfully answered
                'closed'        -- archived
            )) NOT VALID;

        IF invalid_status_count = 0 THEN
            ALTER TABLE public.inquiries VALIDATE CONSTRAINT inquiries_status_check;
        END IF;
    END IF;

    -- Exact Foreign Key Check: inquiries(student_id) -> profiles(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'inquiries' 
          AND kcu.column_name = 'student_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'profiles'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'inquiries_student_id_fkey'
    ) THEN
        ALTER TABLE public.inquiries
            ADD CONSTRAINT inquiries_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;

        IF orphan_student_count = 0 THEN
            ALTER TABLE public.inquiries VALIDATE CONSTRAINT inquiries_student_id_fkey;
        END IF;
    END IF;

    -- Exact Foreign Key Check: inquiries(university_id) -> universities(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'inquiries' 
          AND kcu.column_name = 'university_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'universities'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'inquiries_university_id_fkey'
    ) THEN
        ALTER TABLE public.inquiries
            ADD CONSTRAINT inquiries_university_id_fkey 
            FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE NOT VALID;

        IF orphan_uni_count = 0 THEN
            ALTER TABLE public.inquiries VALIDATE CONSTRAINT inquiries_university_id_fkey;
        END IF;
    END IF;
END $$;


-- 2.5 Table: public.inquiry_messages
-- Existing verified columns: id, inquiry_id, sender_id, message, created_at
DO $$
DECLARE
    orphan_inquiry_count INT;
    orphan_sender_count INT;
BEGIN
    SELECT count(*) INTO orphan_inquiry_count
    FROM public.inquiry_messages WHERE inquiry_id NOT IN (SELECT id FROM public.inquiries);

    IF orphan_inquiry_count > 0 THEN
        RAISE NOTICE 'Inquiry Messages Audit: Found % orphan inquiry_id references.', orphan_inquiry_count;
    END IF;

    SELECT count(*) INTO orphan_sender_count
    FROM public.inquiry_messages WHERE sender_id NOT IN (SELECT id FROM public.profiles);

    IF orphan_sender_count > 0 THEN
        RAISE NOTICE 'Inquiry Messages Audit: Found % orphan sender_id references.', orphan_sender_count;
    END IF;

    -- Exact Foreign Key Check: inquiry_messages(inquiry_id) -> inquiries(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'inquiry_messages' 
          AND kcu.column_name = 'inquiry_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'inquiries'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'inquiry_messages_inquiry_id_fkey'
    ) THEN
        ALTER TABLE public.inquiry_messages
            ADD CONSTRAINT inquiry_messages_inquiry_id_fkey 
            FOREIGN KEY (inquiry_id) REFERENCES public.inquiries(id) ON DELETE CASCADE NOT VALID;

        IF orphan_inquiry_count = 0 THEN
            ALTER TABLE public.inquiry_messages VALIDATE CONSTRAINT inquiry_messages_inquiry_id_fkey;
        END IF;
    END IF;

    -- Exact Foreign Key Check: inquiry_messages(sender_id) -> profiles(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'inquiry_messages' 
          AND kcu.column_name = 'sender_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'profiles'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'inquiry_messages_sender_id_fkey'
    ) THEN
        ALTER TABLE public.inquiry_messages
            ADD CONSTRAINT inquiry_messages_sender_id_fkey 
            FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;

        IF orphan_sender_count = 0 THEN
            ALTER TABLE public.inquiry_messages VALIDATE CONSTRAINT inquiry_messages_sender_id_fkey;
        END IF;
    END IF;
END $$;


-- ============================================================================
-- SECTION 3: CREATE MISSING TABLES
-- ============================================================================

-- 3.1 Table: public.coordinator_profiles
-- Multi-University Assignment Support:
-- Uses UNIQUE (user_id, university_id) so one user can represent multiple institutions
-- without allowing duplicate applications for the same institution.
CREATE TABLE IF NOT EXISTS public.coordinator_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    university_id UUID NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
    designation TEXT NOT NULL,
    official_email TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT unique_coordinator_university UNIQUE (user_id, university_id)
);

-- 3.2 Table: public.programs
-- Degree programs offered by universities with individual fees and entry criteria.
CREATE TABLE IF NOT EXISTS public.programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    degree_level TEXT NOT NULL CHECK (degree_level IN ('Bachelors', 'Masters', 'Doctorate', 'Diploma')),
    field_of_study TEXT NOT NULL,
    duration_months INT NOT NULL DEFAULT 24 CHECK (duration_months > 0),
    tuition_fee_annual NUMERIC(10,2) NOT NULL CHECK (tuition_fee_annual >= 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    language TEXT NOT NULL DEFAULT 'English',
    min_gpa NUMERIC(3,2) DEFAULT 3.0,
    min_ielts NUMERIC(3,1) DEFAULT 6.5,
    intake_semesters TEXT[] NOT NULL DEFAULT ARRAY['Fall'],
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Program Foreign Keys for wishlists & inquiries:
DO $$
BEGIN
    -- Exact Foreign Key Check: wishlists(program_id) -> programs(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'wishlists' 
          AND kcu.column_name = 'program_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'programs'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'wishlists_program_id_fkey'
    ) THEN
        ALTER TABLE public.wishlists
            ADD CONSTRAINT wishlists_program_id_fkey 
            FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE SET NULL;
    END IF;

    -- Exact Foreign Key Check: inquiries(program_id) -> programs(id)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name 
         AND tc.table_schema = kcu.table_schema
        JOIN information_schema.referential_constraints rc
          ON tc.constraint_name = rc.constraint_name
         AND tc.table_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON rc.unique_constraint_name = ccu.constraint_name
         AND rc.unique_constraint_schema = ccu.constraint_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'inquiries' 
          AND kcu.column_name = 'program_id' 
          AND ccu.table_schema = 'public'
          AND ccu.table_name = 'programs'
          AND ccu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'inquiries_program_id_fkey'
    ) THEN
        ALTER TABLE public.inquiries
            ADD CONSTRAINT inquiries_program_id_fkey 
            FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 3.3 Table: public.scholarships
-- Institutional and national scholarships available to prospective international students.
CREATE TABLE IF NOT EXISTS public.scholarships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES public.universities(id) ON DELETE CASCADE, -- NULL indicates national/government grant
    title TEXT NOT NULL,
    country TEXT NOT NULL,
    coverage_type TEXT NOT NULL DEFAULT 'Partial Tuition' CHECK (coverage_type IN ('Full Tuition', 'Partial Tuition', 'Stipend', 'Living Expenses')),
    amount_description TEXT NOT NULL,
    eligibility_criteria TEXT NOT NULL,
    deadline TEXT,
    application_link TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3.4 Table: public.reviews
-- Verified student reviews and ratings.
-- SECURITY: is_approved defaults to FALSE so student submissions require moderation before publication.
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    university_id UUID NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
    rating_overall INT NOT NULL CHECK (rating_overall BETWEEN 1 AND 5),
    rating_academics INT NOT NULL CHECK (rating_academics BETWEEN 1 AND 5),
    rating_campus INT NOT NULL CHECK (rating_campus BETWEEN 1 AND 5),
    rating_affordability INT NOT NULL CHECK (rating_affordability BETWEEN 1 AND 5),
    review_text TEXT NOT NULL,
    is_approved BOOLEAN NOT NULL DEFAULT false, -- Requires moderation before publication
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT unique_student_university_review UNIQUE (student_id, university_id)
);

-- 3.5 Table: public.country_guides
-- Destination overviews covering post-study work visa rights, living costs, and labor regulations.
CREATE TABLE IF NOT EXISTS public.country_guides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    country TEXT NOT NULL UNIQUE,
    currency_code TEXT NOT NULL,
    avg_monthly_living_cost NUMERIC(10,2) NOT NULL CHECK (avg_monthly_living_cost > 0),
    post_study_work_visa TEXT NOT NULL,
    part_time_work_rules TEXT NOT NULL,
    popular_cities TEXT[] NOT NULL,
    overview TEXT NOT NULL
);


-- ============================================================================
-- SECTION 4: PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_universities_country ON public.universities(country);
CREATE INDEX IF NOT EXISTS idx_universities_qs_ranking ON public.universities(qs_ranking);
CREATE INDEX IF NOT EXISTS idx_programs_university_id ON public.programs(university_id);
CREATE INDEX IF NOT EXISTS idx_programs_degree_level ON public.programs(degree_level);
CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON public.wishlists(user_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_student_id ON public.inquiries(student_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_university_id ON public.inquiries(university_id);
CREATE INDEX IF NOT EXISTS idx_inquiry_messages_inquiry_id ON public.inquiry_messages(inquiry_id);
CREATE INDEX IF NOT EXISTS idx_reviews_university_id ON public.reviews(university_id);
CREATE INDEX IF NOT EXISTS idx_coordinator_profiles_user_id ON public.coordinator_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_coordinator_profiles_university_id ON public.coordinator_profiles(university_id);


-- ============================================================================
-- SECTION 5: SECURITY TRIGGERS & CONCURRENCY-SAFE BOOTSTRAP PROCEDURE
-- ============================================================================

-- 5.1 Profile Field Protection Trigger (Null-Safe)
-- Forbids non-admins from mutating protected fields (role, id, created_at).
-- Allows direct administrative database sessions (where auth.uid() IS NULL, e.g. SQL Editor).
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- If executed by an authenticated web user:
    IF auth.uid() IS NOT NULL THEN
        -- If caller is not an administrator, block alteration of protected columns:
        IF COALESCE(public.get_user_role(auth.uid()), 'student') <> 'admin' THEN
            IF NEW.role IS DISTINCT FROM OLD.role THEN
                RAISE EXCEPTION 'Security Violation: Users cannot alter their assigned role.';
            END IF;
            IF NEW.id IS DISTINCT FROM OLD.id THEN
                RAISE EXCEPTION 'Security Violation: User id cannot be altered.';
            END IF;
            IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
                NEW.created_at := OLD.created_at;
            END IF;
        END IF;
    END IF;

    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();


-- 5.2 Inquiry Field Protection Trigger (Null-Safe)
-- Ensures neither students nor coordinators can alter inquiry primary key id,
-- student_id, or university_id. Coordinators can only update workflow status and
-- cannot alter the student's original subject/message question text.
CREATE OR REPLACE FUNCTION public.protect_inquiry_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    caller_role TEXT;
    is_admin BOOLEAN;
    is_coord BOOLEAN;
BEGIN
    IF auth.uid() IS NOT NULL THEN
        caller_role := public.get_user_role(auth.uid());
        is_admin := (COALESCE(caller_role, 'student') = 'admin');
        is_coord := COALESCE(public.is_approved_coordinator(auth.uid(), OLD.university_id), FALSE);

        -- Immutability: Neither students nor coordinators can modify primary key, ownership, or target university
        IF NOT is_admin THEN
            IF NEW.id IS DISTINCT FROM OLD.id THEN
                RAISE EXCEPTION 'Security Violation: Inquiry id cannot be modified.';
            END IF;
            IF NEW.student_id IS DISTINCT FROM OLD.student_id THEN
                RAISE EXCEPTION 'Security Violation: Inquiry student ownership cannot be changed.';
            END IF;
            IF NEW.university_id IS DISTINCT FROM OLD.university_id THEN
                RAISE EXCEPTION 'Security Violation: Inquiry target university cannot be changed.';
            END IF;
            IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
                NEW.created_at := OLD.created_at;
            END IF;
        END IF;

        -- Students cannot alter workflow status
        IF NOT is_admin AND NOT is_coord THEN
            IF NEW.status IS DISTINCT FROM OLD.status THEN
                RAISE EXCEPTION 'Security Violation: Students cannot alter inquiry status.';
            END IF;
        END IF;

        -- Coordinators cannot alter original student question (communication occurs in inquiry_messages)
        IF is_coord AND NOT is_admin THEN
            IF NEW.subject IS DISTINCT FROM OLD.subject THEN
                RAISE EXCEPTION 'Security Violation: Coordinators cannot alter inquiry subject.';
            END IF;
            IF NEW.message IS DISTINCT FROM OLD.message THEN
                RAISE EXCEPTION 'Security Violation: Coordinators cannot alter student inquiry message.';
            END IF;
        END IF;
    END IF;

    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_inquiry_fields ON public.inquiries;
CREATE TRIGGER trg_protect_inquiry_fields
    BEFORE UPDATE ON public.inquiries
    FOR EACH ROW EXECUTE FUNCTION public.protect_inquiry_fields();


-- 5.3 Coordinator Application Lifecycle Trigger (Null-Safe)
-- Allows administrators to review, approve, and reject applications with automatic audit capture.
-- Forbids applicants from self-approving, altering user_id, university_id, or audit fields.
-- Permits applicant resubmission only when previous status was 'rejected', resetting status to 'pending'.
CREATE OR REPLACE FUNCTION public.protect_coordinator_application()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    is_admin BOOLEAN := FALSE;
BEGIN
    IF auth.uid() IS NULL THEN
        -- Direct database superuser/migration session
        is_admin := TRUE;
    ELSE
        is_admin := (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');
    END IF;

    -- Case 1: Administrator Review Workflow
    IF is_admin THEN
        IF TG_OP = 'UPDATE' THEN
            -- Automatically record review audit fields if admin transitions status
            IF NEW.status IN ('approved', 'rejected') AND OLD.status IS DISTINCT FROM NEW.status THEN
                NEW.reviewed_by := COALESCE(NEW.reviewed_by, auth.uid());
                NEW.reviewed_at := COALESCE(NEW.reviewed_at, now());
            END IF;
        END IF;
        RETURN NEW;
    END IF;

    -- Case 2: Applicant Workflow (Non-Administrator)
    IF TG_OP = 'INSERT' THEN
        IF NEW.user_id IS DISTINCT FROM auth.uid() THEN
            RAISE EXCEPTION 'Security Violation: Cannot submit coordinator application for another user.';
        END IF;
        NEW.status := 'pending';
        NEW.reviewed_by := NULL;
        NEW.reviewed_at := NULL;
        NEW.rejection_reason := NULL;
        NEW.created_at := now();

    ELSIF TG_OP = 'UPDATE' THEN
        -- Prevent tampering with primary key id
        IF NEW.id IS DISTINCT FROM OLD.id THEN
            RAISE EXCEPTION 'Security Violation: Application id cannot be changed.';
        END IF;
        -- Prevent reassigning application to another user
        IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
            RAISE EXCEPTION 'Security Violation: Application user_id cannot be changed.';
        END IF;
        -- Prevent changing target university on an existing application
        IF NEW.university_id IS DISTINCT FROM OLD.university_id THEN
            RAISE EXCEPTION 'Security Violation: Target university cannot be changed on an existing application. Submit a new application instead.';
        END IF;
        -- Prevent tampering with creation timestamp
        IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
            NEW.created_at := OLD.created_at;
        END IF;

        -- Applicants can ONLY update if their previous application was rejected
        IF OLD.status IS DISTINCT FROM 'rejected' THEN
            RAISE EXCEPTION 'Security Violation: Only rejected applications may be resubmitted. Current status is %.', OLD.status;
        END IF;

        -- Resubmitted application MUST transition back to 'pending'
        IF NEW.status IS DISTINCT FROM 'pending' THEN
            RAISE EXCEPTION 'Security Violation: Resubmitted applications must transition to pending status.';
        END IF;

        -- Reset review audit fields on resubmission
        NEW.reviewed_by := NULL;
        NEW.reviewed_at := NULL;
        NEW.rejection_reason := NULL;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_coordinator_application ON public.coordinator_profiles;
CREATE TRIGGER trg_protect_coordinator_application
    BEFORE INSERT OR UPDATE ON public.coordinator_profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_coordinator_application();


-- 5.4 Automated Registration Trigger: New User -> Profile (Student Only)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        'student' -- Explicitly hardcoded. Privileges require administrator approval.
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;
    RETURN new;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin, service_role;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 5.5 Initial Administrator Bootstrap Stored Procedure (Concurrency-Safe)
-- Uses transactional advisory locks (pg_advisory_xact_lock) to prevent race conditions.
-- Fails automatically if any administrator already exists, preventing post-initial abuse.
CREATE OR REPLACE PROCEDURE public.bootstrap_initial_admin(target_email TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    -- Acquire exclusive transactional advisory lock on bootstrap key to prevent concurrent execution
    PERFORM pg_advisory_xact_lock(hashtext('uniglobe_admin_bootstrap_lock'));

    -- Security Check: Lock procedure if an admin already exists
    IF EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') THEN
        RAISE EXCEPTION 'Bootstrap Denied: An administrator already exists. Subsequent administrators must be promoted by existing admins.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE email = target_email) THEN
        RAISE EXCEPTION 'Bootstrap Denied: No profile found for email %. User must create an account first.', target_email;
    END IF;

    UPDATE public.profiles
    SET role = 'admin'
    WHERE email = target_email;

    RAISE NOTICE 'Administrator Bootstrap Succeeded: % is now designated as initial administrator.', target_email;
END;
$$;

-- Restrict bootstrap procedure to database superusers only
REVOKE EXECUTE ON PROCEDURE public.bootstrap_initial_admin(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON PROCEDURE public.bootstrap_initial_admin(TEXT) FROM authenticated;
REVOKE EXECUTE ON PROCEDURE public.bootstrap_initial_admin(TEXT) FROM anon;
GRANT EXECUTE ON PROCEDURE public.bootstrap_initial_admin(TEXT) TO postgres, service_role;


-- ============================================================================
-- SECTION 6: ROW LEVEL SECURITY (RLS) POLICIES & DEPLOYMENT VERIFICATION
-- ============================================================================

-- Enable RLS across all 10 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coordinator_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiry_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.country_guides ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- AUDITED TARGETED POLICY PURGE & PERMISSIVE COMBINATION AUDIT
-- Drops only UniGlobe-managed policies and known conflicting legacy templates.
-- Audits and preserves external/custom administrator policies, raising high-priority
-- warnings if any preserved PERMISSIVE policy on private tables has broad access
-- (qual = true or broad role grants) that could bypass UniGlobe rules via OR logic.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    pol RECORD;
    uniglobe_policy_names TEXT[] := ARRAY[
        'Users can view own profile',
        'Profiles viewable by everyone',
        'Public profiles are viewable by everyone',
        'Enable read access for all users',
        'Admins have full access to profiles',
        'Coordinators can view applicant profiles',
        'Users can update own profile fields',
        'Universities viewable by everyone',
        'Approved coordinators can update assigned university',
        'Admins have full access to universities',
        'Users can view their own coordinator application',
        'Users can submit pending coordinator application',
        'Users can resubmit rejected coordinator application',
        'Admins have full access to coordinator profiles',
        'Programs viewable by everyone',
        'Approved coordinators can manage programs for assigned university',
        'Admins have full access to programs',
        'Students can view and manage own wishlists',
        'Students can view own inquiries',
        'Students can submit initial inquiries',
        'Approved coordinators can view university inquiries',
        'Approved coordinators can update inquiry status',
        'Admins have full access to inquiries',
        'Inquiry participants can view messages',
        'Inquiry participants can send messages',
        'Admins have full access to inquiry messages',
        'Approved reviews viewable by everyone',
        'Students can submit pending reviews',
        'Admins have full access to reviews',
        'Scholarships viewable by everyone',
        'Admins have full access to scholarships',
        'Country guides viewable by everyone',
        'Admins have full access to country guides'
    ];
BEGIN
    -- 1. Inspect and audit external policies that are preserved
    FOR pol IN
        SELECT tablename, policyname, cmd, permissive, roles::text as roles_str, qual, with_check
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN (
              'profiles', 'universities', 'coordinator_profiles', 
              'programs', 'wishlists', 'inquiries', 'inquiry_messages', 
              'reviews', 'scholarships', 'country_guides'
          )
          AND policyname != ALL(uniglobe_policy_names)
    LOOP
        -- Check if preserved policy is PERMISSIVE and has overly broad conditions on sensitive tables:
        -- For SELECT/UPDATE/DELETE/ALL: qual is 'true'
        -- For INSERT: with_check is 'true' or NULL (unrestricted)
        IF pol.permissive = 'PERMISSIVE' 
           AND (
               (pol.cmd IN ('SELECT', 'UPDATE', 'DELETE', 'ALL') AND (pol.qual = 'true' OR pol.qual ILIKE '%true%'))
               OR
               (pol.cmd = 'INSERT' AND (pol.with_check IS NULL OR pol.with_check = 'true' OR pol.with_check ILIKE '%true%'))
           )
           AND pol.tablename IN ('profiles', 'coordinator_profiles', 'inquiries', 'inquiry_messages', 'reviews')
        THEN
            RAISE WARNING 'SECURITY CONFLICT WARNING: Preserved policy "%" on table "public.%" grants open access (cmd: %, qual: %, with_check: %). Because PostgreSQL combines PERMISSIVE policies using OR, this external policy bypasses UniGlobe restrictions! Action required: drop or alter this policy.',
                pol.policyname, pol.tablename, pol.cmd, pol.qual, pol.with_check;
        ELSE
            RAISE NOTICE 'Policy Audit Notice: Preserving external policy "%" on table "public.%" (cmd: %, permissive: %, roles: %). Verify it aligns with UniGlobe RBAC.',
                pol.policyname, pol.tablename, pol.cmd, pol.permissive, pol.roles_str;
        END IF;
    END LOOP;

    -- 2. Drop only known conflicting templates and managed UniGlobe policies being refreshed
    FOR pol IN
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND policyname = ANY(uniglobe_policy_names)
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;
END $$;


-- ----------------------------------------------------------------------------
-- 6.1 Policies: public.profiles (PRIVACY-HARDENED & NULL-SAFE)
-- 
-- PRIVACY PROTECTION:
-- Students can ONLY view their own private profile (email, phone, GPA, test scores).
-- Administrators can view all profiles for user management.
-- Approved Coordinators can view applicant profiles for students who messaged them.
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (auth.uid() = id);

CREATE POLICY "Admins have full access to profiles"
    ON public.profiles FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');

CREATE POLICY "Coordinators can view applicant profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (
        id IN (
            SELECT i.student_id FROM public.inquiries i
            WHERE public.is_approved_coordinator(auth.uid(), i.university_id)
        )
    );

CREATE POLICY "Users can update own profile fields"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);


-- ----------------------------------------------------------------------------
-- 6.2 Policies: public.universities (NULL-SAFE)
-- ----------------------------------------------------------------------------
CREATE POLICY "Universities viewable by everyone"
    ON public.universities FOR SELECT
    USING (true);

CREATE POLICY "Approved coordinators can update assigned university"
    ON public.universities FOR UPDATE
    TO authenticated
    USING (public.is_approved_coordinator(auth.uid(), id))
    WITH CHECK (public.is_approved_coordinator(auth.uid(), id));

CREATE POLICY "Admins have full access to universities"
    ON public.universities FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');


-- ----------------------------------------------------------------------------
-- 6.3 Policies: public.coordinator_profiles (NULL-SAFE)
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view their own coordinator application"
    ON public.coordinator_profiles FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

CREATE POLICY "Users can submit pending coordinator application"
    ON public.coordinator_profiles FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid() AND status = 'pending');

CREATE POLICY "Users can resubmit rejected coordinator application"
    ON public.coordinator_profiles FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid() AND status = 'rejected')
    WITH CHECK (
        user_id = auth.uid() AND 
        status = 'pending'
    );

CREATE POLICY "Admins have full access to coordinator profiles"
    ON public.coordinator_profiles FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');


-- ----------------------------------------------------------------------------
-- 6.4 Policies: public.programs (NULL-SAFE)
-- ----------------------------------------------------------------------------
CREATE POLICY "Programs viewable by everyone"
    ON public.programs FOR SELECT
    USING (true);

CREATE POLICY "Approved coordinators can manage programs for assigned university"
    ON public.programs FOR ALL
    TO authenticated
    USING (public.is_approved_coordinator(auth.uid(), university_id))
    WITH CHECK (public.is_approved_coordinator(auth.uid(), university_id));

CREATE POLICY "Admins have full access to programs"
    ON public.programs FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');


-- ----------------------------------------------------------------------------
-- 6.5 Policies: public.wishlists
-- ----------------------------------------------------------------------------
CREATE POLICY "Students can view and manage own wishlists"
    ON public.wishlists FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);


-- ----------------------------------------------------------------------------
-- 6.6 Policies: public.inquiries (WORKFLOW-HARDENED & NULL-SAFE)
-- ----------------------------------------------------------------------------
CREATE POLICY "Students can view own inquiries"
    ON public.inquiries FOR SELECT
    TO authenticated
    USING (auth.uid() = student_id);

CREATE POLICY "Students can submit initial inquiries"
    ON public.inquiries FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = student_id AND
        status IN ('submitted', 'pending')
    );

CREATE POLICY "Approved coordinators can view university inquiries"
    ON public.inquiries FOR SELECT
    TO authenticated
    USING (public.is_approved_coordinator(auth.uid(), university_id));

CREATE POLICY "Approved coordinators can update inquiry status"
    ON public.inquiries FOR UPDATE
    TO authenticated
    USING (public.is_approved_coordinator(auth.uid(), university_id))
    WITH CHECK (public.is_approved_coordinator(auth.uid(), university_id));

CREATE POLICY "Admins have full access to inquiries"
    ON public.inquiries FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');


-- ----------------------------------------------------------------------------
-- 6.7 Policies: public.inquiry_messages (WITH ADMIN OVERSIGHT & NULL-SAFE)
-- ----------------------------------------------------------------------------
CREATE POLICY "Inquiry participants can view messages"
    ON public.inquiry_messages FOR SELECT
    TO authenticated
    USING (
        sender_id = auth.uid() OR
        inquiry_id IN (
            SELECT id FROM public.inquiries WHERE student_id = auth.uid()
            UNION
            SELECT i.id FROM public.inquiries i
            WHERE public.is_approved_coordinator(auth.uid(), i.university_id)
        )
    );

CREATE POLICY "Inquiry participants can send messages"
    ON public.inquiry_messages FOR INSERT
    TO authenticated
    WITH CHECK (
        sender_id = auth.uid() AND
        inquiry_id IN (
            SELECT id FROM public.inquiries WHERE student_id = auth.uid()
            UNION
            SELECT i.id FROM public.inquiries i
            WHERE public.is_approved_coordinator(auth.uid(), i.university_id)
        )
    );

CREATE POLICY "Admins have full access to inquiry messages"
    ON public.inquiry_messages FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');


-- ----------------------------------------------------------------------------
-- 6.8 Policies: public.reviews (MODERATION-ENFORCED & NULL-SAFE)
-- ----------------------------------------------------------------------------
CREATE POLICY "Approved reviews viewable by everyone"
    ON public.reviews FOR SELECT
    USING (is_approved = true);

CREATE POLICY "Students can submit pending reviews"
    ON public.reviews FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = student_id AND 
        is_approved = false
    );

CREATE POLICY "Admins have full access to reviews"
    ON public.reviews FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');


-- ----------------------------------------------------------------------------
-- 6.9 Policies: public.scholarships & country_guides (NULL-SAFE)
-- ----------------------------------------------------------------------------
CREATE POLICY "Scholarships viewable by everyone"
    ON public.scholarships FOR SELECT
    USING (true);

CREATE POLICY "Admins have full access to scholarships"
    ON public.scholarships FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');

CREATE POLICY "Country guides viewable by everyone"
    ON public.country_guides FOR SELECT
    USING (true);

CREATE POLICY "Admins have full access to country guides"
    ON public.country_guides FOR ALL
    TO authenticated
    USING (COALESCE(public.get_user_role(auth.uid()), 'student') = 'admin');


-- ----------------------------------------------------------------------------
-- 6.10 AUTOMATED RLS GRANULAR CRUD DEPLOYMENT VERIFICATION
-- Validates:
-- 1. Row Level Security is active on all 10 tables.
-- 2. All 27 required policies exist with the exact expected command (SELECT, INSERT, UPDATE, ALL).
-- 3. Audits for any remaining broad external PERMISSIVE policies (qual = true) that could bypass RBAC.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    required_tables TEXT[] := ARRAY[
        'profiles', 'universities', 'coordinator_profiles', 
        'programs', 'wishlists', 'inquiries', 'inquiry_messages', 
        'reviews', 'scholarships', 'country_guides'
    ];
    tbl TEXT;
    table_rls_enabled BOOLEAN;
    rec RECORD;
    missing_count INT := 0;
    broad_perm_count INT := 0;
BEGIN
    -- 1. Verify RLS is enabled on all 10 tables
    FOREACH tbl IN ARRAY required_tables LOOP
        SELECT c.relrowsecurity INTO table_rls_enabled
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relname = tbl;

        IF table_rls_enabled IS NOT TRUE THEN
            RAISE EXCEPTION 'RLS Deployment Verification Failed: Table public.% does not have row security enabled.', tbl;
        END IF;
    END LOOP;

    -- 2. Verify all required UniGlobe policies exist with their expected CRUD commands
    FOR rec IN 
        SELECT v.tablename, v.policyname, v.expected_cmd
        FROM (VALUES
            -- public.profiles: Student SELECT/UPDATE, Admin ALL, Coordinator SELECT
            ('profiles', 'Users can view own profile', 'SELECT'),
            ('profiles', 'Users can update own profile fields', 'UPDATE'),
            ('profiles', 'Coordinators can view applicant profiles', 'SELECT'),
            ('profiles', 'Admins have full access to profiles', 'ALL'),

            -- public.universities: Public SELECT, Coordinator UPDATE, Admin ALL
            ('universities', 'Universities viewable by everyone', 'SELECT'),
            ('universities', 'Approved coordinators can update assigned university', 'UPDATE'),
            ('universities', 'Admins have full access to universities', 'ALL'),

            -- public.coordinator_profiles: Applicant SELECT/INSERT/UPDATE, Admin ALL
            ('coordinator_profiles', 'Users can view their own coordinator application', 'SELECT'),
            ('coordinator_profiles', 'Users can submit pending coordinator application', 'INSERT'),
            ('coordinator_profiles', 'Users can resubmit rejected coordinator application', 'UPDATE'),
            ('coordinator_profiles', 'Admins have full access to coordinator profiles', 'ALL'),

            -- public.programs: Public SELECT, Coordinator ALL, Admin ALL
            ('programs', 'Programs viewable by everyone', 'SELECT'),
            ('programs', 'Approved coordinators can manage programs for assigned university', 'ALL'),
            ('programs', 'Admins have full access to programs', 'ALL'),

            -- public.wishlists: Student ALL (covers SELECT, INSERT, UPDATE, DELETE)
            ('wishlists', 'Students can view and manage own wishlists', 'ALL'),

            -- public.inquiries: Student SELECT/INSERT, Coordinator SELECT/UPDATE, Admin ALL
            ('inquiries', 'Students can view own inquiries', 'SELECT'),
            ('inquiries', 'Students can submit initial inquiries', 'INSERT'),
            ('inquiries', 'Approved coordinators can view university inquiries', 'SELECT'),
            ('inquiries', 'Approved coordinators can update inquiry status', 'UPDATE'),
            ('inquiries', 'Admins have full access to inquiries', 'ALL'),

            -- public.inquiry_messages: Participant SELECT/INSERT, Admin ALL
            ('inquiry_messages', 'Inquiry participants can view messages', 'SELECT'),
            ('inquiry_messages', 'Inquiry participants can send messages', 'INSERT'),
            ('inquiry_messages', 'Admins have full access to inquiry messages', 'ALL'),

            -- public.reviews: Public SELECT (moderated), Student INSERT (pending), Admin ALL
            ('reviews', 'Approved reviews viewable by everyone', 'SELECT'),
            ('reviews', 'Students can submit pending reviews', 'INSERT'),
            ('reviews', 'Admins have full access to reviews', 'ALL'),

            -- public.scholarships: Public SELECT, Admin ALL
            ('scholarships', 'Scholarships viewable by everyone', 'SELECT'),
            ('scholarships', 'Admins have full access to scholarships', 'ALL'),

            -- public.country_guides: Public SELECT, Admin ALL
            ('country_guides', 'Country guides viewable by everyone', 'SELECT'),
            ('country_guides', 'Admins have full access to country guides', 'ALL')
        ) AS v(tablename, policyname, expected_cmd)
        LEFT JOIN pg_policies p 
          ON p.schemaname = 'public' 
         AND p.tablename = v.tablename 
         AND p.policyname = v.policyname 
         AND p.cmd = v.expected_cmd
        WHERE p.policyname IS NULL
    LOOP
        missing_count := missing_count + 1;
        RAISE WARNING 'RLS Verification Failure: Missing required policy "%" (expected cmd: %) on table "public.%".', 
            rec.policyname, rec.expected_cmd, rec.tablename;
    END LOOP;

    IF missing_count > 0 THEN
        RAISE EXCEPTION 'RLS Deployment Verification Failed: % required security policies are missing or misconfigured.', missing_count;
    END IF;

    -- 3. Check for any remaining overly broad external PERMISSIVE policies that could bypass security via OR
    FOR rec IN
        SELECT tablename, policyname, cmd, permissive, roles::text as roles_str, qual, with_check
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('profiles', 'coordinator_profiles', 'inquiries', 'inquiry_messages', 'reviews')
          AND permissive = 'PERMISSIVE'
          AND (
              (cmd IN ('SELECT', 'UPDATE', 'DELETE', 'ALL') AND (qual = 'true' OR qual ILIKE '%true%'))
              OR
              (cmd = 'INSERT' AND (with_check IS NULL OR with_check = 'true' OR with_check ILIKE '%true%'))
          )
          AND policyname NOT IN (
              SELECT v.policyname FROM (VALUES
                  ('Users can view own profile'),
                  ('Users can update own profile fields'),
                  ('Coordinators can view applicant profiles'),
                  ('Admins have full access to profiles'),
                  ('Users can view their own coordinator application'),
                  ('Users can submit pending coordinator application'),
                  ('Users can resubmit rejected coordinator application'),
                  ('Admins have full access to coordinator profiles'),
                  ('Students can view own inquiries'),
                  ('Students can submit initial inquiries'),
                  ('Approved coordinators can view university inquiries'),
                  ('Approved coordinators can update inquiry status'),
                  ('Admins have full access to inquiries'),
                  ('Inquiry participants can view messages'),
                  ('Inquiry participants can send messages'),
                  ('Admins have full access to inquiry messages'),
                  ('Approved reviews viewable by everyone'),
                  ('Students can submit pending reviews'),
                  ('Admins have full access to reviews')
              ) AS v(policyname)
          )
    LOOP
        broad_perm_count := broad_perm_count + 1;
        RAISE WARNING 'SECURITY AUDIT WARNING: Table public.% has an overly permissive external policy "%" (cmd: %, qual: %, with_check: %). Because PostgreSQL evaluates PERMISSIVE policies with OR, this policy will grant access regardless of UniGlobe rules! Manual review required.',
            rec.tablename, rec.policyname, rec.cmd, rec.qual, rec.with_check;
    END LOOP;

    IF broad_perm_count > 0 THEN
        RAISE NOTICE 'RLS Verification Advisory: % overly permissive external policies were detected. RLS policies are deployed, but security depends on reviewing and dropping conflicting external policies.', broad_perm_count;
    ELSE
        RAISE NOTICE 'RLS Deployment Verification Succeeded: All 10 tables have Row Level Security active, all 27 required policies verified, and no conflicting broad external policies detected.';
    END IF;
END $$;


-- ============================================================================
-- SECTION 7: OPTIONAL SAMPLE SEED DATA (ILLUSTRATIVE ACADEMIC BENCHMARKS ONLY)
-- 
-- IMPORTANT ACADEMIC EVALUATION NOTICE:
-- The tuition figures, living costs, rankings, visa rules, and eligibility
-- criteria contained below are representative illustrative benchmarks curated
-- strictly for B.Tech project evaluation and software testing.
-- They do NOT constitute official admissions advice or certified immigration rules.
--
-- Repeatable execution guaranteed via ON CONFLICT DO NOTHING.
-- ============================================================================

INSERT INTO public.universities (
    name, short_name, slug, country, city, qs_ranking, the_ranking,
    type, currency, overview, annual_tuition, cover_image,
    degrees_offered, popular_programs, acceptance_rate, avg_living_cost_annual,
    min_ielts, min_gpa, post_study_work, is_verified
) VALUES
(
    'Massachusetts Institute of Technology (MIT)',
    'MIT',
    'mit',
    'United States',
    'Cambridge, Massachusetts',
    1, 3,
    'Private',
    'USD',
    'Illustrative Benchmark: A world-renowned private research university with world-leading engineering and computing labs.',
    '$59,750',
    'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80',
    ARRAY['Bachelors', 'Masters', 'Doctorate'],
    ARRAY['Computer Science & AI', 'Mechanical Engineering', 'Physics & Mathematics', 'Economics'],
    4.0,
    21000.00,
    7.5,
    '3.8 / 4.0',
    'Illustrative: Up to 36 months OPT (STEM eligible)',
    true
),
(
    'University of Oxford',
    'Oxford',
    'oxford',
    'United Kingdom',
    'Oxford, England',
    3, 1,
    'Public',
    'GBP',
    'Illustrative Benchmark: The oldest university in the English-speaking world, featuring a unique collegiate system and historic global prestige.',
    '£36,500',
    'https://images.unsplash.com/photo-1590012314607-cda9d9b699ae?w=800&auto=format&fit=crop&q=80',
    ARRAY['Bachelors', 'Masters', 'Doctorate'],
    ARRAY['Philosophy, Politics & Economics', 'Computer Science', 'Medicine', 'Law'],
    14.0,
    15000.00,
    7.5,
    '3.7 / 4.0',
    'Illustrative: 2-Year UK Graduate Route Visa',
    true
),
(
    'Technical University of Munich (TUM)',
    'TUM',
    'tum-munich',
    'Germany',
    'Munich, Bavaria',
    28, 30,
    'Public',
    'EUR',
    'Illustrative Benchmark: A leading European technical university offering highly affordable, world-class education tightly integrated with Germany’s industrial giants.',
    '€3,000',
    'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?w=800&auto=format&fit=crop&q=80',
    ARRAY['Bachelors', 'Masters', 'Doctorate'],
    ARRAY['Informatics & Data Science', 'Automotive Engineering', 'Biotechnology', 'Management & Tech'],
    25.0,
    12500.00,
    6.5,
    '3.2 / 4.0',
    'Illustrative: 18-Month Job Seeker Permit (EU Blue Card path)',
    true
),
(
    'The University of Melbourne',
    'UniMelb',
    'unimelb',
    'Australia',
    'Melbourne, Victoria',
    13, 37,
    'Public',
    'AUD',
    'Illustrative Benchmark: Australia’s top-ranked comprehensive university, located in one of the world’s most livable cities, renowned for research innovation.',
    'A$45,000',
    'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80',
    ARRAY['Bachelors', 'Masters', 'Doctorate'],
    ARRAY['Master of Information Technology', 'Biomedical Science', 'Finance & Accounting', 'Architecture'],
    35.0,
    23000.00,
    6.5,
    '3.0 / 4.0',
    'Illustrative: 2 to 4 Years Subclass 485 Graduate Visa',
    true
),
(
    'Sorbonne University',
    'Sorbonne',
    'sorbonne',
    'France',
    'Paris, Île-de-France',
    59, 90,
    'Public',
    'EUR',
    'Illustrative Benchmark: A multidisciplinary research power situated in Paris, providing affordable European university fees and rich cultural immersion.',
    '€3,800',
    'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&auto=format&fit=crop&q=80',
    ARRAY['Bachelors', 'Masters', 'Doctorate'],
    ARRAY['Computational Physics', 'Literature & Linguistics', 'Marine Biology', 'Mathematics'],
    20.0,
    13800.00,
    6.5,
    '3.2 / 4.0',
    'Illustrative: 12 to 24-Month APS Post-Study Permit',
    true
),
(
    'University of Auckland',
    'UoA',
    'auckland',
    'New Zealand',
    'Auckland, North Island',
    68, 150,
    'Public',
    'NZD',
    'Illustrative Benchmark: New Zealand’s leading research institution, celebrated for inclusive multicultural campus life, safety, and coastal outdoor lifestyle.',
    'NZ$42,000',
    'https://images.unsplash.com/photo-1589802829985-817e51171b92?w=800&auto=format&fit=crop&q=80',
    ARRAY['Bachelors', 'Masters', 'Doctorate'],
    ARRAY['Software Engineering', 'Environmental Science', 'Commercial Law', 'Public Health'],
    45.0,
    21000.00,
    6.0,
    '3.0 / 4.0',
    'Illustrative: Up to 3-Year Post Study Work Visa (PSWV)',
    true
)
ON CONFLICT (slug) DO NOTHING;

-- Country Guides Illustrative Benchmark Data
INSERT INTO public.country_guides (
    country, currency_code, avg_monthly_living_cost,
    post_study_work_visa, part_time_work_rules, popular_cities, overview
) VALUES
(
    'United States',
    'USD',
    1750.00,
    'Illustrative Benchmark: OPT (Optional Practical Training) provides 12 months, plus a 24-month extension for qualifying STEM degree holders (up to 3 years total).',
    'Illustrative Benchmark: Up to 20 hours per week on-campus during academic terms; full-time during official annual vacations.',
    ARRAY['Boston', 'New York', 'San Francisco', 'Chicago', 'Austin'],
    'Illustrative Benchmark: Home to leading research universities and global tech hubs with competitive graduate career prospects.'
),
(
    'United Kingdom',
    'GBP',
    1375.00,
    'Illustrative Benchmark: Graduate Route Visa allows up to 2 years of unrestricted post-study employment (3 years for PhD graduates).',
    'Illustrative Benchmark: Up to 20 hours per week during term time for degree-level studies; full-time during semester breaks.',
    ARRAY['London', 'Oxford', 'Manchester', 'Edinburgh', 'Bristol'],
    'Illustrative Benchmark: Historic institutions with 1-year master programs and globally respected academic credentials.'
),
(
    'Germany',
    'EUR',
    950.00,
    'Illustrative Benchmark: 18-month job seeker residence permit post-graduation to secure degree-relevant employment leading to an EU Blue Card.',
    'Illustrative Benchmark: 140 full days or 280 half days per calendar year under German student immigration regulations.',
    ARRAY['Munich', 'Berlin', 'Aachen', 'Heidelberg', 'Stuttgart'],
    'Illustrative Benchmark: World-renowned for engineering and science with minimal or zero tuition fees at public universities.'
),
(
    'Australia',
    'AUD',
    1850.00,
    'Illustrative Benchmark: Temporary Graduate Visa (Subclass 485) offering 2 to 4 years post-study work depending on qualification level and regional campus location.',
    'Illustrative Benchmark: Up to 48 hours per fortnight during study semesters; unrestricted hours during semester holidays.',
    ARRAY['Melbourne', 'Sydney', 'Brisbane', 'Perth', 'Adelaide'],
    'Illustrative Benchmark: High standard of living, welcoming multicultural campuses, and strong post-study regional incentives.'
),
(
    'France',
    'EUR',
    1150.00,
    'Illustrative Benchmark: APS / Recépissé allows master graduates 12 to 24 months to find employment or launch an enterprise.',
    'Illustrative Benchmark: Allowed to work up to 964 hours per year (approximately 60% of official full-time French work hours).',
    ARRAY['Paris', 'Lyon', 'Toulouse', 'Grenoble', 'Bordeaux'],
    'Illustrative Benchmark: Exceptional cultural experience, affordable tuition rates, and state-subsidized student housing (CAF).'
),
(
    'New Zealand',
    'NZD',
    1700.00,
    'Illustrative Benchmark: Post-Study Work Visa (PSWV) grants up to 3 years depending on the level of qualification and study duration in NZ.',
    'Illustrative Benchmark: Up to 20 hours per week during term time and 40 hours per week during scheduled holiday periods.',
    ARRAY['Auckland', 'Wellington', 'Christchurch', 'Dunedin'],
    'Illustrative Benchmark: Safe, scenic, student-friendly cities offering world-class research and quality of life.'
)
ON CONFLICT (country) DO NOTHING;
