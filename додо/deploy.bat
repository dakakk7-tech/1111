@echo off
echo ===============================
echo   Деплой Додо Помощник на GitHub
echo ===============================
echo.

REM Проверка наличия git
if not exist ".git" (
    echo Создаю репозиторий Git...
    git init
    git add .
    git commit -m "Initial commit - Додо Помощник"
    echo.
    echo Репозиторий создан!
    echo Теперь:
    echo 1. Создайте репозиторий на GitHub.com
    echo 2. Выполните: git remote add origin ВАШ_URL
    echo 3. Выполните: git push -u origin main
    echo.
    pause
    exit /b
)

echo Git найден!
echo.

echo Выберите действие:
echo 1. Загрузить на GitHub Pages
echo 2. Только коммит
echo.

set /p choice="Введите номер: "

if "%choice%"=="1" (
    echo.
    echo Выполняю коммит и пуш...
    git add .
    set /p msg="Введите сообщение коммита: "
    if "%msg%"=="" set msg="Update"
    git commit -m "%msg%"
    git push origin main
    
    echo.
    echo ===============================
    echo   Готово!
    echo ===============================
    echo.
    echo Для активации GitHub Pages:
    echo 1. Перейдите в Settings вашего репозитория
    echo 2. Нажмите Pages в левом меню
    echo 3. Выберите ветку main и папку /(root)
    echo 4. Нажмите Save
    echo.
    echo Ваш сайт будет доступен по адресу:
    echo https://ВАШ_НИК.github.io/РЕПОЗИТОРИЙ/
    echo.
)

if "%choice%"=="2" (
    git add .
    set /p msg="Введите сообщение коммита: "
    if "%msg%"=="" set msg="Update"
    git commit -m "%msg%"
    echo Коммит выполнен!
)

pause