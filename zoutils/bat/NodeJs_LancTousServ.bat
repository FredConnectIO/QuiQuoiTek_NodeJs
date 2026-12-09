@echo off
setlocal
set "resultat=0"

call :lancer "C:\PARTAGE\GitHub\QuiQuoiTek_NodeJs\zoutils\QQT_LanceurServeur.bat"
call :lancer "C:\PARTAGE\GitHub\compotext_nodejs\CMPTXT_lanceur.bat"
call :lancer "C:\PARTAGE\GitHub\Diaporama_NodeJs\zOutils\Diapo_lanceur.bat"

exit /b %resultat%

:lancer
if not exist "%~1" (
    >&2 echo Lanceur introuvable : "%~1"
    set "resultat=1"
    exit /b 1
)

start "%~n1" /d "%~dp1." "%ComSpec%" /d /c call "%~1"
if errorlevel 1 set "resultat=1"
exit /b
