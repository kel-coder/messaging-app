@echo off
echo Starting Messaging App for Public Access...
echo.
echo 1. Starting the server...
start "Server" cmd /k "npm run dev"

echo 2. Waiting for server to start...
timeout /t 5 /nobreak > nul

echo 3. Starting ngrok tunnel...
echo.
echo Your app will be available publicly via the ngrok URL
echo Share the ngrok URL with others to chat!
echo.
ngrok http 3000