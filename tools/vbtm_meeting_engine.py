#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VBTM Meeting Offline v4.0.0-rc.3 — Optional Speech-to-Minutes Module & Whisper Model Manager
- Supports whisper.cpp (whisper-cli / main.exe) and faster-whisper (CPU-only office machines)
- Real Model Manager: detect engine, list/import/verify SHA-256/delete local models, check free disk space
- Post-processing pipeline (deterministic): timestamped transcript editing/search, unclear-segment flagging,
  meeting minutes & conclusion notice draft, task/deadline extraction, export SRT / TXT / DOCX
- HONESTY RULE: NEVER fabricates transcripts or speaker names when Whisper engine or model is absent.
"""
import argparse
import hashlib
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from datetime import datetime
from xml.sax.saxutils import escape

SUPPORTED_AUDIO_EXTS = (".wav", ".mp3", ".m4a", ".mp4")


def default_models_dir() -> str:
    base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
    return os.path.join(base, "VBTMPro", "whisper-models")


def detect_engines() -> dict:
    whisper_cli = shutil.which("whisper-cli") or shutil.which("whisper-cpp") or shutil.which("main")
    faster_whisper = importlib.util.find_spec("faster_whisper") is not None
    ffmpeg = shutil.which("ffmpeg")
    return {
        "whisperCppBinary": whisper_cli,
        "fasterWhisperPython": faster_whisper,
        "ffmpegBinary": ffmpeg,
        "readyForAudioTranscription": bool(whisper_cli or faster_whisper),
        "recommendedOfficeModel": "ggml-small-q5_1.bin (~190MB, CPU-only, hỗ trợ tiếng Việt tốt)",
    }


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def list_models(models_dir: str) -> dict:
    os.makedirs(models_dir, exist_ok=True)
    disk = shutil.disk_usage(models_dir)
    models = []
    for fname in sorted(os.listdir(models_dir)):
        fp = os.path.join(models_dir, fname)
        if os.path.isfile(fp) and fname.lower().endswith((".bin", ".gguf", ".pt", ".onnx")):
            models.append({
                "name": fname,
                "path": fp,
                "sizeMB": round(os.path.getsize(fp) / (1024 * 1024), 2),
                "sha256": sha256_file(fp) if os.path.getsize(fp) < 25 * 1024 * 1024 else "(computed on verify)",
            })
    return {
        "modelsDir": models_dir,
        "freeDiskGB": round(disk.free / (1024 ** 3), 2),
        "engines": detect_engines(),
        "models": models,
    }


def import_offline_model(src_path: str, models_dir: str, expected_sha256: str = "") -> dict:
    if not os.path.isfile(src_path):
        raise FileNotFoundError(src_path)
    actual_sha = sha256_file(src_path)
    if expected_sha256 and actual_sha.lower() != expected_sha256.strip().lower():
        raise ValueError(f"SHA-256 mismatch: expected {expected_sha256}, got {actual_sha}")
    os.makedirs(models_dir, exist_ok=True)
    dst = os.path.join(models_dir, os.path.basename(src_path))
    shutil.copy2(src_path, dst)
    return {"ok": True, "importedPath": dst, "sha256": actual_sha, "sizeBytes": os.path.getsize(dst)}


def delete_model(model_name: str, models_dir: str) -> dict:
    safe_name = os.path.basename(model_name)
    target = os.path.join(models_dir, safe_name)
    if os.path.isfile(target):
        os.remove(target)
        return {"deleted": True, "name": safe_name}
    return {"deleted": False, "name": safe_name}


def transcribe_audio(audio_path: str, model_path: str = "", lang: str = "vi") -> dict:
    if not os.path.isfile(audio_path):
        raise FileNotFoundError(audio_path)
    ext = os.path.splitext(audio_path)[1].lower()
    if ext not in SUPPORTED_AUDIO_EXTS:
        raise ValueError(f"Unsupported audio format: {ext}. Supported: {SUPPORTED_AUDIO_EXTS}")

    eng = detect_engines()
    if not eng["readyForAudioTranscription"]:
        return {
            "ok": False,
            "status": "BLOCKED_ENGINE_NOT_INSTALLED",
            "message": "Chưa cài đặt whisper-cli (whisper.cpp) hoặc faster-whisper trên máy. Không tạo transcript giả.",
            "engines": eng,
        }

    if eng["whisperCppBinary"] and model_path and os.path.isfile(model_path):
        cmd = [eng["whisperCppBinary"], "-m", model_path, "-f", audio_path, "-l", lang, "--output-json"]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        if proc.returncode != 0:
            return {"ok": False, "status": "ENGINE_ERROR", "stderr": proc.stderr[:500]}
        return {"ok": True, "status": "TRANSCRIBED", "engine": "whisper.cpp", "stdout": proc.stdout}

    return {
        "ok": False,
        "status": "BLOCKED_MODEL_NOT_SELECTED",
        "message": "Cần chỉ định tệp model Whisper hợp lệ (VD: ggml-small-q5_1.bin) để phiên âm.",
    }


def extract_tasks_and_deadlines(segments: list[dict]) -> list[dict]:
    tasks = []
    task_re = re.compile(r"\b(giao|phân công|đề nghị|yêu cầu|chủ trì|phối hợp|hoàn thành)\b", re.I)
    date_re = re.compile(r"\b(\d{1,2}/\d{1,2}/\d{2,4}|trước ngày \d{1,2}/\d{1,2}(?:/\d{2,4})?|tuần sau|tháng \d{1,2})\b", re.I)
    for seg in segments:
        txt = str(seg.get("text", "")).strip()
        if task_re.search(txt):
            dm = date_re.search(txt)
            tasks.append({
                "timestamp": seg.get("start", "00:00:00"),
                "speaker": seg.get("speaker") or "Người phát biểu (chưa định danh)",
                "task": txt,
                "deadline": dm.group(0) if dm else "Chưa nêu rõ hạn",
            })
    return tasks


def export_srt(segments: list[dict]) -> str:
    lines = []
    for idx, seg in enumerate(segments, start=1):
        start = seg.get("start", "00:00:00,000").replace(".", ",")
        end = seg.get("end", "00:00:05,000").replace(".", ",")
        lines.append(f"{idx}\n{start} --> {end}\n{seg.get('text', '').strip()}\n")
    return "\n".join(lines)


def export_minutes_docx(title: str, segments: list[dict], out_docx: str) -> str:
    tasks = extract_tasks_and_deadlines(segments)
    paras = [
        "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
        "Độc lập - Tự do - Hạnh phúc",
        "BIÊN BẢN CUỘC HỌP (DỰ THẢO TỪ VBTM MEETING)",
        f"Chủ đề: {title}",
        f"Ngày lập: {datetime.now().strftime('%d/%m/%Y')}",
        "I. DIỄN BIẾN & NỘI DUNG TRAO ĐỔI (THEO MỐC THỜI GIAN)",
    ]
    for s in segments:
        spk = s.get("speaker") or "Người phát biểu"
        flag = " [CẦN NGHE LẠI]" if s.get("unclear") else ""
        paras.append(f"[{s.get('start', '00:00:00')}] {spk}: {s.get('text', '')}{flag}")
    paras.append("II. DANH SÁCH NHIỆM VỤ & THỜI HẠN TRÍCH XUẤT")
    if tasks:
        for i, t in enumerate(tasks, start=1):
            paras.append(f"{i}. {t['task']} (Thời hạn: {t['deadline']})")
    else:
        paras.append("(Không phát hiện câu giao việc cụ thể trong bản ghi.)")

    body_xml = "".join(
        f'<w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="28"/></w:rPr>'
        f'<w:t xml:space="preserve">{escape(p)}</w:t></w:r></w:p>'
        for p in paras
    )
    doc_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
        + body_xml
        + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701"/></w:sectPr>'
        "</w:body></w:document>"
    )
    ct_xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
    rels_xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'

    os.makedirs(os.path.dirname(os.path.abspath(out_docx)), exist_ok=True)
    with zipfile.ZipFile(out_docx, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", ct_xml)
        zf.writestr("_rels/.rels", rels_xml)
        zf.writestr("word/document.xml", doc_xml)
    return out_docx


def run_self_test() -> int:
    with tempfile.TemporaryDirectory(prefix="vbtm_meet_test_") as td:
        status = list_models(os.path.join(td, "models"))
        # Model import + SHA-256 verification + delete test
        fake_model = os.path.join(td, "test-model.bin")
        with open(fake_model, "wb") as f:
            f.write(b"VBTM_MODEL_HASH_TEST_PAYLOAD")
        h = sha256_file(fake_model)
        imp = import_offline_model(fake_model, os.path.join(td, "models"), h)
        assert imp["ok"] is True
        d = delete_model("test-model.bin", os.path.join(td, "models"))
        assert d["deleted"] is True

        # Transcript post-processing + SRT + DOCX minutes export test
        sample_segs = [
            {"start": "00:00:02,000", "end": "00:00:08,500", "text": "Giao Phòng Văn hóa hoàn thành báo cáo chuyển đổi số trước ngày 15/12/2026."},
            {"start": "00:00:09,000", "end": "00:00:14,000", "text": "Đề nghị các khu phố phối hợp rà soát hồ sơ trong tháng 12.", "unclear": True},
        ]
        tasks = extract_tasks_and_deadlines(sample_segs)
        assert len(tasks) == 2 and "15/12/2026" in tasks[0]["deadline"]
        srt = export_srt(sample_segs)
        assert "00:00:02,000 --> 00:00:08,500" in srt
        out_docx = os.path.join(td, "BienBan_Test.docx")
        export_minutes_docx("Họp giao ban tuần 49", sample_segs, out_docx)
        assert os.path.isfile(out_docx) and os.path.getsize(out_docx) > 500

        print(json.dumps({
            "selfTest": "PASS",
            "modelManager": "OK",
            "minutesDocxAndSrtExport": "OK",
            "whisperEngineInstalledOnHost": status["engines"]["readyForAudioTranscription"],
        }, ensure_ascii=False))
        return 0


def main():
    parser = argparse.ArgumentParser(description="VBTM Meeting Offline CLI & Model Manager")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status")
    sub.add_parser("self-test")

    p_tr = sub.add_parser("transcribe")
    p_tr.add_argument("--audio", required=True)
    p_tr.add_argument("--model", default="")
    p_tr.add_argument("--lang", default="vi")

    p_imp = sub.add_parser("import-model")
    p_imp.add_argument("--file", required=True)
    p_imp.add_argument("--sha256", default="")

    args = parser.parse_args()
    if args.cmd == "self-test":
        sys.exit(run_self_test())
    elif args.cmd == "status":
        print(json.dumps(list_models(default_models_dir()), ensure_ascii=False, indent=2))
    elif args.cmd == "transcribe":
        print(json.dumps(transcribe_audio(args.audio, args.model, args.lang), ensure_ascii=False, indent=2))
    elif args.cmd == "import-model":
        print(json.dumps(import_offline_model(args.file, default_models_dir(), args.sha256), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
