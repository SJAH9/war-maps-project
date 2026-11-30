"""Correct a modern display label in an explicitly selected frozen PDF page.

Only literal PDF text bytes change; drawing operators, numeric values, fonts,
resources and layout remain. Rebuildable native generators use display_name.
"""
from pathlib import Path
import argparse, hashlib, json
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject
OLD=rb' \(Soviet Union\)'
def correct(path,page,first_year,backup_dir):
    if first_year<1992:raise ValueError('Historical Soviet-period labels require separate review')
    path=Path(path);raw=path.read_bytes();digest=hashlib.sha256(raw).hexdigest()
    backup=Path(backup_dir)/path.name;backup.parent.mkdir(parents=True,exist_ok=True)
    with backup.open('xb') as f:f.write(raw)
    reader=PdfReader(path);writer=PdfWriter();writer.clone_document_from_reader(reader)
    seen=set();changes=[]
    def stream(obj):
        identity=id(obj)
        if identity in seen:return
        seen.add(identity);data=obj.get_data();n=data.count(OLD)
        if n:
            new=data.replace(OLD,b'');assert new.count(b'Soviet Union')==0
            # Decode first, then let pypdf recompress the same vector stream.
            obj[NameObject('/Filter')]=NameObject('/FlateDecode')
            if '/DecodeParms' in obj:del obj['/DecodeParms']
            obj.set_data(new);changes.append({'occurrences':n,'before':hashlib.sha256(data).hexdigest(),'after':hashlib.sha256(new).hexdigest(),'only_literal_text_removed':data.replace(OLD,b'')==new})
    def resources(container):
        resources=container.get('/Resources',{}).get_object()
        for ref in resources.get('/XObject',{}).get_object().values() if '/XObject' in resources else []:
            obj=ref.get_object()
            if obj.get('/Subtype')=='/Form':stream(obj);resources_walk(obj)
    resources_walk=resources
    target=writer.pages[page-1];contents=target.get('/Contents')
    if contents:
        obj=contents.get_object()
        if isinstance(obj,list):
            for ref in obj:stream(ref.get_object())
        else:stream(obj)
    resources(target)
    if not changes:raise ValueError('Expected obsolete label not present on selected page')
    pending=path.with_suffix('.correcting.pdf')
    with pending.open('xb') as f:writer.write(f)
    assert path.read_bytes()==raw,'Concurrent PDF change'
    pending.replace(path)
    return {'file':str(path),'page':page,'first_year':first_year,'before_sha256':digest,'after_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'streams':changes,'pages':len(reader.pages)}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('path');p.add_argument('--page',type=int,required=True);p.add_argument('--first-year',type=int,required=True);p.add_argument('--backup-dir',required=True);a=p.parse_args();print(json.dumps(correct(a.path,a.page,a.first_year,a.backup_dir),indent=2))
