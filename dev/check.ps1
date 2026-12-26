<#
  Loads BetterUI in an isolated OpenCode Desktop instance and prints what it logs about it.
  It never touches your normal OpenCode Desktop: its own data lives under a scratch RUNE_DIRS_ROOT.
  Close the OpenCode Desktop app you are using first: the isolated instance replaces the OpenCode background service.

  .\dev\check.ps1
  .\dev\check.ps1 -Seconds 15 -Keep            # leave the window open (prints its pid)
  .\dev\check.ps1 -Root $env:TEMP\my-check      # a different scratch folder per run
#>
param(
  [string[]]$Only = @('betterui'),
  [int]$Seconds = 12,
  [switch]$Keep,
  [string]$Exe = $(if (Test-Path "$env:LOCALAPPDATA/Programs/OpenCode Desktop/opencode-desktop.exe") { "$env:LOCALAPPDATA/Programs/OpenCode Desktop/opencode-desktop.exe" } elseif (Test-Path "$env:LOCALAPPDATA/Programs/OpenCode Rune/opencode-desktop.exe") { "$env:LOCALAPPDATA/Programs/OpenCode Rune/opencode-desktop.exe" } else { "$env:LOCALAPPDATA/Programs/OpenCode Desktop/opencode-desktop.exe" }),
  [string]$Root = "$env:TEMP\rune-plugin-check"
)
$ErrorActionPreference = 'Stop'
$exe = $Exe
$pluginsRoot = Split-Path $PSScriptRoot -Parent

$dir = $pluginsRoot
if ($Only) {
  # A parent folder holding only the chosen plugins, as junctions.
  $dir = Join-Path $Root 'only'
  if (Test-Path $dir) { Get-ChildItem $dir | ForEach-Object { cmd /c rmdir "$($_.FullName)" | Out-Null } } else { New-Item -ItemType Directory -Force $dir | Out-Null }
  foreach ($id in $Only) { cmd /c mklink /J "$dir\$id" "$pluginsRoot\$id" | Out-Null }
}

New-Item -ItemType Directory -Force "$Root\dirs" | Out-Null
$log = Join-Path $Root 'rune.log'
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $exe
$psi.Arguments = "--plugin-dir `"$dir`" --plugins-eager"
$psi.UseShellExecute = $false
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.EnvironmentVariables['RUNE_DIRS_ROOT'] = "$Root\dirs"
$p = [System.Diagnostics.Process]::Start($psi)
$out = $p.StandardOutput.ReadToEndAsync()
$err = $p.StandardError.ReadToEndAsync()

if ($Keep) { "pid $($p.Id) (log streams until it exits)"; return }
Start-Sleep -Seconds $Seconds
if (-not $p.HasExited) { $p.Kill() }
$p.WaitForExit(5000) | Out-Null
# The isolated instance's background service (opencode-cli serve --service) outlives the app and keeps the
# output pipe open, so stop every process that runs from this scratch root.
Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($Root, [StringComparison]::OrdinalIgnoreCase) } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
$text = $out.Result + "`n" + $err.Result
Set-Content -Path $log -Value $text -Encoding utf8
$text -split "`n" | Where-Object { $_ -match 'plugin|luau|error|panic|warn' } | ForEach-Object { $_.TrimEnd() }
"--- full log: $log"
