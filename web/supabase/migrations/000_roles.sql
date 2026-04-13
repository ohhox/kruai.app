-- Supabase required roles
-- ต้องรันก่อน migrations อื่นทั้งหมด (ชื่อไฟล์ขึ้นต้นด้วย 000)

CREATE ROLE anon                NOLOGIN NOINHERIT;
CREATE ROLE authenticated       NOLOGIN NOINHERIT;
CREATE ROLE service_role        NOLOGIN NOINHERIT BYPASSRLS;

-- ⚠️ ตั้ง password จริงตอน deploy — ห้าม commit password ลง version control
-- ตัวอย่าง: CREATE ROLE ... PASSWORD :'auth_password';  (ใช้ psql variable)
CREATE ROLE supabase_auth_admin     NOINHERIT CREATEROLE LOGIN;
CREATE ROLE supabase_storage_admin  NOINHERIT CREATEROLE LOGIN;
CREATE ROLE supabase_replication_admin LOGIN REPLICATION;
CREATE ROLE supabase_read_only_user  LOGIN BYPASSRLS;
CREATE ROLE authenticator           NOINHERIT LOGIN;

GRANT anon              TO authenticator;
GRANT authenticated     TO authenticator;
GRANT service_role      TO authenticator;
GRANT supabase_admin    TO authenticator;

GRANT supabase_admin TO supabase_auth_admin;
GRANT supabase_admin TO supabase_storage_admin;

-- Schemas
CREATE SCHEMA IF NOT EXISTS auth     AUTHORIZATION supabase_auth_admin;
CREATE SCHEMA IF NOT EXISTS storage  AUTHORIZATION supabase_storage_admin;
CREATE SCHEMA IF NOT EXISTS extensions;

GRANT USAGE ON SCHEMA public        TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA extensions    TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA auth          TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA storage       TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public     GRANT ALL ON TABLES    TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public     GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public     GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA extensions GRANT ALL ON TABLES    TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA extensions GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA extensions GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp"  WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pgcrypto"   WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pgjwt"      WITH SCHEMA extensions;
