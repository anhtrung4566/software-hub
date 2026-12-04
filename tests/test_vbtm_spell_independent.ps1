# VBTM Pro 4.0.0-rc.2 — Independent Vietnamese Spell Benchmark (Unseen Dataset)
# Đánh giá khách quan: True Positive (TP), False Positive (FP), False Negative (FN), Precision, Recall, F1
# Tuyệt đối KHÔNG dùng lại các câu trong test_vbtm_spell_benchmark.ps1; kết hợp tên riêng, địa danh, số hiệu, số liệu & lỗi thực tế.

$ErrorActionPreference = "Stop"
$hub = "C:\Users\User\.gemini\antigravity\scratch\software-hub"
$exe = Join-Path $hub "downloads\VBTM-Pro-Setup-4.0.0-rc.2.exe"
if (-not (Test-Path $exe)) { throw "Missing RC.2 executable: $exe" }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$tmpDir = Join-Path $env:TEMP ("vbtm_indep_spell_" + [DateTime]::Now.ToString("yyyyMMdd_HHmmss"))
New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null
$docxPath = Join-Path $tmpDir "independent_unseen_corpus.docx"

# Unseen ground-truth dataset:
# - 12 real errors (deliberately varied: typo, Telex stick, stuck words, duplicate word, punctuation space, s/x, ch/tr, hỏi/ngã)
# - 10 protected clean administrative/proper-noun/number/citation sentences that MUST NOT trigger False Positives
$paragraphs = @(
    # --- CLEAN PROTECTED TEXT (Expected: 0 issues) ---
    "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    "ỦY BAN NHÂN DÂN PHƯỜNG TÂN SƠN NHẤT",
    "Số: 128/BC-UBND ngày 05 tháng 02 năm 2026 về kết quả cải cách hành chính.",
    "Căn cứ Nghị định số 30/2020/NĐ-CP và Hướng dẫn số 05-HD/VPTW ngày 27/5/2026.",
    "Đồng chí Nguyễn Thị Minh Khai, Phó Chủ tịch UBND chủ trì cuộc họp tại Hội trường A.",
    "Tổng kinh phí thực hiện đạt 1.450.000.000 đồng, tăng 18,5% so với quý I/2025.",
    "Các khu phố Long Thạnh Mỹ, Bình Trưng Đông và Hiệp Bình Phước hoàn thành đúng tiến độ.",
    "Báo cáo được lưu trữ theo quy định hiện hành tại Văn phòng Đảng ủy.",
    # --- UNSEEN ERROR SENTENCES (Expected: 12 real errors) ---
    "1. Cơ quan cần khẩn chương hoàn thiện dự thảo quy chế phối hợp.",
    "2. Ban chỉ đạo đề suất phương án nâng cao chất lượng dịch vụ công.",
    "3. Các bộ phận chuyên môn phải rà xoát lại toàn bộ hồ sơ tồn đọng.",
    "4. Kinh phí hổ trợ người có công được giải ngân đúng thời hạn.",
    "5. Toàn thể cán bộ nghiêm túc chiển khai nhiệm vụ được giao.",
    "6. Công tác kiểm tra giám sát phải thực hiện chặc chẽ và khách quan.",
    "7. Đề nghị các đơn vị chuẩn bị đầy đủ tài liệu báo cáo cáo trước hội nghị.",
    "8. Kết quả thực hiện quý này đạt thành tích suất sắc trong toàn quận.",
    "9. Phòng Tài chính lập kế hoạchhh chi ngân sách năm 2026.",
    "10. Việc bàn giao tài sản công đã được hoàn tất , đảm bảo minh bạch.",
    "11. Đơn vị cần tập chung nguồn lực cho công tác chuyển đổi số.",
    "12. Tổ công tác đã bổ xung đầy đủ danh sách đại biểu tham dự."
)

$expectedErrors = @(
    "khẩn chương",
    "đề suất",
    "rà xoát",
    "hổ trợ",
    "chiển khai",
    "chặc chẽ",
    "báo cáo cáo",
    "suất sắc",
    "hoạchhh",
    "tất ,",
    "tập chung",
    "bổ xung"
)

# Build real OpenXML .docx
$bodyXml = ($paragraphs | ForEach-Object {
    $esc = [System.Security.SecurityElement]::Escape($_)
    "<w:p><w:r><w:rPr><w:rFonts w:ascii=`"Times New Roman`" w:hAnsi=`"Times New Roman`"/><w:sz w:val=`"28`"/></w:rPr><w:t xml:space=`"preserve`">$esc</w:t></w:r></w:p>"
}) -join "`n"

$docXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    $bodyXml
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701"/>
    </w:sectPr>
  </w:body>
</w:document>
"@

$ctXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
$relsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'

$zip = [System.IO.Compression.ZipFile]::Open($docxPath, [System.IO.Compression.ZipArchiveMode]::Create)
foreach ($kv in @(@("[Content_Types].xml", $ctXml), @("_rels/.rels", $relsXml), @("word/document.xml", $docXml))) {
    $entry = $zip.CreateEntry($kv[0])
    $sw = New-Object System.IO.StreamWriter($entry.Open(), (New-Object System.Text.UTF8Encoding($false)))
    $sw.Write($kv[1])
    $sw.Dispose()
}
$zip.Dispose()

# Execute real RC.2 binary --test-spell-docx
$outFile = Join-Path $env:TEMP "vbtm_test_spell_docx.txt"
if (Test-Path $outFile) { Remove-Item $outFile -Force }
$p = Start-Process -FilePath $exe -ArgumentList @("--test-spell-docx", $docxPath) -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "EXE exited with $($p.ExitCode)" }
$lines = Get-Content $outFile -Encoding UTF8
$issueLines = $lines | Where-Object { $_ -match '^\[Đoạn\s+\d+\]' }

$tp = 0
$matchedExpected = @()
$missedExpected = @()
foreach ($exp in $expectedErrors) {
    $hit = $issueLines | Where-Object { $_ -like "*$exp*" -or ($exp -eq "báo cáo cáo" -and $_ -like "*cáo cáo*") }
    if ($hit) {
        $tp++
        $matchedExpected += $exp
    } else {
        $missedExpected += $exp
    }
}

# Any detection on clean paragraphs 1..8 is a False Positive!
$fpLines = $issueLines | Where-Object { $_ -match '^\[Đoạn\s+[1-8]\]' }
$fp = @($fpLines).Count
$fn = $expectedErrors.Count - $tp
$precision = if (($tp + $fp) -gt 0) { [Math]::Round($tp / ($tp + $fp), 4) } else { 0 }
$recall = if (($tp + $fn) -gt 0) { [Math]::Round($tp / ($tp + $fn), 4) } else { 0 }
$f1 = if (($precision + $recall) -gt 0) { [Math]::Round(2 * $precision * $recall / ($precision + $recall), 4) } else { 0 }

Write-Host "=== INDEPENDENT UNSEEN VIETNAMESE SPELL BENCHMARK (4.0.0-rc.2) ==="
Write-Host ("TP={0}/{1} | FP={2} | FN={3} | Precision={4:P2} | Recall={5:P2} | F1={6:P2}" -f $tp, $expectedErrors.Count, $fp, $fn, $precision, $recall, $f1)
if ($missedExpected.Count -gt 0) { Write-Host ("Missed (FN): " + ($missedExpected -join ", ")) }
if ($fp -gt 0) { Write-Host ("False Positives (FP): " + ($fpLines -join " | ")) }

# Also verify --audit-docx on the same real DOCX!
$auditJson = Join-Path $tmpDir "audit_out.json"
$p2 = Start-Process -FilePath $exe -ArgumentList @("--audit-docx", $docxPath, $auditJson) -Wait -PassThru
if ($p2.ExitCode -ne 0 -or -not (Test-Path $auditJson)) { throw "--audit-docx failed" }
$auditObj = Get-Content $auditJson -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Host ("DOCX Structural Audit: standard={0} | score={1}/100 | A4={2}x{3}mm | left={4}mm | font={5} | bodySize={6}pt | elapsed={7}ms" -f `
    $auditObj.standard, $auditObj.score, $auditObj.metrics.widthMm, $auditObj.metrics.heightMm, $auditObj.metrics.leftMm, ($auditObj.metrics.fontsFound -join ","), $auditObj.metrics.bodySizePt, $auditObj.elapsedMs)

Remove-Item $tmpDir -Recurse -Force -ErrorAction SilentlyContinue

if ($recall -lt 0.85 -or $precision -lt 0.90) {
    throw "Independent benchmark below acceptance threshold (Recall=$recall, Precision=$precision)"
}
Write-Host "[PASS] Independent Unseen Spell Benchmark & DOCX Structural Audit"
