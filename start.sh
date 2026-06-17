#!/bin/bash
# 漫托者 Mantuozhe - macOS/Linux 启动脚本
set -e
echo "========================================"
echo "  漫托者 Mantuozhe - 一键启动脚本"
echo "========================================"
echo

if [ ! -d "node_modules" ]; then
  echo "[1/4] 安装依赖..."
  npm install
fi

if [ ! -f "prisma/dev.db" ]; then
  echo "[2/4] 初始化数据库..."
  npx prisma generate
  npx prisma db push

  echo "[3/4] 填充种子数据..."
  node prisma/seed.js
else
  echo "[2/4] 数据库已存在,跳过初始化"
  echo "[3/4] 种子数据已加载"
fi

echo "[4/4] 启动开发服务器..."
echo
echo "默认账号: admin / admin123"
echo "访问地址: http://localhost:3000"
echo
npm run dev
