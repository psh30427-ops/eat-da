@echo off
chcp 65001 >nul
echo.
echo ========================================
echo   잇다(EAT-DA) 로컬 실행 스크립트
echo ========================================
echo.

:: Node.js 설치 확인
where node >nul 2>&1
if errorlevel 1 (
    echo [오류] Node.js가 설치되어 있지 않습니다.
    echo.
    echo 아래 주소에서 Node.js LTS 버전을 설치해 주세요:
    echo https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo [1/3] Node.js 버전 확인 중...
node --version
echo.

:: .env 파일 확인
if not exist ".env" (
    echo [2/3] .env 파일을 생성합니다...
    copy .env.example .env >nul
    echo.
    echo [중요] .env 파일이 생성되었습니다.
    echo Supabase URL과 KEY를 .env 파일에 입력한 뒤
    echo 이 스크립트를 다시 실행해 주세요.
    echo.
    echo .env 파일 위치: %CD%\.env
    echo.
    pause
    start notepad ".env"
    exit /b 0
) else (
    echo [2/3] .env 파일 확인 완료
)
echo.

:: 패키지 설치
if not exist "node_modules" (
    echo [3/3] 패키지 설치 중... (최초 1회, 1~2분 소요)
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo [오류] 패키지 설치에 실패했습니다.
        echo 인터넷 연결을 확인하고 다시 시도해 주세요.
        pause
        exit /b 1
    )
) else (
    echo [3/3] 패키지 이미 설치됨 - 건너뜀
)
echo.

echo ========================================
echo   앱 실행 중...
echo   브라우저에서 http://localhost:5173 접속
echo ========================================
echo.
call npm run dev
pause
