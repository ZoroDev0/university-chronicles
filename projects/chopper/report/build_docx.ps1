# Step 2 of the Word build: report/build/chopper_report.html -> report/CHOPPER_Report.docx and .pdf
# (Microsoft Word required). ASCII only (Windows PowerShell 5.1).
#   python report/build_docx.py            (use the ml-service venv: needs Pillow for image downscaling)
#   powershell -ExecutionPolicy Bypass -File report/build_docx.ps1
# The file is saved right after import and again after every formatting step, so a usable .docx always exists.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$html = Join-Path $root 'report\build\chopper_report.html'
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
    Step "Opening MHTML (pictures embedded)"
    $doc = $word.Documents.Open($html, $false, $false, $false)

    $linked = @($doc.InlineShapes | Where-Object { $_.LinkFormat -ne $null }).Count
    Step ("Pictures: " + $doc.InlineShapes.Count + " (still linked: " + $linked + ")")
    Step "First save (.docx)"
    $doc.SaveAs2($docx, 16)
    $doc.ActiveWindow.View.Type = 3

    Step "Page setup (A4, 2.2 cm margins)"
    foreach ($sec in @($doc.Sections)) {
        $sec.PageSetup.PaperSize = 7
        foreach ($m in 'TopMargin', 'BottomMargin', 'LeftMargin', 'RightMargin') { $sec.PageSetup.$m = $word.CentimetersToPoints(2.2) }
    }

    Step "Heading styles (chapters start on a new page)"
    foreach ($h in @('Heading 1', 'Heading 2', 'Heading 3')) {
        try {
            $st = $doc.Styles.Item($h)
            $st.ParagraphFormat.KeepWithNext = -1
            if ($h -eq 'Heading 1') { $st.ParagraphFormat.PageBreakBefore = -1 }
        } catch { }
    }

    Step ("Tables: fit page width, repeat header rows (" + $doc.Tables.Count + ")")
    foreach ($t in @($doc.Tables)) {
        try {
            $t.AutoFitBehavior(2)
            if ($t.Rows.Count -gt 1) { $t.Rows.Item(1).HeadingFormat = -1 }
        } catch { }
    }
    $doc.Save()

    Step "Table of contents"
    $find = $doc.Content
    if ($find.Find.Execute('[[TOC]]')) {
        $find.Text = ''
        $find.InsertBreak(7)                                  # contents start on a new page
        $find.InsertAfter('Contents')
        $find.Style = 'Title'
        $find.InsertParagraphAfter()
        $tocRange = $find.Paragraphs.Last.Range
        $tocRange.Collapse(0)
        $null = $doc.TablesOfContents.Add($tocRange, $true, 1, 2)
    }

    Step "Header and page numbers"
    $sec = $doc.Sections.Item(1)
    $sec.PageSetup.DifferentFirstPageHeaderFooter = -1
    $hdr = $sec.Headers.Item(1).Range
    $hdr.Text = 'CHOPPER ' + [char]0x2014 + ' Second Year (Sem 3), Sprint 2 Class Project'
    $hdr.Font.Size = 8.5
    $hdr.Font.Color = 8421504
    $hdr.ParagraphFormat.Alignment = 2
    $null = $sec.Footers.Item(1).PageNumbers.Add(1, $false)
    $doc.Save()

    Step "Updating table of contents (paginates the document)"
    if ($doc.TablesOfContents.Count -gt 0) { $doc.TablesOfContents.Item(1).Update() }
    $doc.Save()

    Step "Exporting PDF"
    $doc.ExportAsFixedFormat($pdf, 17)
    Step ("Done: pages=" + $doc.ComputeStatistics(2) + " tables=" + $doc.Tables.Count + " pictures=" + $doc.InlineShapes.Count)
    $doc.Close(0)
}
finally {
    $word.Quit()
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
Write-Output "saved $docx"
Write-Output "saved $pdf"
