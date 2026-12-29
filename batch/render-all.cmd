@echo off
setlocal
pushd "%~dp0" || exit /b 1
node batch.mjs --shape both --jobs 3
if errorlevel 1 goto failed
node batch.mjs --overview --size 1080
if errorlevel 1 goto failed
echo Films are ready in the exports folder. Refresh index.html to see the latest sheet.
popd
exit /b 0

:failed
echo Review the error above and the setup in README.md. Finished films can be reused.
popd
if "%~1"=="" pause
exit /b 1
