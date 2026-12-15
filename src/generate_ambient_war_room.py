"""Build the separate War Room edition around the generated native atlas.

No data regeneration, downloads or main-atlas changes. Explicit derivative
rendering seams retain native data calculations and controls.
"""
from pathlib import Path
from src.war_room_adapters import adapt
from collections import Counter, defaultdict
import hashlib
import json
import re
from datetime import date, datetime, timedelta, timezone

ROOT = Path(__file__).resolve().parents[1]


def opening_conflicts(atlas, places):
    """Count recorded events in the latest 90 covered days of the loaded atlas."""
    titles = {row['id']: row['title'] for row in atlas['conflicts']}
    dated = [row for row in atlas['events'] if row.get('date_end')]
    if not dated:
        return []
    end = max(row['date_end'] for row in dated)
    start = (date.fromisoformat(end) - timedelta(days=89)).isoformat()
    totals = defaultdict(Counter)
    for row in dated:
        title = titles.get(row.get('conflict_id'), '')
        if start <= row['date_end'] <= end and title and not re.fullmatch(r'XXX\d+(?:\s*-\s*XXX\d+)?', title):
            totals[row['conflict_id']][row['country']] += 1
    result = []
    for conflict, counts in sorted(totals.items(), key=lambda pair: (-sum(pair[1].values()), pair[0])):
        for country, _ in sorted(counts.items(), key=lambda pair: (-pair[1], pair[0])):
            focus = places.get((country.casefold(), '')) or places.get((country.split(' (')[0].casefold(), ''))
            if focus:
                result.append({'focus': focus, 'title': titles[conflict], 'start': start, 'through': end,
                               'events': sum(counts.values())})
                break
        if len(result) == 3:
            break
    return result


def build():
    source = ROOT / 'ambient-war-room'
    dest = ROOT / 'outputs/ambient-war-room'
    shell_files = ['index.html', 'room.css', 'room.js', 'native.css', 'native.js', 'shared-map.js', 'remote.js', 'reader-settings.js', 'caption-auto.js', 'media-maps.js', 'world-map-geometry.js', 'ambient-media.js', 'screen-fullscreen.js', 'transcript.js', 'transcript-worker.js',
                   'vendor/mux-6.3.0.min.js', 'vendor/mux-LICENSE.txt']
    files = {name: (source / name).read_bytes() for name in shell_files}
    manifest = {'edition': 'Ambient War Room', 'built': datetime.now(timezone.utc).isoformat(), 'native_root': '../web/', 'sources': {}, 'coverage': 'Bab el-Mandeb has native terrain reference only; vessel positions and crossing counts cover Hormuz.'}
    # Search indexes only existing atlas names and recorded coordinates.
    search_inputs = {}
    for name in ('data.js', 'assets/world.geojson'):
        raw = (ROOT / 'outputs/web' / name).read_bytes()
        manifest['sources'][name] = hashlib.sha256(raw).hexdigest()
        search_inputs[name] = raw.decode()
    atlas = json.loads(search_inputs['data.js'].split('=', 1)[1].strip().rstrip(';'))
    geometry = json.loads(search_inputs['assets/world.geojson'])
    places = {}
    def place(name, country, lon, lat, kind):
        if not name or lon is None or lat is None:
            return
        key = (name.casefold(), country.casefold())
        if key not in places:
            places[key] = dict(name=name, country=country, lon=float(lon), lat=float(lat), kind=kind)
    for feature in geometry['features']:
        p = feature['properties']
        place(p['ADMIN'], '', p.get('LABEL_X'), p.get('LABEL_Y'), 'country')
    for event in atlas['events']:
        place(event.get('place'), event.get('country', ''), event.get('longitude'), event.get('latitude'), 'recorded place')
    # The table renders the atlas's published event positions as one shared layer.
    points = [[round(row['plot_longitude'], 4), round(row['plot_latitude'], 4)]
              for row in atlas['events'] if row.get('map_point_eligible')
              and row.get('plot_longitude') is not None and row.get('plot_latitude') is not None]
    files['world-event-points.json'] = json.dumps(points, separators=(',', ':')).encode()
    files['search-places.json'] = json.dumps(sorted(places.values(), key=lambda p: (p['name'].casefold(), p['country'].casefold())), ensure_ascii=False, separators=(',', ':')).encode()
    for key, page in [('map', 'map.html'), ('nation', 'nation.html'), ('human', 'civilian-casualties.html'), ('living', 'life-death.html'), ('fuel', 'gas-map.html'), ('hormuz', 'hormuz.html'), ('bab', 'hormuz.html')]:
        path = ROOT / 'outputs/web' / page
        raw = path.read_bytes()
        manifest['sources'][page] = hashlib.sha256(raw).hexdigest()
        text = raw.decode()
        if key == 'map':
            native = (ROOT / 'outputs/web/app.js').read_bytes()
            manifest['sources']['app.js'] = hashlib.sha256(native).hexdigest()
            app = native.decode()
            old = 'const openNation = country => { location.href = nationUrl(country); };'
            if app.count(old) != 1:
                raise RuntimeError('Native nation-navigation contract changed')
            app = app.replace(old, "const openNation = country => { parent.postMessage({type:'war-room-nation',country},location.origin); };")
            app = app.replace("projection:{type:'natural earth'}", "center:{lon:40,lat:35},projection:{type:'natural earth',scale:5.25,rotation:{lon:40,lat:0,roll:0}}")
            draw = "    Plotly.react('map', traces, layout, {responsive:true,displayModeBar:false,scrollZoom:true});"
            if app.count(draw) != 1:
                raise RuntimeError('Native world-map redraw contract changed')
            app = app.replace(draw, """    const currentMap=document.querySelector('#map'),currentGeo=currentMap?._fullLayout?.geo;
    if(currentMap?.dataset.roomOrbitFocus&&currentGeo){
      layout.geo.center={...currentGeo.center};
      layout.geo.projection={...layout.geo.projection,scale:currentGeo.projection.scale,rotation:{...currentGeo.projection.rotation}};
    }
""" + draw)
            # Palette selections load the native record without scrolling away.
            signature = 'function openConflict(id, updateUrl=true) {'
            scroll = "$('#detail').scrollIntoView({behavior:'smooth',block:'start'});"
            if app.count(signature) != 1 or app.count(scroll) != 1:
                raise RuntimeError('Native conflict scroll contract changed')
            app = app.replace(signature, 'function openConflict(id, updateUrl=true, scrollToDetail=true) {')
            app = app.replace(scroll, 'if(scrollToDetail) ' + scroll)
            # Expose only the existing conflict selection plus a dated ranking.
            seam = "  const initial=new URLSearchParams(location.search).get('conflict');"
            if app.count(seam) != 1:
                raise RuntimeError('Native conflict selection contract changed')
            app = app.replace(seam, r"""  window.warRoomConflicts={
    top(){
      const totals=new Map();
      for(const event of data.events){
        if(!event.conflict_id||!overlaps(Number(event.date_start.slice(0,4)),Number(event.date_end.slice(0,4))))continue;

        let row=totals.get(event.conflict_id);if(!row){row={id:event.conflict_id,events:0,countries:new Map(),through:''};totals.set(row.id,row);}
        row.events++;row.countries.set(event.country,(row.countries.get(event.country)||0)+1);if(event.date_end>row.through)row.through=event.date_end;
      }
      return [...totals.values()].filter(row=>conflictsById.has(row.id)&&!/^XXX\d+(?:\s*-\s*XXX\d+)?$/.test(conflictsById.get(row.id).title)).sort((a,b)=>b.events-a.events||a.id.localeCompare(b.id)).slice(0,5).map(row=>({id:row.id,title:conflictsById.get(row.id).title,events:row.events,country:[...row.countries].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0],through:row.through,start:state.start,end:state.end}));
    },
    open(id){const row=this.top().find(row=>row.id===id);if(!row)return;openConflict(id,false,false);return row;}
  };
"""+seam)
            files['adapted-app.js'] = app.encode()
            text, count = re.subn(r'src="app\.js(?:\?[^" ]*)?"', 'src="../ambient-war-room/adapted-app.js"', text)
            if count != 1:
                raise RuntimeError('Native world-map script contract changed')
        if key in ('hormuz', 'bab'):
            native = (ROOT / 'outputs/web/hormuz-3d.js').read_bytes()
            manifest['sources']['hormuz-3d.js'] = hashlib.sha256(native).hexdigest()
            script = native.decode()
            anchor = "  const reset=document.createElement('button');"
            if script.count(anchor) != 1 or script.count('new T.OrbitControls(camera,renderer.domElement)') != 1:
                raise RuntimeError('Native shipping-camera contract changed')
            # Ambient retains its own Orbit control rather than two camera owners.
            script = script.replace("window.WarMapsMapMotion?.attach(controls,fallback.parentElement,'Hormuz shipping');", '')
            orbit = """  const orbitLabel=document.createElement('label'),orbitToggle=document.createElement('input');
  orbitToggle.type='checkbox';orbitToggle.id='room-orbit';orbitToggle.checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;orbitLabel.append(orbitToggle,document.createTextNode(' Orbit'));
  orbitToggle.addEventListener('change',()=>{
    controls.autoRotate=orbitToggle.checked;controls.autoRotateSpeed=.6;
    const azimuth=controls.getAzimuthalAngle();
    controls.minAzimuthAngle=orbitToggle.checked?-Infinity:azimuth-Math.PI/2;
    controls.maxAzimuthAngle=orbitToggle.checked?Infinity:azimuth+Math.PI/2;
  });
  document.querySelector('.hormuz-controls').append(orbitLabel);orbitToggle.dispatchEvent(new Event('change'));
"""
            # Blue-tint the original native colors; retain native lighting/materials.
            for old, new in (("color:'#2c697b'", "color:'#25669a'"),
                             ("sea.material.color.set(dark()?'#181d16':'#858a6b')", "sea.material.color.set(dark()?'#181d16':'#858a6b').multiply(new T.Color(.85,.97,1.25))"),
                             ("colors.push(c.r,c.g,c.b)", "c.r*=.85;c.g*=.97;c.b=Math.min(1,c.b*1.25);colors.push(c.r,c.g,c.b)")):
                if script.count(old) != 1:
                    raise RuntimeError('Native water-tint contract changed: ' + old)
                script = script.replace(old, new)
            files['adapted-hormuz-3d.js'] = script.replace(anchor, orbit + anchor).encode()
            text, count = re.subn(r'src="hormuz-3d\.js(?:\?[^" ]*)?"', 'src="../ambient-war-room/adapted-hormuz-3d.js"', text)
            if count != 1:
                raise RuntimeError('Native shipping HTML script contract changed')
        if key == 'nation':
            native = (ROOT / 'outputs/web/nation.js').read_bytes()
            manifest['sources']['nation.js'] = hashlib.sha256(native).hexdigest()
            script = native.decode()
            script = script.replace("history.replaceState(null,'',`?country=", "history.replaceState(null,'',`${location.pathname}?country=")
            script = script.replace("baseGeo({type:'natural earth',scale:3.1})", "baseGeo({type:'natural earth',rotation:{lon:centroid[0]},scale:3.1})")
            script = script.replace("lat:centroid[1]},scale:.72", "lat:centroid[1]},scale:1")
            old = 'location.href = nationLink(target.country);'
            if script.count(old) != 1:
                raise RuntimeError('Native nation-map navigation contract changed')
            files['adapted-nation.js'] = script.replace(old, "parent.postMessage({type:'war-room-nation',country:target.country},location.origin);").encode()
            text, count = re.subn(r'src="nation\.js(?:\?[^" ]*)?"', 'src="../ambient-war-room/adapted-nation.js"', text)
            if count != 1:
                raise RuntimeError('Native nation script contract changed')
        if key in ('human', 'living', 'fuel'):
            script = {'human':'civilian-casualties.js','living':'life-death.js','fuel':'gas-map.js'}[key]
            native = (ROOT / 'outputs/web' / script).read_bytes()
            manifest['sources'][script] = hashlib.sha256(native).hexdigest()
            files['adapted-' + script] = adapt(native.decode(), key).encode()
            replacement = '<script defer src="https://cdn.plot.ly/plotly-3.1.0.min.js"></script><script defer src="../ambient-war-room/shared-map.js"></script><script defer src="../ambient-war-room/adapted-' + script + '"></script>'
            text, count = re.subn(r'<script\b[^>]*src="' + re.escape(script) + r'(?:\?[^" ]*)?"[^>]*></script>', lambda _: replacement, text)
            if count != 1:
                raise RuntimeError('Native HTML script contract changed: ' + page)
            text = re.sub(r'aria-label="(?:Interactive isometric|Isometric)[^"]*"', 'aria-label="Interactive Natural Earth world map"', text)
            text = text.replace('turn the map over', 'inspect the source record').replace('Conflict stacks count', 'Conflict markers count')

        # Base preserves every native relative script, stylesheet, fetch and source link.
        text = text.replace('<head>', '<head><base href="../../web/">', 1)
        text = re.sub(r'<script\b[^>]*src="pwa\.js"[^>]*></script>', '', text)
        text = text.replace('</head>', '<link rel="stylesheet" href="../ambient-war-room/native.css"><script defer src="../ambient-war-room/native.js"></script></head>', 1)
        if key == 'map':
            text = text.replace('<script defer src="../ambient-war-room/native.js">', '<script defer src="../ambient-war-room/world-map-geometry.js"></script><script defer src="../ambient-war-room/native.js">', 1)
        text = re.sub(r'<body\b([^>]*)>', lambda m: '<body' + m.group(1) + ' data-room-view="' + key + '">', text, count=1)
        files['views/' + ({'human':'civilian-casualties','living':'life-death','fuel':'gas-map'}.get(key,key)) + '.html'] = text.encode()
    # Native NewsBoob module and HLS dependency remain referenced at their contracts.
    news_js = (ROOT / 'outputs/web/newsmedia-player/player.js').read_bytes()
    catalog, seam, _ = news_js.decode().partition('    function face(station) {')
    if not seam:
        raise RuntimeError('Native NewsBoob catalog contract changed')
    definitions = re.split(r'\{\s*id:\s*"([^"]+)"\s*,', catalog)
    station_sources = dict(zip(definitions[1::2], definitions[2::2]))
    stations = []
    for index, identifier in enumerate(('cbs', 'dw', 'i24en', 'f24', 'rt')):
        source_text = station_sources.get(identifier, '')
        label = re.search(r'\bname:\s*("(?:\\.|[^"\\])*")', source_text)
        urls = re.search(r'\bhls:\s*(\[[^\]]+\])', source_text, re.S)
        if not label or not urls:
            raise RuntimeError('Missing NewsBoob HLS station: ' + identifier)
        stations.append(dict(id=identifier, index=index, label=json.loads(label[1]), hls=json.loads(urls[1])))
    defaults = json.dumps(opening_conflicts(atlas, places), ensure_ascii=False)
    lineup = json.dumps(stations, ensure_ascii=False, separators=(',', ':'))
    files['ambient-catalog.js'] = (
        'window.WarRoomAmbientCatalog = Object.freeze(' + lineup + ');\n'
        'window.WarRoomOpeningConflicts = Object.freeze(' + defaults + ');\n'
    ).encode()
    files['views/environment.html'] = (source / 'environment-view.html').read_bytes()
    manifest['sources']['newsmedia-player/player.js'] = hashlib.sha256(news_js).hexdigest()
    hls = (ROOT / 'outputs/web/newsmedia-player/hls.min.js').read_bytes()
    manifest['sources']['newsmedia-player/hls.min.js'] = hashlib.sha256(hls).hexdigest()
    manifest['output_hashes'] = {name: hashlib.sha256(data).hexdigest() for name, data in files.items()}
    files['provenance.json'] = (json.dumps(manifest, indent=2) + '\n').encode()
    for name, digest in manifest['sources'].items():
        if hashlib.sha256((ROOT / 'outputs/web' / name).read_bytes()).hexdigest() != digest:
            raise RuntimeError('Native source changed during build: ' + name)
    for name in shell_files:
        if (source / name).read_bytes() != files[name]:
            raise RuntimeError('Shell source changed during build: ' + name)
    if (source / 'environment-view.html').read_bytes() != files['views/environment.html']:
        raise RuntimeError('Environmental wrapper changed during build')
    # Snapshot inputs/destinations before writing; refuse a concurrent overwrite.
    expected = {name: (dest / name).read_bytes() if (dest / name).exists() else None for name in files}
    changed = {name for name, data in files.items() if expected[name] != data}
    if changed and dest.exists():
        backup = ROOT / '.cache/war-room-backups' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%f')
        for name in changed:
            if expected[name] is not None:
                p = backup / name
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(expected[name])
    for name in changed:
        p = dest / name
        current = p.read_bytes() if p.exists() else None
        if current != expected[name]:
            raise RuntimeError('Concurrent edit: ' + str(p))
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(files[name])
    print('Built outputs/ambient-war-room.')

if __name__ == '__main__':
    build()
