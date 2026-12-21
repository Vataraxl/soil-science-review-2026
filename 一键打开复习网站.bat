@echo off
chcp 65001 >nul
set "TARGET=%~dp0dist\index.html"
if exist "%TARGET%" (
  start "" "%TARGET%"
) else (
  echo 未找到 dist\index.html，请先在项目根目录执行 npm run build 生成离线单文件。
  pause
)
