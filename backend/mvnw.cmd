@echo off
setlocal
set "LOCAL_MVN=%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.9.16-bin\5grr65jo27hi51sujmtcldfovl\apache-maven-3.9.16\bin\mvn.cmd"
if exist "%LOCAL_MVN%" (
    call "%LOCAL_MVN%" %*
    exit /b %ERRORLEVEL%
)
where mvn >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    call mvn %*
    exit /b %ERRORLEVEL%
)
echo Maven not found. Install Apache Maven 3.9+ or run via Maven Wrapper.
exit /b 1
