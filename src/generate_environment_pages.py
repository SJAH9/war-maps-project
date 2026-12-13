# Native environmental pages; atlas observations are not regenerated.
import copy,json
from pathlib import Path
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]

def generate():
    web=ROOT/'web';catalog=json.loads((web/'environment-map-catalog.json').read_text())
    for filename,group,title,layer in [('industrial-traces.html','industrial','Industrial Traces','pm2.5'),('fire-map.html','fire','Fire Map','fires')]:
        soup=BeautifulSoup((web/'newsmedia.html').read_text(),'html.parser');soup.title.string=title+' · War Maps';soup.body['data-environment-group']=group
        for tag in soup.select('script[src]'):
            if tag.get('src','').split('?')[0] not in ['atlas-ui.js','ui-shell.js','pwa.js','human-cost-clock.js']:tag.decompose()
        for tag in soup.select('link[rel="stylesheet"]'):
            if tag.get('href','').split('?')[0] not in ['styles.css','brand.css','human-cost-theme.css','ui-shell.css']:tag.decompose()
        for tag in soup.select('meta[property^="og:"],meta[name^="twitter:"]'):tag.decompose()
        soup.head.append(soup.new_tag('link',rel='stylesheet',href='environment-maps.css?v=2026-12-12'))
        soup.head.append(soup.new_tag('script',src='environment-maps.js?v=2026-12-12',defer=True))
        entry=next(x for x in catalog['layers'] if x['id']==layer);url=entry['current_url'] if group=='fire' else entry['reference_url']
        main=BeautifulSoup(f'''<main class="environment-main"><div class="environment-controls"><div class="environment-layers" id="environment-layers" role="group" aria-label="Map layers"></div><label>Time <select id="environment-time"><option value="reference">Supplied dated view</option><option value="current">Latest available</option></select></label><button id="environment-reload" type="button">Reload map</button><a class="environment-open" id="environment-open" href="{url}" target="_blank" rel="noopener noreferrer">Open in Nullschool ↗</a></div><p class="environment-credit">Native map: <a href="https://earth.nullschool.net/" target="_blank" rel="noopener noreferrer">Nullschool earth</a> · Cameron Beccario / Nullschool Technologies Inc. · <a href="#environment-provenance">Sources and provenance</a></p><iframe id="environment-frame" title="{title} — native Nullschool earth map" src="{url}" allow="fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p id="environment-layer-description" class="environment-credit">{entry['description']}</p><p id="environment-requested" class="environment-credit" role="status">The native earth menu retains its Date, Source, Scale and controls.</p><div id="environment-sources" class="environment-credit"></div><details class="environment-provenance" id="environment-provenance"><summary>Sources and provenance</summary><p>The embedded map, geographic rendering, color scale and data interpretation belong to Nullschool and its credited upstream providers. War Maps hosts this selector and adds no atmospheric estimates or fire detections. Use the native earth menu to inspect the actual data time, units and source for the selected layer; the requested time may be snapped to available model intervals.</p><p>Particles and chemistry: <a href="https://atmosphere.copernicus.eu/">CAMS / Copernicus / European Commission + ECMWF</a> and <a href="https://gmao.gsfc.nasa.gov/">GEOS-5 / GMAO / NASA</a>, as identified by the native layer. Wind context: <a href="https://www.emc.ncep.noaa.gov/">GFS / NCEP / US National Weather Service</a>. The 1000 hPa selection in the supplied particulate view describes the wind context; the native particulate readout identifies its surface field.</p><p>Fire detections: <a href="https://www.earthdata.nasa.gov/data/tools/firms">NASA FIRMS, part of EOSDIS</a>. We acknowledge the use of data and/or imagery from NASA FIRMS. Nullschool's source notes describe the VIIRS 375 m near-real-time fire products and explain detection time and fire radiative power. A hotspot is a satellite detection, not an independently confirmed fire perimeter, cause or casualty estimate.</p><p>Industrial Traces is the name of this atlas view. Concentrations and transported particles may have multiple sources; this view does not attribute a plume to a particular industry, country or combatant.</p><p><a href="https://earth.nullschool.net/about.html" target="_blank" rel="noopener noreferrer">Nullschool source definitions, fire-data discussion and acknowledgements</a> · <a href="environment-map-catalog.json">War Maps source registry and exact provider URLs</a>. Native attribution is displayed inside the uncropped embed. If the provider cannot be displayed, use Open in Nullschool above.</p></details></main>''','html.parser').main
        soup.main.replace_with(main)
        path=web/filename;old=path.read_bytes() if path.exists() else None;raw=str(soup).encode()
        assert (path.read_bytes() if path.exists() else None)==old,'Concurrent page edit'
        path.write_bytes(raw)
    from src.ui_release_shell import install
    install(web)
    return ['industrial-traces.html','fire-map.html']

if __name__=='__main__':generate()
