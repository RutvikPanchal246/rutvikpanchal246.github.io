"""Read the public Google Play catalog. Fail closed on incomplete results."""
import hashlib
import html
import json
import re
import subprocess
from pathlib import Path
from urllib.parse import urlparse

DEV = "https://play.google.com/store/apps/dev?id=9168041841785661192&hl=en_IN"
CATALOG = Path("catalog.json")
SLUGS = {
    "games.bigbug.dreamrestaurant": "dream-restaurant",
    "games.bigbug.flappydash.flappy_dash": "flappy-dash",
    "com.tender.ai.date.tendera": "heartly",
    "games.bigbug.yoga.wellness": "yoga-wellness",
    "games.bigbug.calisthenics.calisthenics": "calibar",
    "games.bigbug.twohearts": "two-hearts",
    **{"games.bigbug."+name: name for name in ("tasty", "evermate", "marketing")}
}


def fetch(url):
    return subprocess.check_output(["curl", "-fsSL", "--proto", "=https", "--max-time", "40",
                                    "--retry", "3", "--max-filesize", "12000000", url])


def listing(package):
    url = "https://play.google.com/store/apps/details?id=" + package + "&hl=en_IN"
    page = fetch(url).decode()
    data = json.loads(re.search(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', page, re.S)[1])
    if data["@type"] != "SoftwareApplication" or package not in data["url"]:
        raise ValueError(package)
    category = data["applicationCategory"]
    print(package, category, data["name"], flush=True)
    source = data["image"]
    if urlparse(source).hostname != "play-lh.googleusercontent.com":
        raise ValueError(source)
    icon = Path("assets/catalog") / (hashlib.sha256(source.encode()).hexdigest()[:20] + ".png")
    if not icon.exists():
        raw = fetch(source + "=s256")
        if raw.startswith(b'\xff\xd8'):
            icon = icon.with_suffix(".jpg")
        elif raw.startswith(b'RIFF'):
            icon = icon.with_suffix(".webp")
        elif not raw.startswith(b'\x89PNG'):
            raise ValueError("Invalid icon")
        icon.write_bytes(raw)
    privacy = re.search(r'href="(https://[^"]+)"[^>]*aria-label="Privacy [Pp]olicy', page)
    return dict(id=package, slug=SLUGS.get(package, package), title=data["name"],
                description=data["description"], category=category, icon=str(icon),
                privacy=html.unescape(privacy[1]) if privacy else "")


def sync():
    packages = sorted(set(re.findall(r'href="/store/apps/details\?id=([\w.]+)(?:&|")', fetch(DEV).decode())))
    if not packages:
        raise ValueError("Empty Play catalog")
    old = json.loads(CATALOG.read_text()) if CATALOG.exists() else []
    missing = {item["id"] for item in old} - set(packages)
    if missing:
        raise ValueError(f"Review missing titles before removing them: {missing}")
    items = [listing(package) for package in packages]
    CATALOG.write_text(json.dumps(items, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    sync()
