-- Least-privilege role for the running app. Run once as the database owner
-- AFTER `npm run db:migrate`, and again after migrations that add tables.
-- Replace the password, then use this role's connection string as DATABASE_URL.

-- CREATE ROLE christwear_app LOGIN PASSWORD 'change-me-long-random';

GRANT CONNECT ON DATABASE neondb TO christwear_app;          -- your database name
GRANT USAGE ON SCHEMA public TO christwear_app;

-- Read and write rows, but never DROP/ALTER/TRUNCATE and never DELETE.
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO christwear_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO christwear_app;

-- The one exception: the daily cleanup removes photos uploaded but never saved onto a design.
GRANT DELETE ON images TO christwear_app;

-- Migrations history is the owner's business only.
REVOKE ALL ON SCHEMA drizzle FROM christwear_app;
