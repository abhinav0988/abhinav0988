#!/usr/bin/env python3
"""Final Android design verification: deep-link every inventoried route, capture screenshots, tab nav + forms."""
from __future__ import annotations

import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "docs/qa/evidence/final-design"
OUT.mkdir(parents=True, exist_ok=True)
for sub in ("matrix", "nav", "forms", "self-care", "auth", "tabs", "after"):
    (OUT / sub).mkdir(parents=True, exist_ok=True)

PKG = "com.progressstack.app"
SCHEME = "progressstack:///"

# Representative logical screens across modules (deep-linkable). Nested edit/detail covered via samples + CRUD family.
ROUTES: list[tuple[str, str, str]] = [
    # Auth (may redirect if session present)
    ("auth", "login", "auth/login"),
    ("auth", "signup", "auth/signup"),
    ("auth", "forgot-password", "auth/forgot-password"),
    # Tabs
    ("tabs", "", "tabs/home"),
    ("tabs", "(tabs)/jobs", "tabs/jobs"),
    ("tabs", "(tabs)/study", "tabs/study"),
    ("tabs", "(tabs)/schedule", "tabs/schedule"),
    ("tabs", "(tabs)/more", "tabs/more"),
    # Career / productivity CRUD samples
    ("matrix", "r/companies", "crud/companies-list"),
    ("matrix", "r/companies/edit", "crud/companies-edit"),
    ("matrix", "r/applications", "crud/applications-list"),
    ("matrix", "r/interviews", "crud/interviews-list"),
    ("matrix", "r/tasks", "crud/tasks-list"),
    ("matrix", "r/targets", "crud/targets-list"),
    ("matrix", "r/notes", "crud/notes-list"),
    ("matrix", "r/resources", "crud/resources-list"),
    ("matrix", "r/study-topics", "crud/study-topics-list"),
    ("matrix", "r/daily-logs", "crud/daily-logs-list"),
    ("matrix", "r/calendar-events", "crud/calendar-events-list"),
    ("matrix", "r/code-changes", "crud/code-changes-list"),
    ("matrix", "r/journal", "crud/journal-list"),
    ("matrix", "r/communication", "crud/communication-list"),
    ("matrix", "r/weak-points", "crud/weak-points-list"),
    ("matrix", "r/microservices", "crud/microservices-list"),
    # Dedicated
    ("matrix", "analytics", "dedicated/analytics"),
    ("matrix", "calendar", "dedicated/calendar"),
    ("matrix", "search", "dedicated/search"),
    ("matrix", "notifications", "dedicated/notifications"),
    ("matrix", "dev", "dedicated/dev"),
    ("matrix", "dashboard/customise", "dedicated/dashboard-customise"),
    # Study
    ("matrix", "study/topics", "study/topics"),
    ("matrix", "study/board", "study/board"),
    ("matrix", "study/timer", "study/timer"),
    ("matrix", "study/practice", "study/practice"),
    ("matrix", "study/progress", "study/progress"),
    ("matrix", "study/productivity", "study/productivity"),
    ("matrix", "study/notes", "study/notes"),
    # Schedule
    ("matrix", "schedule/agenda", "schedule/agenda"),
    ("matrix", "schedule/plans", "schedule/plans"),
    ("matrix", "schedule/routines", "schedule/routines"),
    ("matrix", "schedule/missed", "schedule/missed"),
    ("matrix", "schedule/review", "schedule/review"),
    ("matrix", "schedule/report", "schedule/report"),
    ("matrix", "schedule/insights", "schedule/insights"),
    # Salary
    ("matrix", "salary", "salary/home"),
    ("matrix", "salary/market", "salary/market"),
    ("matrix", "salary/offers", "salary/offers"),
    ("matrix", "salary/practice", "salary/practice"),
    ("matrix", "salary/profile", "salary/profile"),
    ("matrix", "salary/roadmap", "salary/roadmap"),
    # Settings
    ("matrix", "settings", "settings/home"),
    ("matrix", "settings/profile", "settings/profile"),
    ("matrix", "settings/appearance", "settings/appearance"),
    ("matrix", "settings/preferences", "settings/preferences"),
    ("matrix", "settings/notifications", "settings/notifications"),
    ("matrix", "settings/account", "settings/account"),
    ("matrix", "settings/connections", "settings/connections"),
    ("matrix", "settings/data", "settings/data"),
    # Self-care hubs + key leaves
    ("self-care", "self-care", "self-care/hub"),
    ("self-care", "self-care/medicine", "self-care/medicine"),
    ("self-care", "self-care/medicine-today", "self-care/medicine-today"),
    ("self-care", "self-care/medicine-history", "self-care/medicine-history"),
    ("self-care", "self-care/medicine-inventory", "self-care/medicine-inventory"),
    ("self-care", "self-care/water", "self-care/water"),
    ("self-care", "self-care/food", "self-care/food"),
    ("self-care", "self-care/fitness", "self-care/fitness"),
    ("self-care", "self-care/gym", "self-care/gym"),
    ("self-care", "self-care/skincare", "self-care/skincare"),
    ("self-care", "self-care/sleep", "self-care/sleep"),
    ("self-care", "self-care/reading", "self-care/reading"),
    ("self-care", "self-care/habits", "self-care/habits"),
    ("self-care", "self-care/habit-calendar", "self-care/habit-calendar"),
    ("self-care", "self-care/habit-insights", "self-care/habit-insights"),
    ("self-care", "self-care/habit-settings", "self-care/habit-settings"),
    ("self-care", "self-care/appointments", "self-care/appointments"),
    ("self-care", "self-care/health", "self-care/health"),
    ("self-care", "self-care/reports", "self-care/reports"),
    ("self-care", "self-care/report-health", "self-care/report-health"),
    ("self-care", "self-care/report-habits", "self-care/report-habits"),
]


def adb(*args: str) -> str:
    return subprocess.check_output(["adb", *args], stderr=subprocess.DEVNULL).decode(errors="replace")


def route(path: str) -> None:
    target = SCHEME + path.lstrip("/")
    adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", target, PKG)
    time.sleep(2.4)


def shot(rel: str) -> Path:
    path = OUT / f"{rel}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as f:
        subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=f, check=True)
    return path


def dump_texts() -> list[str]:
    try:
        adb("shell", "uiautomator", "dump", "/sdcard/final-design.xml")
        xml = adb("shell", "cat", "/sdcard/final-design.xml")
        return [n.get("text") or "" for n in ET.fromstring(xml).iter("node") if n.get("text")]
    except Exception:
        return []


def classify(texts: list[str], route_path: str) -> str:
    joined = " | ".join(texts).lower()
    if "page not found" in joined or "couldn't find" in joined:
        return "FAIL"
    if "practice storage is unavailable" in joined or "study practice migration" in joined:
        return "BLOCKED"
    if not texts:
        return "PARTIAL"
    return "PASS"


def main() -> None:
    results = []
    # Tab UI taps
    route("")
    shot("tabs/home")
    for label, name in [("My Schedule", "tab-schedule"), ("Job Tracker", "tab-jobs"), ("Study", "tab-study"), ("More", "tab-more"), ("Home", "tab-home")]:
        try:
            xml = adb("shell", "uiautomator", "dump", "/sdcard/final-design.xml") or ""
            tree = ET.fromstring(adb("shell", "cat", "/sdcard/final-design.xml"))
            matches = [n for n in tree.iter("node") if (n.get("content-desc") or n.get("text") or "").casefold() == label.casefold()]
            if matches:
                n = next((x for x in matches if x.get("clickable") == "true"), matches[0])
                x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds", "0,0,0,0")))
                adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
                time.sleep(1.5)
                shot(f"nav/{name}")
                results.append({"id": name, "kind": "tab", "status": "PASS"})
            else:
                results.append({"id": name, "kind": "tab", "status": "NOT TESTED", "note": f"label missing: {label}"})
        except Exception as e:
            results.append({"id": name, "kind": "tab", "status": "FAIL", "error": str(e)})

    for folder, path, name in ROUTES:
        try:
            route(path)
            shot(f"{folder}/{name}")
            # After-fix copies for key AND defects
            if name in ("self-care/medicine", "self-care/habits", "crud/companies-list", "crud/companies-edit", "study/board"):
                shot(f"after/{name.replace('/', '-')}")
            texts = dump_texts()
            status = classify(texts, path)
            results.append({"id": name, "route": path, "status": status, "texts_sample": texts[:8]})
        except Exception as e:
            results.append({"id": name, "route": path, "status": "FAIL", "error": str(e)})

    # Form focus sample
    route("r/companies/edit")
    time.sleep(1)
    texts = dump_texts()
    try:
        tree = ET.fromstring(adb("shell", "cat", "/sdcard/final-design.xml"))
        edits = [n for n in tree.iter("node") if n.get("class") == "android.widget.EditText"]
        if edits:
            x1, y1, x2, y2 = map(int, re.findall(r"\d+", edits[0].get("bounds", "0,0,0,0")))
            adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
            time.sleep(0.5)
            shot("forms/companies-edit-focused")
            results.append({"id": "companies-edit-focus", "kind": "form", "status": "PASS"})
        else:
            results.append({"id": "companies-edit-focus", "kind": "form", "status": "PARTIAL", "note": "no EditText"})
    except Exception as e:
        results.append({"id": "companies-edit-focus", "kind": "form", "status": "FAIL", "error": str(e)})

    summary = {
        "routes_attempted": len([r for r in results if r.get("route")]),
        "pass": sum(1 for r in results if r.get("status") == "PASS"),
        "blocked": sum(1 for r in results if r.get("status") == "BLOCKED"),
        "fail": sum(1 for r in results if r.get("status") == "FAIL"),
        "partial": sum(1 for r in results if r.get("status") == "PARTIAL"),
        "not_tested": sum(1 for r in results if r.get("status") == "NOT TESTED"),
        "results": results,
    }
    (OUT / "final-design-results.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps({k: summary[k] for k in summary if k != "results"}, indent=2))


if __name__ == "__main__":
    main()
