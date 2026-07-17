# Local dev database helper (Windows, portable PostgreSQL binaries).
# Usage: .\scripts\dev-db.ps1 start|stop|status
# Self-hosters in production should use docker/docker-compose.yml instead.

param([ValidateSet("start", "stop", "status")] [string]$Action = "start")

$PgBin = "C:\Users\danie\Tools\pgsql\bin"
$DataDir = Join-Path $PSScriptRoot "..\.pgdata"

switch ($Action) {
  "start" { & "$PgBin\pg_ctl.exe" -D $DataDir -l (Join-Path $DataDir "pg.log") start }
  "stop" { & "$PgBin\pg_ctl.exe" -D $DataDir stop }
  "status" { & "$PgBin\pg_ctl.exe" -D $DataDir status }
}
