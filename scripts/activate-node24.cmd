@echo off
if not defined CW_NODE24_PREVIOUS_PATH set "CW_NODE24_PREVIOUS_PATH=%PATH%"
if not defined CW_NODE24_PREVIOUS_ROOT set "CW_NODE24_PREVIOUS_ROOT=%CW_NODE24_RUNTIME_ROOT%"
set "CW_NODE24_RUNTIME_ROOT=%LOCALAPPDATA%\ClinicWise\runtimes\node-v24.23.0-win-x64"
if not "%~1"=="" set "CW_NODE24_RUNTIME_ROOT=%~1"
for %%I in ("%CW_NODE24_RUNTIME_ROOT%") do set "CW_NODE24_RUNTIME_ROOT=%%~fI"
if not exist "%CW_NODE24_RUNTIME_ROOT%\node.exe" goto :missing_node
if not exist "%CW_NODE24_RUNTIME_ROOT%\npm.cmd" goto :missing_npm
for /f %%V in ('"%CW_NODE24_RUNTIME_ROOT%\node.exe" --version') do set "CW_NODE24_NODE_VERSION=%%V"
if not "%CW_NODE24_NODE_VERSION%"=="v24.23.0" goto :wrong_node
for /f %%V in ('call "%CW_NODE24_RUNTIME_ROOT%\npm.cmd" --version') do set "CW_NODE24_NPM_VERSION=%%V"
if not "%CW_NODE24_NPM_VERSION%"=="11.21.3" goto :wrong_npm
set "PATH=%CW_NODE24_RUNTIME_ROOT%;%PATH%"
for /f "tokens=1 delims=;" %%P in ("%PATH%") do set "CW_NODE24_PATH_FIRST=%%P"
if /i not "%CW_NODE24_PATH_FIRST%"=="%CW_NODE24_RUNTIME_ROOT%" goto :wrong_npm_path
for /f "delims=" %%P in ('node.exe -p process.execPath') do set "CW_NODE24_CHILD_PATH=%%P"
if /i not "%CW_NODE24_CHILD_PATH%"=="%CW_NODE24_RUNTIME_ROOT%\node.exe" goto :wrong_child
echo Node portable active in this cmd session: %CW_NODE24_CHILD_PATH% (%CW_NODE24_NODE_VERSION%), npm %CW_NODE24_NPM_VERSION%
echo Run call scripts\deactivate-node24.cmd to restore the prior PATH.
goto :eof

:missing_node
set "CW_NODE24_FAILURE=node.exe is missing from selected runtime"
goto :fail
:missing_npm
set "CW_NODE24_FAILURE=npm.cmd is missing from selected runtime"
goto :fail
:wrong_node
set "CW_NODE24_FAILURE=Expected Node v24.23.0, found %CW_NODE24_NODE_VERSION%"
goto :fail
:wrong_npm
set "CW_NODE24_FAILURE=Expected npm 11.21.3, found %CW_NODE24_NPM_VERSION%"
goto :fail
:wrong_npm_path
set "CW_NODE24_FAILURE=PATH resolved npm.cmd outside the selected runtime"
goto :fail
:wrong_child
set "CW_NODE24_FAILURE=Child Node resolved outside the selected runtime"
:fail
echo %CW_NODE24_FAILURE% 1>&2
if defined CW_NODE24_PREVIOUS_PATH set "PATH=%CW_NODE24_PREVIOUS_PATH%"
set "CW_NODE24_RUNTIME_ROOT=%CW_NODE24_PREVIOUS_ROOT%"
set "CW_NODE24_PREVIOUS_PATH="
set "CW_NODE24_PREVIOUS_ROOT="
set "CW_NODE24_NODE_VERSION="
set "CW_NODE24_NPM_VERSION="
set "CW_NODE24_PATH_FIRST="
set "CW_NODE24_CHILD_PATH="
set "CW_NODE24_FAILURE="
exit /b 1
