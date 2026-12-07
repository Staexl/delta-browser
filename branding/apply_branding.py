#!/usr/bin/env python3
"""Apply the Delta branding to a Chromium 159.0.8154.59 source tree.

Usage:
    python apply_branding.py --src <chromium src> [--assets <dir>] [--config <json>]
                             [--dry-run] [--dump-messages <json file>]

Everything is computed in memory first and written only at the very end, so a
version-drift error leaves the tree untouched.  Every anchor was verified at the
tag; if an expected file or pattern is missing the script exits with status 2
and a message naming it.  A second run changes nothing.

Steps:
  1. BRANDING values
  2. product name in the chromium_strings resources (+ .xtb id rewrite, ids
     computed with the tree's own tools/grit)
  3. icons / logos (Pillow)
  4. install modes (chrome/install_static/chromium_install_modes.h)
  5. uBlock Origin Lite preinstall (chrome/browser/extensions/preinstalled_extensions.cc)
  6. built-in Delta extensions (apply_extensions.py)

Works on Python 3.9+ (Pillow needed for step 3 only).
"""
import argparse
import io
import json
import os
import re
import struct
import sys
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True  # grit is imported from the source tree: leave no __pycache__ there


class Drift(Exception):
    """An expected file/pattern is missing: the tree is not the expected tag."""


def fail(msg):
    raise Drift(msg)


# ---------------------------------------------------------------------------
# Tree access (byte exact, deferred writes)
# ---------------------------------------------------------------------------
class Tree(object):
    def __init__(self, src, dry_run):
        self.src = src
        self.dry_run = dry_run
        self.pending = {}   # rel -> bytes
        self.originals = {}  # rel -> bytes (for diffs)

    def path(self, rel):
        return os.path.join(self.src, *rel.split("/"))

    def exists(self, rel):
        return rel in self.pending or os.path.isfile(self.path(rel))

    def read_bytes(self, rel):
        if rel in self.pending:
            return self.pending[rel]
        p = self.path(rel)
        if not os.path.isfile(p):
            fail("expected file is missing: %s" % rel)
        with open(p, "rb") as f:
            return f.read()

    def read_disk(self, rel):
        p = self.path(rel)
        if not os.path.isfile(p):
            fail("expected file is missing: %s" % rel)
        with open(p, "rb") as f:
            return f.read()

    def read_text(self, rel):
        data = self.read_bytes(rel)
        if data.startswith(b"\xef\xbb\xbf"):
            fail("%s unexpectedly starts with a BOM" % rel)
        try:
            return data.decode("utf-8")
        except UnicodeDecodeError as e:
            fail("%s is not valid UTF-8: %s" % (rel, e))

    def write_bytes(self, rel, data):
        disk = self.read_disk(rel)
        if rel not in self.originals:
            self.originals[rel] = disk
        if data == disk:
            self.pending.pop(rel, None)
        else:
            self.pending[rel] = data

    def write_text(self, rel, text):
        self.write_bytes(rel, text.encode("utf-8"))

    def commit(self):
        for rel in sorted(self.pending):
            print("changed: %s%s" % (rel, "  (dry run)" if self.dry_run else ""))
            if not self.dry_run:
                os.makedirs(os.path.dirname(self.path(rel)), exist_ok=True)
                with open(self.path(rel), "wb") as f:
                    f.write(self.pending[rel])
        return len(self.pending)


def sub_once(text, old, new, what):
    """Replace the single occurrence of `old` with `new` (idempotent)."""
    if text.count(new) == 1:
        return text, False
    n = text.count(old)
    if n != 1:
        fail("%s: expected exactly one occurrence of %r, found %d" % (what, old, n))
    return text.replace(old, new), True


# ---------------------------------------------------------------------------
# 1. BRANDING
# ---------------------------------------------------------------------------
BRANDING_REL = "chrome/app/theme/chromium/BRANDING"
BRANDING_OLD = {
    "COMPANY_FULLNAME": "The Chromium Authors",
    "COMPANY_SHORTNAME": "The Chromium Authors",
    "PRODUCT_FULLNAME": "Chromium",
    "PRODUCT_SHORTNAME": "Chromium",
    "PRODUCT_INSTALLER_FULLNAME": "Chromium Installer",
    "PRODUCT_INSTALLER_SHORTNAME": "Chromium Installer",
    "COPYRIGHT": "Copyright @LASTCHANGE_YEAR@ The Chromium Authors. All rights reserved.",
}


def step_branding(tree, cfg):
    n = cfg["names"]
    new_vals = {
        "COMPANY_FULLNAME": n["company_fullname"],
        "COMPANY_SHORTNAME": n["company_shortname"],
        "PRODUCT_FULLNAME": n["product_fullname"],
        "PRODUCT_SHORTNAME": n["product_shortname"],
        "PRODUCT_INSTALLER_FULLNAME": n["product_installer_fullname"],
        "PRODUCT_INSTALLER_SHORTNAME": n["product_installer_shortname"],
        "COPYRIGHT": n["copyright"],
    }
    text = tree.read_text(BRANDING_REL)
    for key, old in BRANDING_OLD.items():
        pat = re.compile(r"^%s=([^\r\n]*)$" % re.escape(key), re.M)
        found = pat.findall(text)
        if len(found) != 1:
            fail("%s: key %s found %d times (expected 1)" % (BRANDING_REL, key, len(found)))
        if found[0] not in (old, new_vals[key]):
            fail("%s: %s has unexpected value %r (expected %r)" % (BRANDING_REL, key, found[0], old))
        text = pat.sub(lambda m: "%s=%s" % (key, new_vals[key]), text, count=1)
    tree.write_text(BRANDING_REL, text)


# ---------------------------------------------------------------------------
# 4. install modes
# ---------------------------------------------------------------------------
INSTALL_MODES_REL = "chrome/install_static/chromium_install_modes.h"


def _guid_parts(guid):
    g = guid.strip("{}").upper()
    m = re.match(r"^([0-9A-F]{8})-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{12})$", g)
    if not m:
        fail("delta.json: malformed GUID %r" % guid)
    d4 = m.group(4) + m.group(5)
    return m.group(1), m.group(2), m.group(3), [d4[i:i + 2] for i in range(0, 16, 2)]


def _toast_block(guid):
    d1, d2, d3, d4 = _guid_parts(guid)
    b = ["0x" + x for x in d4]
    return (
        "        .toast_activator_clsid = {0x%s,\n"
        "                                  0x%s,\n"
        "                                  0x%s,\n"
        "                                  {%s,\n"
        "                                   %s}},  // Toast Activator CLSID.\n"
    ) % (d1, d2, d3, ", ".join(b[:7]), b[7])


TOAST_OLD = (
    "        .toast_activator_clsid = {0x635EFA6F,\n"
    "                                  0x08D6,\n"
    "                                  0x4EC9,\n"
    "                                  {0xBD, 0x14, 0x8A, 0x0F, 0xDE, 0x97, 0x51,\n"
    "                                   0x59}},  // Toast Activator CLSID.\n"
)


def step_install_modes(tree, cfg):
    n = cfg["names"]
    g = cfg["guids"]
    text = tree.read_text(INSTALL_MODES_REL)
    edits = [
        ('inline constexpr wchar_t kCompanyPathName[] = L"";',
         'inline constexpr wchar_t kCompanyPathName[] = L"%s";' % n["install_company_path"]),
        ('inline constexpr wchar_t kProductPathName[] = L"Chromium";',
         'inline constexpr wchar_t kProductPathName[] = L"%s";' % n["install_product_path"]),
        ('.base_app_name = L"Chromium",', '.base_app_name = L"%s",' % n["base_app_name"]),
        ('.base_app_id = L"Chromium",', '.base_app_id = L"%s",' % n["base_app_id"]),
        ('.browser_prog_id_prefix = L"ChromiumHTM",',
         '.browser_prog_id_prefix = L"%s",' % n["browser_prog_id_prefix"]),
        ('L"Chromium HTML Document",', 'L"%s",' % n["browser_prog_id_description"]),
        ('.pdf_prog_id_prefix = L"ChromiumPDF",', '.pdf_prog_id_prefix = L"%s",' % n["pdf_prog_id_prefix"]),
        ('L"Chromium PDF Document",', 'L"%s",' % n["pdf_prog_id_description"]),
        ('L"{7D2B3E1D-D096-4594-9D8F-A6667F12E0AC}",', 'L"%s",' % g["active_setup_guid"].upper()),
        (TOAST_OLD, _toast_block(g["toast_activator_clsid"])),
    ]
    # The company path must stay empty: Chromium's value is already empty.
    if n["install_company_path"] != "":
        fail("delta.json: install_company_path must be empty")
    for old, new in edits:
        if old == new:
            if text.count(old) != 1:
                fail("%s: anchor %r not found exactly once" % (INSTALL_MODES_REL, old))
            continue
        text, _ = sub_once(text, old, new, INSTALL_MODES_REL)
    tree.write_text(INSTALL_MODES_REL, text)


# ---------------------------------------------------------------------------
# 5. uBlock Origin Lite preinstall
# ---------------------------------------------------------------------------
PREINSTALL_REL = "chrome/browser/extensions/preinstalled_extensions.cc"
PREINSTALL_OLD_GATE = 'prefs::kPreinstalledExtensions) == "install";'
PREINSTALL_NEW_GATE = 'prefs::kPreinstalledExtensions) != "noinstall";'
PREINSTALL_ANCHOR = (
    "    AddExtension(extension_misc::kDocsOfflineExtensionId, prefs);\n"
    "  }\n"
    "#endif  // BUILDFLAG(GOOGLE_CHROME_BRANDING)\n"
)


def step_preinstall(tree, cfg):
    ids = cfg["extensions"]["preinstall"]
    text = tree.read_text(PREINSTALL_REL)
    text, _ = sub_once(text, PREINSTALL_OLD_GATE, PREINSTALL_NEW_GATE, PREINSTALL_REL)
    adds = "".join('    AddExtension("%s", prefs);  // %s\n' % (e["id"], e["name"]) for e in ids)
    new = (PREINSTALL_ANCHOR +
           "\n"
           "  // Delta: extensions preinstalled for brand-new profiles in every build.\n"
           "  if (perform_new_installation_) {\n" + adds + "  }\n")
    text, _ = sub_once(text, PREINSTALL_ANCHOR, new, PREINSTALL_REL)
    tree.write_text(PREINSTALL_REL, text)


# ---------------------------------------------------------------------------
# 2. strings
# ---------------------------------------------------------------------------
# (resource file, owning .grd whose <translations> list the .xtb files)
STRING_TARGETS = [
    ("chrome/app/chromium_strings.grd", "chrome/app/chromium_strings.grd"),
    ("chrome/app/settings_chromium_strings.grdp", "chrome/app/chromium_strings.grd"),
    ("components/components_chromium_strings.grd", "components/components_chromium_strings.grd"),
    ("extensions/strings/extensions_chromium_strings.grdp", "extensions/strings/extensions_strings.grd"),
]
# (owner grd, part file) pairs that must really be <part>-included by the owner.
PART_LINKS = [
    ("chrome/app/chromium_strings.grd", "settings_chromium_strings.grdp"),
    ("extensions/strings/extensions_strings.grd", "extensions_chromium_strings.grdp"),
]

MSG_RE = re.compile(
    r"(?P<open><message\b(?:\"[^\"]*\"|'[^']*'|[^>\"'])*>)(?P<body>.*?)(?P<close></message>)", re.S)
PH_RE = re.compile(r"<ph\b.*?</ph>", re.S)
TAG_RE = re.compile(r"<[^>]*>")
# Occurrences that name the upstream project / OS and are therefore kept.
# <ph> elements are masked as \x01 while matching, so that a link wrapped around the word
# ("the <a>Chromium</a> open source project") is still recognised as the upstream name.
KEEP_OS = r"(?=OS\b| OS\b)"
KEEP_OTHER = r"(?=\x01* Authors\b|\x01* open source project|\x01* project\b)"
KEEP_LOOKAHEAD = r"(?!OS\b| OS\b|\x01* Authors\b|\x01* open source project|\x01* project\b)"
NAME_RE = re.compile("Chromium" + KEEP_LOOKAHEAD)
KEPT_OS_RE = re.compile("Chromium" + KEEP_OS)
KEPT_OTHER_RE = re.compile("Chromium" + KEEP_OTHER)
NAME_ATTR_RE = re.compile(r'\bname="([^"]*)"')

# Messages whose new English text is forced (exact substring edits). Their
# translations are dropped (English fallback) because no translation can be
# derived mechanically.
FORCED = [
    # (grd/grdp file, message name, old substring, key into cfg names for the new substring)
    ("chrome/app/chromium_strings.grd", "IDS_ABOUT_VERSION_COPYRIGHT",
     r"The Chromium Authors\.(?=\s+All rights reserved\.)", "about_copyright_holders"),
]


def _mask_ph(text):
    phs = []

    def grab(m):
        phs.append(m.group(0))
        return "\x01"

    if "\x01" in text:
        fail("unexpected control character in a message body")
    return PH_RE.sub(grab, text), phs


def _unmask_ph(text, phs):
    it = iter(phs)
    return re.sub("\x01", lambda m: next(it), text)


class Msg(object):
    pass


def parse_messages(text, rel, cfg):
    msgs = []
    forced_hits = {}
    for m in MSG_RE.finditer(text):
        nm = NAME_ATTR_RE.search(m.group("open"))
        msg = Msg()
        msg.rel = rel
        msg.name = nm.group(1) if nm else "?"
        msg.start = m.start("body")
        msg.end = m.end("body")
        msg.open = m.group("open")
        msg.old = m.group("body")
        masked, phs = _mask_ph(msg.old)
        new_masked, replaced = NAME_RE.subn("Delta", masked)
        new = _unmask_ph(new_masked, phs)
        msg.replaced = replaced
        msg.kept_os = len(KEPT_OS_RE.findall(masked))
        msg.kept_other = len(KEPT_OTHER_RE.findall(masked))
        msg.forced = False
        for frel, fname, fold, fkey in FORCED:
            if frel == rel and fname == msg.name:
                fnew = cfg["names"][fkey]
                new, nsub = re.subn(fold, lambda _m: fnew + ".", new)
                if nsub or fnew in new:  # second case: already applied
                    msg.forced = True
                    forced_hits[(frel, fname)] = True
        msg.new = new
        msg.changed = new != msg.old
        if PH_RE.findall(msg.old) != PH_RE.findall(msg.new):
            fail("%s: message %s: <ph> placeholders would change" % (rel, msg.name))
        msgs.append(msg)
    # a message name can occur once per branding branch; the Chromium one must match
    for frel, fname, fold, fkey in FORCED:
        if frel == rel and not forced_hits.get((frel, fname)):
            fail("%s: message %s no longer matches %r" % (rel, fname, fold))
    return msgs


def import_grit(src):
    gdir = os.path.join(src, "tools", "grit")
    if not os.path.isfile(os.path.join(gdir, "grit", "grd_reader.py")):
        fail("grit not found at %s (expected tools/grit/grit/grd_reader.py)" % gdir)
    if gdir not in sys.path:
        sys.path.insert(0, gdir)
    try:
        from grit import grd_reader  # noqa
    except Exception as e:  # pragma: no cover
        fail("cannot import grit from %s: %s" % (gdir, e))
    return grd_reader


def grit_ids(grd_reader, open_tags_bodies):
    """Ids grit itself computes for the given (open tag, body) message list."""
    doc = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<grit latest_public_release="0" current_release="1" source_lang_id="en" base_dir=".">\n'
           '<release seq="1"><messages>\n')
    doc += "".join("%s%s</message>\n" % (o, b) for o, b in open_tags_bodies)
    doc += "</messages></release></grit>\n"
    root = grd_reader.Parse(io.StringIO(doc), dir=".", skip_validation_checks=True)
    ids = []
    for node in root.Preorder():
        if node.name == "message":
            ids.append(str(node.GetCliques()[0].GetId()))
    if len(ids) != len(open_tags_bodies):
        fail("grit returned %d ids for %d messages" % (len(ids), len(open_tags_bodies)))
    return ids


XTB_RE = re.compile(r'<translation id="(?P<id>[-0-9]+)"(?P<attrs>[^>]*)>(?P<text>.*?)</translation>\n?', re.S)
FILE_RE = re.compile(r'<file\s+path="([^"]+)"\s+lang="([^"]+)"\s*/>')


def xtb_files(tree, owner):
    text = tree.read_text(owner)
    m = re.search(r"<translations>(.*?)</translations>", text, re.S)
    if not m:
        fail("%s: no <translations> section" % owner)
    base = owner.rsplit("/", 1)[0]
    files = [(base + "/" + p, lang) for p, lang in FILE_RE.findall(m.group(1))]
    if len(files) < 40:
        fail("%s lists only %d .xtb files (expected ~80)" % (owner, len(files)))
    return files


def rewrite_xtb(text, mapping, stats):
    """mapping: old_id -> dict(new_id, drop(bool)). Returns new text."""
    present = set(m.group("id") for m in XTB_RE.finditer(text))
    claimed = set()
    out = []
    pos = 0
    for m in XTB_RE.finditer(text):
        info = mapping.get(m.group("id"))
        if info is None:
            continue
        out.append(text[pos:m.start()])
        pos = m.end()
        new_id = info["new_id"]
        if info["drop"]:
            stats["dropped_mixed"] += 1
            continue
        if new_id in claimed or (new_id in present and new_id not in mapping):
            stats["dropped_dup"] += 1
            continue
        new_body, cnt = _xtb_text_repl(m.group("text"))
        if cnt == 0:
            # The locale spells the product differently (or omits it): we cannot
            # rename it mechanically, so fall back to the English text.
            stats["dropped_nomatch"] += 1
            continue
        claimed.add(new_id)
        stats["rewritten"] += 1
        raw = m.group(0)
        trailing_nl = "\n" if raw.endswith("\n") else ""
        out.append('<translation id="%s"%s>%s</translation>%s' % (new_id, m.group("attrs"), new_body, trailing_nl))
    out.append(text[pos:])
    return "".join(out)


def _xtb_text_repl(body):
    # keep markup untouched, edit only text between tags
    out = []
    count = 0
    pos = 0
    for m in TAG_RE.finditer(body):
        new, c = NAME_RE.subn("Delta", body[pos:m.start()])
        out.append(new)
        count += c
        out.append(m.group(0))
        pos = m.end()
    new, c = NAME_RE.subn("Delta", body[pos:])
    out.append(new)
    count += c
    return "".join(out), count


def step_strings(tree, cfg, dump_path=None):
    grd_reader = import_grit(tree.src)
    for owner, part in PART_LINKS:
        if '<part file="%s"' % part not in tree.read_text(owner):
            fail("%s no longer includes %s" % (owner, part))

    all_changed = []     # (rel, Msg) for the report
    per_owner = {}       # owner grd -> {old_id: info}
    new_texts = {}
    for rel, owner in STRING_TARGETS:
        text = tree.read_text(rel)
        msgs = parse_messages(text, rel, cfg)
        if len(msgs) < 3:
            fail("%s: found only %d <message> elements" % (rel, len(msgs)))
        changed = [m for m in msgs if m.changed]
        if changed:
            old_ids = grit_ids(grd_reader, [(m.open, m.old) for m in changed])
            new_ids = grit_ids(grd_reader, [(m.open, m.new) for m in changed])
            mapping = per_owner.setdefault(owner, {})
            for m, oid, nid in zip(changed, old_ids, new_ids):
                m.old_id, m.new_id = oid, nid
                drop = bool(m.kept_other) or m.forced
                prev = mapping.get(oid)
                if prev and (prev["new_id"] != nid or prev["drop"] != drop):
                    # same English text always gets the same treatment; if not, be safe
                    prev["drop"] = True
                    continue
                if oid != nid:
                    mapping[oid] = {"new_id": nid, "drop": drop, "os_only": bool(m.kept_os) and not m.kept_other}
        # build new text (right to left keeps offsets valid)
        out = text
        for m in sorted(changed, key=lambda x: -x.start):
            out = out[:m.start] + m.new + out[m.end:]
        new_texts[rel] = out
        all_changed.extend(changed)
        left = out.count("Chromium")
        print("strings: %s: %d messages, %d changed (%d 'Chromium' strings remain: upstream names, "
              "<ph> examples, comments, descs)" % (rel, len(msgs), len(changed), left))

    # verify the new ids with grit again from the text that will be written
    for rel, owner in STRING_TARGETS:
        out = new_texts[rel]
        msgs = [m for m in MSG_RE.finditer(out)]
        ch = [m for m in all_changed if m.rel == rel]
        if not ch:
            continue
        # recompute ids of the *written* messages that correspond to changed ones
        written = {}
        for m in MSG_RE.finditer(out):
            written.setdefault(m.group("open") + m.group("body"), m)
        ids = grit_ids(grd_reader, [(m.open, m.new) for m in ch])
        for m, nid in zip(ch, ids):
            if nid != m.new_id:
                fail("%s: internal id mismatch for %s" % (rel, m.name))
            if (m.open + m.new) not in written:
                fail("%s: written text for %s differs from the plan" % (rel, m.name))
        tree.write_text(rel, out)

    # xtb translations
    totals = {"rewritten": 0, "dropped_mixed": 0, "dropped_nomatch": 0, "dropped_dup": 0}
    nfiles = 0
    for owner, mapping in sorted(per_owner.items()):
        for xrel, lang in xtb_files(tree, owner):
            text = tree.read_text(xrel)
            stats = {"rewritten": 0, "dropped_mixed": 0, "dropped_nomatch": 0, "dropped_dup": 0}
            new = rewrite_xtb(text, mapping, stats)
            for k in totals:
                totals[k] += stats[k]
            if new != text:
                nfiles += 1
                try:
                    ET.fromstring(new.encode("utf-8"))
                except ET.ParseError as e:
                    fail("%s is not well-formed after rewrite: %s" % (xrel, e))
                tree.write_text(xrel, new)
    print("strings: %d .xtb files touched; translations: %d re-keyed, %d dropped (mixed upstream/product "
          "wording), %d dropped (locale spells product differently), %d duplicates"
          % (nfiles, totals["rewritten"], totals["dropped_mixed"], totals["dropped_nomatch"], totals["dropped_dup"]))

    if dump_path:
        rows = []
        for m in all_changed:
            rows.append({"file": m.rel, "name": m.name, "old": m.old, "new": m.new,
                         "old_id": m.old_id, "new_id": m.new_id,
                         "translations": "dropped" if (m.kept_other or m.forced) else "re-keyed"})
        with open(dump_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(rows, f, ensure_ascii=False, indent=1)


# ---------------------------------------------------------------------------
# 3. icons
# ---------------------------------------------------------------------------
ART_SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 150, 192, 256, 512, 1024]

CHROME_THEME = "chrome/app/theme/"
COMP_RES = "components/resources/"

# (relpath, expected (w, h), expected mode, kind, options)
PNG_PLAN = [
    (CHROME_THEME + "chromium/product_logo_16.png", (16, 16), "P", "full", {}),
    (CHROME_THEME + "chromium/product_logo_24.png", (24, 24), "RGBA", "full", {}),
    (CHROME_THEME + "chromium/product_logo_48.png", (48, 48), "RGBA", "full", {}),
    (CHROME_THEME + "chromium/product_logo_64.png", (64, 64), "RGBA", "full", {}),
    (CHROME_THEME + "chromium/product_logo_128.png", (128, 128), "RGBA", "full", {}),
    (CHROME_THEME + "chromium/product_logo_256.png", (256, 256), "RGBA", "full", {}),
    (CHROME_THEME + "chromium/product_logo_22_mono.png", (22, 22), "RGBA", "mono", {"tint": (35, 35, 35)}),
    (CHROME_THEME + "default_100_percent/chromium/product_logo_16.png", (16, 16), "RGBA", "full", {}),
    (CHROME_THEME + "default_100_percent/chromium/product_logo_32.png", (32, 32), "RGBA", "full", {}),
    (CHROME_THEME + "default_200_percent/chromium/product_logo_16.png", (32, 32), "RGBA", "full", {}),
    (CHROME_THEME + "default_200_percent/chromium/product_logo_32.png", (64, 64), "P", "full", {}),
    (CHROME_THEME + "default_100_percent/chromium/product_logo_name_22.png", (97, 22), "RGBA", "wordmark",
     {"color": (0, 0, 0, 210)}),
    (CHROME_THEME + "default_100_percent/chromium/product_logo_name_22_white.png", (97, 22), "RGBA", "wordmark",
     {"color": (255, 255, 255, 255)}),
    (CHROME_THEME + "default_200_percent/chromium/product_logo_name_22.png", (194, 44), "RGBA", "wordmark",
     {"color": (0, 0, 0, 210)}),
    (CHROME_THEME + "default_200_percent/chromium/product_logo_name_22_white.png", (194, 44), "RGBA", "wordmark",
     {"color": (255, 255, 255, 255)}),
    (COMP_RES + "default_100_percent/chromium/favicon_product.png", (16, 16), "P", "full", {}),
    (COMP_RES + "default_200_percent/chromium/favicon_product.png", (32, 32), "RGBA", "full", {}),
    (COMP_RES + "default_100_percent/chromium/product_logo.png", (171, 32), "P", "wordmark",
     {"color": (95, 98, 103, 255)}),
    (COMP_RES + "default_100_percent/chromium/product_logo_white.png", (171, 32), "P", "wordmark",
     {"color": (255, 255, 255, 255)}),
    (COMP_RES + "default_200_percent/chromium/product_logo.png", (342, 64), "P", "wordmark",
     {"color": (95, 98, 103, 255)}),
    (COMP_RES + "default_200_percent/chromium/product_logo_white.png", (342, 64), "P", "wordmark",
     {"color": (255, 255, 255, 255)}),
    # visible box of the upstream logo, measured at the tag: (left, top, right, bottom)
    (CHROME_THEME + "chromium/win/tiles/Logo.png", (600, 600), "RGBA", "bbox", {"box": (190, 190, 410, 410)}),
    (CHROME_THEME + "chromium/win/tiles/SmallLogo.png", (176, 176), "RGBA", "bbox", {"box": (29, 29, 147, 147)}),
]

SVG_PLAN = [
    CHROME_THEME + "chromium/product_logo.svg",
    CHROME_THEME + "chromium/product_logo_animation.svg",
]

ICO_PLAN = [
    # (relpath, expected frame sizes, kind)
    (CHROME_THEME + "chromium/win/chromium.ico", [16, 32, 48, 256], "app"),
    (CHROME_THEME + "chromium/win/chromium_doc.ico", [16, 32, 48, 256], "doc"),
    (CHROME_THEME + "chromium/win/chromium_pdf.ico", [16, 32, 48, 256], "pdf"),
]

# Kept on purpose (not the product logo, or not used by a Windows build).
ICON_KEPT = [
    (CHROME_THEME + "chromium/win/app_list.ico", "app-launcher grid glyph"),
    (CHROME_THEME + "chromium/win/incognito.ico", "incognito glyph"),
    (CHROME_THEME + "chromium/win/isolated.ico", "enterprise/isolated glyph"),
    (CHROME_THEME + "chromium/win/omnibox_everywhere.ico", "search-magnifier glyph"),
    ("chrome/installer/mini_installer/mini_installer.ico", "generic installer box"),
    ("chrome/installer/setup/setup.ico", "generic installer box"),
    (CHROME_THEME + "default_100_percent/chromium/webstore_icon*.png", "Chrome Web Store icon (Delta still uses the CWS)"),
    (CHROME_THEME + "default_200_percent/chromium/webstore_icon*.png", "Chrome Web Store icon"),
    (CHROME_THEME + "default_*_percent/chromium/favicon_password_manager.png", "password-manager key glyph"),
    (CHROME_THEME + "chromium/{linux,mac,chromeos}/**", "not part of a Windows build"),
    (CHROME_THEME + "chromium/{chromium.ai,product_logo.ai}", "design sources, not compiled"),
]


class Art(object):
    """Loads and serves the Delta artwork."""

    def __init__(self, assets):
        from PIL import Image
        self.Image = Image
        self.assets = assets
        self.cache = {}

    def _load(self, kind, n):
        key = (kind, n)
        if key not in self.cache:
            p = os.path.join(self.assets, "png", "%s-%d.png" % (kind, n))
            if not os.path.isfile(p):
                fail("artwork file missing: %s" % p)
            im = self.Image.open(p)
            im.load()
            im = im.convert("RGBA")
            if im.size != (n, n):
                fail("artwork %s is %s, expected %dx%d" % (p, im.size, n, n))
            self.cache[key] = im
        return self.cache[key]

    def get(self, kind, size):
        """Square RGBA image of `size`: exact source if present, else LANCZOS from the next larger."""
        if size in ART_SIZES:
            return self._load(kind, size).copy()
        larger = [s for s in ART_SIZES if s > size]
        src = self._load(kind, larger[0] if larger else ART_SIZES[-1])
        return src.resize((size, size), self.Image.LANCZOS)

    def svg_bytes(self):
        p = os.path.join(self.assets, "delta-browser.svg")
        if not os.path.isfile(p):
            fail("artwork file missing: %s" % p)
        with open(p, "rb") as f:
            return f.read()


def _alpha_bbox(im):
    return im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()


def _to_mode(Image, rgba, mode):
    if mode == "RGBA":
        return rgba
    if mode == "P":
        q = getattr(Image, "Quantize", Image)
        return rgba.quantize(colors=256, method=q.FASTOCTREE)
    fail("unsupported target png mode %s" % mode)


def _png_bytes(im):
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return buf.getvalue()


def _find_font():
    wd = os.environ.get("WINDIR") or os.environ.get("SystemRoot") or r"C:\Windows"
    cands = [os.path.join(wd, "Fonts", f) for f in ("segoeui.ttf", "arial.ttf", "calibri.ttf")]
    cands += ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
              "/System/Library/Fonts/Supplemental/Arial.ttf"]
    for c in cands:
        if os.path.isfile(c):
            return c
    return None


def render_wordmark(art, size, color):
    """Delta mark + the word 'Delta', left aligned on a transparent canvas of `size`."""
    Image = art.Image
    from PIL import ImageDraw, ImageFont
    w, h = size
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    mark = art.get("full", h)
    canvas.alpha_composite(mark, (0, 0))
    font_path = _find_font()
    if font_path is None:
        print("warning: no TrueType font found; wordmark rendered without text")
        return canvas
    ss = 4
    px = max(6, int(round(h * 0.62)))
    gap = int(round(h * 0.2))
    while True:
        font = ImageFont.truetype(font_path, px * ss)
        l, t, r, b = font.getbbox("Delta")
        tw = (r - l) / float(ss)
        if h + gap + tw <= w - 1 or px <= 6:
            break
        px -= 1
    layer = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # vertically centre the glyph box of "Delta" (all caps height, no descender)
    x = (h + gap) * ss - l
    y = (h * ss - (b - t)) // 2 - t
    d.text((x, y), "Delta", font=font, fill=(color[0], color[1], color[2], 255))
    layer = layer.resize((w, h), Image.LANCZOS)
    if color[3] != 255:
        a = layer.getchannel("A").point(lambda v: v * color[3] // 255)
        layer.putalpha(a)
    canvas.alpha_composite(layer)
    return canvas


def render_bbox(art, box, size):
    """Tile images: the mark occupies the same visible box as the original logo."""
    Image = art.Image
    side = max(box[2] - box[0], box[3] - box[1])
    vb = _alpha_bbox(art._load("full", 1024))
    frac = (vb[2] - vb[0]) / 1024.0
    total = int(round(side / frac))
    scaled = art._load("full", 1024).resize((total, total), Image.LANCZOS)
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    cx = (box[0] + box[2]) // 2
    cy = (box[1] + box[3]) // 2
    canvas.paste(scaled, (cx - total // 2, cy - total // 2))  # canvas is empty: plain copy keeps alpha exact
    return canvas


def step_icons_png(tree, art):
    Image = art.Image
    for rel, esize, emode, kind, opts in PNG_PLAN:
        data = tree.read_bytes(rel)
        orig = Image.open(io.BytesIO(data))
        orig.load()
        if orig.size != esize or orig.mode != emode:
            fail("%s: expected %s %s, found %s %s" % (rel, esize, emode, orig.size, orig.mode))
        if kind == "full":
            rgba = art.get("full", esize[0])
        elif kind == "mono":
            rgba = art.get("mono", esize[0])
            tint = opts["tint"]
            a = rgba.getchannel("A")
            rgba = Image.new("RGBA", rgba.size, tint + (255,))
            rgba.putalpha(a)
        elif kind == "wordmark":
            rgba = render_wordmark(art, esize, opts["color"])
        elif kind == "bbox":
            rgba = render_bbox(art, opts["box"], esize)
        else:
            fail("bad plan kind %s" % kind)
        out = _to_mode(Image, rgba, emode)
        if out.size != esize or out.mode != emode:
            fail("internal: %s produced %s %s" % (rel, out.size, out.mode))
        tree.write_bytes(rel, _png_bytes(out))


def step_icons_svg(tree, art):
    data = art.svg_bytes()
    for rel in SVG_PLAN:
        tree.read_bytes(rel)  # must exist (drift check)
        tree.write_bytes(rel, data)


# --- ICO reading / writing -------------------------------------------------
def ico_sizes(data, rel):
    """Set of (square) frame sizes listed in an ICO directory."""
    if len(data) < 6 or data[:4] != b"\x00\x00\x01\x00":
        fail("%s is not an ICO file" % rel)
    n = struct.unpack_from("<H", data, 4)[0]
    sizes = set()
    for i in range(n):
        w, h = struct.unpack_from("<BB", data, 6 + 16 * i)
        sizes.add(w or 256)
    return sizes


def write_ico(frames):
    """frames: {size: RGBA image}. 32-bit BMP for <256, PNG for 256 (same as upstream)."""
    sizes = sorted(frames)
    blobs = []
    for s in sizes:
        im = frames[s]
        if im.size != (s, s):
            fail("internal: ico frame %d has size %s" % (s, im.size))
        if s >= 256:
            buf = io.BytesIO()
            im.save(buf, "PNG", optimize=True)
            blobs.append(buf.getvalue())
        else:
            px = im.tobytes()  # RGBA, top-down
            rows = []
            for y in range(s - 1, -1, -1):
                row = px[y * s * 4:(y + 1) * s * 4]
                b = bytearray(len(row))
                b[0::4] = row[2::4]
                b[1::4] = row[1::4]
                b[2::4] = row[0::4]
                b[3::4] = row[3::4]
                rows.append(bytes(b))
            mask_row = ((s + 31) // 32) * 4
            mask = b"\x00" * (mask_row * s)
            xor = b"".join(rows)
            hdr = struct.pack("<IiiHHIIiiII", 40, s, s * 2, 1, 32, 0, len(xor) + len(mask), 0, 0, 0, 0)
            blobs.append(hdr + xor + mask)
    out = bytearray(struct.pack("<HHH", 0, 1, len(sizes)))
    off = 6 + 16 * len(sizes)
    for s, blob in zip(sizes, blobs):
        out += struct.pack("<BBBBHHII", s % 256, s % 256, 0, 0, 1, 32, len(blob), off)
        off += len(blob)
    for blob in blobs:
        out += blob
    return bytes(out)


def _find_bold_font():
    wd = os.environ.get("WINDIR") or os.environ.get("SystemRoot") or r"C:\Windows"
    cands = [os.path.join(wd, "Fonts", f) for f in ("arialbd.ttf", "segoeuib.ttf", "calibrib.ttf")]
    cands += ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/System/Library/Fonts/Supplemental/Arial Bold.ttf"]
    for c in cands:
        if os.path.isfile(c):
            return c
    return None


# Geometry of the upstream document icon (256 px frame): page, logo disc, PDF badge.
DOC_PAGE = (38, 10, 218, 250)
DOC_FOLD = 52
DOC_LOGO_CENTER = (128, 155)
DOC_LOGO_SIDE = 128
DOC_BADGE = (106, 149, 192, 194)


def render_doc_frame(art, size, pdf):
    """A document icon with the Delta mark (and a PDF badge), drawn from scratch."""
    Image = art.Image
    from PIL import ImageDraw, ImageFilter, ImageFont
    ss = 4
    big = 256 * ss

    def sc(v):
        return int(round(v * ss))

    layer = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    l, t, r, b = DOC_PAGE
    # soft shadow
    shadow = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rectangle((sc(l + 2), sc(t + 6), sc(r + 2), sc(b + 2)), fill=(0, 0, 0, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(sc(4)))
    layer.alpha_composite(shadow)
    page = [(l, t), (r - DOC_FOLD, t), (r, t + DOC_FOLD), (r, b), (l, b)]
    d.polygon([(sc(x), sc(y)) for x, y in page], fill=(250, 250, 250, 255), outline=(214, 216, 219, 255))
    d.polygon([(sc(r - DOC_FOLD), sc(t)), (sc(r), sc(t + DOC_FOLD)), (sc(r - DOC_FOLD), sc(t + DOC_FOLD))],
              fill=(228, 230, 233, 255), outline=(200, 203, 207, 255))
    page_img = layer.resize((size, size), Image.LANCZOS)

    # the mark, composed at final resolution so small frames use the hand-tuned art
    vb = _alpha_bbox(art._load("full", 1024))
    frac = (vb[2] - vb[0]) / 1024.0
    total = max(8, int(round(DOC_LOGO_SIDE * size / 256.0 / frac)))
    mark = art.get("full", total)
    cx = int(round(DOC_LOGO_CENTER[0] * size / 256.0))
    cy = int(round(DOC_LOGO_CENTER[1] * size / 256.0))
    ox, oy = cx - total // 2, cy - total // 2
    ml = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ml.paste(mark, (ox, oy))
    page_img.alpha_composite(ml)

    if pdf and size >= 32:
        bl = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        bd = ImageDraw.Draw(bl)
        x0, y0, x1, y1 = DOC_BADGE
        bd.rounded_rectangle((sc(x0), sc(y0), sc(x1), sc(y1)), radius=sc(3), fill=(58, 58, 58, 255))
        fp = _find_bold_font()
        if fp is not None:
            font = ImageFont.truetype(fp, sc(31))
            tl, tt, tr, tb = font.getbbox("PDF")
            tx = sc((x0 + x1) / 2.0) - (tl + tr) // 2
            ty = sc((y0 + y1) / 2.0) - (tt + tb) // 2
            bd.text((tx, ty), "PDF", font=font, fill=(255, 255, 255, 255))
        else:
            print("warning: no bold TrueType font found; PDF badge without text")
        page_img.alpha_composite(bl.resize((size, size), Image.LANCZOS))
    elif pdf:
        bl = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        x0, y0, x1, y1 = [int(round(v * size / 256.0)) for v in DOC_BADGE]
        ImageDraw.Draw(bl).rectangle((x0, y0, max(x0, x1 - 1), max(y0, y1 - 1)), fill=(58, 58, 58, 255))
        page_img.alpha_composite(bl)
    return page_img


def step_icons_ico(tree, art):
    for rel, esizes, kind in ICO_PLAN:
        data = tree.read_bytes(rel)
        found = ico_sizes(data, rel)
        if found != set(esizes):
            fail("%s: expected frame sizes %s, found %s" % (rel, sorted(esizes), sorted(found)))
        frames = {}
        for s in esizes:
            if kind == "app":
                frames[s] = art.get("full", s)
            else:
                frames[s] = render_doc_frame(art, s, kind == "pdf")
        tree.write_bytes(rel, write_ico(frames))


def step_icons(tree, assets):
    try:
        import PIL  # noqa
    except ImportError:
        fail("Pillow is required for the icon step (pip install pillow)")
    art = Art(assets)
    step_icons_png(tree, art)
    step_icons_svg(tree, art)
    step_icons_ico(tree, art)


# ---------------------------------------------------------------------------
# 6. built-in extensions
# ---------------------------------------------------------------------------
def step_extensions(tree, cfg, ext_dir):
    if HERE not in sys.path:
        sys.path.insert(0, HERE)
    import apply_extensions
    apply_extensions.apply(sys.modules[__name__], tree, ext_dir,
                           [e["id"] for e in cfg["extensions"]["preinstall"]])


# ---------------------------------------------------------------------------
def main(argv=None):
    ap = argparse.ArgumentParser(description="Apply Delta branding to a Chromium 159.0.8154.59 tree.")
    ap.add_argument("--src", required=True, help="Chromium src directory")
    ap.add_argument("--assets", default=os.path.join(HERE, "icons"), help="artwork dir (default: icons/ next to script)")
    ap.add_argument("--config", default=os.path.join(HERE, "delta.json"), help="names/GUIDs (default: delta.json next to script)")
    ap.add_argument("--dry-run", action="store_true", help="report what would change, write nothing")
    ap.add_argument("--extensions", default=os.path.normpath(os.path.join(HERE, "..", "extensions")),
                    help="folder with hub/ pdf/ vault/ keys.json (default: ../extensions)")
    ap.add_argument("--dump-messages", default=None, help="write the list of changed English messages as JSON")
    args = ap.parse_args(argv)

    try:
        if not os.path.isdir(args.src):
            fail("--src %s is not a directory" % args.src)
        with open(args.config, "r", encoding="utf-8") as f:
            cfg = json.load(f)
        tree = Tree(os.path.abspath(args.src), args.dry_run)
        step_branding(tree, cfg)
        step_strings(tree, cfg, args.dump_messages)
        step_install_modes(tree, cfg)
        step_preinstall(tree, cfg)
        step_extensions(tree, cfg, args.extensions)
        step_icons(tree, args.assets)
        n = tree.commit()
        print("done: %d file(s) %s" % (n, "would change" if args.dry_run else "changed"))
        return 0
    except Drift as e:
        sys.stderr.write("apply_branding: ERROR (tree does not match Chromium 159.0.8154.59): %s\n" % e)
        return 2


if __name__ == "__main__":
    sys.exit(main())
