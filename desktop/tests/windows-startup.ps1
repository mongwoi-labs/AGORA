# Run only on a disposable Windows CI machine. Install and exercise the actual unsigned package.
$ErrorActionPreference = "Stop"
if ($env:RUNNER_OS -ne "Windows" -or $env:GITHUB_ACTIONS -ne "true") {
  throw "Use an isolated Windows GitHub Actions runner."
}
$folder = Join-Path $env:LOCALAPPDATA "Programs\Mongwoi Labs\AGORA"
$binary = Join-Path $folder "AGORA.exe"
$testProfile = Join-Path $env:RUNNER_TEMP "AGORA test profile"
$installer = (Resolve-Path "bundle\AGORA-2.7.0-Windows-x64-Setup.exe").Path
$checksum = (Get-Content bundle\SHA256SUMS.txt | Where-Object { $_ -match '  AGORA-2\.7\.0-Windows-x64-Setup\.exe$' })
if (-not $checksum -or ($checksum -split ' ')[0] -ne (Get-FileHash $installer -Algorithm SHA256).Hash) {
  throw "Installer checksum mismatch"
}
function Install-AgoraRelease {
  $setup = Start-Process -FilePath $installer -ArgumentList "/S" -Wait -PassThru
  if ($setup.ExitCode -ne 0 -or !(Test-Path $binary)) { throw "Installation failed." }
}
function Test-AgoraStartup([string]$mode) {
  $file = Join-Path $testProfile "startup.json"
  if (Test-Path $file) { Remove-Item -LiteralPath $file }
  $launchArgs = @("--user-data-dir=`"$testProfile`"")
  if ($mode -eq "compatibility") { $launchArgs += "--agora-compatibility" }
  $process = Start-Process -FilePath $binary -ArgumentList $launchArgs -PassThru
  try {
    $deadline = (Get-Date).AddSeconds(45)
    while ((Get-Date) -lt $deadline) {
      Start-Sleep -Milliseconds 400
      $process.Refresh()
      if ($process.HasExited) { throw "AGORA exited before dashboard readiness." }
      if (!(Test-Path $file)) { continue }
      try { $state = Get-Content -LiteralPath $file -Raw | ConvertFrom-Json } catch { continue }
      if ($state.code -eq 'opening') { continue }
      if ($state.code -ne "dashboard-ready" -or $state.version -ne "2.7.0" -or $state.mode -ne $mode) {
        throw "Startup error $($state.code)"
      }
      if ($process.MainWindowHandle -ne 0 -and $process.Responding) {
        Write-Host "Passed Windows installed dashboard, $mode"
        return
      }
    }
    throw "No responsive workspace window."
  } finally {
    if (!$process.HasExited) {
      [void]$process.CloseMainWindow()
      if (!$process.WaitForExit(12000)) { Stop-Process -Id $process.Id -Force; throw "Window did not close." }
    }
  }
}
# Exercise the upgrade from the published 2.6 installer in this disposable user account.
$previous = Join-Path $env:RUNNER_TEMP "AGORA-2.6.0-Windows-x64-Setup.exe"
Invoke-WebRequest -Uri "https://github.com/mongwoi-labs/AGORA/releases/download/v2.6.0/AGORA-2.6.0-Windows-x64-Setup.exe" -OutFile $previous
if ((Get-FileHash -LiteralPath $previous -Algorithm SHA256).Hash -ne "c19eb26f77bfbad0ea1196e9e5ec5726a127c65abbd67791d286d7a8119079ca") {
  throw "AGORA 2.6 installer checksum mismatch"
}
$oldInstall = Start-Process -FilePath $previous -ArgumentList "/S" -Wait -PassThru
if ($oldInstall.ExitCode -ne 0 -or !(Test-Path $binary)) { throw "2.6 installation failed." }
$previousHash = (Get-FileHash -LiteralPath (Join-Path $folder "resources\app.asar")).Hash
Write-Host "Installed official AGORA 2.6 from verified setup"
Install-AgoraRelease
if ($previousHash -eq (Get-FileHash -LiteralPath (Join-Path $folder "resources\app.asar")).Hash) {
  throw "Upgrade did not replace the previous application"
}
$shortcut = Join-Path ([Environment]::GetFolderPath('Programs')) "AGORA (compatibility mode).lnk"
if (!(Test-Path -LiteralPath $shortcut)) { throw "The compatibility shortcut is missing." }
Write-Host "Passed Windows upgrade from 2.6 and compatibility shortcut check"
Test-AgoraStartup normal
Install-AgoraRelease
Test-AgoraStartup compatibility
Test-AgoraStartup normal
