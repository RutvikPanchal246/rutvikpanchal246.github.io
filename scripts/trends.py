"""Capture each chart independently, retaining seven UTC calendar days."""
import html
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from sync import fetch

FILE = Path("assets/trends.json")
TODAY = datetime.now(timezone.utc).date()
LIMIT = 100


def android():
    page = fetch("https://www.appbrain.com/stats/google-play-rankings/top_free/game/us").decode()
    for row in page.split('class="ranking-rank">')[1:LIMIT+1]:
        rank = int(row.split("<", 1)[0])
        if rank > LIMIT:
            break
        icon = re.search(r'<img [^>]*src="(https://[^"]+)"', row)[1]
        package, name = re.search(r'ranking-app-cell">\s*<a href="/app/[^/]+/([\w.]+)">(.*?)</a>', row).groups()
        yield [html.unescape(name), 'https://play.google.com/store/apps/details?id='+package,
               html.unescape(icon).replace('=s48', '=s128'), '', rank]


def ios():
    feed = json.loads(fetch("https://itunes.apple.com/us/rss/topfreeapplications/limit=100/genre=6014/json"))
    for app in feed['feed']['entry'][:LIMIT]:
        yield [app['im:name']['label'], app['id']['label'], app['im:image'][-1]['label'], app['category']['attributes']['label']]


def web():
    seen = set()
    for page in range(1, 5):
        suffix = f'?page={page}' if page > 1 else ''
        feed = ET.fromstring(fetch('https://itch.io/games/platform-web/popular.xml'+suffix))
        for item in feed.findall('channel/item'):
            url = item.findtext('link')
            if url in seen:
                continue
            seen.add(url)
            yield [item.findtext('plainTitle'), url, item.findtext('imageurl')]
            if len(seen) == LIMIT:
                return


def steam():
    # The rendered chart includes names and artwork for all 100 apps in one request.
    page = fetch('https://store.steampowered.com/charts/mostplayed').decode()
    for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>', page, re.S):
        cells = re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)
        if not cells:
            continue
        url = re.search(r'href="(https://store.steampowered.com/app/\d+/)', cells[1])[1]
        name = re.findall(r'<div[^>]*>([^<]+)', cells[1])[-1]
        cover = re.search(r'<img [^>]*src="(https://[^"]+)"', cells[1])
        app = url.split('/')[-2]
        img = cover[1] if cover else f'https://cdn.cloudflare.steamstatic.com/steam/apps/{app}/header.jpg'
        yield [html.unescape(name), url, html.unescape(img), cells[-1]+' peak players', int(cells[0])]


def refresh():
    history = json.loads(FILE.read_text()) if FILE.exists() else {}
    current = {}
    for source in (android, ios, steam, web):
        try:
            rows = list(source())
            # AppBrain occasionally omits a rank. Keep the published positions.
            ranks = [row[4] if len(row) > 4 else i for i, row in enumerate(rows, 1)]
            if ranks != sorted(set(ranks)) or any(rank < 1 or rank > LIMIT for rank in ranks):
                raise ValueError("Invalid rank order")
            minimum = 95 if source is android else LIMIT
            if not minimum <= len(rows) <= LIMIT or len({r[1] for r in rows}) != len(rows) or not all(
                    name and url.startswith('https://') and img.startswith('https://')
                    for name, url, img, *_ in rows):
                raise ValueError("Invalid or incomplete chart")
            current[source.__name__] = rows
            print(source.__name__, len(rows), rows[0][0])
        except Exception as exc:
            print(f"::warning::{source.__name__} chart skipped: {exc}", file=sys.stderr)
    if current:
        history.setdefault(str(TODAY), {}).update(current)
    history = {day: data for day, data in history.items()
               if 0 <= (TODAY - datetime.fromisoformat(day).date()).days < 7}
    FILE.write_text(json.dumps(history, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    refresh()
