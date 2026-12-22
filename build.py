#!/usr/bin/env python3
"""Assemble the single-file game (index.html) from src/.

src/page.html  markup and styles, with /*__ENGINE__*/ and /*__UI3D__*/ slots
src/engine.js  physics, rooms and gadgets (no DOM; also runs under Node for the tools)
src/art.js     the look: themes, textures, furniture, walls, light, particles
src/ui.js      three.js scene, touch controls and game flow (/*__ART__*/ slot)
src/music.js   the soundtrack: synthesised instruments and a swing sequencer
src/sfx.js     sound effects; every domino colour is a note
"""
from pathlib import Path

root = Path(__file__).parent
src = root / 'src'

page = (src / 'page.html').read_text()
engine = (src / 'engine.js').read_text()
engine = engine[:engine.index('// ===ENGINE END===')]
ui = (src / 'ui.js').read_text().replace('/*__ART__*/', (src / 'art.js').read_text())
music = (src / 'music.js').read_text()
body = page.replace('/*__ENGINE__*/', engine).replace('/*__MUSIC__*/', music).replace('/*__SFX__*/', (src / 'sfx.js').read_text()).replace('/*__UI3D__*/', ui)

# Everything before the app markup (title, fonts, styles) belongs in <head>.
split = body.index('<div id="app">')
head, rest = body[:split], body[split:]

reset = "<style>body { margin: 0; }</style>"

html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#3f58a0">
{reset}
{head.strip()}
</head>
<body>
{rest.strip()}
</body>
</html>
"""
(root / 'index.html').write_text(html)
print(f'index.html: {len(html) // 1024} KB')
