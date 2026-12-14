"""Promote the approved Vision presentation without regenerating native data.

Run against a clean release checkout. Source templates are design-studies/vision;
native readers, calculations and provider implementations remain in place.
"""
from pathlib import Path
import hashlib,json,re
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
    html=html.replace('src="study.js?v=8"','src="../vision/study.js?v=1"')
    html=html.replace('Local design edition. Saved visual previews are illustrative; open a tool for its loaded dates, source records and controls.','Saved visual previews are illustrative; open a tool for its loaded dates, source records and controls.')
    html=html.replace('<a href="../web/">Original local edition ↗</a>','<button type="button" id="vision-setup">Setup</button>')
    html=html.replace('Revisit the original NewsBoob console or leave the ambient room running with live feeds and maps that follow broadcaster captions.','Follow the atlas and live coverage with the native NewsBoob console and map table.')
    html=html.replace('Two rooms for following the atlas and live coverage.','A room for following the atlas and live coverage.')
    # Both entry URLs render the same homepage; no duplicated manuscript/data tree.
    payload['index.html']=html.encode()
    js=payload['study.js'].decode()
    js=js.replace("(async()=>{'use strict';","const visionAssets=new URL('.',document.currentScript.src);\n(async()=>{'use strict';")
    js=js.replace("fetch('routes.json')","fetch(new URL('routes.json',visionAssets))")
    js=js.replace("new URL('reader.css?v=4',location.href)","new URL('reader.css?v=1',visionAssets)")
    # Theme is initialized before native scripts in each reader, including iframe readers.
    payload['study.js']=js.encode()
    rooms=payload['war-rooms.html'].decode().replace('<link rel="stylesheet" href="study.css">','<link rel="stylesheet" href="study.css"><link rel="stylesheet" href="theme.css"><script src="theme.js"></script>')
    rooms=rooms.replace('href="./" target="_top"','href="../web/" target="_top"').replace('href="../war-room/classic/"','href="../war-room/"')
    rooms=re.sub(r'      <a class="room-facet ambient".*?</a>','',rooms,flags=re.S)
    payload['war-rooms.html']=rooms.encode()
    payload['provenance.json']=(json.dumps({'edition':'War Maps Vision design','date':'2026-12-14','source_hashes':{n:hashlib.sha256(b).hexdigest() for n,b in payload.items()},'boundary':'Presentation adapts native reader nodes. Dataset bytes, calculations, SVG geometry and external provider attribution are retained. Caption-driven War Room Auto is not part of this publication.'},indent=2)+'\n').encode()
    before={}
    updates={}
    for name,data in payload.items():updates[dest/name]=data
    for folder in ['web','outputs/web']:
        for page in (ROOT/folder).glob('*.html'):
            text=page.read_text()
            if page.name=='index.html':updates[page]=html.encode();continue
            # Add once, retaining queries, anchors and native script ordering.
            if 'data-vision-production' not in text:
                text=text.replace('</head>','<script src="../vision/theme.js?v=1" data-vision-production></script><link rel="stylesheet" href="../vision/reader.css?v=1"><script type="module" src="../vision/site-reader.js?v=1"></script></head>')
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
    print('Updated',len(changed),'presentation files; backup',backup)
if __name__=='__main__':generate()
