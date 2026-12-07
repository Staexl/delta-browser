#!/usr/bin/env python3
"""Run ninja for one CI stage and stop it cleanly before the job runs out of time.

* ninja is started in its own process group and its output is streamed.
* At the deadline (JOB_START + stage minutes) CTRL_BREAK is sent so ninja stops
  the running edges and flushes .ninja_log / .ninja_deps. If it has not exited
  after the grace period the process tree is killed.
* Writes finished=true|false to GITHUB_OUTPUT.
* Exit code 0: build finished, or stopped on time. Non-zero: real build failure.

Typical call (from the stage action):
    python ci/build_stage.py --stage 3 --jobs 4 --stage-minutes 280 chrome mini_installer
Test call (replaces ninja with any command after "--"):
    python ci/build_stage.py --stage-minutes 1 --grace 20 -- python fake_ninja.py
"""
import argparse
import ctypes
import os
import re
import subprocess
import sys
import threading
import time
from collections import deque

PROGRESS_RE = re.compile(r'^\[(\d+)/(\d+)\]')
GRACE_DEFAULT = 600


def log(msg):
    print('[build_stage] ' + msg, flush=True)


def write_kv(env_name, key, value):
    path = os.environ.get(env_name)
    line = '%s=%s\n' % (key, value)
    if path:
        with open(path, 'a', encoding='utf-8', newline='') as f:
            f.write(line)
    else:
        log('(no %s) %s' % (env_name, line.strip()))


def add_summary(text):
    path = os.environ.get('GITHUB_STEP_SUMMARY')
    if path:
        with open(path, 'a', encoding='utf-8', newline='') as f:
            f.write(text + '\n')


def send_ctrl_break(pid):
    """Send CTRL_BREAK_EVENT to the process group led by pid.

    First try from our own console. When this process has no console (common on
    runners), attach to the child's console just long enough to signal it.
    """
    if os.name != 'nt':
        return False
    k32 = ctypes.WinDLL('kernel32', use_last_error=True)
    CTRL_BREAK_EVENT = 1
    if k32.GenerateConsoleCtrlEvent(CTRL_BREAK_EVENT, pid):
        return True
    log('GenerateConsoleCtrlEvent failed (error %d); trying AttachConsole' % ctypes.get_last_error())
    handler_type = ctypes.WINFUNCTYPE(ctypes.c_int, ctypes.c_uint)
    handler = handler_type(lambda ctrl_type: 1)  # swallow the event in this process
    k32.FreeConsole()
    ok = False
    if k32.AttachConsole(pid):
        k32.SetConsoleCtrlHandler(handler, 1)
        ok = bool(k32.GenerateConsoleCtrlEvent(CTRL_BREAK_EVENT, pid))
        time.sleep(1.0)
        k32.FreeConsole()
        k32.SetConsoleCtrlHandler(handler, 0)
    else:
        log('AttachConsole failed (error %d)' % ctypes.get_last_error())
    return ok


def kill_tree(pid):
    subprocess.run(['taskkill', '/T', '/F', '/PID', str(pid)],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)


class Reader(threading.Thread):
    """Streams the child's output and tracks progress and failures."""

    def __init__(self, stream):
        super().__init__(daemon=True)
        self.stream = stream
        self.last_progress = None      # (done, total)
        self.failed_seen = False
        self.fail_lines = deque(maxlen=400)
        self.capturing = False
        self.lines = 0

    def run(self):
        for raw in iter(self.stream.readline, ''):
            line = raw.rstrip('\r\n')
            self.lines += 1
            print(line, flush=True)
            m = PROGRESS_RE.match(line)
            if m:
                self.last_progress = (int(m.group(1)), int(m.group(2)))
                if self.capturing and not line.startswith('FAILED:'):
                    # a new edge line ends the captured failure block
                    self.capturing = False
            if line.startswith('FAILED:'):
                self.failed_seen = True
                self.capturing = True
            if self.capturing:
                self.fail_lines.append(line)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--stage', default='?', help='stage number, for the summary only')
    ap.add_argument('--build-dir', default=os.environ.get('DELTA_OUT') or
                    os.path.join(os.environ.get('DELTA_WORK') or r'D:\d', 'src', 'out', 'Delta'))
    ap.add_argument('--ninja', default=None, help='path of ninja.exe (default: src\\third_party\\ninja\\ninja.exe)')
    ap.add_argument('--jobs', default='4')
    ap.add_argument('--stage-minutes', type=float, default=280.0)
    ap.add_argument('--job-start', type=float, default=None,
                    help='epoch seconds of job start (default: env JOB_START, else now)')
    ap.add_argument('--grace', type=float, default=GRACE_DEFAULT, help='seconds to wait after CTRL_BREAK')
    ap.add_argument('--targets-file', default=None, help='file with one ninja target per line')
    ap.add_argument('rest', nargs=argparse.REMAINDER,
                    help='ninja targets; after "--" a complete command that replaces ninja (tests)')
    a = ap.parse_args()

    now = time.time()
    job_start = a.job_start
    if job_start is None:
        env_start = os.environ.get('JOB_START')
        job_start = float(env_start) if env_start else now
    deadline = job_start + a.stage_minutes * 60.0
    rest = list(a.rest)
    if rest and rest[0] == '--':
        rest = rest[1:]
        cmd = rest
        explicit_cmd = True
    else:
        explicit_cmd = False
        targets = rest
        if a.targets_file:
            with open(a.targets_file, encoding='utf-8') as f:
                targets += [ln.strip() for ln in f if ln.strip()]
        if not targets:
            targets = ['chrome', 'mini_installer']
        ninja = a.ninja
        if not ninja:
            work = os.environ.get('DELTA_WORK') or r'D:\d'
            ninja = os.path.join(work, 'src', 'third_party', 'ninja', 'ninja.exe')
        cmd = [ninja, '-C', a.build_dir, '-j', str(a.jobs)] + targets

    if not explicit_cmd and deadline < now + 600.0:
        # Never start with less than 10 minutes, so every stage makes some progress.
        log('deadline already (almost) reached; extending to 10 minutes from now')
        deadline = now + 600.0

    log('stage %s: %s' % (a.stage, ' '.join(cmd) if len(cmd) < 12 else ' '.join(cmd[:12]) + ' ...'))
    log('deadline in %.1f min (job start + %.0f min)' % ((deadline - now) / 60.0, a.stage_minutes))

    flags = getattr(subprocess, 'CREATE_NEW_PROCESS_GROUP', 0)
    t0 = time.time()
    proc = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            creationflags=flags, text=True, encoding='utf-8', errors='replace', bufsize=1)
    reader = Reader(proc.stdout)
    reader.start()

    stopped_by_us = False
    killed = False
    next_beat = time.time() + 600
    while proc.poll() is None:
        time.sleep(1.0)
        t = time.time()
        if t >= next_beat:
            next_beat = t + 600
            log('heartbeat: progress %s, %.0f min elapsed' % (reader.last_progress, (t - t0) / 60.0))
        if not stopped_by_us and t >= deadline:
            log('deadline reached: sending CTRL_BREAK so ninja stops cleanly')
            stopped_by_us = True
            stop_at = t
            if not send_ctrl_break(proc.pid):
                log('could not deliver CTRL_BREAK; will fall back to taskkill after the grace period')
        if stopped_by_us and not killed and time.time() - stop_at > a.grace:
            log('ninja still running %.0f s after CTRL_BREAK: taskkill /T /F' % a.grace)
            kill_tree(proc.pid)
            killed = True
    code = proc.returncode
    reader.join(timeout=30)
    elapsed = (time.time() - t0) / 60.0

    prog = reader.last_progress
    prog_txt = ('%d/%d' % prog) if prog else 'n/a'
    log('ninja exited with code %s after %.1f min; last progress %s; stopped_by_deadline=%s killed=%s'
        % (code, elapsed, prog_txt, stopped_by_us, killed))

    if stopped_by_us and not reader.failed_seen:
        finished, result = 'false', 'stopped at the deadline'
        exit_code = 0
    elif code == 0:
        finished, result = 'true', 'finished'
        exit_code = 0
    else:
        finished, result = 'false', 'FAILED (exit code %s)' % code
        exit_code = code if code else 1

    write_kv('GITHUB_OUTPUT', 'finished', finished)
    add_summary('### Build stage %s' % a.stage)
    add_summary('- result: %s' % result)
    add_summary('- last progress: %s' % prog_txt)
    add_summary('- ninja ran for %.1f min%s' % (elapsed, ' (killed after the grace period)' if killed else ''))

    if exit_code != 0:
        print('::error title=Ninja build failed::%s' % (reader.fail_lines[0] if reader.fail_lines else 'see log'))
        print('::group::Failing edge output (last FAILED: block)')
        for ln in reader.fail_lines:
            print(ln)
        print('::endgroup::')
        add_summary('- failing edge: `%s`' % (reader.fail_lines[0] if reader.fail_lines else 'unknown'))
    return exit_code


if __name__ == '__main__':
    sys.exit(main())
