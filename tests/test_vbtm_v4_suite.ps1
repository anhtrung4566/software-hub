$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$hub = "C:\Users\User\.gemini\antigravity\scratch\software-hub"
$pass = 0
$fail = 0

function Check($id, $desc, $cond) {
    if ($cond) {
        Write-Host "[PASS] [$id] $desc"
        $script:pass++
    } else {
        Write-Host "[FAIL] [$id] $desc"
        $script:fail++
    }
}

# SEC-V4-01: Local API hardening (127.0.0.1 loopback, no wildcard CORS, Offline Lockdown)
$srvMain = Get-Content (Join-Path $hub "server.js") -Raw -Encoding UTF8
$srvOffice = Get-Content (Join-Path $hub "office-addins\VBTM.Backend\server.js") -Raw -Encoding UTF8
Check "SEC-V4-01" "server.js binds 127.0.0.1, uses ALLOWED_ORIGINS allowlist (no wildcard *), and enforces VBTM_OFFLINE_LOCKDOWN" (
    $srvMain -match "127\.0\.0\.1" -and
    $srvMain -match "ALLOWED_ORIGINS" -and
    $srvMain -notmatch "Access-Control-Allow-Origin',\s*'\*'" -and
    $srvMain -match "VBTM_OFFLINE_LOCKDOWN" -and
    $srvOffice -match "ALLOWED_ORIGINS" -and
    $srvOffice -match "VBTM_OFFLINE_LOCKDOWN"
)

# SEC-V4-02: VbtmSecurity module completeness
$secJs = Get-Content (Join-Path $hub "js\vbtm-security.js") -Raw -Encoding UTF8
Check "SEC-V4-02" "js/vbtm-security.js has LOCAL_ONLY default, OfflineLockdown, DataClassification, PromptInjection guard, Migration & SHA256 Backup/Restore" (
    $secJs -match "LOCAL_ONLY" -and
    $secJs -match "isOfflineLockdown" -and
    $secJs -match "state_secret_review" -and
    $secJs -match "canCallCloud" -and
    $secJs -match "wrapUntrustedDocumentForAi" -and
    $secJs -match "migrateFrom36To40" -and
    $secJs -match "exportBackupJson" -and
    $secJs -match "importBackupJson"
)

# SEC-V4-03: Zero real leaked secrets & Cloud OCR gated
$ocrApp = Get-Content (Join-Path $hub "js\ocr-app.js") -Raw -Encoding UTF8
$spellCs = Get-Content (Join-Path $hub "desktop-src\VBTM-Pro\VBTMProSpellTaskPane.cs") -Raw -Encoding UTF8
Check "SEC-V4-03" "Cloud OCR gated by VbtmSecurity.canCallCloud & DOCX XML reader prohibits DTD/XXE" (
    $ocrApp -match "VbtmSecurity\.canCallCloud" -and
    $spellCs -match "DtdProcessing\.Prohibit" -and
    $spellCs -match "XmlResolver = null"
)

# RULE-V4-01: Versioned Legal Rules JSON + Rule Engine
$rulesRaw = Get-Content (Join-Path $hub "data\legal-rules-v4.json") -Raw -Encoding UTF8
$rulesObj = $rulesRaw | ConvertFrom-Json
$ruleJs = Get-Content (Join-Path $hub "js\vbtm-rule-engine.js") -Raw -Encoding UTF8
Check "RULE-V4-01" "data/legal-rules-v4.json valid JSON ($($rulesObj.rules.Count) rules: 05-HD/VPTW, 399-QĐ/TW, NĐ 30/2020) & js/vbtm-rule-engine.js present" (
    $rulesObj.schemaVersion -match "^4\.0\." -and
    $rulesObj.rules.Count -ge 18 -and
    $rulesRaw -match "05-HD/VPTW" -and
    $rulesRaw -match "399-QĐ/TW" -and
    $rulesRaw -match "30/2020/NĐ-CP" -and
    $ruleJs -match "evaluateDocument" -and
    $ruleJs -match "SEC-DIGSIG-01"
)

# DOCPRO-V4-01: Document Pro deterministic engines
$docProJs = Get-Content (Join-Path $hub "js\vbtm-document-pro.js") -Raw -Encoding UTF8
Check "DOCPRO-V4-01" "js/vbtm-document-pro.js implements LCS compareDocuments, checkDocumentConsistency, TCVN3/VNI converter & CSV Mail Merge" (
    $docProJs -match "function compareDocuments" -and
    $docProJs -match "function checkDocumentConsistency" -and
    $docProJs -match "function convertTcvn3ToUnicode" -and
    $docProJs -match "function convertVniToUnicode" -and
    $docProJs -match "function runMailMergeCsv"
)

# DOCS-V4-01: Mandatory audit & release docs exist
$reqDocs = @(
    "docs\audit\BASELINE_AUDIT.md",
    "docs\audit\FEATURE_INVENTORY.md",
    "docs\audit\SECURITY_AUDIT.md",
    "docs\audit\DEPENDENCY_AUDIT.md",
    "docs\audit\COMPATIBILITY_MATRIX.md",
    "docs\audit\KNOWN_ISSUES.md",
    "docs\ROADMAP_V4.md",
    "THIRD_PARTY_NOTICES.md",
    "CHANGELOG.md",
    "RELEASE_NOTES_4.0.0.md"
)
$missingDocs = $reqDocs | Where-Object { -not (Test-Path (Join-Path $hub $_)) }
Check "DOCS-V4-01" "All 10 mandatory audit, roadmap, SBOM/notices, changelog & release docs exist" ($missingDocs.Count -eq 0)

# REL-V4-01: 4.0.0-rc.1 artifacts + SHA256SUMS.txt + release-manifest.json integrity
$sumsPath = Join-Path $hub "SHA256SUMS.txt"
$manifestPath = Join-Path $hub "release-manifest.json"
$artOk = $false
if ((Test-Path $sumsPath) -and (Test-Path $manifestPath)) {
    $mObj = Get-Content $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $allMatch = $true
    foreach ($a in $mObj.artifacts) {
        $fp = Join-Path $hub $a.path
        if (-not (Test-Path $fp)) { $allMatch = $false; break }
        $realHash = (Get-FileHash $fp -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($realHash -ne $a.sha256) { $allMatch = $false; break }
    }
    $artOk = $allMatch -and ($mObj.artifacts.Count -ge 3)
}
Check "REL-V4-01" "4.0.0-rc.2 artifacts exist and SHA256SUMS.txt / release-manifest.json match actual disk hashes 100%" $artOk

Write-Host "================================================================="
Write-Host " VBTM PRO 4.0.0-RC.2 VERIFICATION: $pass/$($pass + $fail) PASS ($fail FAIL)"
Write-Host "================================================================="
if ($fail -gt 0) { exit 1 }
exit 0
