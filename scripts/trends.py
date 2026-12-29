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
LIMIT = 10


def android():
    page = fetch("https://www.appbrain.com/stats/google-play-rankings/top_free/game/us").decode()
    for row in page.split('class="ranking-rank">')[1:LIMIT+1]:
        icon = re.search(r'<img [^>]*src="(https://[^"]+)"', row)[1]
        package, name = re.search(r'ranking-app-cell">\s*<a href="/app/[^/]+/([\w.]+)">(.*?)</a>', row).groups()
        yield [html.unescape(name), 'https://play.google.com/store/apps/details?id='+package,
               html.unescape(icon).replace('=s48', '=s128')]


def ios():
    feed = json.loads(fetch("https://itunes.apple.com/us/rss/topfreeapplications/limit=25/genre=6014/json"))
    for app in feed['feed']['entry'][:LIMIT]:
        yield [app['im:name']['label'], app['id']['label'], app['im:image'][-1]['label'], app['category']['attributes']['label']]


def web():
    feed = ET.fromstring(fetch("https://itch.io/games/platform-web/popular.xml"))
    for item in feed.findall('channel/item')[:LIMIT]:
        yield [item.findtext(key) for key in ('plainTitle', 'link', 'imageurl')]


def steam():
    feed = json.loads(fetch('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/'))
    for item in feed['response']['ranks'][:LIMIT]:
        app = str(item['appid'])
        data = json.loads(fetch('https://store.steampowered.com/api/appdetails?appids='+app+'&filters=basic'))[app]['data']
        yield [data['name'], 'https://store.steampowered.com/app/'+app+'/', data['header_image'],
               f"{item['peak_in_game']:,} peak players"]


def refresh():
    history = json.loads(FILE.read_text()) if FILE.exists() else {}
    current = {}
    for source in (android, ios, steam, web):
        try:
            rows = list(source())
            if len({r[1] for r in rows}) != LIMIT or not all(
                    name and url.startswith('https://') and img.startswith('https://')
                    for name, url, img, *_ in rows):
                raise ValueError("Invalid or incomplete chart")
            current[source.__name__] = rows
            print(source.__name__, rows[0][0])
        except Exception as exc:
            print(f"::warning::{source.__name__} chart skipped: {exc}", file=sys.stderr)
    if current:
        history.setdefault(str(TODAY), {}).update(current)
    history = {day: data for day, data in history.items()
               if 0 <= (TODAY - datetime.fromisoformat(day).date()).days < 7}
    FILE.write_text(json.dumps(history, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    refresh()
