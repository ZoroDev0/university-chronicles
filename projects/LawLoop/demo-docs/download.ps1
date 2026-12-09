# Downloads the demo contracts listed in README.md into this folder.
# Usage (PowerShell, from the repository root):  .\demo-docs\download.ps1
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$files = [ordered]@{
  "01_CommonPaper_Mutual_NDA.pdf"                 = "https://commonpaper.com/standards/mutual-nda/1.0/mutual-nda-cover-page-and-standard-terms-pdf"
  "02_UnifyApps_SaaS_MSA_APAC.pdf"                = "https://www.unifyapps.com/legal/apac/SaaS_MSA_V2.pdf"
  "03_UnifyApps_SaaS_MSA_EU_USA.pdf"              = "https://www.unifyapps.com/legal/eu-usa/SaaS_MSA_V2.pdf"
  "04_CommonPaper_Cloud_Service_Agreement.pdf"    = "https://commonpaper.com/standards/cloud-service-agreement/1.0/cover-page-and-standard-terms-pdf"
  "05_GeM_General_Terms_and_Conditions_India.pdf" = "https://assets-bg.gem.gov.in/resources/pdf/GTC_on_GeM_v1.10_31Jan19.pdf"
}
foreach ($name in $files.Keys) {
  $out = Join-Path $here $name
  Invoke-WebRequest -Uri $files[$name] -OutFile $out -UserAgent "Mozilla/5.0"
  $head = [System.Text.Encoding]::ASCII.GetString([System.IO.File]::ReadAllBytes($out)[0..3])
  if ($head -ne "%PDF") { Write-Warning "$name did not download as a PDF (the link may have moved)." } else { Write-Host "OK  $name" }
}
