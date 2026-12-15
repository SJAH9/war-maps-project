"""Promote the approved Vision presentation without regenerating native data.

Run against a clean release checkout. Source templates are design-studies/vision;
native readers, calculations and provider implementations remain in place.
"""
from pathlib import Path
import hashlib,json
from src.generate_ambient_war_room import build as build_ambient
from datetime import datetime,timezone
ROOT=Path(__file__).resolve().parents[1]

def generate():
    src=ROOT/'design-studies/vision';dest=ROOT/'outputs/vision'
    names=['index.html','study.css','study.js','reader.css','display-refinements.js','display-refinements.css','destination-refinements.js','destination-refinements.css','war-rooms.html','war-rooms.css','war-rooms.js','theme.js','theme.css','site-reader.js']
    payload={n:(src/n).read_bytes() for n in names}
    inputs={src/n:b for n,b in payload.items()}
    # Preserve the approved inventory's labels/order and direct native paths.
    registry=json.loads((src/'routes.json').read_text())
    actual={p.name for p in (ROOT/'outputs/web').glob('*.html')}
    routes=[r for r in registry['routes'] if r['id']=='room' or r['path'].split('?')[0] in actual]
    for r in routes:
        if r['id']=='room':r['path']='../vision/war-rooms.html'
    payload['routes.json']=(json.dumps({'routes':routes},indent=2)+'\n').encode()
    html=payload['index.html'].decode()
    html=html.replace('<span class="edition">Local edition</span>','')
    html=html.replace('</head>','<link rel="manifest" href="../web/manifest.webmanifest"><script defer src="../web/pwa.js"></script></head>')
    html=html.replace('<link rel="stylesheet" href="study.css?v=4">','<link rel="stylesheet" href="../vision/study.css?v=1"><link rel="stylesheet" href="../vision/theme.css?v=1"><script src="../vision/theme.js?v=1"></script>')
    html=html.replace('src="study.js?v=8"','src="../vision/study.js?v=3d2"')
    html=html.replace('Local design edition. Saved visual previews are illustrative; open a tool for its loaded dates, source records and controls.','Saved visual previews are illustrative; open a tool for its loaded dates, source records and controls.')
    html=html.replace('<a href="../web/">Original local edition ↗</a>','<button type="button" id="vision-setup">Setup</button>')
    # Both entry URLs render the same homepage; no duplicated manuscript/data tree.
    payload['index.html']=html.encode()
    js=payload['study.js'].decode()
    js=js.replace("(async()=>{'use strict';","const visionAssets=new URL('.',document.currentScript.src);\n(async()=>{'use strict';")
    js=js.replace("fetch('routes.json')","fetch(new URL('routes.json',visionAssets))")
    js=js.replace("new URL('reader.css?v=4',location.href)","new URL('reader.css?v=1',visionAssets)")
    # Theme is initialized before native scripts in each reader, including iframe readers.
    payload['study.js']=js.encode()
    rooms=payload['war-rooms.html'].decode().replace('<link rel="stylesheet" href="study.css">','<link rel="stylesheet" href="study.css"><link rel="stylesheet" href="theme.css"><script src="theme.js"></script>')
    rooms=rooms.replace('href="./" target="_top"','href="../web/" target="_top"')
    install_slot='<!-- War Rooms install action -->'
    payload['war-rooms.html']=rooms.replace(install_slot,
        '<a id="room-app-link" href="../war-rooms/" target="_blank" rel="noopener">Install app</a>').encode()

    app_source=src/'war-rooms-app'
    app_dest=ROOT/'outputs/war-rooms'
    app_assets=['manifest.webmanifest','install.js','sw.js','ivm-180.png','ivm-192.png','ivm-512.png']
    app_files={name:(app_source/name).read_bytes() for name in app_assets}
    inputs.update({app_source/name:data for name,data in app_files.items()})
    app_page=rooms
    for name in ['study.css','theme.css','theme.js','war-rooms.css','war-rooms.js']:
        app_page=app_page.replace('="'+name+'"','="../vision/'+name+'"')
    app_page=app_page.replace('<link rel="icon" href="../web/assets/compass-rose.svg">',
        '<link rel="icon" type="image/png" href="ivm-192.png">\n  <link rel="apple-touch-icon" href="ivm-180.png">')
    app_page=app_page.replace('</head>',
        '  <meta name="theme-color" content="#101822">\n  <link rel="manifest" href="manifest.webmanifest">\n'
        '  <script defer src="install.js"></script>\n</head>')
    app_page=app_page.replace(install_slot,'<button type="button" id="room-install" hidden>Install app</button>')
    app_page=app_page.replace('  </main>','    <p id="room-offline" role="status" hidden>Connect to the internet to open a War Room.</p>\n  </main>')
    app_page=app_page.replace('</body>',
        '  <dialog id="room-install-help" aria-labelledby="room-install-title">\n'
        '    <h2 id="room-install-title">Install War Rooms</h2>\n'
        '    <p>Chrome or Edge: use the install icon in the address bar or the browser’s app menu.</p>\n'
        '    <p>Safari on Mac: choose File → Add to Dock. On iPhone or iPad, use Share → Add to Home Screen.</p>\n'
        '    <form method="dialog"><button type="submit">Done</button></form>\n  </dialog>\n</body>')
    app_files['index.html']=app_page.encode()
    payload['provenance.json']=(json.dumps({'edition':'War Maps Vision design','date':'2026-12-14','source_hashes':{n:hashlib.sha256(b).hexdigest() for n,b in payload.items()},'boundary':'Presentation adapts native reader nodes. Dataset bytes, calculations, SVG geometry and external provider attribution are retained. Classic and Ambient retain their own playback interfaces.'},indent=2)+'\n').encode()
    before={}
    updates={app_dest/name:data for name,data in app_files.items()}
    for name,data in payload.items():updates[dest/name]=data
    for folder in ['web','outputs/web']:
        for page in (ROOT/folder).glob('*.html'):
            text=page.read_text()
            if page.name=='index.html':updates[page]=html.encode();continue
            if page.stem in ['gas-map','civilian-casualties','life-death','hormuz'] and 'src="map-motion.js' not in text:
                text=text.replace('<head>','<head><script defer src="map-motion.js?v=2026-12-15"></script>')
            # Add once, retaining queries, anchors and native script ordering.
            if 'data-vision-production' not in text:
                text=text.replace('</head>','<script src="../vision/theme.js?v=1" data-vision-production></script><link rel="stylesheet" href="../vision/reader.css?v=1"><script type="module" src="../vision/site-reader.js?v=1"></script></head>')
            if page.stem in ['network-3d','gas-map','civilian-casualties','life-death','hormuz']:
                text=text.replace('site-reader.js?v=1','site-reader.js?v=3d2')
            updates[page]=text.encode()
    for folder in ['web','outputs/web']:
        path=ROOT/folder/'ui-shell.js';s=path.read_text()
        s=s.replace("read('war-maps-theme-mode',read('war-maps-theme','dark'))","read('war-maps-theme-mode','auto')").replace("mode='dark';","mode='auto';")
        s=s.replace('>Skip configuration</button>','>Load Defaults</button>')
        s=s.replace('id="wm-config-open">Configure</button>','id="wm-config-open" aria-label="Configure" title="Configure"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m9 3-.5 2-2 1.2-2-.2L3 8.6l1.4 1.5v2.4L3 14l1.5 2.6 2-.2 2 1.2.5 2h3l.5-2 2-1.2 2 .2L18 14l-1.4-1.5v-2.4L18 8.6 16.5 6l-2 .2-2-1.2L12 3Z" transform="translate(1.5 1)"/><circle cx="12" cy="12" r="3"/></svg></button>')
        updates[path]=s.encode()
        sw=ROOT/folder/'sw.js';updates[sw]=sw.read_text().replace('war-maps-ui-0.14.0','war-maps-vision-2026-12-14').encode()
    # Native War Room top-level chrome gets the same presentation; player modules stay native.
    for folder in ['war-room','outputs/war-room']:
        page=ROOT/folder/'index.html'
        if page.exists():
            text=page.read_text()
            if 'data-vision-production' not in text:
                text=text.replace('</head>','<script src="../vision/theme.js?v=1" data-vision-production></script><link rel="stylesheet" href="../vision/reader.css?v=1"><script type="module" src="../vision/site-reader.js?v=1"></script></head>')
            updates[page]=text.encode()
    # Original War Room retains its modules; share the new Auto default only.
    for folder in ['war-room','outputs/war-room']:
        p=ROOT/folder/'reader-settings.js'
        if p.exists():
            s=p.read_text().replace("localStorage.getItem('war-maps-theme-mode')||localStorage.getItem('war-maps-theme')||'dark'","localStorage.getItem('war-maps-theme-mode')||'auto'").replace("catch{mode='dark';}","catch{mode='auto';}").replace('Skip configuration · return to table','Load Defaults')
            updates[p]=s.encode()
    # Native input integrity is checked again before any generated file is written.
    for p in updates:before[p]=p.read_bytes() if p.exists() else None
    backup=ROOT/'.cache/vision-publication-backups'/datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%f')
    changed=[p for p,b in updates.items() if before[p]!=b]
    for p in changed:
        if before[p] is not None:
            b=backup/p.relative_to(ROOT);b.parent.mkdir(parents=True,exist_ok=True);b.write_bytes(before[p])
    for p,b in inputs.items():assert p.read_bytes()==b,'Concurrent design edit: '+str(p)
    for p in changed:
        assert (p.read_bytes() if p.exists() else None)==before[p],'Concurrent reader edit: '+str(p)
        p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(updates[p])
    build_ambient()
    print('Updated',len(changed),'presentation files; backup',backup)
if __name__=='__main__':generate()
