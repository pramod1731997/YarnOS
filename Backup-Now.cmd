@echo off
cd /d "%~dp0"
if defined YARNOS_BACKUP_MIRROR_DIR echo Mirroring verified backups to the configured secondary directory.
node server\start.mjs backup
pause
