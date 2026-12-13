# Neon PostgreSQL backup and restore (Windows)

This procedure writes backups to the operator's Documents folder, not the repository. Neon Free has a short restore history and does not provide scheduled snapshots, so keep independent `pg_dump` backups and verify restores periodically.

## Prerequisites

- Install PostgreSQL command-line tools matching or newer than the Neon server version, including `pg_dump` and `pg_restore`.
- From the Neon Console, note the database host, database name, and role. Use the pooled connection only if the selected client operation supports it; direct host is recommended for `pg_dump`.
- Keep the database password in the Windows PostgreSQL password file, not in this repository or a command line.

Create `%APPDATA%\postgresql\pgpass.conf` with one line:

```text
<host>:5432:<database>:<role>:<password>
```

Restrict the file to the current Windows user:

```powershell
$pgpass = Join-Path $env:APPDATA 'postgresql\pgpass.conf'
icacls $pgpass /inheritance:r
icacls $pgpass /grant:r "$($env:USERDOMAIN)\$($env:USERNAME):(R,W)"
```

Create and protect this file yourself. Do not paste the password into chat, Git, PowerShell history, or a scheduled-task argument.

## Create a backup

Run in PowerShell after replacing the non-secret connection identifiers:

```powershell
$env:PGPASSFILE = Join-Path $env:APPDATA 'postgresql\pgpass.conf'
$env:PGSSLMODE = 'require'
$hostName = '<host>'
$database = '<database>'
$role = '<role>'
$backupDir = Join-Path $env:USERPROFILE 'Documents\MailPulseBackups\Neon'
$timestamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
$backupFile = Join-Path $backupDir "mailpulse-$timestamp.dump"

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
pg_dump --host=$hostName --port=5432 --username=$role --dbname=$database --no-owner --format=custom --file=$backupFile
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }
Get-FileHash -Algorithm SHA256 $backupFile
```

Schedule this command weekly in Windows Task Scheduler only after a manual run succeeds. Configure the task to run as the same Windows user who owns `pgpass.conf`; do not store the database password in the task definition. Keep the backup folder on an encrypted, access-controlled local drive and copy a second encrypted copy to a separate safe location. Monitor free disk space and Neon quota. The repository ignores `/backups/neon/`, but this procedure deliberately stores backups outside the repository.

## Verify and restore safely

Inspect the archive's table of contents without changing a database:

```powershell
pg_restore --list '<path-to-backup.dump>'
```

For a restore test, restore into a newly created, empty local PostgreSQL database (never the live Neon database):

```powershell
pg_restore --host=localhost --port=5432 --username=<local-role> --dbname=<empty-test-database> --no-owner --exit-on-error '<path-to-backup.dump>'
```

Then connect to that test database and verify the expected schema, row counts, and representative records without exposing email content in logs. Record the backup timestamp and restore-test result. Never use `--clean` against a live or non-empty database.

## Free-plan limitations

Neon's published Free plan limits include 1 GB of PostgreSQL storage per project, 100 CU-hours per project per month, and 5 GB of public egress per project per month. Compute scales to zero after inactivity. Instant restore/history is limited to six hours (and a 1 GB change-history cap); scheduled snapshots are not included. Quota exhaustion can interrupt service. This local backup procedure is not a substitute for provider-managed PITR, an off-site backup policy, or a successful restore drill.
