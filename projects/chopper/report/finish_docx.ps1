# Opens report/CHOPPER_Report.docx in Microsoft Word and refreshes the table of contents.
# (PDF: node report/export_pdf.mjs - Word's own PDF export hangs on this machine.)
# ASCII only (Windows PowerShell 5.1).   powershell -ExecutionPolicy Bypass -File report/finish_docx.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$docx = Join-Path $root 'report\CHOPPER_Report.docx'
$pdf  = Join-Path $root 'report\CHOPPER_Report.pdf'
$t0 = Get-Date
function Step($msg) { Write-Output ("[{0,4}s] {1}" -f [int]((Get-Date) - $t0).TotalSeconds, $msg) }

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$word.Options.CheckGrammarAsYouType = $false
$word.Options.CheckSpellingAsYouType = $false
try {
    Step "Opening $docx"
    $doc = $word.Documents.Open($docx, $false, $false, $false)
    Step "Updating table of contents"
    foreach ($toc in @($doc.TablesOfContents)) { $toc.Update() }
    Step "Saving"
    $doc.Save()
    Step ("Done: pages=" + $doc.ComputeStatistics(2) + ", pictures=" + $doc.InlineShapes.Count + ", tables=" + $doc.Tables.Count)
    $doc.Close(0)
}
finally {
    $word.Quit()
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
