"""Redact publisher API keys from HTML evidence; never print credential values."""
import argparse
import re
from pathlib import Path
GOOGLE_KEY = re.compile(rb'(?<![A-Za-z0-9_-])AIza[A-Za-z0-9_-]{35}(?![A-Za-z0-9_-])')
REDACTED = b'REDACTED_THIRD_PARTY_GOOGLE_API_KEY'


def redact_google_api_keys(raw):
    return GOOGLE_KEY.subn(REDACTED, raw)


def capture_paths(paths):
    return sorted({p for source in paths for p in (source.rglob('*.html') if source.is_dir() else [source]) if p.is_file()})


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check',action='store_true')
    mode.add_argument('--redact',type=Path,metavar='INPUT_HTML')
    parser.add_argument('--output',type=Path,help='New sanitized file; never replaces an existing capture')
    parser.add_argument('paths',nargs='*',type=Path)
    args=parser.parse_args()
    if args.redact:
        if not args.output:parser.error('--redact requires --output')
        raw,count=redact_google_api_keys(args.redact.read_bytes())
        with args.output.open('xb') as handle:handle.write(raw)
        print(f'Wrote sanitized capture; {count} publisher key occurrence(s) removed. Record new SHA256 in capture provenance.')
        return 0
    if args.output:parser.error('--output requires --redact')
    findings=[]
    for path in capture_paths(args.paths or [Path('data/raw')]):
        count=len(GOOGLE_KEY.findall(path.read_bytes()))
        if count:findings.append((path,count))
    for path,count in findings:print(f'{path}: {count} Google API key occurrence(s); sanitize before committing.')
    if not findings:print('Source captures contain no Google API key patterns.')
    return int(bool(findings))

if __name__=='__main__':raise SystemExit(main())
