"""Prepare the drivable mesh border and curb linework from the OSM database."""
import json
from pathlib import Path
from shapely import LineString, box, union_all, get_parts

data = json.loads(Path('src/map.json').read_text())
roads, paths = [], []
# Keep the model's parking access aligned with src/data.ts.
access = dict(id=-67, kind='service', width=7.2, points=[[-67,-161],[-67,-139]])
for r in [*data['roads'],access]:
    walk = r['kind'] in ('path', 'steps', 'footway')
    trail = LineString(r['points']).buffer(r['width'] / 2, quad_segs=6)
    (paths if walk else roads).append(trail)
# The gate plaza and the paved apron in front of the hospital.
aprons = [box(-322,-24,-281,13.3),box(353,-17,404,18),box(-236,-65,-207,-22),
          box(116,-173,163,-155),box(-153,-64,-120,-38)]
roads += [aprons[1],aprons[3]]
lanes = union_all(roads).simplify(.09)
paths = union_all(paths+aprons).difference(lanes)
edges = union_all([lanes,*aprons]).boundary.difference(paths.buffer(.1))
def xy(r):
    return [[round(a,2),round(b,2)] for a,b in r.coords]
def polys(g):
    return [[xy(p.exterior)[:-1]]+[xy(i)[:-1] for i in p.interiors]
            for p in get_parts(g.simplify(.08)) if p.area>.1]
obj={'paving':polys(lanes),'paths':polys(paths),
     'curb':[xy(c) for c in get_parts(edges.intersection(box(-725,-390,610,360))) if c.length>2]}
Path('src/surfaces.json').write_text(json.dumps(obj,separators=(',',':')))
