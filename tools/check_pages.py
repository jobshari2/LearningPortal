#!/usr/bin/env python3
"""Lint module pages for the conventions in AUTHORING.md.

    python3 tools/check_pages.py                 # every page
    python3 tools/check_pages.py modules/06-pods.html modules/07-deployments.html

Exits non-zero when a page breaks a rule.
"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
PRE_CLASSES = {"shell", "yaml", "output", "code", "diagram"}
SITE_JS = (ROOT / "assets" / "js" / "site.js").read_text(encoding="utf-8")
# Track folders and the planned module files in each, read from the course map in site.js.
TRACK_DIRS = {"modules": "MODULES", "security": "SEC_MODULES", "apis": "API_MODULES", "system-design": "SD_MODULES", "databases": "DB_MODULES",
              "platform-engineering": "PE_MODULES", "architecture": "ARCH_MODULES", "cloud": "CL_MODULES", "ai": "AI_MODULES", "leadership": "LD_MODULES", "lifecycle": "LC_MODULES"}
TRACK_IDS = {"modules": "kubernetes", "security": "security", "apis": "apis", "system-design": "system-design", "databases": "databases",
             "platform-engineering": "platform-engineering", "architecture": "architecture", "cloud": "cloud", "ai": "ai", "leadership": "leadership", "lifecycle": "lifecycle"}


def planned(var):
    block = re.search(r"var " + var + r" = \[(.*?)\n  \];", SITE_JS, re.S)
    return {f"{n}-{i}.html" for n, i in re.findall(r"n: '(\d\d)', id: '([^']+)'", block.group(1))} if block else set()


PLANNED = {d: planned(v) for d, v in TRACK_DIRS.items()}
MODULE_FILES = PLANNED["modules"]
ICONS = set(re.findall(r"^    ([a-z]+): '<", SITE_JS.split("var ICON_PATHS = {")[1].split("};")[0], re.M))
PLAYGROUNDS = set(re.findall(r"^  PLAY\.([a-z]+) = ", (ROOT / "assets" / "js" / "playgrounds.js").read_text(encoding="utf-8"), re.M)) \
    if (ROOT / "assets" / "js" / "playgrounds.js").exists() else set()
REFERENCE_PAGES = {"toolkit.html", "catalog.html", "toolbox.html", "services.html", "security-checklist.html", "models.html"}


def link_ok(path, href):
    """True when a relative link points at an existing or planned page."""
    target = href.split("#")[0]
    if not target or href.startswith(("http", "#", "mailto:")):
        return True
    resolved = (path.parent / target).resolve()
    if resolved.exists():
        return True
    try:
        rel = resolved.relative_to(ROOT)
    except ValueError:
        return False
    parts = rel.parts
    return len(parts) == 2 and parts[0] in PLANNED and parts[1] in PLANNED[parts[0]]


class Checker(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []
        self.ids = {}
        self.headings_without_id = []
        self.pre_without_class = 0
        self.h1 = 0
        self.links = []
        self.cmd_tables = 0
        self.quiz = 0
        self.labs = 0
        self.shell_blocks = 0
        self.anims = 0
        self.svgs = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        line = self.getpos()[0]
        if "id" in a:
            if a["id"] in self.ids:
                self.errors.append(f"line {line}: duplicate id '{a['id']}'")
            self.ids[a["id"]] = line
        if tag in ("h2", "h3") and not a.get("id"):
            self.headings_without_id.append(line)
        if tag == "h1":
            self.h1 += 1
        if tag == "pre":
            classes = set((a.get("class") or "").split())
            if not classes & PRE_CLASSES:
                self.errors.append(f"line {line}: <pre> needs one of the classes {sorted(PRE_CLASSES)}")
            if "shell" in classes:
                self.shell_blocks += 1
        if tag == "table" and "cmds" in (a.get("class") or ""):
            self.cmd_tables += 1
        if tag == "details" and "quiz" in (a.get("class") or ""):
            self.quiz += 1
        if tag == "figure" and "anim" in (a.get("class") or "").split():
            self.anims += 1
        if tag == "svg":
            self.svgs += 1
        if tag == "section" and "lab" in (a.get("class") or ""):
            self.labs += 1
        if tag == "a" and a.get("href"):
            self.links.append((line, a["href"]))
        if tag not in VOID:
            self.stack.append((tag, line))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID and self.stack and self.stack[-1][0] == tag:
            self.stack.pop()

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        line = self.getpos()[0]
        if not self.stack:
            self.errors.append(f"line {line}: stray </{tag}>")
            return
        if self.stack[-1][0] == tag:
            self.stack.pop()
            return
        # Tolerate implicitly closed <p>/<li> etc. by searching down the stack.
        names = [t for t, _ in self.stack]
        if tag in names:
            while self.stack and self.stack[-1][0] != tag:
                t, l = self.stack.pop()
                if t not in ("p", "li", "dt", "dd", "tr", "td", "th", "option"):
                    self.errors.append(f"line {l}: <{t}> not closed before </{tag}> on line {line}")
            self.stack.pop()
        else:
            self.errors.append(f"line {line}: </{tag}> has no matching open tag")


def check(path: Path):
    text = path.read_text(encoding="utf-8")
    c = Checker()
    c.feed(text)
    errs = list(c.errors)
    for t, l in c.stack:
        if t not in ("html", "body", "head", "p", "li"):
            errs.append(f"line {l}: <{t}> never closed")
    for l in c.headings_without_id:
        errs.append(f"line {l}: h2/h3 without an id")
    if path.parent.name == "cncf":
        errs.extend(check_cncf(path, text, c))
    for m in re.finditer(r'<use [^>]*href="#i-([a-z]+)"', text):
        if m.group(1) not in ICONS:
            errs.append(f"unknown icon #i-{m.group(1)} (see ICON_PATHS in site.js)")
    for m in re.finditer(r'data-play="([a-z]+)"', text):
        if PLAYGROUNDS and m.group(1) not in PLAYGROUNDS:
            errs.append(f"unknown playground data-play=\"{m.group(1)}\" (see playgrounds.js)")
    if path.parent.name in TRACK_DIRS and path.name in REFERENCE_PAGES:
        for needle in ('data-root=".."', 'data-page="reference"', f'data-track="{TRACK_IDS[path.parent.name]}"', "../assets/js/site.js"):
            if needle not in text:
                errs.append(f"reference page needs {needle}")
        for line, href in c.links:
            if not link_ok(path, href):
                errs.append(f"line {line}: broken link {href}")
        return errs
    is_module = path.parent.name in TRACK_DIRS
    if is_module:
        required = [
            ('data-root=".."', "body needs data-root=\"..\""),
            ('data-page="module"', "body needs data-page=\"module\""),
            ("../assets/css/styles.css", "stylesheet link missing"),
            ("../assets/js/site.js", "site.js script missing"),
            ("../assets/js/search-index.js", "search-index.js script missing"),
            ('class="plate"', "module header .plate missing"),
            ('class="doc"', "article.doc missing"),
        ]
        for needle, msg in required:
            if needle not in text:
                errs.append(msg)
        if path.parent.name != "modules" and f'data-track="{TRACK_IDS[path.parent.name]}"' not in text:
            errs.append(f'body needs data-track="{TRACK_IDS[path.parent.name]}"')
        if path.name not in PLANNED[path.parent.name]:
            errs.append(f"{path.name} is not in the course map in site.js")
        m = re.search(r'data-module="([^"]+)"', text)
        if not m:
            errs.append("body needs data-module")
        elif not path.name.endswith(m.group(1) + ".html"):
            errs.append(f"data-module '{m.group(1)}' does not match file name {path.name}")
        if c.h1 != 1:
            errs.append(f"expected exactly one <h1>, found {c.h1}")
        if c.cmd_tables < 1:
            errs.append("no command summary table (table.cmds)")
        if c.quiz < 3:
            errs.append(f"expected at least 3 details.quiz questions, found {c.quiz}")
        if c.labs < 1:
            errs.append("no hands-on lab (section.lab)")
        if c.anims < 1:
            errs.append("expected at least 1 animated walkthrough (figure.anim)")
        if c.svgs < 2:
            errs.append(f"expected at least 2 inline SVG figures, found {c.svgs}")
        for m in re.finditer(r'url\(#([\w-]+)\)', text):
            if m.group(1) not in ("k-arrow", "k-arrow-helm", "k-arrow-ok", "k-arrow-bad", "k-arrow-secret") and f'id="{m.group(1)}"' not in text:
                errs.append(f"unknown marker or reference url(#{m.group(1)})")
        if c.shell_blocks < 4:
            errs.append(f"expected at least 4 pre.shell command blocks, found {c.shell_blocks}")
        for line, href in c.links:
            if not link_ok(path, href):
                errs.append(f"line {line}: broken link {href}")
    return errs


def check_cncf(path, text, c):
    errs = []
    for needle, msg in [
        ('data-root=".."', 'body needs data-root=".."'),
        ('data-page="cncf"', 'body needs data-page="cncf"'),
        ("../assets/css/styles.css", "stylesheet link missing"),
        ("../assets/js/site.js", "site.js script missing"),
        ("../assets/js/search-index.js", "search-index.js script missing"),
        ('class="plate"', "header .plate missing"),
        ('class="doc"', "article.doc missing"),
    ]:
        if needle not in text:
            errs.append(msg)
    m = re.search(r'data-cncf="([^"]+)"', text)
    if not m or path.stem != m.group(1):
        errs.append("body needs data-cncf matching the file name")
    if path.stem in ("index", "sandbox"):
        return errs
    site = (ROOT / "assets" / "js" / "site.js").read_text(encoding="utf-8")
    block = re.search(r"id: '" + re.escape(path.stem) + r"'.*?projects: \[(.*?)\] \}", site, re.S)
    expected = re.findall(r"\['[^']+', '([^']+)', '[gi]'\]", block.group(1)) if block else []
    if c.anims < 1:
        errs.append("expected at least 1 animated walkthrough (figure.anim)")
    if c.svgs < 2:
        errs.append(f"expected at least 2 inline SVG figures, found {c.svgs}")
    parts = re.split(r'<section class="project"', text)[1:]
    found = []
    for part in parts:
        part = part.split("</section>\n</section>")[0]
        idm = re.search(r'<h2 id="([^"]+)"', part)
        pid = idm.group(1) if idm else "?"
        found.append(pid)
        if part.count('class="shell"') < 2:
            errs.append(f"project {pid}: needs at least 2 pre.shell blocks")
        if 'class="yaml"' not in part and 'class="code"' not in part:
            errs.append(f"project {pid}: needs an integration snippet (pre.yaml or pre.code)")
        if 'class="mini-project"' not in part or 'class="steps"' not in part:
            errs.append(f"project {pid}: needs a div.mini-project with ol.steps")
        if 'class="badge' not in part:
            errs.append(f"project {pid}: needs a maturity badge")
    for pid in expected:
        if pid not in found:
            errs.append(f"missing project section with h2 id '{pid}'")
    return errs


def main(argv):
    paths = [Path(p).resolve() for p in argv[1:]] or (
        sorted((ROOT / "modules").glob("*.html")) + sorted((ROOT / "security").glob("*.html")) + sorted((ROOT / "apis").glob("*.html"))
        + sorted((ROOT / "system-design").glob("*.html"))
        + sorted((ROOT / "databases").glob("*.html"))
        + sorted((ROOT / "platform-engineering").glob("*.html"))
        + sorted((ROOT / "architecture").glob("*.html"))
        + sorted((ROOT / "cloud").glob("*.html"))
        + sorted((ROOT / "ai").glob("*.html"))
        + sorted((ROOT / "leadership").glob("*.html"))
        + sorted((ROOT / "lifecycle").glob("*.html"))
        + sorted((ROOT / "cncf").glob("*.html"))
        + [ROOT / "index.html", ROOT / "kubernetes.html", ROOT / "security.html", ROOT / "apis.html", ROOT / "system-design.html", ROOT / "databases.html",
           ROOT / "platform-engineering.html", ROOT / "architecture.html", ROOT / "cloud.html", ROOT / "ai.html", ROOT / "leadership.html", ROOT / "lifecycle.html", ROOT / "commands.html"])
    failed = 0
    for p in paths:
        if not p.exists():
            continue
        errs = check(p)
        rel = p.relative_to(ROOT)
        if errs:
            failed += 1
            print(f"FAIL {rel}")
            for e in errs:
                print(f"   - {e}")
        else:
            print(f"ok   {rel}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main(sys.argv)
