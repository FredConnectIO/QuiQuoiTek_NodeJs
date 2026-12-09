@echo off
setlocal
chcp 65001 >nul

echo -----
echo Choix du serveur à démarrer
echo 1. QQT (3000)
echo 2. Compotext (3010)
echo 3. Diaporama (3020)
echo 4. GeneList (3030)
echo ---------
choice /c 1234 /n /m "Votre choix (1-4) : "
set "choix=%errorlevel%"

set "lanceur="
if "%choix%"=="1" set "lanceur=C:\PARTAGE\GitHub\QuiQuoiTek_NodeJs\zoutils\QQT_LanceurServeur.bat"
if "%choix%"=="2" set "lanceur=C:\PARTAGE\GitHub\compotext_nodejs\CMPTXT_lanceur.bat"
if "%choix%"=="3" set "lanceur=C:\PARTAGE\GitHub\Diaporama_NodeJs\zOutils\Diapo_lanceur.bat"
if "%choix%"=="4" set "lanceur=C:\PARTAGE\GitHub\GeneListe_NodeJs\GeneListe_Lanceur.bat"
if not defined lanceur exit /b 1

if not exist "%lanceur%" (
    echo Lanceur introuvable : "%lanceur%"
    exit /b 1
)

for %%F in ("%lanceur%") do pushd "%%~dpF"
if errorlevel 1 exit /b 1

call "%lanceur%"
set "resultat=%errorlevel%"
popd
exit /b %resultat%
