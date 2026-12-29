"""Render the static site from the last successful catalog sync."""
import json
from html import escape as e
from pathlib import Path
from urllib.parse import urlparse
from sync import DEV, CATALOG
from connectors import build as package_connectors

package_connectors()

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
nav = [('index','Home'), ('trends','Market trends'), ('models','3D models'), ('mechanics','Game mechanics'), ('ideas','Idea generator'), ('templates','Game templates'), ('studio','Our apps')]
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
    menu = ''.join(f'<a href="{root}{key}.html" class="{ "active" if file==key+".html" or (root and key=="studio") else ""}">{name}</a>' for key,name in nav)
    logo = f'<a class="brand" href="{root}index.html"><img width="195" height="128" src="{root}assets/logo.webp" alt="BigBug Games"></a>'
    url = BASE + (file if file != 'index.html' else '')
    pages.append(url)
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
<header class="wrap bar">{logo}<nav>{menu}</nav><a class="btn contact" href="{root}connect.html">{icon('cube')} Connect AI</a></header>
<main class="wrap">{content}</main>
<footer><div class="wrap foot">
<div>{logo}<small>© BigBug Games</small></div>
<div><strong>Explore</strong>{menu}<a href="{root}connect.html">Connect AI</a></div>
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
        badge = '4 clips' if item.get('animations') else 'Free'
        result += f"""<article class="prop {key}">
<button data-model="{key}" aria-label="Preview {name} in 3D"><span class="art"><img loading="lazy" src="assets/models/{key}.webp" alt=""><b>{badge}</b>{icon('cube')}</span>
<strong>{name}</strong><small>{e(item['category'])} · {item['triangles']:,} tris</small></button>
<a href="assets/models/{key}.glb" download aria-label="Download {name} GLB">{icon('download')}</a></article>"""
    return '<div class="props">'+result+'</div>'


def heading(key,title,page,label):
    return f'<div class="heading"><h2>{icon(key)}{title}</h2><a href="{page}.html">{label} {icon("arrow")}</a></div>'


render('connect.html', 'Connect AI to Unity, Godot, Unreal Engine and Blender', 'Install BigBug Asset MCP for Claude, ChatGPT and Codex.', Path('scripts/connect.html').read_text())
connect = '<a class="connectbar" href="connect.html"><span>Connect AI to your project</span>Import models with Claude, Codex or ChatGPT <b>Get started →</b></a>'
viewer = """<dialog id="viewer" aria-labelledby="model-title"><button class="close" aria-label="Close">×</button>
<div class="workbench"><div class="visual">
<div class="stage"><canvas aria-label="3D model. Drag to rotate and scroll or pinch to zoom."></canvas><span role="status"></span><button class="reset">Reset view</button></div>
<div class="viewtools"><button id="wire" aria-pressed="false" disabled>Wireframe</button></div>
<div id="motion" hidden><select aria-label="Animation clip"></select><button class="btn" type="button">Pause</button></div>
<small>Drag to orbit · Scroll or pinch to zoom</small></div>
<div class="spec"><h2 id="model-title"></h2><p></p>
<a class="btn primary" download>Download GLB</a>
<a class="sourcepack" download>Original pack ZIP</a></div></div></dialog>"""
chart = '<div id="chart"></div>'
preview = heading('trend','Trending games','trends','All charts') + chart
mechanics = heading('layers','Game mechanics','mechanics','All breakdowns') + '<div id="studies"></div>'
pack = """<section class="wild" id="animals">
<div><strong>FREE ANIMAL PACK</strong>
<h2>Woodland animals</h2>
<p>Six rigged animals for mobile games. Preview Idle, Walk, Run and Forage, then edit each Action in Blender.</p>
<a class="btn primary" href="assets/models/woodland-animals.zip" download>Download all six ↓</a>
<a class="btn" href="models.html?category=Animals#library">Preview animals →</a>
<small>GLB + Blender 4.5 sources · 1,402–2,058 triangles per animal</small></div>
<div class="wildart" aria-hidden="true"><img src="assets/models/deer.webp" alt=""><img src="assets/models/fox.webp" alt=""><img src="assets/models/rabbit.webp" alt=""></div></section>"""
render('index.html','Game development resources','Discover game charts, free 3D models and interactive game mechanics.',f"""
<section class="hero">
<div class="sky" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="copy"><h1>Track trends.<br><em>Build worlds.</em></h1>
<p>Explore game charts, study how games work and download free 3D models for your next project.</p>
<div class="actions"><a class="btn primary" href="trends.html">{icon('trend')} Market trends</a><a class="btn" href="models.html">{icon('cube')} Browse models</a></div></div>
<button class="island" data-model="scene" aria-label="Explore Woodland camp in 3D"><img src="assets/models/scene.webp" alt="Low-poly woodland campsite" fetchpriority="high"><span>{icon('cube')} View in 3D</span></button>
</section>
{heading('cube','Free 3D models','models','View library')}{cards(models[:4])}{pack}{connect}
{preview}{mechanics}{viewer}""")
render('models.html','Free 3D models','Download animated animals with editable Blender files and static game props.',f"""
<div class="intro"><h1>Free 3D models</h1><p>Open a model to rotate, zoom, play its animations and download it. The woodland collection is free for personal and commercial projects.</p></div>
{pack}<div class="filters" id="library"><input type="search" placeholder="Search models" aria-label="Search models"><select aria-label="Filter by category"><option value="">All categories</option>{''.join(f'<option>{e(c)}</option>' for c in sorted(set(m['category'] for m in models)))}</select></div>
{cards(models)}<p id="empty" hidden>No models match. Try another name or category.</p>
<details><summary>How to edit animal animations in Blender</summary><p>Extract the ZIP and open an animal’s .blend file in Blender 4.5 LTS or newer. Select its rig and switch to Pose Mode. In the Dope Sheet, choose Action Editor and select Idle, Walk, Run or Forage. Rotate a named bone and insert rotation keys. Save a copy, then export a GLB with Animations enabled and the animation mode set to Actions.</p><p>The four loops run in place at 24 fps. Drive travel in your game. Each animal uses one mesh, one material and vertex colors. Use a shader that reads vertex colors. No texture images or collision shapes are included.</p><a href="assets/models/ANIMALS.txt">Read the rig and timing guide</a></details>
{connect}<details><summary>Importing static props into Unity, Blender and Unreal Engine</summary><p>In Blender, import the GLB via File → Import → glTF 2.0. In Unity use glTFast for GLB, or unzip the full pack and copy OBJ and MTL together into Assets. In Unreal Engine, import the GLB using Interchange. Check scale and materials on import. The static props use flat colors and include no rig or collision mesh.</p><a href="assets/models/LICENSE.txt">Woodland collection license</a></details>
{preview}{viewer}""")
render('trends.html','Game market trends','Seven days of mobile, Steam and browser game rankings.',"""
<div class="intro"><h1>Game market trends</h1><p>Follow the top 10 on each platform. Compare daily ranks and spot new entries across the last seven days.</p></div>
<div id="chart" class="full"></div>
<details><summary>Sources and research notes</summary><p>We sample US free games from <a href="https://www.appbrain.com/stats/google-play-rankings/top_free/game/us">Google Play via AppBrain</a> and the <a href="https://apps.apple.com/us/charts/iphone/games/6014">App Store</a>, global most-played titles from <a href="https://store.steampowered.com/charts/mostplayed">Steam</a> (including software), and popular browser games on <a href="https://itch.io/games/platform-web">itch.io</a>. Dates reflect collection in UTC. Each source updates independently. Missing snapshots are excluded.</p><p>Movement compares consecutive days. New means outside the previous top 10. Weekly order uses 10 points for first place down to 1 for tenth per snapshot, breaking ties by best rank and then latest appearance. These scores measure chart presence, not downloads or revenue.</p></details>""")
render('mechanics.html','Game mechanics and analysis','Interactive studies of game design decisions.',"""
<div class="intro"><h1>Game mechanics</h1><p>Try a mechanic, see the result and take a design idea into your own prototype. These original diagrams simplify each game's rules.</p></div>
<a class="btn primary" href="ideas.html">Generate a game idea →</a><div id="studies" class="full"></div>""")

render('ideas.html','Game idea generator','Create a game development challenge from a mechanic.',"""
<div class="intro"><h1>Game idea generator</h1><p>Pick a mechanic or let chance decide. Get a playable goal, design constraints and a plan for your first prototype.</p></div>
<section id="challenge"></section>""")


def kit(slug, href, image, name, rows, about, action, download=False):
    """One card in the templates lineup: a themed cover with a project window inset."""
    window = ''.join(f'<li><span>{e(k)}</span>{e(v)}</li>' for k, v in rows)
    return f"""<li class="kit"><a href="{href}"{' download' if download else ''}>
<div class="kithead"><img src="{image}" alt="" width="40" height="40" loading="lazy"><strong>{name}</strong><i></i></div>
<div class="window"><div class="chrome"><b></b><b></b><b></b><small>bigbug / {slug}</small></div>
<p>{about}</p><ul>{window}</ul><span class="go">{action} {icon('arrow')}</span></div></a></li>"""


def lineup():
    request = f'mailto:{EMAIL}?subject=Game%20template%20request'
    if templates:
        cards = [kit(t['id'], f"assets/templates/{t['id']}.zip", e(t.get('icon', 'assets/icon.png')), e(t['name']),
                     [('Engine', t['engine']), ('Format', 'Source project ZIP'), ('Status', 'Ready to download')],
                     e(t['description']), 'Download template', True) for t in templates]
    else:
        ordered = sorted(items, key=lambda i: not i['category'].startswith('GAME_'))
        cards = []
        for item in ordered:
            game = item['category'].startswith('GAME_')
            genre = item['category'].removeprefix('GAME_').replace('_', ' ').title().replace(' And ', ' & ')
            name = e(item['title'].split(':')[0].split(' – ')[0])
            cards.append(kit(item['slug'], f"apps/{item['slug']}.html", e(item['icon']), name,
                             [('Type', genre + (' game' if game else ' app')), ('Platform', 'Android'),
                              ('Template', 'In the works')],
                             e(item['description']), 'See the live ' + ('game' if game else 'app')))
    title = 'Grab a template and start building.' if templates else 'Built from games and apps players already use.'
    note = (f'{len(templates)} ready to download' if templates else
            f'{len(items)} BigBug titles live on Google Play. Each one is on its way to becoming a template.')
    return f"""<section class="lineup reveal" id="lineup">
<div class="lineuphead"><div><h2>{title}</h2><p>{note}</p></div><a class="btn dark" href="{request}">Request a template</a></div>
<ul class="kits">{''.join(cards)}</ul>
<div class="arrows"><button class="prev" aria-label="Previous templates">{icon('arrow')}</button><button class="next" aria-label="Next templates">{icon('arrow')}</button></div>
</section>"""


steps = [('Pick a starting point', 'Choose a game type that is close to your idea. Every template is cut from a real BigBug project.'),
         ('Open the project', 'Download the source, open it in your engine and press play. The core loop already works.'),
         ('Make it your own', 'Swap the art, tune the rules and add your twist. Grab free 3D models to fill your world.')]
render('templates.html','Game templates','Start your next game from a working BigBug project. Game templates based on real games and apps.',f"""
<section class="tophero reveal">
<span class="pill">{icon('code')} {'Game templates' if templates else 'Game templates · Coming soon'}</span>
<h1>Start your game<br>from a working build.</h1>
<p>Skip the empty project. Our templates come from games and apps we ship on Google Play, so you begin with gameplay that already runs.</p>
<div class="actions"><a class="btn primary" href="#lineup">Explore the lineup</a><a class="btn" href="models.html">Free 3D models</a></div>
</section>
{lineup()}
<section class="steps reveal"><h2>From download to your own game.</h2><ol>{''.join(f'<li><b>{i}</b><h3>{t}</h3><p>{d}</p></li>' for i,(t,d) in enumerate(steps,1))}</ol></section>
<section class="ctaband reveal"><img src="assets/icon.png" alt="" width="88" height="88"><div><h2>Have a game idea that needs a head start?</h2>
<p>Tell us the genre you want to build. We use requests to decide which template ships next.</p></div>
<a class="btn yellow" href="mailto:{EMAIL}?subject=Game%20template%20request">Request a template</a></section>""")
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
    image = e(item['icon'])
    groups[group].append(f"""
<article><a href="{file}">
<img src="{image}" alt="" width="112" height="112">
<div><small>{category}</small><h3>{short}</h3><p>{desc}</p></div>
<span aria-hidden="true">→</span></a></article>""")
    render(file, item['title'], item['description'], f"""
<div class="detail">
<a class="back" href="../studio.html#{group}">← All {group}</a>
<img src="../{image}" width="156" height="156" alt="">
<small>{category}</small><h1>{title}</h1><p>{desc}</p>
<a class="store" href="{store}">{play} Get it on Google Play ↗</a>
<div><a href="{e(policy)}">App privacy policy ↗</a> · <a href="../studio.html#contact">Support</a></div>
</div>""")

sections = ''.join(f"""
<section id="{group}"><h2>Our {group}<span>{len(cards)}</span></h2>
<div class="grid {group}">{''.join(cards)}</div></section>""" for group, cards in groups.items())
render('studio.html', 'Android games and apps', 'Browse Android games and apps by BigBug Games, meet the studio and get support.', f"""
<div class="intro"><h1>Our games &amp; apps</h1><a href="{e(DEV)}">Visit Google Play ↗</a></div>
{sections}
<div class="info">
<section id="about"><h2>About us</h2>
<p>BigBug Games is an independent studio making games and apps for Android. We build quick arcade challenges and restaurant simulations alongside tools for cooking, learning and staying active.</p>
<a href="{e(DEV)}">Visit our Google Play page ↗</a></section>
<section id="contact"><h2>Contact us</h2>
<p>Have a question, a bug report or an idea? Email our team. For support, include the app name, your Android version and what happened.</p>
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
