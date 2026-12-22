"""CueLearn-Developer（SE-05）本地与 CI 统一自动化验证入口。

用法示例：
  python scripts/se/verify.py --suite mobile
  python scripts/se/verify.py --suite backend
  python scripts/se/verify.py --suite contract
  python scripts/se/verify.py --suite model
  python scripts/se/verify.py --suite all --out .local/se-v31/reports
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
MOBILE_DIR = REPO_ROOT / "frontend" / "mobile"
INFERENCE_DIR = REPO_ROOT / "services" / "inference"
SE_DOCS_DIR = REPO_ROOT / "docs" / "software-engineering"
DEFAULT_OUT_DIR = REPO_ROOT / ".local" / "se-v31" / "reports"


def _resolve_python() -> str:
    env_py = os.environ.get("SE_PYTHON", "").strip()
    if env_py and Path(env_py).exists():
        return env_py
    candidates = [
        INFERENCE_DIR / ".venv" / "Scripts" / "python.exe",
        INFERENCE_DIR / ".venv" / "bin" / "python",
        Path(r"D:\CueLearn-Final\CueLearn-final-android\services\inference\.venv\Scripts\python.exe"),
    ]
    for cand in candidates:
        if cand.exists():
            return str(cand)
    return sys.executable


def _resolve_pb_binary() -> str | None:
    env_pb = os.environ.get("PB_BINARY", "").strip()
    if env_pb and Path(env_pb).exists():
        return str(Path(env_pb).resolve())
    local_bin = Path(r"D:\CueLearn-Final\local-storage\bin\pocketbase.exe")
    if local_bin.exists():
        return str(local_bin.resolve())
    found = shutil.which("pocketbase")
    return str(Path(found).resolve()) if found else None


def _capture_version(cmd: list[str]) -> str:
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
        out = (r.stdout or r.stderr or "").strip().splitlines()
        return out[0] if out else f"exit={r.returncode}"
    except Exception as exc:
        return f"UNAVAILABLE ({exc})"


def _parse_junit(xml_path: Path) -> dict[str, Any]:
    if not xml_path.exists():
        return {"tests": 0, "failures": 0, "errors": 0, "skipped": 0, "node_ids": []}
    tree = ET.parse(xml_path)
    root = tree.getroot()
    cases = list(root.iter("testcase"))
    failures = 0
    errors = 0
    skipped = 0
    node_ids: list[str] = []
    for tc in cases:
        cls = tc.attrib.get("classname", "")
        name = tc.attrib.get("name", "")
        node_ids.append(f"{cls}::{name}" if cls else name)
        if tc.find("failure") is not None:
            failures += 1
        elif tc.find("error") is not None:
            errors += 1
        elif tc.find("skipped") is not None:
            skipped += 1
    return {
        "tests": len(cases),
        "failures": failures,
        "errors": errors,
        "skipped": skipped,
        "node_ids": node_ids,
    }


def _run_cmd(
    name: str,
    cmd: list[str],
    cwd: Path,
    log_file: Path,
    env_extra: dict[str, str] | None = None,
) -> dict[str, Any]:
    env = os.environ.copy()
    if env_extra:
        env.update(env_extra)
    t0 = time.perf_counter()
    proc = subprocess.run(
        cmd,
        cwd=str(cwd),
        env=env,
        text=True,
        capture_output=True,
        encoding="utf-8",
        errors="replace",
    )
    elapsed = round(time.perf_counter() - t0, 3)
    combined = f"$ {' '.join(cmd)}\n(cwd={cwd.relative_to(REPO_ROOT) if cwd != REPO_ROOT else '.'})\n\n--- STDOUT ---\n{proc.stdout}\n--- STDERR ---\n{proc.stderr}\n"
    log_file.write_text(combined, encoding="utf-8")
    return {
        "name": name,
        "command": " ".join(cmd),
        "cwd": str(cwd.relative_to(REPO_ROOT)) if cwd != REPO_ROOT else ".",
        "exit_code": proc.returncode,
        "status": "PASSED" if proc.returncode == 0 else "FAILED",
        "duration_seconds": elapsed,
        "log_file": str(log_file),
    }


def _run_static_doc_guard(out_dir: Path) -> dict[str, Any]:
    """静态检查：确保公开课程文档不含本机绝对路径或空白格式错误。"""
    t0 = time.perf_counter()
    pattern = re.compile(r"(?:[A-Za-z]:\\|Users\\ROG|/Users/)")
    violations: list[str] = []
    scanned = 0
    if SE_DOCS_DIR.exists():
        for fp in sorted(SE_DOCS_DIR.rglob("*")):
            if not fp.is_file() or fp.suffix.lower() not in {".md", ".html", ".json", ".txt"}:
                continue
            scanned += 1
            text = fp.read_text(encoding="utf-8", errors="replace")
            for idx, line in enumerate(text.splitlines(), start=1):
                if pattern.search(line):
                    rel = fp.relative_to(REPO_ROOT).as_posix()
                    violations.append(f"{rel}:{idx}: {line.strip()[:120]}")
    log_file = out_dir / "static_sanitization.log"
    if violations:
        log_file.write_text("\n".join(violations) + "\n", encoding="utf-8")
    else:
        log_file.write_text(f"OK: scanned {scanned} public course files, 0 absolute-path leaks.\n", encoding="utf-8")
    return {
        "name": "mobile_static_sanitization",
        "command": "internal:scan_public_course_docs",
        "cwd": ".",
        "exit_code": 0 if not violations else 1,
        "status": "PASSED" if not violations else "FAILED",
        "duration_seconds": round(time.perf_counter() - t0, 3),
        "log_file": str(log_file),
        "scanned_files": scanned,
        "violations": len(violations),
    }


def run_mobile(out_dir: Path) -> dict[str, Any]:
    steps: list[dict[str, Any]] = []
    node_bin = shutil.which("node")
    tsc_bin = MOBILE_DIR / "node_modules" / "typescript" / "bin" / "tsc"
    if not node_bin:
        return {"suite": "mobile", "status": "BLOCKED", "reason": "node not found", "steps": []}

    if tsc_bin.exists():
        steps.append(
            _run_cmd(
                "mobile_tsc",
                [node_bin, str(tsc_bin), "--noEmit"],
                MOBILE_DIR,
                out_dir / "mobile_tsc.log",
            )
        )
    else:
        steps.append(
            {
                "name": "mobile_tsc",
                "command": "node node_modules/typescript/bin/tsc --noEmit",
                "cwd": "frontend/mobile",
                "exit_code": 2,
                "status": "BLOCKED",
                "reason": "frontend/mobile/node_modules missing (run npm ci)",
                "duration_seconds": 0.0,
            }
        )

    test_files = sorted((MOBILE_DIR / "tests").glob("*.test.mjs"))
    for tf in test_files:
        steps.append(
            _run_cmd(
                f"mobile_test_{tf.stem}",
                [node_bin, str(tf)],
                MOBILE_DIR,
                out_dir / f"mobile_{tf.stem}.log",
            )
        )

    steps.append(_run_static_doc_guard(out_dir))
    ok = all(s["exit_code"] == 0 for s in steps) and len(test_files) > 0
    return {
        "suite": "mobile",
        "status": "PASSED" if ok else "FAILED",
        "node_version": _capture_version([node_bin, "-v"]),
        "test_files": [tf.name for tf in test_files],
        "steps": steps,
    }


def _run_pytest_suite(
    suite: str,
    pytest_args: list[str],
    out_dir: Path,
    require_pb: bool,
) -> dict[str, Any]:
    py = _resolve_python()
    pb = _resolve_pb_binary()
    if require_pb and not pb:
        return {
            "suite": suite,
            "status": "BLOCKED",
            "reason": "PB_BINARY not found; set PB_BINARY to pocketbase absolute path",
            "python": py,
            "steps": [],
        }
    xml_path = out_dir / f"junit_{suite}.xml"
    env_extra: dict[str, str] = {"QT_QPA_PLATFORM": "offscreen"}
    if pb:
        env_extra["PB_BINARY"] = pb
    cmd = [py, "-m", "pytest", *pytest_args, "-v", f"--junitxml={xml_path}"]
    step = _run_cmd(f"pytest_{suite}", cmd, INFERENCE_DIR, out_dir / f"{suite}.log", env_extra=env_extra)
    junit = _parse_junit(xml_path)
    step["junit"] = junit
    has_real_tests = junit["tests"] > 0 and junit["skipped"] < junit["tests"]
    passed = step["exit_code"] == 0 and has_real_tests
    return {
        "suite": suite,
        "status": "PASSED" if passed else "FAILED",
        "python_version": _capture_version([py, "--version"]),
        "pb_version": _capture_version([pb, "--version"]) if pb else "N/A",
        "junit_xml": str(xml_path),
        "junit": junit,
        "steps": [step],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="CueLearn-Developer 统一自动化验证入口 (SE-05)")
    parser.add_argument("--suite", choices=["mobile", "backend", "contract", "model", "all"], default="all")
    parser.add_argument("--out", default=str(DEFAULT_OUT_DIR), help="报告与日志输出目录")
    args = parser.parse_args()

    out_dir = Path(args.out)
    if not out_dir.is_absolute():
        out_dir = (REPO_ROOT / out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    selected = ["mobile", "backend", "contract", "model"] if args.suite == "all" else [args.suite]
    results: dict[str, Any] = {}
    unique_pytest_nodes: set[str] = set()

    for name in selected:
        if name == "mobile":
            results[name] = run_mobile(out_dir)
        elif name == "backend":
            results[name] = _run_pytest_suite(
                "backend",
                ["tests/test_v3_adaptive_ring.py", "-k", "T04 or T05 or T08 or T13"],
                out_dir,
                require_pb=True,
            )
        elif name == "contract":
            results[name] = _run_pytest_suite(
                "contract",
                ["tests/test_inference_api.py", "tests/test_v3_adaptive_ring.py"],
                out_dir,
                require_pb=True,
            )
        elif name == "model":
            results[name] = _run_pytest_suite(
                "model",
                ["tests/test_v3_learning_integrity.py"],
                out_dir,
                require_pb=False,
            )
        junit = results[name].get("junit")
        if junit and junit.get("node_ids"):
            unique_pytest_nodes.update(junit["node_ids"])

    all_passed = all(v.get("status") == "PASSED" for v in results.values())
    summary = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "platform": platform.platform(),
        "suite_arg": args.suite,
        "overall_status": "PASSED" if all_passed else "FAILED",
        "unique_pytest_cases": len(unique_pytest_nodes),
        "suites": results,
    }
    summary_json = out_dir / f"summary_{args.suite}.json"
    summary_json.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    md_lines = [
        f"# CueLearn-Developer 自动化验证摘要（`--suite {args.suite}`）",
        "",
        f"- **生成时间（UTC）**：`{summary['generated_at_utc']}`",
        f"- **运行平台**：`{summary['platform']}`",
        f"- **总体结论**：**`{summary['overall_status']}`**",
        f"- **去重后 Pytest 用例数**：`{summary['unique_pytest_cases']}`",
        "",
        "| 套件 | 状态 | 关键详情 |",
        "| --- | --- | --- |",
    ]
    for sname, sdata in results.items():
        if sname == "mobile":
            detail = f"steps={len(sdata.get('steps', []))}, test_files={len(sdata.get('test_files', []))}"
        else:
            j = sdata.get("junit", {})
            detail = f"tests={j.get('tests', 0)}, failures={j.get('failures', 0)}, skipped={j.get('skipped', 0)}"
        md_lines.append(f"| `{sname}` | **{sdata.get('status')}** | {detail} |")
    (out_dir / f"summary_{args.suite}.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")

    print(json.dumps({"overall_status": summary["overall_status"], "summary_json": str(summary_json)}, ensure_ascii=False))
    for sname, sdata in results.items():
        print(f"  - {sname}: {sdata.get('status')}")
        for st in sdata.get("steps", []):
            print(f"      * {st['name']}: {st['status']} (exit={st['exit_code']}, {st.get('duration_seconds', 0)}s)")
    return 0 if all_passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
