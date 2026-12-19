import sys,json,collections
sys.path.insert(0,'.deps')
from shapely import Point,Polygon,LineString
data=json.load(open('map.json'))
b=[(item,Polygon(item['points'],item.get('holes',[]))) for item in data['buildings']]
a=[(item,Polygon(item['points'],item.get('holes',[]))) for item in data['areas']]
r=[(item,LineString(item['points'])) for item in data['roads']]
rail=[(item,LineString(item['points'])) for item in data['railways']]
if __name__=='__main__':
    for item,g in b+a+r:
        if not g.is_valid:print('invalid',item['id'])
    for i,(item,g) in enumerate(b):
        for item2,g2 in b[i+1:]:
            overlap=g.intersection(g2)
            if overlap.area>1: print('building overlap', item.get('name',item['id']), item2.get('name',item2['id']),round(overlap.area))
    for i,(item,g) in enumerate(b+a):
        if (item,g) in a and item['kind']!='water':continue
        for item2,g2 in r:
            overlap=g.intersection(g2.buffer(item2['width']/2))
            if overlap.area>1: print('road overlap', item.get('name',item['id']), item2.get('name',item2['id']),round(overlap.area), round(g.intersection(g2).length,1),tuple(round(v) for v in overlap.bounds))
