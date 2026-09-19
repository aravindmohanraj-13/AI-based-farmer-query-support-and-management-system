@echo off
set "PROJECT_DIR=D:\N FSJ\AI based farmer"

:: Check for Administrator privileges to start MySQL service
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo Requesting Administrator privileges to start MySQL service...
    powershell -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

:: Try to start MySQL service automatically
echo Starting MySQL Database service...
net start MYSQL80 >nul 2>&1
net start mysql >nul 2>&1

title AgriSaarthi Launcher
cls

:menu
cls
echo =====================================================================
echo      AgriSaarthi Full-Stack AI Agricultural Platform Launcher
echo =====================================================================
echo.
echo Please select an option to execute:
echo.
echo 1. Start All 5 Services Concurrently - Runs npm start in this window
echo 2. Start Node.js Backend Server Only - In a new window
echo 3. Start React Frontend Client Only - In a new window
echo 4. Start Python AI Microservices Only - In a new window
echo 5. Start Java Spring Boot Auth Service Only - In a new window
echo 6. Start Java Spring Boot Farmer Service Only - In a new window
echo 7. Run All Automated Verification Test Suites
echo 8. Exit
echo.
echo =====================================================================
set /p opt="Enter your choice (1-8): "

if "%opt%"=="1" goto start_all
if "%opt%"=="2" goto start_server
if "%opt%"=="3" goto start_client
if "%opt%"=="4" goto start_ai
if "%opt%"=="5" goto start_auth
if "%opt%"=="6" goto start_farmer
if "%opt%"=="7" goto run_tests
if "%opt%"=="8" goto exit
echo Invalid choice. Please try again.
pause
goto menu

:start_all
cls
echo =====================================================================
echo           Launching AgriSaarthi Full-Stack Platform Concurrently
echo =====================================================================
echo.
cd /d "%PROJECT_DIR%"
:: Automatically launch browser after 5 seconds in the background
start cmd /c "timeout /t 5 >nul && start http://localhost:5173/"
npm start
echo.
echo Services stopped.
pause
goto menu

:start_server
echo Launching Node.js Server in a new window...
cd /d "%PROJECT_DIR%"
start "AgriSaarthi Backend Server" cmd /k npm run start:server
goto menu

:start_client
echo Launching React Frontend Client in a new window and opening browser...
cd /d "%PROJECT_DIR%"
start "AgriSaarthi React Frontend" cmd /k npm run start:client
start http://localhost:5173/
goto menu

:start_ai
echo Launching Python AI Services in a new window...
cd /d "%PROJECT_DIR%"
start "AgriSaarthi Python AI" cmd /k npm run start:ai
goto menu

:start_auth
echo Launching Java Spring Boot Auth Service in a new window...
cd /d "%PROJECT_DIR%"
start "AgriSaarthi Java Auth Service" cmd /k npm run start:auth
goto menu

:start_farmer
echo Launching Java Spring Boot Farmer Service in a new window...
cd /d "%PROJECT_DIR%"
start "AgriSaarthi Java Farmer Service" cmd /k npm run start:farmer
goto menu

:run_tests
cls
echo =====================================================================
echo           Running AgriSaarthi Automated Test Verification Suite
echo =====================================================================
echo.
cd /d "%PROJECT_DIR%\backend\server"

echo 1/12. Running Plant Assistant logic tests...
node scratch/test_plant_assistant.js
echo.

echo 2/12. Running Real AI Pipeline tests...
node scratch/test_real_ai_pipeline.js
echo.

echo 3/12. Running Multimodal and Expert Routing tests...
node scratch/test_multimodal_multi_expert.js
echo.

echo 4/12. Running Deep Learning Voice tests...
node scratch/test_deep_learning_voice.js
echo.

echo 5/12. Running OTP System security tests...
node scratch/test_otp_system.js
echo.

echo 6/12. Running Password Recovery flow tests...
node scratch/test_password_recovery_flow.js
echo.

echo 7/12. Running Section 24/25 User Requirements tests...
node scratch/test_user_requirements.js
echo.

echo 8/12. Running Expert Matching API integration tests...
node scratch/verify_expert_matching.js
echo.

echo 9/12. Running Multimodal AI plant organ diagnostics...
node scratch/test_multimodal_ai.js
echo.

echo 10/12. Running Section 20 End-to-End lifecycle tests...
node scratch/test_section20_cases.js
echo.

echo 11/12. Running Expert Proximity and Workload routing tests...
node scratch/test_expert_routing.js
echo.

echo 12/12. Running Full-Stack Database Persistence tests...
node scratch/test_db_persistence.js
echo.

echo =====================================================================
echo All test suites executed.
cd /d "%PROJECT_DIR%"
pause
goto menu

:exit
echo Goodbye!
timeout /t 2 >nul
exit
