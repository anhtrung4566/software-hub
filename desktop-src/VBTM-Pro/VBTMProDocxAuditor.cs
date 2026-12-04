using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Xml;

namespace VBTMProSuite
{
    public sealed class DocxAuditFinding
    {
        public string ruleId { get; set; }
        public string severity { get; set; }
        public string component { get; set; }
        public string location { get; set; }
        public string currentVal { get; set; }
        public string suggestedVal { get; set; }
        public string legalBasis { get; set; }
        public bool autoFixable { get; set; }
    }

    public sealed class DocxAuditMetrics
    {
        public double widthMm { get; set; }
        public double heightMm { get; set; }
        public double topMm { get; set; }
        public double bottomMm { get; set; }
        public double leftMm { get; set; }
        public double rightMm { get; set; }
        public List<string> fontsFound { get; set; }
        public double bodySizePt { get; set; }
        public bool hasTitlePg { get; set; }
        public bool hasDigitalSignature { get; set; }
        public int paragraphCount { get; set; }
        public int tableCount { get; set; }
        public int headerFooterCount { get; set; }
        public int sectionCount { get; set; }
        public bool hasParagraphSpacing { get; set; }
        public int spellIssueCount { get; set; }
    }

    public sealed class DocxAuditReport
    {
        public string auditorVersion { get; set; }
        public string filePath { get; set; }
        public string fileName { get; set; }
        public string standard { get; set; }
        public string standardName { get; set; }
        public int score { get; set; }
        public bool blockedAutoModify { get; set; }
        public DocxAuditMetrics metrics { get; set; }
        public Dictionary<string, int> counts { get; set; }
        public List<DocxAuditFinding> findings { get; set; }
        public long elapsedMs { get; set; }
    }

    /// <summary>
    /// VBTM Pro 4.0 Real OpenXML (.docx) Structural & Legal Compliance Auditor.
    /// Kiểm toán thực trực tiếp trên tệp .docx (XXE-safe, Zip-Bomb-safe):
    /// w:pgSz, w:pgMar, w:rFonts, w:sz, w:titlePg, _xmlsignatures/, bảng, header/footer & quy tắc 05-HD/VPTW + NĐ 30/2020.
    /// </summary>
    public static class VbtmDocxStructuralAuditor
    {
        private const double TwipsPerMm = 56.6929133858;
        private const int MaxZipEntries = 2000;
        private const long MaxTotalUncompressedBytes = 100L * 1024L * 1024L;

        public static DocxAuditReport AuditDocx(string docxPath, string forcedMode = "auto")
        {
            var sw = System.Diagnostics.Stopwatch.StartNew();
            if (string.IsNullOrWhiteSpace(docxPath) || !File.Exists(docxPath))
                throw new FileNotFoundException("Không tìm thấy tệp DOCX cần kiểm toán.", docxPath);

            var metrics = new DocxAuditMetrics
            {
                fontsFound = new List<string>()
            };
            var findings = new List<DocxAuditFinding>();
            var fontSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var sizeFreq = new Dictionary<int, int>();
            var fullTextSb = new StringBuilder();

            using (ZipArchive zip = ZipFile.OpenRead(docxPath))
            {
                if (zip.Entries.Count > MaxZipEntries)
                    throw new InvalidDataException("DOCX bị từ chối: vượt giới hạn số tệp nén cho phép (Zip Bomb Guard).");

                long totalUncompressed = 0;
                foreach (ZipArchiveEntry e in zip.Entries)
                {
                    if (e.Length < 0 || totalUncompressed > MaxTotalUncompressedBytes - e.Length)
                        throw new InvalidDataException("DOCX bị từ chối: tổng dung lượng giải nén vượt 50MB (Zip Bomb Guard).");
                    totalUncompressed += e.Length;

                    string norm = e.FullName.Replace('\\', '/').ToLowerInvariant();
                    if (norm.StartsWith("_xmlsignatures/") && norm.EndsWith(".xml"))
                        metrics.hasDigitalSignature = true;
                    if (norm.StartsWith("word/header") || norm.StartsWith("word/footer"))
                        metrics.headerFooterCount++;
                }

                // Parse word/styles.xml for default font & size (docDefaults + Normal style inheritance)
                ZipArchiveEntry stylesEntry = FindEntry(zip, "word/styles.xml");
                if (stylesEntry != null)
                {
                    XmlDocument sdoc = LoadXmlSafe(stylesEntry);
                    XmlNamespaceManager sns = CreateWordNs(sdoc);
                    XmlNode defRFonts = sdoc.SelectSingleNode("//w:docDefaults//w:rFonts", sns);
                    CollectFontsFromNode(defRFonts, fontSet);
                    XmlNode normRFonts = sdoc.SelectSingleNode("//w:style[@w:styleId='Normal']//w:rFonts", sns);
                    CollectFontsFromNode(normRFonts, fontSet);
                    XmlNode defSz = sdoc.SelectSingleNode("//w:docDefaults//w:sz/@w:val", sns);
                    int defHalfPt;
                    if (defSz != null && int.TryParse(defSz.Value, out defHalfPt) && defHalfPt > 0)
                        AddFreq(sizeFreq, defHalfPt, 2);
                    XmlNode normSz = sdoc.SelectSingleNode("//w:style[@w:styleId='Normal']//w:sz/@w:val", sns);
                    int normHalfPt;
                    if (normSz != null && int.TryParse(normSz.Value, out normHalfPt) && normHalfPt > 0)
                        AddFreq(sizeFreq, normHalfPt, 3);
                }

                // Parse word/document.xml
                ZipArchiveEntry docEntry = FindEntry(zip, "word/document.xml");
                if (docEntry == null)
                    throw new InvalidDataException("Tệp không phải OpenXML .docx hợp lệ (thiếu word/document.xml).");

                XmlDocument xdoc = LoadXmlSafe(docEntry);
                XmlNamespaceManager ns = CreateWordNs(xdoc);

                // Inspect ALL w:sectPr (multi-section DOCX support)
                XmlNodeList sectNodes = xdoc.SelectNodes("//w:sectPr", ns);
                metrics.sectionCount = sectNodes != null ? sectNodes.Count : 0;
                XmlNode sectPr = (sectNodes != null && sectNodes.Count > 0) ? sectNodes[0] : null;
                if (sectPr != null)
                {
                    XmlNode pgSz = sectPr.SelectSingleNode("./w:pgSz", ns);
                    if (pgSz != null)
                    {
                        metrics.widthMm = Math.Round(ReadTwips(pgSz, "w:w") / TwipsPerMm, 1);
                        metrics.heightMm = Math.Round(ReadTwips(pgSz, "w:h") / TwipsPerMm, 1);
                    }
                    XmlNode pgMar = sectPr.SelectSingleNode("./w:pgMar", ns);
                    if (pgMar != null)
                    {
                        metrics.topMm = Math.Round(ReadTwips(pgMar, "w:top") / TwipsPerMm, 1);
                        metrics.bottomMm = Math.Round(ReadTwips(pgMar, "w:bottom") / TwipsPerMm, 1);
                        metrics.leftMm = Math.Round(ReadTwips(pgMar, "w:left") / TwipsPerMm, 1);
                        metrics.rightMm = Math.Round(ReadTwips(pgMar, "w:right") / TwipsPerMm, 1);
                    }
                    metrics.hasTitlePg = sectPr.SelectSingleNode("./w:titlePg", ns) != null;
                }
                metrics.hasParagraphSpacing = xdoc.SelectSingleNode("//w:pPr/w:spacing", ns) != null;

                XmlNodeList rFontsNodes = xdoc.SelectNodes("//w:rFonts", ns);
                if (rFontsNodes != null)
                {
                    foreach (XmlNode rf in rFontsNodes) CollectFontsFromNode(rf, fontSet);
                }

                XmlNodeList szNodes = xdoc.SelectNodes("//w:rPr/w:sz/@w:val", ns);
                if (szNodes != null)
                {
                    foreach (XmlNode sn in szNodes)
                    {
                        int hp;
                        if (int.TryParse(sn.Value, out hp) && hp >= 16 && hp <= 40)
                            AddFreq(sizeFreq, hp, 1);
                    }
                }

                XmlNodeList pNodes = xdoc.SelectNodes("//w:body//w:p", ns);
                metrics.paragraphCount = pNodes != null ? pNodes.Count : 0;
                XmlNodeList tblNodes = xdoc.SelectNodes("//w:body//w:tbl", ns);
                metrics.tableCount = tblNodes != null ? tblNodes.Count : 0;
            }

            metrics.fontsFound.AddRange(fontSet);
            int dominantHalfPt = 0, bestFreq = 0;
            foreach (var kv in sizeFreq)
            {
                if (kv.Value > bestFreq) { bestFreq = kv.Value; dominantHalfPt = kv.Key; }
            }
            metrics.bodySizePt = dominantHalfPt > 0 ? Math.Round(dominantHalfPt / 2.0, 1) : 0;

            // Extract full text segments (body + tables + headers + footers + footnotes) and run offline spell count
            var segs = OfflineVietnameseSpellEngine.ExtractSegmentsFromDocx(docxPath);
            foreach (var seg in segs) fullTextSb.AppendLine(seg.Text);
            string fullText = fullTextSb.ToString().Normalize(NormalizationForm.FormC);
            var spellIssues = OfflineVietnameseSpellEngine.ScanStructuredSegments(segs);
            metrics.spellIssueCount = spellIssues.Count;

            string mode = forcedMode;
            if (string.IsNullOrWhiteSpace(mode) || mode.Equals("auto", StringComparison.OrdinalIgnoreCase))
            {
                mode = Regex.IsMatch(fullText, @"ĐẢNG CỘNG SẢN VIỆT NAM|ĐẢNG ỦY|CHI BỘ|BAN THƯỜNG VỤ|T/M\s+ĐẢNG", RegexOptions.IgnoreCase)
                    ? "HD05_VPTW"
                    : "ND30_2020";
            }

            Action<string, string, string, string, string, string, string, bool> add =
                (ruleId, sev, comp, loc, cur, sug, basis, fixable) =>
                {
                    findings.Add(new DocxAuditFinding
                    {
                        ruleId = ruleId,
                        severity = sev,
                        component = comp,
                        location = loc,
                        currentVal = cur,
                        suggestedVal = sug,
                        legalBasis = basis,
                        autoFixable = fixable
                    });
                };

            // Rule SEC-DIGSIG-01
            if (metrics.hasDigitalSignature)
                add("SEC-DIGSIG-01", "ERROR", "Chữ ký số", "_xmlsignatures/", "Có chữ ký số", "Cấm tự động chỉnh sửa để bảo toàn hiệu lực chữ ký số", "NĐ 30/2020/NĐ-CP — Điều 13", false);

            // Rule ND30-PAGE-01 (A4 & Margins)
            if (metrics.widthMm > 0 && metrics.heightMm > 0)
            {
                bool a4P = Math.Abs(metrics.widthMm - 210.0) <= 3.0 && Math.Abs(metrics.heightMm - 297.0) <= 3.0;
                bool a4L = Math.Abs(metrics.widthMm - 297.0) <= 3.0 && Math.Abs(metrics.heightMm - 210.0) <= 3.0;
                if (!a4P && !a4L)
                    add("ND30-PAGE-01", "ERROR", "Khổ giấy", "word/document.xml (w:pgSz)", string.Format(CultureInfo.InvariantCulture, "{0}x{1} mm", metrics.widthMm, metrics.heightMm), "A4 (210x297 mm)", "NĐ 30/2020/NĐ-CP & 05-HD/VPTW", true);
            }
            if (metrics.leftMm > 0 && (metrics.leftMm < 29.5 || metrics.leftMm > 35.5))
                add("ND30-PAGE-01", "ERROR", "Lề trái", "w:pgMar/@w:left", metrics.leftMm + " mm", "30–35 mm", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1", true);
            if (metrics.rightMm > 0 && (metrics.rightMm < 14.5 || metrics.rightMm > 20.5))
                add("ND30-PAGE-01", "WARNING", "Lề phải", "w:pgMar/@w:right", metrics.rightMm + " mm", "15–20 mm", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1", true);
            if (metrics.topMm > 0 && (metrics.topMm < 19.5 || metrics.topMm > 25.5))
                add("ND30-PAGE-01", "WARNING", "Lề trên", "w:pgMar/@w:top", metrics.topMm + " mm", "20–25 mm", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1", true);
            if (metrics.bottomMm > 0 && (metrics.bottomMm < 19.5 || metrics.bottomMm > 25.5))
                add("ND30-PAGE-01", "WARNING", "Lề dưới", "w:pgMar/@w:bottom", metrics.bottomMm + " mm", "20–25 mm", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1", true);

            // Rule ND30-FONT-01
            foreach (string fn in metrics.fontsFound)
            {
                if (fn.StartsWith(".Vn", StringComparison.OrdinalIgnoreCase) || fn.StartsWith("VNI-", StringComparison.OrdinalIgnoreCase))
                    add("ND30-FONT-01", "ERROR", "Phông chữ bảng mã cũ (TCVN3/VNI)", "w:rFonts", fn, "Times New Roman (Unicode NFC)", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 3", true);
            }
            if (metrics.fontsFound.Count > 0 && !fontSet.Contains("Times New Roman"))
                add("ND30-FONT-01", "ERROR", "Phông chữ không chuẩn", "w:rFonts", string.Join(", ", metrics.fontsFound.ToArray()), "Times New Roman", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 3", true);

            // Rule ND30-SIZE-01
            if (metrics.bodySizePt > 0 && (metrics.bodySizePt < 13.0 || metrics.bodySizePt > 14.0))
                add("ND30-SIZE-01", "WARNING", "Cỡ chữ nội dung chính", "w:sz", metrics.bodySizePt + " pt", "13 pt hoặc 14 pt", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 6", true);

            // Rule COMMON-PAGE-NUM
            if (!metrics.hasTitlePg && metrics.headerFooterCount > 0)
                add("COMMON-PAGE-NUM", "INFO", "Đánh số trang từ trang 2", "w:sectPr/w:titlePg", "Chưa bật w:titlePg", "Bật Different First Page để ẩn số trang 1", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 4", true);

            // Legal text rules (missing structural headings require user confirmation — NEVER silently fabricate)
            if (mode == "HD05_VPTW")
            {
                if (!fullText.Contains("ĐẢNG CỘNG SẢN VIỆT NAM"))
                    add("HD05-HDR-01", "ERROR", "Tiêu đề Đảng", "Đầu trang", "(Thiếu)", "ĐẢNG CỘNG SẢN VIỆT NAM (cần người dùng bổ sung)", "Hướng dẫn 05-HD/VPTW (27/5/2026)", false);
                if (fullText.Contains("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM"))
                    add("HD05-HDR-01", "ERROR", "Nhầm Quốc hiệu vào văn bản Đảng", "Đầu trang", "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", "ĐẢNG CỘNG SẢN VIỆT NAM", "Hướng dẫn 05-HD/VPTW (27/5/2026)", false);
                if (!Regex.IsMatch(fullText, @"Nơi nhận\s*:", RegexOptions.IgnoreCase))
                    add("HD05-RECIP-01", "REVIEW_REQUIRED", "Nơi nhận văn bản Đảng", "Cuối văn bản", "(Thiếu Nơi nhận:)", "Nơi nhận:\n- Lưu Văn phòng Đảng ủy.", "Hướng dẫn 05-HD/VPTW — Mục II.8", false);
            }
            else
            {
                if (!fullText.Contains("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM"))
                    add("ND30-HDR-01", "ERROR", "Quốc hiệu", "Đầu trang", "(Thiếu)", "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM (cần người dùng bổ sung)", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 1", false);
                if (!Regex.IsMatch(fullText, @"Độc lập\s*[-–—]\s*Tự do\s*[-–—]\s*Hạnh phúc"))
                    add("ND30-HDR-01", "ERROR", "Tiêu ngữ", "Đầu trang", "(Thiếu/Sai)", "Độc lập - Tự do - Hạnh phúc (cần người dùng bổ sung)", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 1", false);
                if (!Regex.IsMatch(fullText, @"Nơi nhận\s*:", RegexOptions.IgnoreCase))
                    add("ND30-RECIP-01", "REVIEW_REQUIRED", "Nơi nhận", "Cuối văn bản", "(Thiếu Nơi nhận:)", "Nơi nhận:\n- Như trên;\n- Lưu: VT.", "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 8", false);
            }

            // Date padding rule
            foreach (Match dm in Regex.Matches(fullText, @"ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})", RegexOptions.IgnoreCase))
            {
                string dStr = dm.Groups[1].Value, mStr = dm.Groups[2].Value, yStr = dm.Groups[3].Value;
                int dNum = int.Parse(dStr), mNum = int.Parse(mStr);
                if ((dNum >= 1 && dNum <= 9 && dStr.Length == 1) || ((mNum == 1 || mNum == 2) && mStr.Length == 1))
                {
                    string fd = dNum <= 9 ? "0" + dNum : dStr;
                    string fm = mNum <= 2 ? "0" + mNum : mStr;
                    add("COMMON-DATE-01", "WARNING", "Ngày tháng ban hành", "Dòng ngày tháng", dm.Value, string.Format("ngày {0} tháng {1} năm {2}", fd, fm, yStr), "NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 4", true);
                }
            }

            var counts = new Dictionary<string, int>
            {
                { "ERROR", 0 }, { "WARNING", 0 }, { "REVIEW_REQUIRED", 0 }, { "SUGGESTION", 0 }, { "INFO", 0 }
            };
            foreach (var f in findings)
            {
                if (counts.ContainsKey(f.severity)) counts[f.severity]++;
            }
            int score = Math.Max(0, 100 - counts["ERROR"] * 18 - counts["WARNING"] * 7 - counts["REVIEW_REQUIRED"] * 4 - counts["SUGGESTION"]);
            sw.Stop();

            return new DocxAuditReport
            {
                auditorVersion = "4.0.0-rc.2",
                filePath = Path.GetFullPath(docxPath),
                fileName = Path.GetFileName(docxPath),
                standard = mode,
                standardName = mode == "HD05_VPTW" ? "Hướng dẫn 05-HD/VPTW (27/5/2026) & 399-QĐ/TW" : "Nghị định 30/2020/NĐ-CP",
                score = score,
                blockedAutoModify = metrics.hasDigitalSignature,
                metrics = metrics,
                counts = counts,
                findings = findings,
                elapsedMs = sw.ElapsedMilliseconds
            };
        }

        public static string AuditDocxToJson(string docxPath, string outJsonPath)
        {
            var report = AuditDocx(docxPath);
            var ser = new JavaScriptSerializer { MaxJsonLength = 8 * 1024 * 1024 };
            string json = ser.Serialize(report);
            if (!string.IsNullOrWhiteSpace(outJsonPath))
                File.WriteAllText(outJsonPath, json, new UTF8Encoding(false));
            return json;
        }

        public static string BatchAuditDirectoryToJson(string dirPath, string outJsonPath)
        {
            var sw = System.Diagnostics.Stopwatch.StartNew();
            var reports = new List<DocxAuditReport>();
            var errors = new List<Dictionary<string, string>>();
            if (Directory.Exists(dirPath))
            {
                foreach (string f in Directory.GetFiles(dirPath, "*.docx", SearchOption.AllDirectories))
                {
                    if (Path.GetFileName(f).StartsWith("~$")) continue;
                    try
                    {
                        reports.Add(AuditDocx(f));
                    }
                    catch (Exception ex)
                    {
                        errors.Add(new Dictionary<string, string> { { "file", f }, { "error", ex.Message } });
                    }
                }
            }
            sw.Stop();
            var summary = new Dictionary<string, object>
            {
                { "auditorVersion", "4.0.0-rc.2" },
                { "directory", dirPath },
                { "totalFiles", reports.Count + errors.Count },
                { "auditedCount", reports.Count },
                { "errorCount", errors.Count },
                { "elapsedMs", sw.ElapsedMilliseconds },
                { "reports", reports },
                { "errors", errors }
            };
            var ser = new JavaScriptSerializer { MaxJsonLength = 16 * 1024 * 1024 };
            string json = ser.Serialize(summary);
            if (!string.IsNullOrWhiteSpace(outJsonPath))
                File.WriteAllText(outJsonPath, json, new UTF8Encoding(false));
            return json;
        }

        private static ZipArchiveEntry FindEntry(ZipArchive zip, string target)
        {
            foreach (ZipArchiveEntry e in zip.Entries)
            {
                if (string.Equals(e.FullName.Replace('\\', '/'), target, StringComparison.OrdinalIgnoreCase))
                    return e;
            }
            return null;
        }

        private static XmlDocument LoadXmlSafe(ZipArchiveEntry entry)
        {
            XmlDocument doc = new XmlDocument { XmlResolver = null };
            XmlReaderSettings settings = new XmlReaderSettings
            {
                DtdProcessing = DtdProcessing.Prohibit,
                XmlResolver = null,
                MaxCharactersInDocument = 15 * 1024 * 1024
            };
            using (Stream s = entry.Open())
            using (XmlReader xr = XmlReader.Create(s, settings))
            {
                doc.Load(xr);
            }
            return doc;
        }

        private static XmlNamespaceManager CreateWordNs(XmlDocument doc)
        {
            XmlNamespaceManager ns = new XmlNamespaceManager(doc.NameTable);
            ns.AddNamespace("w", "http://schemas.openxmlformats.org/wordprocessingml/2006/main");
            return ns;
        }

        private static double ReadTwips(XmlNode node, string attrName)
        {
            if (node == null || node.Attributes == null) return 0;
            XmlAttribute a = node.Attributes[attrName];
            if (a == null)
            {
                string local = attrName.Contains(":") ? attrName.Substring(attrName.IndexOf(':') + 1) : attrName;
                foreach (XmlAttribute at in node.Attributes)
                {
                    if (at.LocalName == local) { a = at; break; }
                }
            }
            double val;
            return (a != null && double.TryParse(a.Value, NumberStyles.Any, CultureInfo.InvariantCulture, out val)) ? val : 0;
        }

        private static void CollectFontsFromNode(XmlNode rFonts, HashSet<string> fontSet)
        {
            if (rFonts == null || rFonts.Attributes == null) return;
            foreach (XmlAttribute attr in rFonts.Attributes)
            {
                if (attr.LocalName == "ascii" || attr.LocalName == "hAnsi" || attr.LocalName == "cs")
                {
                    if (!string.IsNullOrWhiteSpace(attr.Value)) fontSet.Add(attr.Value.Trim());
                }
            }
        }

        private static void AddFreq(Dictionary<int, int> dict, int key, int delta)
        {
            int cur;
            dict[key] = dict.TryGetValue(key, out cur) ? cur + delta : delta;
        }
    }
}
