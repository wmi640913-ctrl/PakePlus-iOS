"""Runner-only diagnostic. Keep credential data and command output off stdout."""
import base64
import os
import re
import secrets
import subprocess
import sys
import tempfile
from pathlib import Path

env = os.environ
ssl = env["OPENSSL_BIN"]


def report(text, error=False):
    print(("::error::" if error else "::notice::") + "P12 audit: " + text, flush=True)
    if error:
        sys.exit(1)


def run(args, data=b"", **extra):
    return subprocess.run(args, input=data, capture_output=True,
                          env={**env, **extra})


def brief(result):
    text = result.stderr.decode(errors="replace")
    for key in ("P12_DATA", "P12_PASSWORD", "NOTARY_ACCOUNT", "NOTARY_PASSWORD",
                "SIGNING_IDENTITY", "TEAM_ID"):
        text = text.replace(env[key], "[redacted]")
    lines = [s for s in text.splitlines() if re.match(
        r"^(security:|[0-9A-F]+:error:|Error |Could not |No cert|No key|Mac verify|pkcs12:)", s, re.I)]
    return re.sub(r"/[^:\s]+|[A-Za-z0-9+/=]{20,}", "[redacted]",
                  " | ".join(lines)).replace("%", "%25")[:340] or "exit " + str(result.returncode)


def probe():
    expected = base64.b64decode("".join(env["P12_DATA"].split()), validate=True)
    decoded = run(["/bin/bash", "-eo", "pipefail", "-c",
                   """printf '%s' "$P12_DATA" | tr -d '[:space:]' | base64 -D"""])
    report("prior shell decoder identical=" + str(expected == decoded.stdout)
           + ", bytes=" + str(len(decoded.stdout)))
    with tempfile.TemporaryDirectory(dir=env["RUNNER_TEMP"], prefix="identity-") as tmp:
        src = Path(tmp) / "signing.p12"
        src.write_bytes(decoded.stdout)
        keychain = str(Path(tmp) / "probe.keychain-db")
        pw = secrets.token_hex(32)
        if run(["security", "create-keychain", "-p", pw, keychain]).returncode:
            report("cannot initialize temporary test keychain", True)
        try:
            run(["security", "unlock-keychain", "-p", pw, keychain])
            result = run(["security", "import", str(src), "-k", keychain, "-P",
                          env["P12_PASSWORD"], "-T", "/usr/bin/codesign"])
            report("prior security import: " + (brief(result) if result.returncode else "OK"))
        finally:
            if run(["security", "delete-keychain", keychain]).returncode:
                report("test keychain cleanup failed", True)
        extract = run([ssl, "pkcs12", "-legacy", "-in", str(src), "-passin",
                       "env:P12_PASSWORD", "-noenc"])
        if extract.returncode:
            report("prior extraction: " + brief(extract))
            return
        exported = run([ssl, "pkcs12", "-export", "-passout", "env:TEMP_WRAP_PASS",
                        "-keypbe", "PBE-SHA1-3DES", "-certpbe", "PBE-SHA1-3DES",
                        "-macalg", "sha1", "-out", str(src) + ".compat"],
                       extract.stdout, TEMP_WRAP_PASS=pw)
        report("prior extraction OK, mixed input export: " +
               (brief(exported) if exported.returncode else "OK"))


def validate_notary():
    for key, label in (("NOTARY_ACCOUNT", "APPLE_ID"), ("NOTARY_PASSWORD", "APPLE_PASSWORD")):
        if env[key] != env[key].strip():
            report(label + " contains leading or trailing whitespace", True)
    result = run(["xcrun", "notarytool", "history", "--apple-id", env["NOTARY_ACCOUNT"],
                  "--team-id", env["TEAM_ID"], "--password", env["NOTARY_PASSWORD"],
                  "--output-format", "json"])
    if result.returncode == 0:
        report("notarytool history authenticated")
        return
    msg = (result.stdout + result.stderr).decode(errors="replace").lower()
    code = re.search(r"\b(400|401|403|404|429|5\d\d)\b", msg)
    prefix = "notarytool history: " + ("HTTP " + code[1] + " " if code else "")
    for marker, diagnosis in [
        ("agreement", "Apple agreement pending"),
        ("contract", "Apple contract pending"),
        ("team with id", "check APPLE_TEAM_ID and APPLE_ID membership"),
        ("invalid credentials", "Apple rejected credentials: APPLE_ID / APPLE_PASSWORD"),
        ("app-specific", "check APPLE_PASSWORD (app-specific) and APPLE_ID"),
        ("401", "check APPLE_ID and APPLE_PASSWORD"),
        ("403", "check APPLE_TEAM_ID and APPLE_ID permissions"),
        ("timed out", "connection timeout"),
        ("network", "network error"),
        ("unknown option", "unsupported command option"),
    ]:
        if marker in msg:
            report(prefix + diagnosis, True)
    report(prefix + "exit " + str(result.returncode), True)


if __name__ == "__main__":
    if "--diagnose-p12" in sys.argv:
        probe()
    validate_notary()
