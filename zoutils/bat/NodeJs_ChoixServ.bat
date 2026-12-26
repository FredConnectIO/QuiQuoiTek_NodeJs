@echo off
setlocal
chcp 65001 >nul

:menu
echo -----
echo Choix du serveur à démarrer
echo 1. QQT (3000)
echo 2. Compotext (3010)
echo 3. Diaporama (3020)
echo 4. GeneList (3030)
echo 0. Quitter
echo ---------
choice /c 12340 /n /m "Votre choix (0-4) : "
set "choix=%errorlevel%"
if "%choix%"=="5" exit /b 0

set "lanceur="
if "%choix%"=="1" set "lanceur=C:\PARTAGE\GitHub\QuiQuoiTek_NodeJs\zoutils\QQT_LanceurServeur.bat"
if "%choix%"=="2" set "lanceur=C:\PARTAGE\GitHub\compotext_nodejs\CMPTXT_lanceur.bat"
if "%choix%"=="3" set "lanceur=C:\PARTAGE\GitHub\Diaporama_NodeJs\zOutils\Diapo_lanceur.bat"
if "%choix%"=="4" set "lanceur=C:\PARTAGE\GitHub\GeneListe_NodeJs\GeneListe_Lanceur.bat"
if not defined lanceur exit /b 1

if not exist "%lanceur%" (
    echo Lanceur introuvable : "%lanceur%"
    goto menu
)

ver >nul
for %%F in ("%lanceur%") do start "Serveur %%~nF" /d "%%~dpF" cmd /c call "%%~fF"
if errorlevel 1 echo Impossible de lancer "%lanceur%".
goto menu
