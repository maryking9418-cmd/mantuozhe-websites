@echo off
chcp 65001 >nul
echo ========================================
echo   漫托者 Mantuozhe - 一键启动脚本
echo ========================================
echo.

if not exist node_modules (
  echo [1/4] 安装依赖...
  call npm install
  if errorlevel 1 goto :error
)

if not exist prisma\dev.db (
  echo [2/4] 初始化数据库...
  call npx prisma generate
  if errorlevel 1 goto :error
  call npx prisma db push
  if errorlevel 1 goto :error

  echo [3/4] 填充种子数据...
  call node prisma\seed.js
  if errorlevel 1 goto :error
) else (
  echo [2/4] 数据库已存在,跳过初始化
  echo [3/4] 种子数据已加载
)

echo [4/4] 启动开发服务器...
echo.
echo 默认账号: admin / admin123
echo 访问地址: http://localhost:3000
echo.
call npm run dev
goto :eof

:error
echo.
echo 启动失败!请检查上方错误信息
pause
