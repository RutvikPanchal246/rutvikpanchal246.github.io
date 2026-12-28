"""Render the static site from the last successful catalog sync."""
import json
from html import escape as e
from pathlib import Path
from urllib.parse import urlparse
from sync import DEV, CATALOG

BASE = "https://rutvikpanchal246.github.io/"
EMAIL = "hello.bigbug.games@gmail.com"
items = json.loads(CATALOG.read_text())
PRIVACY = "https://sites.google.com/view/bigbug-games-privacy/home"
TERMS = "https://sites.google.com/view/bigbug-games-terms-condition/home"
profiles = json.loads(Path("socials.json").read_text())
links = []
for label, url in profiles.items():
    if url:
        if urlparse(url).scheme != "https" or not urlparse(url).hostname:
            raise ValueError(label)
        links.append(f'<a href="{e(url)}">{e(label)}</a>')
social = '<div><strong>Follow us</strong>' + ''.join(links) + '</div>' if links else ''
play = """<svg width="22" height="24" viewBox="0 0 24 26" aria-hidden="true">
<path fill="#40bcff" d="M1 1L13 13 1 25Z"/><path fill="#ffca28" d="M13 13L17 9 24 13 17 17Z"/>
<path fill="#00dc87" d="M1 1L17 9 13 13Z"/><path fill="#ff4059" d="M1 25L17 17 13 13Z"/></svg>"""
nav = [('games','Games'), ('apps','Apps'), ('about','About us'), ('contact','Contact us')]
mail = f'<a class="mail" href="mailto:{EMAIL}">{EMAIL}</a>'
pages = []


def render(file, title, description, content):
    root = '../' if '/' in file else ''
    home = root + 'index.html'
    menu = ''.join(f'<a href="{home}#{id}">{name}</a>' for id, name in nav)
    logo = f'<a href="{home}"><img class="logo" src="{root}assets/images/logo.png" alt="BigBug Games home"></a>'
    url = BASE + (file if file != 'index.html' else '')
    pages.append(url)
    Path(file).write_text(f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} | BigBug Games</title>
<meta name="description" content="{e(description)}">
<meta property="og:title" content="{e(title)} | BigBug Games">
<meta property="og:description" content="{e(description)}">
<meta property="og:image" content="{BASE}assets/images/banner.png">
<link rel="canonical" href="{url}">
<link rel="icon" href="{root}assets/images/logo.png">
<link rel="stylesheet" href="{root}assets/style.css">
</head>
<body>
<header><div class="wrap bar">{logo}<nav>{menu}</nav>
<a class="store" href="{e(DEV)}">{play} Google Play <span aria-hidden="true">↗</span></a></div></header>
<main class="wrap">{content}</main>
<footer><div class="wrap foot">
<div>{logo}<small>© 2026 BigBug Games</small></div>
<div><strong>Explore</strong>{menu}</div>
<div><strong>Legal</strong><a href="{PRIVACY}">Privacy Policy</a><a href="{TERMS}">Terms &amp; Conditions</a></div>
{social}
</div></footer>
</body></html>
""")


groups = {'games': [], 'apps': []}
for item in items:
    group = 'games' if item['category'].startswith('GAME_') else 'apps'
    category = item['category'].removeprefix('GAME_').replace('_', ' ').title()
    category = e(category.replace(' And ', ' & '))
    title, desc = e(item['title']), e(item['description'])
    short = title.split(':')[0].split(' – ')[0]
    file = f"apps/{item['slug']}.html"
    store = 'https://play.google.com/store/apps/details?id=' + item['id']
    policy = item['privacy'] or PRIVACY
    if policy.rstrip('/') == PRIVACY.removesuffix('/home'):
        policy = PRIVACY
    icon = e(item['icon'])
    groups[group].append(f"""
<article><a href="{file}">
<img src="{icon}" alt="" width="112" height="112">
<div><small>{category}</small><h3>{short}</h3><p>{desc}</p></div>
<span aria-hidden="true">→</span></a></article>""")
    render(file, item['title'], item['description'], f"""
<div class="detail">
<a class="back" href="../index.html#{group}">← All {group}</a>
<img src="../{icon}" width="156" height="156" alt="">
<small>{category}</small><h1>{title}</h1><p>{desc}</p>
<a class="store" href="{store}">{play} Get it on Google Play ↗</a>
<div><a href="{e(policy)}">App privacy policy ↗</a> · <a href="../index.html#contact">Support</a></div>
</div>""")

sections = ''.join(f"""
<section id="{group}"><h2>Our {group}<span>{len(cards)}</span></h2>
<div class="grid {group}">{''.join(cards)}</div></section>""" for group, cards in groups.items())
render('index.html', 'Android games and apps', 'Browse Android games and apps by BigBug Games, meet the studio and get support.', f"""
<h1 class="hero"><img src="assets/images/banner.png" alt="BigBug Games" fetchpriority="high"></h1>
{sections}
<div class="info">
<section id="about"><h2>About us</h2>
<p>BigBug Games is an independent studio making games and apps for Android. We build quick arcade challenges and restaurant simulations alongside tools for cooking, learning and staying active.</p>
<a href="{e(DEV)}">Visit our Google Play page ↗</a></section>
<section id="contact"><h2>Contact us</h2>
<p>Have a question, a bug report or an idea? Email our team. For support, include the app name, your Android version and what happened.</p>
{mail}</section></div>""")

# Keep local bookmarks working while the official policies live on Google Sites.
for file, title, target in [('privacy.html', 'Privacy Policy', PRIVACY),
                            ('terms.html', 'Terms &amp; Conditions', TERMS)]:
    Path(file).write_text(f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url={target}">
<link rel="canonical" href="{target}">
<title>{title} | BigBug Games</title>
</head><body><a href="{target}">Open BigBug Games {title}</a></body></html>
""")

Path('sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
                               ''.join(f'<url><loc>{e(url)}</loc></url>\n' for url in pages) + '</urlset>\n')
