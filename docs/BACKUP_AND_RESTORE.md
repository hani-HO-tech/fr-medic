# Backup and restore

## Status

No Supabase project exists in this workspace. No database or Storage backup has been generated or restore-tested; no backup is claimed to exist.

Supabase Free does not provide the same automated backup capability as paid plans, and database backups do not include Storage objects. Before production data is accepted, the owner must approve a backup destination and retention policy.

## Required procedure

- Create a credential-safe database export procedure and store dumps outside the repository in a restricted location.
- Back up Supabase Storage objects separately and preserve their object paths/metadata.
- Record UTC time, database project identifier, schema migration version, and export result without placing secrets in logs.
- Restore a database dump and Storage sample into a separate test project; verify row counts, foreign keys, RLS, and representative images.
- Record recovery-time and recovery-point expectations, schedule, retention, access controls, and an owner-reviewed restore checklist.

Scripts and retention settings are pending an actual Supabase project and owner-approved backup destination. Do not rely on an untested export as a production backup.