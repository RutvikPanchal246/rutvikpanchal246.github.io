"""Render the static site from the last successful catalog sync."""
import json
import re
from html import escape as e
from pathlib import Path
from urllib.parse import urlparse
from sync import CATALOG
from covers import cover
from connectors import build as package_connectors
from downloads import manifest

if Path('.private/models').exists():
    package_connectors()
    manifest()

BASE = "https://rutvikpanchal246.github.io/"
EMAIL = "hello.bigbug.games@gmail.com"
items = json.loads(CATALOG.read_text())
PRIVACY = "https://sites.google.com/view/bigbug-games-privacy/home"
TERMS = "https://sites.google.com/view/bigbug-games-terms-condition/home"
profiles = json.loads(Path("socials.json").read_text())
social_marks = {
    'Instagram': '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.25" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.6" cy="6.5" r="1.2"/>',
    'X (Twitter)': '<path fill-rule="evenodd" d="M2 2h6.2l5.2 7L19.5 2H22l-7.45 8.55L22.8 22h-6.25l-5.8-7.9L3.9 22H1.4l8.2-9.45ZM5.3 3.7l12.1 16.6h2.05L7.35 3.7Z"/>',
    'LinkedIn': '<rect x="2" y="2" width="20" height="20" rx="2"/><path fill="white" d="M5 9h3v10H5zm5 0h3v1.35C14 8 19 8 19 13v6h-3v-5.5c0-2.6-3-2.6-3 0V19h-3Z"/><circle fill="white" cx="6.5" cy="6" r="1.65"/>',
    'YouTube': '<path fill-rule="evenodd" d="M12 4C2 4 1 4 1 12s1 8 11 8 11 0 11-8S22 4 12 4Zm-2.3 4.4v7.2L16 12Z"/>'
}
links = []
for label, url in profiles.items():
    if url:
        if urlparse(url).scheme != "https" or not urlparse(url).hostname:
            raise ValueError(label)
        mark = social_marks.get(label)
        glyph = f'<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{mark}</svg>' if mark else ''
        links.append(f'<a href="{e(url)}">{glyph}{e(label)}</a>')
social = '<div class="social"><strong>Follow us</strong>' + ''.join(links) + '</div>' if links else ''
play = """<svg width="22" height="24" viewBox="0 0 24 26" aria-hidden="true">
<path fill="#40bcff" d="M1 1L13 13 1 25Z"/><path fill="#ffca28" d="M13 13L17 9 24 13 17 17Z"/>
<path fill="#00dc87" d="M1 1L17 9 13 13Z"/><path fill="#ff4059" d="M1 25L17 17 13 13Z"/></svg>"""
nav = [('templates','Game templates'), ('models','3D models'), ('trends','Market trends'), ('mechanics','Mechanics'), ('ideas','Idea generator')]
pages = []
models = json.loads(Path('assets/models/catalog.json').read_text())
templates = json.loads(Path('assets/templates/catalog.json').read_text())
icons = {
    'cube':'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10',
    'trend':'M2 18l7-7 4 4 9-10m-7 0h7v7',
    'arrow':'M4 12h16m-7-7 7 7-7 7',
    'download':'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    'layers':'M2 7l10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
    'mail':'M2 5h20v14H2zM2 5l10 8L22 5',
    'code':'M8 6l-6 6 6 6m8-12 6 6-6 6M14 4l-4 16',
}
def icon(key):
    return f'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="{icons[key]}"/></svg>'


def render(file, title, description, content):
    root = '../' if '/' in file else ''
    menu = ''.join(f'<a href="{root}{key}.html" class="{ "active" if file==key+".html" else ""}">{name}</a>' for key,name in nav)
    logo = f'<a class="brand" href="{root}index.html"><img width="195" height="128" src="{root}assets/logo.webp" alt="BigBug Games"></a>'
    url = BASE + (file if file != 'index.html' else '')
    pages.append(url)
    content = re.sub(r'href="assets/((?:models|templates|connect)/[a-z0-9-]+\.(?:zip|glb))"',
                     r'href="login.html?asset=\1" data-asset="\1"',content)
    Path(file).write_text(f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} | BigBug Games</title>
<meta name="description" content="{e(description)}">
<meta property="og:title" content="{e(title)} | BigBug Games">
<meta property="og:description" content="{e(description)}">
<meta property="og:image" content="{BASE}assets/models/scene.webp">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/png" href="{root}assets/icon.png">
<link rel="apple-touch-icon" href="{root}assets/icon.png">
<link rel="preload" href="{root}assets/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{root}assets/inter-tight.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}assets/style.css">
<script type="module" src="{root}assets/site.js"></script>
</head><body>
<header class="wrap bar">{logo}<nav id="navigation" aria-label="Main"><a class="mobile-home" href="{root}index.html">Home</a>{menu}</nav><a class="btn primary account" href="{root}login.html">Sign in</a><button class="menu" aria-label="Toggle navigation" aria-expanded="false" aria-controls="navigation"><span></span><span></span></button></header>
<main class="wrap">{content}</main>
<footer><div class="wrap foot">
<div>{logo}<small>© BigBug Games</small></div>
<div><strong>Explore</strong>{menu}</div>
<div><strong>Studio</strong><a href="{root}studio.html#about">About us</a><a href="{root}studio.html#contact">Contact us</a><a href="{PRIVACY}">Privacy Policy</a><a href="{TERMS}">Terms &amp; Conditions</a></div>
{social}
</div></footer>
</body></html>
""")


def cards(entries):
    result = ''
    for item in entries:
        key = item['id']
        name = e(item['name'])
        badge = f"{len(item['animations'])} clips" if item.get('animations') else 'Free'
        result += f"""<article class="prop model-{key}">
<button data-model="{key}" aria-label="Preview {name} in 3D"><span class="art"><img loading="lazy" src="assets/models/{key}.webp" alt=""><b>{badge}</b>{icon('cube')}</span>
<strong>{name}</strong><small>{e(item['category'])} · {item['triangles']:,} tris</small></button>
<a href="assets/models/{key}.glb" aria-label="Download {name} GLB">{icon('download')}</a></article>"""
    return '<div class="props">'+result+'</div>'


def heading(key,title,page,label):
    return f'<div class="heading"><h2>{icon(key)}{title}</h2><a href="{page}.html">{label} {icon("arrow")}</a></div>'


render('login.html','Sign in','Sign in with Google to download BigBug Games assets.',Path('scripts/login.html').read_text())
render('connect.html', 'Connect AI to Unity, Godot, Unreal Engine and Blender', 'Install BigBug Asset MCP for Claude, ChatGPT and Codex.', Path('scripts/connect.html').read_text())
viewer = """<dialog id="viewer" aria-labelledby="model-title"><button class="close" aria-label="Close">×</button>
<div class="workbench"><div class="visual">
<div class="stage"><canvas aria-label="3D model. Drag to rotate and scroll or pinch to zoom."></canvas><span role="status"></span><button class="reset">Reset view</button></div>
<div class="viewtools"><button id="wire" aria-pressed="false" disabled>Wireframe</button></div>
<div id="motion" hidden><select aria-label="Animation clip"></select><button class="btn" type="button">Pause</button></div>
<small>Drag to orbit · Scroll or pinch to zoom</small></div>
<div class="spec"><h2 id="model-title"></h2><p></p>
<a class="btn primary">Download GLB</a>
<a class="sourcepack">Original pack ZIP</a><p class="summary"></p><div class="extras"></div></div></div></dialog>"""
chart = '<div id="chart"></div>'
preview = heading('trend','Trending games','trends','All charts') + chart
mechanics = heading('layers','Game mechanics','mechanics','All breakdowns') + '<div id="studies"></div>'
pack = """<section class="wild" id="animals">
<div><strong>FREE ANIMAL PACK</strong>
<h2>Woodland animals</h2>
<p>Six rigged animals for mobile games. Preview Idle, Walk, Run and Forage, then edit each Action in Blender.</p>
<a class="btn primary" href="assets/models/woodland-animals.zip">Download all six ↓</a>
<a class="btn" href="models.html?category=Animals#library">Preview animals →</a>
<small>GLB + Blender 4.5 sources · 1,402–2,058 triangles per animal</small></div>
<div class="wildart" aria-hidden="true"><img src="assets/models/deer.webp" alt=""><img src="assets/models/fox.webp" alt=""><img src="assets/models/rabbit.webp" alt=""></div></section>"""
concepts = [
    ('sky','Sky Dash','Arcade','Fly between snowy peaks and follow a trail of coins. Spend one boost to clear a gap, then collect a coin to recharge.',504230),
    ('keep','Crystal Keep','Dungeon crawler','Steal the crystal before the gates close. Link two doors to turn a dead end into an escape route.',400),
    ('forest','Forest Quest','Platformer','Guide a fox across a woodland trail. Dash between platforms and land on moss to recover your next jump.',504230),
    ('drift','Sunset Drift','Racing','Drift through a coastal city at sunset. Slow time when you release the throttle to line up the next turn.',322500),
    ('space','Star Patrol','Space shooter','Pilot a ship through an asteroid belt. Your cannons fire at the closest target, so steer to choose what to hit.',1794680)
]


def lineup(home=False):
    cards, previews = [], []
    if templates:
        for t in templates:
            name = e(t['name'])
            key = t['id']
            image = e(t.get('icon','assets/icon.png'))
            platforms = e(' · '.join(t.get('platforms', [])))
            video = f'<video controls playsinline preload="none" src="{e(t["video"])}"></video>' if t.get('video') else ''
            demo = f'<a class="btn" href="{e(t["play"])}" target="_blank" rel="noopener noreferrer">Play in browser ↗</a>' if t.get('play') else ''
            cards.append(f"""<li><button class="kit ready" data-preview="project-{key}" aria-haspopup="dialog">
                <small>{e(t['engine'])}</small><strong>{name}</strong>
                <img src="{image}" alt=""><span>{platforms}</span>
                <b>View project →</b></button></li>""")
            previews.append(f"""<dialog id="project-{key}" class="brief project" aria-labelledby="title-{key}">
                <form method="dialog"><button aria-label="Close preview">×</button></form>
                <small>{e(t['engine'])}</small><h2 id="title-{key}">{name}</h2>
                <p>{e(t['description'])}</p><strong>{platforms}</strong>{video}
                <div><a class="btn primary" href="assets/templates/{key}.zip">Download ZIP ↓</a>{demo}</div></dialog>""")
    else:
        for key,name,genre,description,game in concepts:
            cards.append(f"""<li><button class="kit {key}" data-preview="{key}" aria-haspopup="dialog">
                <small>{genre}</small><strong>{name}</strong>{icon('arrow')}{cover(key)}</button></li>""")
            previews.append(f"""<dialog id="{key}" class="brief" aria-labelledby="{key}-title">
                <form method="dialog"><button aria-label="Close preview">×</button></form>
                <small>{genre} · Template concept</small><h2 id="{key}-title">{name}</h2>
                <p>{description}</p><a class="btn primary" href="mechanics.html?study={game}">Try the mechanic →</a>
                <a class="btn" href="mailto:{EMAIL}?subject={name.replace(' ','%20')}%20template">Request template</a>
                <small>Source files are not yet available.</small></dialog>""")
    caption = 'Game templates' if templates else 'Game template previews'
    label = f'<a href="templates.html">{caption} {icon("arrow")}</a>' if home else caption
    return f"""<section id="lineup" aria-label="Game templates">
        <ul class="kits{' fan' if not templates else ''}">{''.join(cards)}</ul>
        <div class="deckbar"><button class="prev" aria-label="Previous templates">{icon('arrow')}</button>
        {label}<button class="next" aria-label="Next templates">{icon('arrow')}</button></div>
        {''.join(previews)}</section>"""


render('index.html','Game development resources','Discover game templates, market trends, 3D models and interactive game mechanics.',f"""
<section class="mast">
<h1>Everything to build<br>your <em>next game.<svg viewBox="0 0 400 21" aria-hidden="true"><path fill="#ffbf32" d="M3 15Q176 -12 396 12Q400 14 395 17Q189 6 4 21Z"/></svg></em></h1>
<p>Explore game trends, test mechanics, and find free 3D assets for your next prototype.</p>
<div class="actions"><a class="btn primary" href="models.html">Browse 3D models {icon('arrow')}</a><a class="btn" href="ideas.html">Generate an idea</a></div>
</section>
{lineup(True)}
<section class="feature"><div><small>3D model library</small><h2>Build a world, one prop at a time.</h2>
<p>Preview the campsite. Sign in to explore it in 3D and download the pieces for your own scene.</p>
<a class="btn primary" href="models.html">Explore all models {icon('arrow')}</a></div>
<button class="island" data-model="scene" aria-label="Explore Woodland camp in 3D"><img src="assets/models/scene.webp" alt="Low-poly woodland campsite"><span>{icon('cube')} View in 3D</span></button></section>
{cards(models[:4])}
{mechanics}{preview}{viewer}""")

render('templates.html','Game templates','Explore starter projects and game template concepts.',f"""
<section class="mast"><h1>Game <em>templates.</em></h1>
<p>{'Choose a project and download its source files to start building.' if templates else 'Pick a concept to explore its core mechanic. Request the project you’d like us to release first.'}</p></section>
{lineup()}
<section class="feature request"><div><small>Template requests</small><h2>What would you like to build?</h2>
<p>Tell us your preferred engine, genre, and the mechanic you want to prototype.</p>
<a class="btn primary" href="mailto:{EMAIL}?subject=Game%20template%20request">Request a template {icon('arrow')}</a></div>
<img src="assets/models/chest.webp" alt=""></section>""")
render('models.html','Free 3D models','Download animated animals with editable Blender files and static game props.',f"""
<div class="intro"><h1>Free 3D models</h1><p>Browse previews freely. Sign in to rotate models, play animations and download files. The woodland collection is free for personal and commercial projects.</p></div>
{pack}<div class="filters" id="library"><input type="search" placeholder="Search models" aria-label="Search models"><select aria-label="Filter by category"><option value="">All categories</option>{''.join(f'<option>{e(c)}</option>' for c in sorted(set(m['category'] for m in models)))}</select></div>
{cards(models)}<p id="empty" hidden>No models match. Try another name or category.</p>
<details><summary>How to edit animal animations in Blender</summary><p>Extract the ZIP and open an animal’s .blend file in Blender 4.5 LTS or newer. Select its rig and switch to Pose Mode. In the Dope Sheet, choose Action Editor and select Idle, Walk, Run or Forage. Rotate a named bone and insert rotation keys. Save a copy, then export a GLB with Animations enabled and the animation mode set to Actions.</p><p>The four loops run in place at 24 fps. Drive travel in your game. Each animal uses one mesh, one material and vertex colors. Use a shader that reads vertex colors. No texture images or collision shapes are included.</p><a href="assets/models/ANIMALS.txt">Read the rig and timing guide</a></details>
<details><summary>Importing static props into Unity, Blender and Unreal Engine</summary><p>In Blender, import the GLB via File → Import → glTF 2.0. In Unity use glTFast for GLB, or unzip the full pack and copy OBJ and MTL together into Assets. In Unreal Engine, import the GLB using Interchange. Check scale and materials on import. The static props use flat colors and include no rig or collision mesh.</p><a href="assets/models/LICENSE.txt">Woodland collection license</a></details>
{viewer}""")
render('trends.html','Game market trends','Seven days of mobile, Steam and browser game rankings.',"""
<div class="intro"><h1>Game market trends</h1><p>Explore up to 100 games per platform. Compare daily ranks and spot new entries across the last seven days.</p></div>
<div id="chart" class="full"></div>
<details><summary>Sources and research notes</summary><p>We sample US free games from <a href="https://www.appbrain.com/stats/google-play-rankings/top_free/game/us">Google Play via AppBrain</a> and the <a href="https://apps.apple.com/us/charts/iphone/games/6014">App Store</a>, global most-played titles from <a href="https://store.steampowered.com/charts/mostplayed">Steam</a> (including software), and popular browser games on <a href="https://itch.io/games/platform-web">itch.io</a>. Dates reflect collection in UTC. Each source updates independently. Missing snapshots are excluded.</p><p>Movement compares consecutive days. New means absent from the previous snapshot. A source may omit ranks. Weekly scores award 100 points for first place down to 1 for rank 100 each day. The top 100 are shown, with ties decided by best rank and then latest appearance. These scores measure chart presence, not downloads or revenue.</p></details>""")
render('mechanics.html','Game mechanics and analysis','Interactive studies of game design decisions.',"""
<div class="intro"><h1>Game mechanics</h1><p>Try a mechanic, see the result and take a design idea into your own prototype. These original diagrams simplify each game's rules.</p></div>
<a class="btn primary" href="ideas.html">Generate a game idea →</a><div id="studies" class="full"></div>""")

render('ideas.html','Game idea generator','Create a game development challenge from a mechanic.',"""
<div class="intro"><h1>Game idea generator</h1><p>Pick a mechanic or let chance decide. Get a playable goal, design constraints and a plan for your first prototype.</p></div>
<section id="challenge"></section>""")


for item in items:
    category = item['category'].removeprefix('GAME_').replace('_', ' ').title()
    category = e(category.replace(' And ', ' & '))
    title, desc = e(item['title']), e(item['description'])
    file = f"apps/{item['slug']}.html"
    store = 'https://play.google.com/store/apps/details?id=' + item['id']
    policy = item['privacy'] or PRIVACY
    if policy.rstrip('/') == PRIVACY.removesuffix('/home'):
        policy = PRIVACY
    image = e(item['icon'])
    render(file, item['title'], item['description'], f"""
<div class="detail">
<a class="back" href="../index.html">← BigBug Games</a>
<img src="../{image}" width="156" height="156" alt="">
<small>{category}</small><h1>{title}</h1><p>{desc}</p>
<a class="store" href="{store}">{play} Get it on Google Play ↗</a>
<div><a href="{e(policy)}">App privacy policy ↗</a> · <a href="../studio.html#contact">Support</a></div>
</div>""")

render('studio.html', 'About the studio', 'Meet BigBug Games and get support.', f"""
<div class="intro" id="about"><h1>About BigBug Games</h1><p>We’re an independent game studio sharing the tools, models, and design experiments behind our prototypes.</p></div>
<div class="info"><section id="contact"><h2>Contact us</h2>
<p>For app support, include the app name, Android version, and what happened.</p>
<a href="mailto:{EMAIL}">{EMAIL}</a></section></div>""")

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
