@echo off
setlocal
cd /d "C:\PARTAGE\GitHub\QuiQuoiTek_NodeJs" || exit /b 1
node zoutils/js/renameExtensions.js %*
set "result=%errorlevel%"
pause
exit /b %result%
