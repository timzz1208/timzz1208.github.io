# 一鍵發布：把目前的修改推上 GitHub，網站約 1 分鐘後更新
# 用法：  .\發布.ps1 "這次改了什麼"
#         .\發布.ps1              （不寫訊息就用預設的）

param([string]$訊息 = "更新網站內容")

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

git rev-parse --is-inside-work-tree > $null 2>&1
if (-not $?) { Write-Host "這個資料夾不是 git repo，先跟 Claude 說一聲。" -ForegroundColor Red; exit 1 }

$狀態 = git status --porcelain
if ([string]::IsNullOrWhiteSpace($狀態)) {
  Write-Host "沒有任何修改，不用發布。" -ForegroundColor Yellow
  exit 0
}

Write-Host "`n這次會發布的變更：" -ForegroundColor Cyan
git status --short

Write-Host "`n發布中…" -ForegroundColor Cyan
git add -A
git commit -m $訊息
if (-not $?) { Write-Host "commit 失敗。" -ForegroundColor Red; exit 1 }

git push
if (-not $?) { Write-Host "push 失敗，檢查網路或 GitHub 登入狀態。" -ForegroundColor Red; exit 1 }

Write-Host "`n已送出。約 1 分鐘後開這個網址看結果：" -ForegroundColor Green
Write-Host "  https://timzz1208.github.io" -ForegroundColor Green
Write-Host "`n（部署進度可以在這裡看：https://github.com/timzz1208/timzz1208.github.io/actions ）"
