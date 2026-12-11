#!/usr/bin/env python3
"""Kiểm tra nội dung khóa học trước khi commit.

    python3 scripts/validate_content.py

Duyệt mọi khoá trong content/catalog.json; với từng khoá kiểm tra:
- course.json trỏ tới thư mục bài học có lesson.md
- quiz.json đúng cấu trúc (single đúng 1 đáp án, multi ≥ 1, numeric có answer)
- concept của mỗi câu quiz có trong concepts.json
- concepts.json: id không trùng, requires tồn tại, không có chu trình,
  lesson tồn tại, anchor có trong lesson.md
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1] / "content"
errors: list[str] = []
warnings: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


catalog = json.loads((ROOT / "catalog.json").read_text())
cross: list[tuple[str, str, str]] = []  # (khoá, khái niệm, "khoá-khác:id")
all_ids: set[str] = set()
totals = {"courses": 0, "lessons": 0, "concepts": 0, "questions": 0}


def check_course(cid_course: str, base_dir: pathlib.Path) -> None:
    course = json.loads((base_dir / "course.json").read_text())
    if course.get("id") != cid_course:
        err(f"[{cid_course}] course.json có id '{course.get('id')}' khác id trong catalog.json")
    graph = json.loads((base_dir / "concepts.json").read_text())
    concepts = {}
    for c in graph["concepts"]:
        if c["id"] in concepts:
            err(f"[{cid_course}] concepts.json: trùng id {c['id']}")
        concepts[c["id"]] = c

    lessons = {l["id"]: l for m in course["modules"] for l in m["lessons"]}
    anchors: dict[str, set[str]] = {}

    for lid, lesson in lessons.items():
        base = base_dir / lesson["path"]
        md = base / "lesson.md"
        if not md.exists():
            err(f"[{cid_course}] {lid}: thiếu {md.relative_to(ROOT)}")
            continue
        text = md.read_text()
        anchors[lid] = set(re.findall(r'<a id="([^"]+)"></a>', text))
        for src in re.findall(r'<img[^>]+src="([^"]+)"', text) + re.findall(r'!\[[^\]]*\]\(([^)\s]+)', text):
            if not re.match(r"(https?:|data:|/)", src) and not (base / src).exists():
                err(f"[{cid_course}] {lid}: ảnh '{src}' không tồn tại")
        for r in lesson.get("resources", []):
            if r.get("url") and not str(r["url"]).startswith("https://"):
                err(f"[{cid_course}] {lid}: link tài liệu '{r.get('label')}' phải bắt đầu bằng https://")
        qf = base / "quiz.json"
        if not qf.exists():
            warnings.append(f"[{cid_course}] {lid}: chưa có quiz.json")
            continue
        quiz = json.loads(qf.read_text())
        seen = set()
        for q in quiz["questions"]:
            where = f"{lid}/{q.get('id')}"
            if q["id"] in seen:
                err(f"[{cid_course}] {where}: trùng id câu hỏi")
            seen.add(q["id"])
            for key in ("type", "level", "concept", "prompt", "explanation"):
                if not q.get(key):
                    err(f"[{cid_course}] {where}: thiếu '{key}'")
            if q.get("concept") not in concepts:
                err(f"[{cid_course}] {where}: concept '{q.get('concept')}' không có trong concepts.json")
            elif concepts[q["concept"]].get("lesson") != lid:
                warnings.append(f"[{cid_course}] {where}: concept '{q['concept']}' thuộc bài khác")
            t = q.get("type")
            if t in ("single", "multi"):
                opts = q.get("options", [])
                n_ok = sum(1 for o in opts if o.get("correct"))
                if len(opts) < 2:
                    err(f"[{cid_course}] {where}: cần ít nhất 2 phương án")
                if t == "single" and n_ok != 1:
                    err(f"[{cid_course}] {where}: câu single phải có đúng 1 đáp án đúng (đang có {n_ok})")
                if t == "multi" and n_ok < 1:
                    err(f"[{cid_course}] {where}: câu multi cần ít nhất 1 đáp án đúng")
                for i, o in enumerate(opts):
                    if not o.get("why"):
                        err(f"[{cid_course}] {where}: phương án {i} thiếu giải thích 'why'")
            elif t == "numeric":
                if not isinstance(q.get("answer"), (int, float)):
                    err(f"[{cid_course}] {where}: câu numeric cần 'answer' là số")
                if q.get("tolerance", 0) < 0:
                    err(f"[{cid_course}] {where}: tolerance âm")
            else:
                err(f"[{cid_course}] {where}: type không hợp lệ '{t}'")

    for c in graph["concepts"]:
        for r in c["requires"]:
            if ":" in r:
                cross.append((cid_course, c["id"], r))
            elif r not in concepts:
                err(f"[{cid_course}] concept {c['id']}: requires '{r}' không tồn tại")
        if c.get("lesson") is not None:
            if c["lesson"] not in lessons:
                err(f"[{cid_course}] concept {c['id']}: lesson '{c['lesson']}' không có trong course.json")
            elif c.get("anchor") and c["anchor"] not in anchors.get(c["lesson"], set()):
                err(f"[{cid_course}] concept {c['id']}: anchor '#{c['anchor']}' không có trong lesson.md")

    # phát hiện chu trình
    state: dict[str, int] = {}

    def dfs(u: str, path: list[str]) -> None:
        state[u] = 1
        for v in concepts[u]["requires"]:
            if v not in concepts or ":" in v:
                continue
            if state.get(v) == 1:
                err(f"[{cid_course}] " + "concepts.json có chu trình: " + " -> ".join(path + [u, v]))
            elif v not in state:
                dfs(v, path + [u])
        state[u] = 2

    for cid in concepts:
        if cid not in state:
            dfs(cid, [])

    all_ids.update(f"{cid_course}:{k}" for k in concepts)
    n_q = sum(len(json.loads((base_dir / l["path"] / "quiz.json").read_text())["questions"])
              for l in lessons.values() if (base_dir / l["path"] / "quiz.json").exists())
    print(f"[{cid_course}] {len(lessons)} bài · {len(concepts)} khái niệm · {n_q} câu quiz")
    totals["courses"] += 1
    totals["lessons"] += len(lessons)
    totals["concepts"] += len(concepts)
    totals["questions"] += n_q


ids = [k["id"] for k in catalog["courses"]]
if len(ids) != len(set(ids)):
    err("catalog.json: trùng id khoá")
for k in catalog["courses"]:
    d = ROOT / k["path"]
    if not (d / "course.json").exists():
        err(f"[{k['id']}] thiếu {k['path']}/course.json")
        continue
    check_course(k["id"], d)

for course_id, cid, r in cross:
    if r not in all_ids:
        err(f"[{course_id}] concept {cid}: requires '{r}' (khoá khác) không tồn tại")

for w in warnings:
    print("⚠️ ", w)
for e in errors:
    print("❌", e)
print(f"\n{totals['courses']} khoá · {totals['lessons']} bài · {totals['concepts']} khái niệm · {totals['questions']} câu quiz · {len(errors)} lỗi · {len(warnings)} cảnh báo")
sys.exit(1 if errors else 0)
