"""Build the app's historical time-zone table from the IANA tz database.

Downloads one pinned tzdb release, compiles it with zic INCLUDING the
`backzone` file (pre-1970 history that browsers and most libraries drop),
and writes assets/tz/tzdb.json: for every zone, its UTC offset history.

  python3 tools/build_tz.py            # needs zic (apt: tzdata / libc-bin)

Output format (compact on purpose):
  {"version": "2026f",
   "zones": {"Europe/Oslo": {"t": [unix seconds of each change...],
                             "i": [type index in force from that change...],
                             "y": [[utc offset seconds, is_dst, "abbr"], ...]}},
   "backzone": ["Europe/Oslo", ...],      # zones whose pre-1970 history comes from backzone
   "links": {"Asia/Calcutta": "Asia/Kolkata", ...}}
Type 0 of each zone applies before its first change.
"""
import json, os, struct, subprocess, sys, tempfile, urllib.request

VERSION = '2026f'
FILES = ['africa', 'antarctica', 'asia', 'australasia', 'europe', 'northamerica',
         'southamerica', 'etcetera', 'backward', 'backzone']
RAW = 'https://raw.githubusercontent.com/eggert/tz/{v}/{f}'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'tz', 'tzdb.json')


def fetch(src):
    for f in FILES:
        p = os.path.join(src, f)
        if not os.path.exists(p):
            urllib.request.urlretrieve(RAW.format(v=VERSION, f=f), p)


def parse_tzif(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'TZif'
    def counts(off):
        return struct.unpack('>6l', b[off + 20:off + 44])
    isutc, isstd, leap, timecnt, typecnt, charcnt = counts(0)
    # skip the v1 (32-bit) block to reach the v2 (64-bit) block
    off = 44 + timecnt * 5 + typecnt * 6 + charcnt + leap * 8 + isstd + isutc
    assert b[off:off + 4] == b'TZif'
    isutc, isstd, leap, timecnt, typecnt, charcnt = counts(off)
    p = off + 44
    trans = list(struct.unpack(f'>{timecnt}q', b[p:p + timecnt * 8])); p += timecnt * 8
    idx = list(b[p:p + timecnt]); p += timecnt
    types = [struct.unpack('>lBB', b[p + 6 * k:p + 6 * k + 6]) for k in range(typecnt)]; p += typecnt * 6
    chars = b[p:p + charcnt]
    abbr = lambda a: chars[a:chars.index(b'\0', a)].decode()
    ys = [[u, d, abbr(a)] for u, d, a in types]
    # drop the "big bang" sentinel some zic builds emit
    while trans and trans[0] < -(1 << 40):
        trans.pop(0); idx.pop(0)
    return {'t': trans, 'i': idx, 'y': ys}


def main():
    src = tempfile.mkdtemp(prefix='tzsrc-')
    fetch(src)
    def zones_in(f):
        return {l.split()[1] for l in open(os.path.join(src, f)) if l.startswith('Zone')}
    back = zones_in('backzone')
    main_zones = set().union(*(zones_in(f) for f in FILES if f != 'backzone'))
    # Backzone redefines some names that the main data only links (e.g. Europe/Oslo -> Europe/Berlin).
    # Drop those links so the full history wins, exactly as tzdb's PACKRATDATA build does.
    ind = os.path.join(src, 'in'); os.makedirs(ind, exist_ok=True)
    links = {}
    for f in FILES:
        with open(os.path.join(src, f)) as r, open(os.path.join(ind, f), 'w') as w:
            for l in r:
                parts = l.split()
                if parts[:1] == ['Link']:
                    if f != 'backzone' and parts[2] in back:
                        continue
                    links[parts[2]] = parts[1]
                w.write(l)
    outd = os.path.join(src, 'out')
    subprocess.run(['zic', '-b', 'fat', '-d', outd] + [os.path.join(ind, f) for f in FILES], check=True)
    zones = {}
    for z in sorted(main_zones | back):
        zones[z] = parse_tzif(os.path.join(outd, z))
    # resolve link chains to a real zone
    def real(n, seen=0):
        return n if n in zones or seen > 5 else real(links.get(n, n), seen + 1)
    links = {k: real(v) for k, v in links.items() if k not in zones}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({'version': VERSION, 'zones': zones, 'backzone': sorted(back), 'links': links},
              open(OUT, 'w'), separators=(',', ':'))
    print(OUT, os.path.getsize(OUT), 'bytes,', len(zones), 'zones,', len(links), 'links')


if __name__ == '__main__':
    main()
