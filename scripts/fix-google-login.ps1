<#
  Fixes "Error 400: origin_mismatch" on the /chess Google sign-in.

  Google has no API to edit a Web OAuth client's "Authorized JavaScript origins", so this script does everything
  around that one step: it reads the live client id from the site, copies the origins to the clipboard, opens that
  exact client in Google Cloud Console, then opens the sign-in page for you to test after you save.

  Run:  .\scripts\fix-google-login.ps1            (or double-click scripts\fix-google-login.bat)
  Re-run it any time: it changes nothing by itself and is safe to repeat.
#>
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'

# Origins are scheme + host only: no path, no trailing slash. Add the www host if you ever open the site with it.
$origins = @('https://alderoberge.com', 'https://www.alderoberge.com')
$configUrl = 'https://alderoberge.com/chess/_gate/config'

# 1. The Worker serves the client id before the gate, so no sign-in is needed to read it.
Write-Host "Reading the client id from $configUrl ..."
try {
    $config = Invoke-RestMethod -Uri $configUrl -UseBasicParsing
} catch {
    Write-Host "Could not reach the site: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
$clientId = [string]$config.clientId
if (-not $clientId) {
    Write-Host 'The site reports no client id: sign-in is not configured. Set the GOOGLE_CLIENT_ID, ALLOWED_EMAILS and SESSION_SECRET repository secrets, deploy, then run this again.' -ForegroundColor Red
    exit 1
}
Write-Host "Client id: $clientId"

# 2. The number before the first hyphen is the Google Cloud project number, which the console URL needs.
$projectNumber = $clientId.Split('-')[0]
$consoleUrl = "https://console.cloud.google.com/auth/clients/${clientId}?project=${projectNumber}"
$classicUrl = "https://console.cloud.google.com/apis/credentials/oauthclient/${clientId}?project=${projectNumber}"

# 3. Hand over the exact values to paste.
Set-Clipboard -Value ($origins -join "`r`n")
Write-Host ''
Write-Host 'In the page that opens, under "Authorized JavaScript origins" click "Add URI" and add:'
$origins | ForEach-Object { Write-Host "  $_" }
Write-Host '(both are on your clipboard, one per line). Then click Save.'
Write-Host "If the page says it was not found, open this older layout instead: $classicUrl"
Start-Process $consoleUrl

# 4. Google gives no machine-readable way to test an origin from outside a browser (its button endpoint answers 403 for
# any origin), so the real test is the sign-in page itself. Changes can take a few minutes to apply.
Read-Host 'Press Enter once you have clicked Save (this opens the sign-in page)'
Start-Process 'https://alderoberge.com/chess/'
