from base import *
bounds=[-940,-620,960,555]
clip=box(*bounds)
out=dict(origin=origin,bounds=bounds,attribution="© OpenStreetMap contributors",license="ODbL 1.0",copyright="https://www.openstreetmap.org/copyright",buildings=[],areas=[],roads=[],pois=[],railways=[])
def pt(c):
    return [round(v,2) for v in c]
def rings(g):
    d={'points':[pt(c) for c in g.exterior.coords[:-1]]}
    if len(g.interiors):d['holes']=[[pt(c) for c in r.coords[:-1]] for r in g.interiors]
    return d
def each(g,cls):
    if g.is_empty:return
    if isinstance(g,cls):yield g
    if hasattr(g,'geoms'):
        for f in g.geoms:yield from each(f,cls)
def basic(ix,t,kind):
    item={'id':ix,'kind':kind}
    if t.get('name'):item['name']=' '.join(t['name'].split())
    return item
def building(ix,g,t):
    kind=t.get('amenity') or t.get('tourism') or t.get('building')
    if ix==64399878:kind='auditorium'
    if ix==740697947:t['name']='SRM Medical College Hospital And Research Centre'
    if ix==616844036:t['name']='SRM Innovation and Incubation Center / BEL Lab'
    if ix==64400375:t['name']='Maintenance Department'
    if ix==188582626:t['name']='Aerospace Hangar'
    if ix==1492175362:t['name']='Mechanical Hangar'
    if ix==64400114:t['name']='Biotech Block'
    if ix==1544833684:t['name']='SRM Apartments'
    if ix==64399874:t['name']='Meenakshi Hostel Block'
    if ix==1428764542:t['name']="D Block Men's Hostel"
    if ix==1428764543:t['name']="N Block Men's Hostel"
    if ix==1428764544:t['name']="M Block Girls’ Hostel"
    if 'hostel' in t.get('name','').lower():kind='hostel'
    if kind=='yes' and campus.intersects(g) and 'Block' in t.get('name',''): kind='university'
    obj=basic(ix,t,kind)
    if 'building:levels' in t and int(t['building:levels']):obj['levels']=int(t['building:levels'])
    if 'height' in t and t.get('building:levels')!='0':obj['height']=float(t['height'])
    obj.update(rings(g))
    out['buildings'].append(obj)
for ix,(g,t) in ways.items():
    if not clip.intersects(g): continue
    if not g.is_valid: g=make_valid(g)
    if 'highway' in t or 'railway' in t:
        if isinstance(g,Polygon):g=g.boundary
        if t.get('name','').lower()=='pf hostel road':t['name']='PF Hostel Road'
        kind=t.get('highway',t.get('railway'))
        for i,h in enumerate(each(clip.intersection(g),LineString)):
            if h.length<0.2:continue
            obj=basic(ix,t,kind)
            obj["points"]=[pt(c) for c in h.coords]
            for key in ['oneway','bridge']:
                if t.get(key)=='yes': obj[key]=True
            if t.get('surface'):obj['surface']=t['surface']
            if t.get('lanes'):obj['lanes']=int(t['lanes'])
            obj['width']={'trunk':14,'tertiary':8.2,'trunk_link':6,'footway':2.5,'steps':2.5,'rail':1.676,'path':2,'service':6 if obj.get('oneway') else 7.2,'residential':6.8,'living_street':5.5}.get(kind,6)
            if ix in (188574980,188574978,188574985,188574997,188574989,188574994,188574981,188574979):obj['width']=7.8
            if ix in (188574992,188574984):obj['width']=6.4
            out['railways' if 'railway' in t else 'roads'].append(obj)
    elif ix in (1216056974,1544833684,748948561,1544044763,1544843729):
        continue
    elif 'building' in t or 'building:part' in t or t.get('amenity') in ('place_of_worship','mortuary'):
        if not clip.intersects(g.centroid): continue
        for h in each(g,Polygon):building(ix,h,t)
    else:
        kind=t.get('natural') or t.get('leisure') or t.get('landuse') or t.get('amenity')
        if not kind: continue
        for h in each(clip.intersection(g),Polygon):
            obj=basic(ix,t,kind)
            if 'sport' in t:obj['sport']=t['sport']
            if 'water' in t:obj['water']=t['water']
            obj.update(rings(h))
            out['areas'].append(obj)
for ix,(refs,t) in rels.items():
    if 'building' not in t:continue
    for oid,role in refs:
        if role!='outer' or oid not in ways or oid==64399878:continue
        g=ways[oid][0]
        if not clip.intersects(g.centroid):continue
        for iid,role in refs:
            if role=='inner' and iid in ways:g=g.difference(ways[iid][0])
        for h in each(g,Polygon):building(oid,h,t)
for ix,(c,t) in nodes.items():
    if not t or not clip.intersects(Point(c)) or ix in (13471025523,):continue
    kind=t.get('barrier') or t.get('highway') or t.get('amenity') or t.get('tourism') or t.get('railway') or t.get('shop') or t.get('power') or ('poi' if t.get('name') else None)
    if not kind:continue
    obj=basic(ix,t,kind)
    obj.update(zip(('x','z'),pt(c)))
    out['pois'].append(obj)
for k in ('buildings','roads','areas','pois','railways'):
    print(k,len(out[k]),collections.Counter(v['kind'] for v in out[k]))
    print('duplicates', [i for i,n in collections.Counter(v['id'] for v in out[k]).items() if n>1])
json.dump(out, open('map.json','w'),ensure_ascii=False,separators=(',',':'))
