import sys, math, collections, json, xml.etree.ElementTree as ET, itertools
sys.path.insert(0,'.deps')
from shapely import Point, Polygon, LineString, box, MultiPolygon, GeometryCollection
from shapely.validation import make_valid
osm = ET.parse('map.osm').getroot()
origin = [12.823,80.044]
lat,lon=origin
rad=math.radians(lat)
lat_m=111132.92-559.82*math.cos(2*rad)+1.175*math.cos(4*rad)-.0023*math.cos(6*rad)
lon_m=111412.84*math.cos(rad)-93.5*math.cos(3*rad)+.118*math.cos(5*rad)
def coord(o):
    return [(float(o.get('lon'))-lon)*lon_m,(lat-float(o.get('lat')))*lat_m]
def tags(o):
    return {t.get('k'):t.get('v') for t in o.findall('tag')}
nodes = {int(n.get('id')):(coord(n),tags(n)) for n in osm.findall('node')}
ways = {}
for w in osm.findall('way'):
    c=[nodes[int(n.get('ref'))][0] for n in w.findall('nd')]
    g=Polygon(c) if len(c)>3 and c[0]==c[-1] else LineString(c)
    ways[int(w.get('id'))]=g,tags(w)
    if tags(w).get('short_name')=='SRMIST':
        campus=g
rels = {int(r.get('id')):([(int(m.get('ref')),m.get('role')) for m in r.findall('member') if m.get('type')=='way'],tags(r)) for r in osm.findall('relation')}
def close(g,t,d=100): return campus.distance(g)<d
def compact(bounds): return tuple(int(round(x)) for x in bounds)
if __name__=='__main__':
    print('m/degree',lon_m,lat_m)
    print('campus',campus.bounds,campus.area,campus.is_valid,campus.centroid)
    for k in ['amenity','leisure','sport','building','building:levels','height','natural','landuse','water','highway','width','surface','lanes','bridge','tunnel','layer','barrier']:
        print(k,collections.Counter([t[k] for g,t in ways.values() if close(g,t) and k in t]))
    print(collections.Counter([k for c,t in nodes.values() if close(Point(c),t) for k in t.keys()]))
    for ix,(g,t) in ways.items():
        if close(g,t) and t.get('name'):
            print(ix, compact(g.bounds), t.get('name'),t.get('building:levels'), t.get('height'), t.get('building') or t.get('highway') or t.get('landuse') or t.get('amenity'))
    for ix,(m,t) in rels.items():
        if t.get('type')=='multipolygon': print(ix,len(m),m[:10],t)
    for ix,(c,t) in nodes.items():
        if close(Point(c),t) and t.get('name'):
            print(ix,compact(c),t.get('name'),t.get('amenity'))
