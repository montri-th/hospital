#!/usr/bin/env python3
"""Review the points of the released data/hospitals.json without rebuilding the rest (Hospital 0.8.11).

  python3 -I scripts/apply-points.py [--check]

Two things change, both written in scripts/point-review.json and reported in meta.points.review:
  corrections   a point the research master corrected after the build (tab 22_LOCATION_CORRECTIONS): the row takes the
                accepted point, and its nearest stations are measured again (straight line, at most 2,000 m)
  hold          a production point that stands more than 2,000 m outside the province of the facility's own register row
                contradicts the register, and nobody has confirmed which of the two is right: the row keeps its place in
                every count and list and gets no pin (a point never moves a registration)
Everything else stays as built. A second run changes nothing; --check compares and writes nothing.
"""
import argparse
import json
import math
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.ops import nearest_points

ROOT = Path(__file__).resolve().parent.parent
RAIL_MAX_M = 2000


def metres(a, b):
    la, lb = math.radians(a[0]), math.radians(b[0])
    h = math.sin((lb - la) / 2) ** 2 + math.cos(la) * math.cos(lb) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 2 * 6371008.8 * math.asin(math.sqrt(h))


def nearest(stations, status, lat, lon):
    best = min(((metres((lat, lon), (s['lat'], s['lon'])), i) for i, s in enumerate(stations) if s['status'] == status), default=None)
    return (best[1], int(round(best[0]))) if best and best[0] <= RAIL_MAX_M else (-1, -1)


def outside(outline, lat, lon):
    p = Point(lon, lat)
    if outline.covers(p):
        return 0.0
    q = nearest_points(outline, p)[0]
    return metres((lat, lon), (q.y, q.x))


def review(data, report, rule, outlines):
    cols, stations = data['cols'], data['stations']
    at = {k: i for i, k in enumerate(cols['key'])}
    done, held = [], []
    for c in rule['corrections']:
        i = at[c['key']]
        now = [cols['lat'][i], cols['lon'][i]]
        if now not in (c['from'], c['to']):
            raise SystemExit(f"STOP: {c['key']} stands at {now}, neither the former nor the accepted point")
        cols['lat'][i], cols['lon'][i] = c['to']
        cols['rail'][i], cols['railM'][i] = nearest(stations, 'operating', *c['to'])
        cols['rail2'][i], cols['rail2M'][i] = nearest(stations, 'construction', *c['to'])
        done.append({k: c[k] for k in ('key', 'from', 'to', 'checkedOn', 'basis')})
    kept = {h[0]: h for h in (data['meta']['points'].get('review') or {}).get('held', [])}
    for i, key in enumerate(cols['key']):
        province = cols['province'][i]
        if key in kept:
            held.append(kept[key])
            continue
        if cols['lat'][i] is None or province is None or province < 0:
            continue
        code = data['provinces'][province]
        m = outside(outlines[code], cols['lat'][i], cols['lon'][i])
        if m > rule['hold']['outsideProvinceM']:
            held.append([key, code, round(m / 1000, 1)])
            cols['lat'][i] = cols['lon'][i] = None
            cols['rail'][i] = cols['railM'][i] = cols['rail2'][i] = cols['rail2M'][i] = -1
    held.sort(key=lambda h: h[0])
    points = sum(1 for v in cols['lat'] if v is not None)
    data['meta']['points']['review'] = {'readOn': rule['readOn'], 'corrected': done, 'held': held, 'heldFields': ['key', 'registered province', 'km outside it'],
                                        'rule': f"a point more than {rule['hold']['outsideProvinceM']:,} m outside the province of the facility's own register row is not drawn"}
    data['meta']['counts']['points'] = report['counts']['points'] = points
    report['points'] = {'corrected': len(done), 'held': len(held), 'drawn': points}
    return done, held, points


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    rule = json.loads((ROOT / 'scripts/point-review.json').read_text(encoding='utf-8'))
    before = (ROOT / 'data/hospitals.json').read_text(encoding='utf-8')
    report_before = (ROOT / 'data/build-report.json').read_text(encoding='utf-8')
    data, report = json.loads(before), json.loads(report_before)
    outlines = {f['properties']['id']: shape(f['geometry']).buffer(0) for f in json.loads((ROOT / rule['hold']['outline']).read_text(encoding='utf-8'))['features']}
    done, held, points = review(data, report, rule, outlines)
    after = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ('\n' if before.endswith('\n') else '')
    report_after = json.dumps(report, ensure_ascii=False, indent=1, sort_keys=True) + ('\n' if report_before.endswith('\n') else '')
    if a.check:
        raise SystemExit(0 if (after, report_after) == (before, report_before) else 'the points were not reviewed: run scripts/apply-points.py')
    (ROOT / 'data/hospitals.json').write_text(after, encoding='utf-8')
    (ROOT / 'data/build-report.json').write_text(report_after, encoding='utf-8')
    print(f'{len(done)} corrected, {len(held)} held back, {points:,} points drawn')
    for h in held:
        print('  held', *h)


if __name__ == '__main__':
    main()
