"""Build the PIN-locked copy of the site for GitHub Pages.

    PLAYBOOK_PIN=123456 python tools/build_locked.py docs _site

GitHub Pages only serves static files, so there is no server to check a PIN. Instead this
script encrypts docs/index.html with a key derived from the PIN (PBKDF2-SHA256 → AES-256-GCM)
and writes _site/index.html: a small PIN page that holds only the encrypted playbook. The
browser derives the key from the PIN that was typed in and decrypts the page itself. The PIN
is read from the environment (a GitHub Actions secret) and is never written to the output.

Needs: pip install cryptography
"""
import base64
import hashlib
import html
import json
import os
import re
import shutil
import sys

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITERATIONS = 600_000  # OWASP 2023 guidance for PBKDF2-HMAC-SHA256
# A fixed salt keeps the derived key the same across deploys, so "Keep me signed in" survives a
# redeploy and only a PIN change signs everyone out. The IV is random on every build.
SALT = b"impact-ladies-playbook/pin/v1"
TEMPLATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "login.html")


def b64(b: bytes) -> str:
    return base64.b64encode(b).decode("ascii")


def main(src: str, out: str) -> None:
    pin = os.environ.get("PLAYBOOK_PIN", "")
    if len(pin) < 4:
        sys.exit("PLAYBOOK_PIN is missing or shorter than 4 characters. Add it as a repository secret.")

    with open(os.path.join(src, "index.html"), "rb") as f:
        page = f.read()

    # Optional: build the team sheet link in (TEAM_SHEET_URL secret). It ends up inside the
    # encrypted page only, so it never appears in the repo or the public site.
    sheet = os.environ.get("TEAM_SHEET_URL", "").strip()
    if sheet:
        if not re.fullmatch(r"https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec", sheet):
            sys.exit("TEAM_SHEET_URL should look like https://script.google.com/macros/s/.../exec")
        marker = b'var SHEET_DEFAULT="";'
        if page.count(marker) != 1:
            sys.exit("Couldn't find SHEET_DEFAULT in index.html")
        page = page.replace(marker, b"var SHEET_DEFAULT=" + json.dumps(sheet).encode() + b";")
        print("Team sheet link built in.")

    # Optional: coach PIN for the Insights coach view (COACH_PIN secret). Only its SHA-256 goes
    # into the encrypted page. Without it the coach view is open to everyone with the team PIN.
    coach = os.environ.get("COACH_PIN", "").strip()
    if coach:
        marker = b'var COACH_HASH="";'
        if page.count(marker) != 1:
            sys.exit("Couldn't find COACH_HASH in index.html")
        digest = hashlib.sha256(coach.encode("utf-8")).hexdigest()
        page = page.replace(marker, b'var COACH_HASH="' + digest.encode() + b'";')
        print("Coach PIN built in.")

    salt, iv = SALT, os.urandom(12)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITERATIONS).derive(pin.encode("utf-8"))
    data = AESGCM(key).encrypt(iv, page, None)  # ciphertext + 16-byte tag, as WebCrypto expects

    with open(TEMPLATE, encoding="utf-8") as f:
        login = f.read()
    for k, v in {"__SALT__": b64(salt), "__IV__": b64(iv), "__ITER__": str(ITERATIONS), "__DATA__": b64(data)}.items():
        assert login.count(k) == 1, k
        login = login.replace(k, html.escape(v))

    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)
    with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as f:
        f.write(login)
    open(os.path.join(out, ".nojekyll"), "w").close()
    with open(os.path.join(out, "robots.txt"), "w") as f:
        f.write("User-agent: *\nDisallow: /\n")
    print(f"Locked site written to {out}/ ({len(page):,} bytes encrypted)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
