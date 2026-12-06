#!/usr/bin/env python3
"""Compute the ninja targets for check mode.

For every file the branding commit changed that ninja knows as an input, the
target is "<file>^" (ninja builds the outputs of the edge that consumes it).
chrome_elf is always built, plus a few resource targets when they exist.
"""
import argparse
import os
import re
import subprocess
import sys
import time

BUILD_EXTS = {'.cc', '.cpp', '.c', '.mm', '.rc', '.grd', '.grdp', '.xtb', '.png', '.ico', '.json',
              '.svg', '.pak', '.xml', '.py'}
REQUIRED_EXTRA = ['chrome_elf']
OPTIONAL_EXTRA = ['chrome/app:generated_resources', 'chrome/app:chrome_dll_resources']
UNKNOWN_RE = re.compile(r"unknown target '([^']+)'")
MAX_ROUNDS = 40


def rc_consumers(src, icos):
    """.rc files under chrome/ that name a changed .ico.

    rc dependencies are only recorded after a first build, so the .ico files are
    unknown to ninja here; building the .rc that names them compiles the icons.
    """
    names = {os.path.basename(p).lower() for p in icos}
    found = []
    for root, _dirs, fnames in os.walk(os.path.join(src, 'chrome')):
        for fn in fnames:
            if not fn.lower().endswith('.rc'):
                continue
            full = os.path.join(root, fn)
            try:
                with open(full, encoding='utf-8', errors='replace') as f:
                    text = f.read().lower()
            except OSError:
                continue
            if any(n in text for n in names):
                found.append(os.path.relpath(full, src).replace('\\', '/'))
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True)
    ap.add_argument('--build-dir', required=True)
    ap.add_argument('--ninja', required=True)
    ap.add_argument('--changed', required=True, help='delta-changed-files.txt (paths relative to src)')
    ap.add_argument('--output', required=True, help='targets file to write (one target per line)')
    ap.add_argument('--report', default=None, help='optional markdown report path')
    a = ap.parse_args()

    with open(a.changed, encoding='utf-8') as f:
        changed = [ln.strip().replace('\\', '/') for ln in f if ln.strip()]

    files = {}      # ninja path -> original path
    skipped = []    # (path, reason)
    for p in changed:
        ext = os.path.splitext(p)[1].lower()
        if ext not in BUILD_EXTS:
            skipped.append((p, 'extension %s is not a ninja input' % (ext or '(none)')))
            continue
        rel = os.path.relpath(os.path.join(a.src, p), a.build_dir).replace('\\', '/')
        files[rel] = p

    icos = [p for p in changed if p.lower().endswith('.ico')]
    if icos:
        for rc in rc_consumers(a.src, icos):
            rel = os.path.relpath(os.path.join(a.src, rc), a.build_dir).replace('\\', '/')
            if rel not in files:
                files[rel] = rc
                print('icon check: %s names a changed .ico' % rc, flush=True)

    known = list(files) + REQUIRED_EXTRA + OPTIONAL_EXTRA
    rounds = 0
    t0 = time.time()
    while True:
        rounds += 1
        res = subprocess.run([a.ninja, '-C', a.build_dir, '-t', 'query'] + known,
                             stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                             encoding='utf-8', errors='replace')
        if res.returncode == 0:
            break
        m = UNKNOWN_RE.search(res.stdout)
        if not m or rounds >= MAX_ROUNDS:
            print(res.stdout[-3000:])
            print('ninja -t query failed and no unknown target could be removed (round %d)' % rounds)
            return 1
        bad = m.group(1)
        if bad in REQUIRED_EXTRA:
            print('required target %s is unknown to ninja' % bad)
            return 1
        known.remove(bad)
        if bad in files:
            skipped.append((files[bad], 'not a ninja input in this build graph'))
            del files[bad]
        else:
            skipped.append((bad, 'optional target does not exist'))
        print('round %d: dropped %s' % (rounds, bad), flush=True)
    print('ninja -t query accepted %d names after %d round(s) in %.0f s' % (len(known), rounds, time.time() - t0))

    targets = [r + '^' for r in files] + [t for t in known if t not in files]
    with open(a.output, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(targets) + '\n')

    lines = ['### Check targets', '', '%d file target(s), %d other target(s), %d changed file(s) skipped.'
             % (len(files), len(targets) - len(files), len(skipped)), '']
    for t in targets:
        lines.append('- `%s`' % t)
    if skipped:
        lines += ['', '<details><summary>Skipped changed files</summary>', '']
        lines += ['- `%s`: %s' % s for s in skipped[:300]]
        lines += ['', '</details>']
    text = '\n'.join(lines)
    print(text)
    summary = a.report or os.environ.get('GITHUB_STEP_SUMMARY')
    if summary:
        with open(summary, 'a', encoding='utf-8', newline='') as f:
            f.write(text + '\n')
    return 0


if __name__ == '__main__':
    sys.exit(main())
