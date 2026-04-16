@echo off
echo ========================================
echo TypeScript Compilation
echo ========================================
cd /d "%~dp0"

if not exist "node_modules\typescript" (
    echo TypeScript not installed. Installing...
    call npm install
    if %errorlevel% neq 0 (
        echo npm install failed!
        pause
        exit /b 1
    )
)

call npx tsc --project app\src\main\assets\www\tsconfig.json
if %errorlevel% neq 0 (
    echo TypeScript compilation failed!
    pause
    exit /b 1
)

echo.
echo TypeScript compiled successfully.
echo You can now:
echo   1. Open app\src\main\assets\www\index.html in browser for preview
echo   2. Run gradlew :app:assembleDebug for Android APK
echo.
pause
