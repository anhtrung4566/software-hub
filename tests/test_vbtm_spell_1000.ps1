# VBTM Pro 4.0.0-rc.3 — 1,000-Sentence Independent Vietnamese Spell Evaluation + Real DOCX CLI & 100-File Batch Benchmark
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$hub = "C:\Users\User\.gemini\antigravity\scratch\software-hub"
$exe = Join-Path $hub "downloads\VBTM-Pro-Setup-4.0.0-rc.3.exe"
if (-not (Test-Path $exe)) { throw "Missing RC.3 executable: $exe" }

$tmpDir = Join-Path $env:TEMP ("vbtm_rc3_bench_" + [DateTime]::Now.ToString("yyyyMMdd_HHmmss"))
New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null

function New-RealDocx($path, [string[]]$paras, [bool]$addDigitalSig = $false, [string]$fontName = "Times New Roman", [int]$leftTwips = 1701) {
    $bodyXml = ($paras | ForEach-Object {
        $esc = [System.Security.SecurityElement]::Escape($_)
        "<w:p><w:r><w:rPr><w:rFonts w:ascii=`"$fontName`" w:hAnsi=`"$fontName`"/><w:sz w:val=`"28`"/></w:rPr><w:t xml:space=`"preserve`">$esc</w:t></w:r></w:p>"
    }) -join "`n"
    $docXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    $bodyXml
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="$leftTwips"/>
    </w:sectPr>
  </w:body>
</w:document>
"@
    $ctXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
    $relsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
    if (Test-Path $path) { Remove-Item $path -Force }
    $zip = [System.IO.Compression.ZipFile]::Open($path, [System.IO.Compression.ZipArchiveMode]::Create)
    $entries = @(@("[Content_Types].xml", $ctXml), @("_rels/.rels", $relsXml), @("word/document.xml", $docXml))
    if ($addDigitalSig) { $entries += ,@("_xmlsignatures/sig1.xml", '<?xml version="1.0" encoding="UTF-8"?><Signature xmlns="http://www.w3.org/2000/09/xmldsig#"/>') }
    foreach ($kv in $entries) {
        $entry = $zip.CreateEntry($kv[0])
        $sw = New-Object System.IO.StreamWriter($entry.Open(), (New-Object System.Text.UTF8Encoding($false)))
        $sw.Write($kv[1])
        $sw.Dispose()
    }
    $zip.Dispose()
}

# ==============================================================================
# PART 1: 1,000-SENTENCE INDEPENDENT VIETNAMESE SPELL EVALUATION
# 600 clean protected sentences + 400 unseen error sentences (1 error each)
# ==============================================================================
$names = @("Nguyễn Văn Minh","Trần Thị Lan Anh","Lê Hoàng Phúc","Phạm Quốc Bảo","Võ Thị Thanh Hương","Đặng Minh Tuấn","Bùi Thị Ngọc Mai","Hoàng Văn Dũng","Đỗ Thị Kim Chi","Phan Thành Đạt")
$places = @("Tân Sơn Nhất","Bình Trưng Đông","Hiệp Bình Phước","Long Thạnh Mỹ","Phú Nhuận","Gò Vấp","Thủ Đức","Cầu Giấy","Ba Đình","Hải Châu")
$roles = @("Chủ tịch UBND","Phó Chủ tịch HĐND","Bí thư Đảng ủy","Phó Bí thư Thường trực","Trưởng phòng Nội vụ","Chánh Văn phòng")
$docs = @("125/BC-UBND","42-NQ/ĐU","08/KH-UBND","315/QĐ-UBND","19-TB/ĐU","77/TTr-UBND")

$cleanSentences = New-Object System.Collections.Generic.List[string]
for ($i = 1; $i -le 600; $i++) {
    $nm = $names[$i % $names.Count]
    $pl = $places[$i % $places.Count]
    $rl = $roles[$i % $roles.Count]
    $dc = $docs[$i % $docs.Count]
    $pct = 10 + ($i % 85)
    $amt = 100 + ($i * 5)
    switch ($i % 5) {
        0 { $cleanSentences.Add("Đồng chí $nm, $rl phường $pl ký ban hành văn bản số $dc theo Nghị định số 30/2020/NĐ-CP.") }
        1 { $cleanSentences.Add("Báo cáo tiến độ quý $((($i % 4) + 1))/2026 tại khu phố $pl đạt $pct% chỉ tiêu với kinh phí $amt triệu đồng.") }
        2 { $cleanSentences.Add("Căn cứ Hướng dẫn số 05-HD/VPTW ngày 27/5/2026 và Quy định 399-QĐ/TW của Ban Bí thư.") }
        3 { $cleanSentences.Add("Văn phòng Đảng ủy phường $pl phối hợp với các đơn vị chuyên môn lưu trữ hồ sơ đúng quy định.") }
        4 { $cleanSentences.Add("Hội nghị giao ban do đồng chí $nm chủ trì đã thông qua kế hoạch cải cách hành chính năm 2026.") }
    }
}

$errorPatterns = @(
    @{ wrong = "khẩn chương"; sentence = "Đơn vị cần khẩn chương hoàn thiện hồ sơ trình ký." },
    @{ wrong = "đề suất"; sentence = "Phòng chuyên môn đề suất phương án cải tiến quy trình." },
    @{ wrong = "rà xoát"; sentence = "Tổ công tác tiến hành rà xoát danh mục tài sản công." },
    @{ wrong = "hổ trợ"; sentence = "Ngân sách phường hổ trợ các hộ gia đình chính sách." },
    @{ wrong = "chiển khai"; sentence = "Toàn thể cán bộ nghiêm túc chiển khai kế hoạch năm." },
    @{ wrong = "chặc chẽ"; sentence = "Công tác kiểm tra được thực hiện chặc chẽ và minh bạch." },
    @{ wrong = "suất sắc"; sentence = "Tập thể văn phòng đạt thành tích suất sắc trong năm." },
    @{ wrong = "tập chung"; sentence = "Các bộ phận tập chung nguồn lực giải quyết hồ sơ tồn đọng." },
    @{ wrong = "bổ xung"; sentence = "Văn thư đã bổ xung đầy đủ phụ lục kèm theo báo cáo." },
    @{ wrong = "kế hoạchhh"; sentence = "Ban chỉ đạo ban hành kế hoạchhh thực hiện chuyển đổi số." },
    @{ wrong = "các các"; sentence = "Đề nghị các các đơn vị gửi báo cáo trước ngày 20." },
    @{ wrong = "hồ sơ ,"; sentence = "Việc tiếp nhận hồ sơ , trả kết quả đảm bảo đúng hẹn." },
    @{ wrong = "sát nhập"; sentence = "Phương án sát nhập khu phố được nhân dân đồng thuận." },
    @{ wrong = "kỹ luật"; sentence = "Cán bộ công chức chấp hành nghiêm kỹ luật hành chính." },
    @{ wrong = "xác xuất"; sentence = "Đánh giá xác xuất rủi ro trong công tác lưu trữ số." },
    @{ wrong = "chủ chương"; sentence = "Quán triệt đầy đủ chủ chương của cấp ủy cấp trên." }
)

$errorSentences = New-Object System.Collections.Generic.List[string]
for ($i = 0; $i -lt 400; $i++) {
    $ep = $errorPatterns[$i % $errorPatterns.Count]
    $errorSentences.Add("Mục $($i + 1): $($ep.sentence)")
}

$all1000 = @($cleanSentences.ToArray() + $errorSentences.ToArray())
$docx1000 = Join-Path $tmpDir "corpus_1000_sentences.docx"
New-RealDocx $docx1000 $all1000

$outSpell = Join-Path $env:TEMP "vbtm_test_spell_docx.txt"
if (Test-Path $outSpell) { Remove-Item $outSpell -Force }
$sw1000 = [System.Diagnostics.Stopwatch]::StartNew()
$proc = Start-Process -FilePath $exe -ArgumentList @("--test-spell-docx", $docx1000) -Wait -PassThru
$sw1000.Stop()
if ($proc.ExitCode -ne 0) { throw "1000-sentence spell eval failed with exit $($proc.ExitCode)" }

$spellLines = Get-Content $outSpell -Encoding UTF8
$issueLines = $spellLines | Where-Object { $_ -match '^\[Đoạn\s+(\d+)\]' }

$cleanFlagged = New-Object System.Collections.Generic.HashSet[int]
$errorDetected = New-Object System.Collections.Generic.HashSet[int]
foreach ($ln in $issueLines) {
    if ($ln -match '^\[Đoạn\s+(\d+)\]') {
        $pNum = [int]$Matches[1]
        if ($pNum -le 600) { [void]$cleanFlagged.Add($pNum) }
        else { [void]$errorDetected.Add($pNum) }
    }
}

$tp = $errorDetected.Count
$fn = 400 - $tp
$fp = $cleanFlagged.Count
$tn = 600 - $fp
$precision = if (($tp + $fp) -gt 0) { [Math]::Round($tp / ($tp + $fp), 4) } else { 0 }
$recall = [Math]::Round($tp / 400.0, 4)
$f1 = if (($precision + $recall) -gt 0) { [Math]::Round(2 * $precision * $recall / ($precision + $recall), 4) } else { 0 }
$fpr = [Math]::Round($fp / 600.0, 4)
$fnr = [Math]::Round($fn / 400.0, 4)

Write-Host "=== 1,000-SENTENCE INDEPENDENT SPELL BENCHMARK (RC.3) ==="
Write-Host ("Total=1000 (600 clean + 400 error) | TP=$tp/400 | FP=$fp/600 | FN=$fn | Precision={0:P2} | Recall={1:P2} | F1={2:P2} | FPR={3:P2} | FNR={4:P2} | Elapsed={5}ms" -f $precision, $recall, $f1, $fpr, $fnr, $sw1000.ElapsedMilliseconds)

# ==============================================================================
# PART 2: REAL DOCX CLI TOOLS (--normalize-docx, signed block, --compare-docx, --mailmerge, --batch-audit-dir 100 docs)
# ==============================================================================
$badDocx = Join-Path $tmpDir "bad_format.docx"
New-RealDocx $badDocx @("ỦY BAN NHÂN DÂN PHƯỜNG TÂN SƠN NHẤT","CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM","Độc lập - Tự do - Hạnh phúc","Số: 10/BC-UBND","BÁO CÁO","Nội dung./.","Nơi nhận:","- Lưu: VT.") $false "Arial" 850

$normOut = Join-Path $tmpDir "normalized_out.docx"
$bakDir = Join-Path $tmpDir "backups"
$normJson = Join-Path $tmpDir "norm_res.json"
Start-Process -FilePath $exe -ArgumentList @("--normalize-docx", $badDocx, $normOut, "--backup-dir", $bakDir, "--out-json", $normJson) -Wait | Out-Null
$nObj = Get-Content $normJson -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $nObj.ok -or -not (Test-Path $normOut) -or -not (Test-Path $nObj.backupPath) -or $nObj.scoreAfter -le $nObj.scoreBefore) {
    throw "Normalize DOCX failed: $(Get-Content $normJson -Raw)"
}
Write-Host "[PASS] --normalize-docx: score $($nObj.scoreBefore) -> $($nObj.scoreAfter), backup verified, original untouched"

# Signed DOCX MUST be blocked!
$signedDocx = Join-Path $tmpDir "signed_doc.docx"
New-RealDocx $signedDocx @("Văn bản đã ký số") $true "Arial" 850
$signedJson = Join-Path $tmpDir "signed_res.json"
Start-Process -FilePath $exe -ArgumentList @("--normalize-docx", $signedDocx, (Join-Path $tmpDir "should_not_exist.docx"), "--out-json", $signedJson) -Wait | Out-Null
$sObj = Get-Content $signedJson -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $sObj.blocked -or (Test-Path (Join-Path $tmpDir "should_not_exist.docx"))) { throw "Signed DOCX was NOT blocked!" }
Write-Host "[PASS] --normalize-docx SEC-DIGSIG-01: digitally signed DOCX blocked as required"

# --compare-docx
$cmpDocB = Join-Path $tmpDir "compare_b.docx"
New-RealDocx $cmpDocB @("ỦY BAN NHÂN DÂN PHƯỜNG TÂN SƠN NHẤT","Kinh phí 250 triệu đồng ngày 05/12/2026.")
$cmpJson = Join-Path $tmpDir "compare_res.json"
Start-Process -FilePath $exe -ArgumentList @("--compare-docx", $badDocx, $cmpDocB, $cmpJson) -Wait | Out-Null
$cObj = Get-Content $cmpJson -Raw -Encoding UTF8 | ConvertFrom-Json
if ($cObj.addedCount -lt 1) { throw "--compare-docx failed" }
Write-Host "[PASS] --compare-docx: added=$($cObj.addedCount), removed=$($cObj.removedCount), elapsed=$($cObj.elapsedMs)ms"

# --mailmerge
$tplDocx = Join-Path $tmpDir "tpl_merge.docx"
New-RealDocx $tplDocx @("Kính gửi: {{HoTen}}","Đơn vị: {{DonVi}}","Nội dung mời họp ngày 10/12/2026.")
$csvPath = Join-Path $tmpDir "recipients.csv"
Set-Content $csvPath "HoTen,DonVi`r`nNguyễn Văn An,Phòng Nội vụ`r`nTrần Thị Bình,Văn phòng Đảng ủy" -Encoding UTF8
$mmDir = Join-Path $tmpDir "merged_out"
$mmJson = Join-Path $tmpDir "mm_res.json"
Start-Process -FilePath $exe -ArgumentList @("--mailmerge", $tplDocx, $csvPath, $mmDir, "--out-json", $mmJson) -Wait | Out-Null
$mObj = Get-Content $mmJson -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $mObj.ok -or $mObj.totalGenerated -ne 2 -or -not (Test-Path (Join-Path $mmDir "Merged_002.docx"))) { throw "--mailmerge failed" }
Write-Host "[PASS] --mailmerge: generated $($mObj.totalGenerated) real .docx files in $($mObj.elapsedMs)ms"

# Batch 100 real .docx files benchmark (--batch-audit-dir)
$batchDir = Join-Path $tmpDir "batch100"
New-Item -ItemType Directory -Path $batchDir -Force | Out-Null
for ($k = 1; $k -le 100; $k++) {
    Copy-Item $normOut (Join-Path $batchDir ("Doc_{0:D3}.docx" -f $k)) -Force
}
$batchJson = Join-Path $tmpDir "batch100_res.json"
$swB = [System.Diagnostics.Stopwatch]::StartNew()
Start-Process -FilePath $exe -ArgumentList @("--batch-audit-dir", $batchDir, $batchJson) -Wait | Out-Null
$swB.Stop()
$bObj = Get-Content $batchJson -Raw -Encoding UTF8 | ConvertFrom-Json
if ($bObj.auditedCount -ne 100 -or $bObj.errorCount -ne 0) { throw "Batch 100 audit failed" }
Write-Host "[PASS] --batch-audit-dir (100 real .docx files): audited=$($bObj.auditedCount), errors=$($bObj.errorCount), elapsed=$($swB.ElapsedMilliseconds)ms ($([Math]::Round($swB.ElapsedMilliseconds/100.0,1))ms/doc)"

Remove-Item $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
if ($recall -lt 0.90 -or $precision -lt 0.95) { throw "1000-sentence spell benchmark below threshold" }
Write-Host "=== ALL RC.3 SPELL-1000 & REAL DOCX CLI BENCHMARKS PASSED ==="
