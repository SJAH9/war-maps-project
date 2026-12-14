"""Install the shared visual-first reader shell after native page generation."""
from pathlib import Path
import re
VERSION='0.14.0'
BOOTSTRAP="""try{var wmMode=localStorage.getItem('war-maps-theme-mode')||'auto';var wmHour=new Date().getHours();document.documentElement.dataset.theme=wmMode==='auto'?(wmHour>=7&&wmHour<19?'light':'dark'):(wmMode==='light'?'light':'dark');}catch(e){document.documentElement.dataset.theme=new Date().getHours()>=7&&new Date().getHours()<19?'light':'dark';}"""
def install(folder):
    folder=Path(folder)
    for p in folder.glob('*.html'):
        old=p.read_text()
        if 'site-header' not in old or '<main' not in old:continue
        text=re.sub(r'<script data-war-maps-shell-theme(?:="")?>.*?</script>','',old,flags=re.S)
        text=re.sub(r'<link[^>]+href="ui-shell\.css[^\"]*"[^>]*>','',text)
        text=re.sub(r'<script[^>]+src="ui-shell\.js[^\"]*"[^>]*></script>','',text)
        text=re.sub(r'src="(atlas-ui|conflict-sides)\.js(?:\?[^"]*)?"',lambda m:f'src="{m.group(1)}.js?v={"0.14.2-explore" if m.group(1)=="atlas-ui" else VERSION}"',text)
        text=re.sub(r'href="styles\.css(?:\?[^"]*)?"', 'href="styles.css?v=0.14.2"', text)
        asset_version='0.14.2'+({'conflict-sides.html':'-share1','satellites.html':'-play1','industrial-traces.html':'-env1','fire-map.html':'-env1'}.get(p.name,''))
        head=f'<script data-war-maps-shell-theme>{BOOTSTRAP}</script><link rel="stylesheet" href="ui-shell.css?v={asset_version}"><script defer src="ui-shell.js?v={asset_version}"></script>'
        text=text.replace('</head>',head+'</head>',1)
        if text!=old:
            assert p.read_text()==old,'Concurrent HTML edit: '+str(p)
            p.write_text(text)
if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    for folder in ['web','outputs/web']:install(root/folder)
    for name in ['ui-shell.js','ui-shell.css']:
        dst=root/'outputs/web'/name;old=dst.read_bytes() if dst.exists() else None;raw=(root/'web'/name).read_bytes()
        if old!=raw:
            assert (dst.read_bytes() if dst.exists() else None)==old
            dst.write_bytes(raw)
