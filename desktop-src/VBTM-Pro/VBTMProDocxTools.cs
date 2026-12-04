using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Xml;

namespace VBTMProSuite
{
    /// <summary>
    /// VBTM Pro 4.0.0-rc.3 — Real Non-Destructive OpenXML Document Pro CLI Engine:
    ///   --normalize-docx <in.docx> <out.docx> [--dry-run] [--backup-dir <dir>]
    ///   --batch-normalize-dir <inDir> <outDir> [--dry-run]
    ///   --compare-docx <a.docx> <b.docx> <out.json>
    ///   --mailmerge <template.docx> <data.csv> <outDir> [--dry-run]
    /// Bảo toàn tuyệt đối bảng biểu, hình ảnh, header, footer, style, numbering, bookmark, hyperlink, footnote, track changes.
    /// Từ chối tuyệt đối chỉnh sửa tệp có chữ ký số (_xmlsignatures/).
    /// </summary>
    public static class VbtmDocxProTools
    {
        private const int MaxZipEntries = 2000;
        private const long MaxTotalUncompressedBytes = 100L * 1024L * 1024L;

        public static Dictionary<string, object> NormalizeDocx(string inPath, string outPath, bool dryRun, string backupDir)
        {
            var sw = System.Diagnostics.Stopwatch.StartNew();
            if (string.IsNullOrWhiteSpace(inPath) || !File.Exists(inPath))
                throw new FileNotFoundException("Không tìm thấy tệp nguồn .docx.", inPath);

            string fullIn = Path.GetFullPath(inPath);
            string fullOut = string.IsNullOrWhiteSpace(outPath)
                ? Path.Combine(Path.GetDirectoryName(fullIn), Path.GetFileNameWithoutExtension(fullIn) + "_normalized.docx")
                : Path.GetFullPath(outPath);

            if (string.Equals(fullIn, fullOut, StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Không ghi đè trực tiếp tệp gốc mặc định. Hãy chỉ định đường dẫn đầu ra khác.");

            var auditBefore = VbtmDocxStructuralAuditor.AuditDocx(fullIn);
            if (auditBefore.blockedAutoModify)
            {
                return new Dictionary<string, object>
                {
                    { "ok", false },
                    { "blocked", true },
                    { "reason", "Tệp có chữ ký số (_xmlsignatures/) — bị chặn chỉnh sửa theo Điều 13 NĐ 30/2020/NĐ-CP." },
                    { "input", fullIn },
                    { "dryRun", dryRun }
                };
            }

            var plannedChanges = new List<string>();
            if (Math.Abs(auditBefore.metrics.widthMm - 210) > 3 || Math.Abs(auditBefore.metrics.heightMm - 297) > 3)
                plannedChanges.Add("Chuẩn hóa khổ giấy A4 (210x297mm)");
            if (auditBefore.metrics.leftMm < 29.5 || auditBefore.metrics.leftMm > 35.5)
                plannedChanges.Add("Chuẩn hóa lề trái về 30mm (1701 twips)");
            if (auditBefore.metrics.rightMm < 14.5 || auditBefore.metrics.rightMm > 20.5)
                plannedChanges.Add("Chuẩn hóa lề phải về 15mm (850 twips)");
            if (auditBefore.metrics.topMm < 19.5 || auditBefore.metrics.topMm > 25.5)
                plannedChanges.Add("Chuẩn hóa lề trên về 20mm (1134 twips)");
            if (auditBefore.metrics.bottomMm < 19.5 || auditBefore.metrics.bottomMm > 25.5)
                plannedChanges.Add("Chuẩn hóa lề dưới về 20mm (1134 twips)");
            if (!auditBefore.metrics.fontsFound.Contains("Times New Roman"))
                plannedChanges.Add("Chuẩn hóa phông chữ sang Times New Roman");
            if (!auditBefore.metrics.hasTitlePg)
                plannedChanges.Add("Bật w:titlePg (ẩn số trang 1, đánh số từ trang 2)");

            string backupPath = null;
            if (!dryRun)
            {
                if (!string.IsNullOrWhiteSpace(backupDir))
                {
                    Directory.CreateDirectory(backupDir);
                    backupPath = Path.Combine(backupDir, Path.GetFileNameWithoutExtension(fullIn) + "_bak_" + DateTime.Now.ToString("yyyyMMdd_HHmmss") + ".docx");
                    File.Copy(fullIn, backupPath, true);
                }

                Directory.CreateDirectory(Path.GetDirectoryName(fullOut));
                string tempOut = fullOut + ".tmp";
                if (File.Exists(tempOut)) File.Delete(tempOut);

                using (ZipArchive srcZip = ZipFile.OpenRead(fullIn))
                {
                    ValidateZipLimits(srcZip);
                    using (ZipArchive dstZip = ZipFile.Open(tempOut, ZipArchiveMode.Create))
                    {
                        foreach (ZipArchiveEntry entry in srcZip.Entries)
                        {
                            string norm = entry.FullName.Replace('\\', '/');
                            ZipArchiveEntry outEntry = dstZip.CreateEntry(entry.FullName, CompressionLevel.Optimal);
                            if (string.Equals(norm, "word/document.xml", StringComparison.OrdinalIgnoreCase))
                            {
                                string modifiedXml = NormalizeDocumentXml(entry, auditBefore.standard);
                                using (var swXml = new StreamWriter(outEntry.Open(), new UTF8Encoding(false)))
                                    swXml.Write(modifiedXml);
                            }
                            else
                            {
                                // Sao chép nguyên vẹn 100% ảnh, bảng style, numbering, header, footer, footnote, rels, track changes
                                using (Stream sIn = entry.Open())
                                using (Stream sOut = outEntry.Open())
                                    sIn.CopyTo(sOut);
                            }
                        }
                    }
                }
                if (File.Exists(fullOut)) File.Delete(fullOut);
                File.Move(tempOut, fullOut);
            }

            sw.Stop();
            var auditAfter = !dryRun ? VbtmDocxStructuralAuditor.AuditDocx(fullOut) : null;
            var manualRequired = new List<Dictionary<string, string>>();
            if (auditAfter != null && auditAfter.findings != null)
            {
                foreach (var f in auditAfter.findings)
                {
                    manualRequired.Add(new Dictionary<string, string>
                    {
                        { "ruleId", f.ruleId },
                        { "severity", f.severity },
                        { "component", f.component },
                        { "suggestedVal", f.suggestedVal }
                    });
                }
            }
            return new Dictionary<string, object>
            {
                { "ok", true },
                { "dryRun", dryRun },
                { "standard", auditBefore.standard },
                { "input", fullIn },
                { "output", dryRun ? null : fullOut },
                { "backupPath", backupPath },
                { "scoreBefore", auditBefore.score },
                { "scoreAfter", auditAfter != null ? (object)auditAfter.score : null },
                { "plannedChanges", plannedChanges },
                { "manualReviewRequired", manualRequired },
                { "elapsedMs", sw.ElapsedMilliseconds }
            };
        }

        public static Dictionary<string, object> BatchNormalizeDirectory(string inDir, string outDir, bool dryRun)
        {
            var sw = System.Diagnostics.Stopwatch.StartNew();
            var items = new List<Dictionary<string, object>>();
            int okCount = 0, blockedCount = 0, errCount = 0;
            if (Directory.Exists(inDir))
            {
                if (!dryRun) Directory.CreateDirectory(outDir);
                foreach (string f in Directory.GetFiles(inDir, "*.docx", SearchOption.AllDirectories))
                {
                    if (Path.GetFileName(f).StartsWith("~$")) continue;
                    string rel = f.Substring(inDir.TrimEnd('\\', '/').Length).TrimStart('\\', '/');
                    string target = Path.Combine(outDir, rel);
                    try
                    {
                        var r = NormalizeDocx(f, target, dryRun, null);
                        items.Add(r);
                        if ((bool)r["ok"]) okCount++;
                        else if (r.ContainsKey("blocked") && (bool)r["blocked"]) blockedCount++;
                    }
                    catch (Exception ex)
                    {
                        errCount++;
                        items.Add(new Dictionary<string, object> { { "ok", false }, { "input", f }, { "error", ex.Message } });
                    }
                }
            }
            sw.Stop();
            return new Dictionary<string, object>
            {
                { "dryRun", dryRun },
                { "inDir", inDir },
                { "outDir", outDir },
                { "okCount", okCount },
                { "blockedCount", blockedCount },
                { "errorCount", errCount },
                { "elapsedMs", sw.ElapsedMilliseconds },
                { "items", items }
            };
        }

        public static Dictionary<string, object> CompareDocx(string pathA, string pathB)
        {
            var sw = System.Diagnostics.Stopwatch.StartNew();
            var segsA = OfflineVietnameseSpellEngine.ExtractSegmentsFromDocx(pathA);
            var segsB = OfflineVietnameseSpellEngine.ExtractSegmentsFromDocx(pathB);
            var linesA = new List<string>();
            var linesB = new List<string>();
            foreach (var s in segsA) linesA.Add(s.Text);
            foreach (var s in segsB) linesB.Add(s.Text);

            var setA = new HashSet<string>(linesA);
            var setB = new HashSet<string>(linesB);
            var removed = new List<string>();
            var added = new List<string>();
            int unchanged = 0;
            foreach (var l in linesA) { if (setB.Contains(l)) unchanged++; else removed.Add(l); }
            foreach (var l in linesB) { if (!setA.Contains(l)) added.Add(l); }

            string txtA = string.Join("\n", linesA.ToArray());
            string txtB = string.Join("\n", linesB.ToArray());
            var numsA = ExtractSet(txtA, @"\b\d+(?:[.,]\d+)*%?");
            var numsB = ExtractSet(txtB, @"\b\d+(?:[.,]\d+)*%?");
            var datesA = ExtractSet(txtA, @"\b\d{1,2}/\d{1,2}/\d{2,4}\b|ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4}");
            var datesB = ExtractSet(txtB, @"\b\d{1,2}/\d{1,2}/\d{2,4}\b|ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4}");
            sw.Stop();

            return new Dictionary<string, object>
            {
                { "fileA", Path.GetFullPath(pathA) },
                { "fileB", Path.GetFullPath(pathB) },
                { "segmentsA", linesA.Count },
                { "segmentsB", linesB.Count },
                { "unchanged", unchanged },
                { "removedCount", removed.Count },
                { "addedCount", added.Count },
                { "removed", removed },
                { "added", added },
                { "numberChanges", DiffSets(numsA, numsB) },
                { "dateChanges", DiffSets(datesA, datesB) },
                { "elapsedMs", sw.ElapsedMilliseconds }
            };
        }

        public static Dictionary<string, object> MailMergeDocxCsv(string templateDocx, string csvPath, string outDir, bool dryRun)
        {
            var sw = System.Diagnostics.Stopwatch.StartNew();
            if (!File.Exists(templateDocx)) throw new FileNotFoundException("Không tìm thấy tệp mẫu .docx.", templateDocx);
            if (!File.Exists(csvPath)) throw new FileNotFoundException("Không tìm thấy tệp dữ liệu .csv.", csvPath);

            var rows = ParseCsvFile(csvPath);
            if (rows.Count < 2) throw new InvalidDataException("Tệp CSV cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu.");
            var headers = rows[0];
            var outputs = new List<Dictionary<string, object>>();
            if (!dryRun) Directory.CreateDirectory(outDir);

            for (int r = 1; r < rows.Count; r++)
            {
                var row = rows[r];
                var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                for (int c = 0; c < headers.Count; c++)
                    map[headers[c]] = c < row.Count ? row[c] : "";

                string outName = string.Format("Merged_{0:D3}.docx", r);
                string outFile = Path.Combine(outDir, outName);
                int replacedCount = 0;

                if (!dryRun)
                {
                    using (ZipArchive srcZip = ZipFile.OpenRead(templateDocx))
                    {
                        ValidateZipLimits(srcZip);
                        if (File.Exists(outFile)) File.Delete(outFile);
                        using (ZipArchive dstZip = ZipFile.Open(outFile, ZipArchiveMode.Create))
                        {
                            foreach (ZipArchiveEntry entry in srcZip.Entries)
                            {
                                ZipArchiveEntry outEntry = dstZip.CreateEntry(entry.FullName, CompressionLevel.Optimal);
                                string norm = entry.FullName.Replace('\\', '/').ToLowerInvariant();
                                if (norm == "word/document.xml" || norm.StartsWith("word/header") || norm.StartsWith("word/footer"))
                                {
                                    string xml;
                                    using (var sr = new StreamReader(entry.Open(), Encoding.UTF8)) xml = sr.ReadToEnd();
                                    foreach (var kv in map)
                                    {
                                        string tok = "{{" + kv.Key + "}}";
                                        if (xml.IndexOf(tok, StringComparison.Ordinal) >= 0)
                                        {
                                            xml = xml.Replace(tok, System.Security.SecurityElement.Escape(kv.Value));
                                            replacedCount++;
                                        }
                                    }
                                    using (var swOut = new StreamWriter(outEntry.Open(), new UTF8Encoding(false))) swOut.Write(xml);
                                }
                                else
                                {
                                    using (Stream sIn = entry.Open())
                                    using (Stream sOut = outEntry.Open())
                                        sIn.CopyTo(sOut);
                                }
                            }
                        }
                    }
                }
                outputs.Add(new Dictionary<string, object>
                {
                    { "rowIndex", r },
                    { "outputFile", dryRun ? null : outFile },
                    { "replacedFields", replacedCount }
                });
            }
            sw.Stop();
            return new Dictionary<string, object>
            {
                { "ok", true },
                { "dryRun", dryRun },
                { "template", Path.GetFullPath(templateDocx) },
                { "csv", Path.GetFullPath(csvPath) },
                { "totalGenerated", outputs.Count },
                { "elapsedMs", sw.ElapsedMilliseconds },
                { "outputs", outputs }
            };
        }

        private static string NormalizeDocumentXml(ZipArchiveEntry docEntry, string standard)
        {
            XmlDocument xdoc = new XmlDocument { XmlResolver = null, PreserveWhitespace = true };
            XmlReaderSettings settings = new XmlReaderSettings
            {
                DtdProcessing = DtdProcessing.Prohibit,
                XmlResolver = null,
                MaxCharactersInDocument = 20 * 1024 * 1024
            };
            using (Stream s = docEntry.Open())
            using (XmlReader xr = XmlReader.Create(s, settings))
                xdoc.Load(xr);

            XmlNamespaceManager ns = new XmlNamespaceManager(xdoc.NameTable);
            string wNs = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
            ns.AddNamespace("w", wNs);

            // 1. Chuẩn hóa mọi w:sectPr (A4 + lề 30-15-20-20mm + w:titlePg)
            XmlNodeList sectNodes = xdoc.SelectNodes("//w:sectPr", ns);
            if (sectNodes != null)
            {
                foreach (XmlNode sect in sectNodes)
                {
                    XmlElement pgSz = sect.SelectSingleNode("./w:pgSz", ns) as XmlElement;
                    if (pgSz == null) { pgSz = xdoc.CreateElement("w", "pgSz", wNs); sect.AppendChild(pgSz); }
                    pgSz.SetAttribute("w", wNs, "11906");
                    pgSz.SetAttribute("h", wNs, "16838");

                    XmlElement pgMar = sect.SelectSingleNode("./w:pgMar", ns) as XmlElement;
                    if (pgMar == null) { pgMar = xdoc.CreateElement("w", "pgMar", wNs); sect.AppendChild(pgMar); }
                    pgMar.SetAttribute("top", wNs, "1134");
                    pgMar.SetAttribute("right", wNs, "850");
                    pgMar.SetAttribute("bottom", wNs, "1134");
                    pgMar.SetAttribute("left", wNs, "1701");

                    if (sect.SelectSingleNode("./w:titlePg", ns) == null)
                        sect.AppendChild(xdoc.CreateElement("w", "titlePg", wNs));
                }
            }

            // 2. Chuẩn hóa phông chữ các w:rFonts sang Times New Roman
            XmlNodeList rFontsNodes = xdoc.SelectNodes("//w:rFonts", ns);
            if (rFontsNodes != null)
            {
                foreach (XmlElement rf in rFontsNodes)
                {
                    rf.SetAttribute("ascii", wNs, "Times New Roman");
                    rf.SetAttribute("hAnsi", wNs, "Times New Roman");
                    rf.SetAttribute("cs", wNs, "Times New Roman");
                }
            }

            // 3. Tự động sửa các quy tắc cú pháp tất định an toàn (KHÔNG tự bịa nội dung còn thiếu):
            //    - COMMON-DATE-01: thêm số 0 trước ngày 1-9 và tháng 1-2
            //    - HD05-NUM-01 / HD05-SIGN-01: bỏ dấu hai chấm sau "Số:" văn bản Đảng, đổi "TM." -> "T/M"
            //    - ND30-SIGN-01: đổi "T/M" -> "TM." cho văn bản hành chính
            XmlNodeList textNodes = xdoc.SelectNodes("//w:t", ns);
            if (textNodes != null)
            {
                foreach (XmlNode tn in textNodes)
                {
                    if (string.IsNullOrEmpty(tn.InnerText)) continue;
                    string orig = tn.InnerText;
                    string updated = Regex.Replace(orig, @"ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})", m =>
                    {
                        int dNum = int.Parse(m.Groups[1].Value);
                        int mNum = int.Parse(m.Groups[2].Value);
                        string dStr = (dNum >= 1 && dNum <= 9) ? ("0" + dNum) : m.Groups[1].Value;
                        string mStr = (mNum == 1 || mNum == 2) ? ("0" + mNum) : m.Groups[2].Value;
                        return string.Format("ngày {0} tháng {1} năm {2}", dStr, mStr, m.Groups[3].Value);
                    }, RegexOptions.IgnoreCase);

                    if (string.Equals(standard, "HD05_VPTW", StringComparison.OrdinalIgnoreCase))
                    {
                        updated = Regex.Replace(updated, @"\bSố\s*:\s*([0-9.]+-)", "Số $1");
                        updated = Regex.Replace(updated, @"\bTM\.\s+(ĐẢNG ỦY|BAN THƯỜNG VỤ|CHI BỘ|BAN CHẤP HÀNH)", "T/M $1");
                    }
                    else
                    {
                        updated = Regex.Replace(updated, @"\bT/M\s+(ỦY BAN NHÂN DÂN|UBND|HỘI ĐỒNG NHÂN DÂN|HĐND)", "TM. $1");
                    }

                    if (!string.Equals(orig, updated, StringComparison.Ordinal))
                    {
                        tn.InnerText = updated;
                    }
                }
            }

            using (var ms = new MemoryStream())
            {
                var xws = new XmlWriterSettings { Encoding = new UTF8Encoding(false), Indent = false, OmitXmlDeclaration = false };
                using (var xw = XmlWriter.Create(ms, xws))
                {
                    xdoc.Save(xw);
                }
                return Encoding.UTF8.GetString(ms.ToArray());
            }
        }

        private static void ValidateZipLimits(ZipArchive zip)
        {
            if (zip.Entries.Count > MaxZipEntries)
                throw new InvalidDataException("DOCX vượt giới hạn số tệp nén " + MaxZipEntries + " (Zip Bomb Guard).");
            long total = 0;
            foreach (ZipArchiveEntry e in zip.Entries)
            {
                if (e.Length < 0 || total > MaxTotalUncompressedBytes - e.Length)
                    throw new InvalidDataException("DOCX vượt giới hạn giải nén 100MB (Zip Bomb Guard).");
                total += e.Length;
            }
        }

        private static HashSet<string> ExtractSet(string text, string pattern)
        {
            var set = new HashSet<string>(StringComparer.Ordinal);
            foreach (Match m in Regex.Matches(text ?? "", pattern, RegexOptions.IgnoreCase))
                set.Add(m.Value);
            return set;
        }

        private static Dictionary<string, object> DiffSets(HashSet<string> a, HashSet<string> b)
        {
            var rem = new List<string>();
            var add = new List<string>();
            foreach (var x in a) if (!b.Contains(x)) rem.Add(x);
            foreach (var x in b) if (!a.Contains(x)) add.Add(x);
            return new Dictionary<string, object> { { "removed", rem }, { "added", add } };
        }

        private static List<List<string>> ParseCsvFile(string path)
        {
            var rows = new List<List<string>>();
            foreach (string rawLine in File.ReadAllLines(path, Encoding.UTF8))
            {
                if (string.IsNullOrWhiteSpace(rawLine)) continue;
                var cells = new List<string>();
                var cur = new StringBuilder();
                bool inQ = false;
                for (int i = 0; i < rawLine.Length; i++)
                {
                    char ch = rawLine[i];
                    if (ch == '"')
                    {
                        if (inQ && i + 1 < rawLine.Length && rawLine[i + 1] == '"') { cur.Append('"'); i++; }
                        else inQ = !inQ;
                    }
                    else if (ch == ',' && !inQ)
                    {
                        cells.Add(cur.ToString().Trim());
                        cur.Clear();
                    }
                    else cur.Append(ch);
                }
                cells.Add(cur.ToString().Trim());
                rows.Add(cells);
            }
            return rows;
        }

        public static void WriteJson(object obj, string outJsonPath)
        {
            var ser = new JavaScriptSerializer { MaxJsonLength = 16 * 1024 * 1024 };
            string json = ser.Serialize(obj);
            if (!string.IsNullOrWhiteSpace(outJsonPath))
                File.WriteAllText(outJsonPath, json, new UTF8Encoding(false));
        }
    }
}
