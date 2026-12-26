"""Offline converter. Run from repo root with a raw Overpass + Terrarium directory."""
from pathlib import Path
import json, math, sys
from collections import Counter
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union
from PIL import Image

root = Path(sys.argv[1])
south = '--329' in sys.argv
link = '--link' in sys.argv
regional = south or link
geo = json.loads(Path('src/bus327.js').read_text('utf8').split('let ROUTE_GEO = ')[1].split(';')[0])
lon, lat = geo['origin']
ky = math.pi*6378137/180
kx = ky*math.cos(math.radians(lat))
def xy(a,b):
    return ((a-lon)*kx,(lat-b)*ky)

routes = [LineString([xy(*p) for p in route['coordinates']]) for route in geo['routes'].values()]
from shapely import prepare, clip_by_rect
from shapely.geometry import box
from shapely.strtree import STRtree
services=json.loads(Path('src/services.json').read_text('utf8'))
for directions in services.values():
    for route in directions.values(): routes.append(LineString([xy(*p) for p in route['coordinates']]))
if link:
    from city_link import corridor
    guide, street_names = corridor(root, services, xy)
    routes.append(guide)
path = unary_union(routes)
path_index=STRtree(routes)
def road_distance(p):return routes[path_index.nearest(p)].distance(p)
area=box(-10600,7000,-5600,10400) if south else box(-11900,-6750,8850,4400)
if link:
    area=box(-10500,4400,-5500,7000)
safe = path.buffer(16)
datasets=['ways.json','blocks.json']
if link: datasets+=['west.json','westblocks.json']
elif not south: datasets.append('overpass-api.de.json')
ways=list({w['id']:w for dataset in datasets for w in json.loads((root/dataset).read_text('utf8'))['elements']}.values())
def coords(w):
    return [xy(p['lon'],p['lat']) for p in w['geometry']]

def parts(g):
    if g.is_empty: return
    if hasattr(g,'geoms'):
        for piece in g.geoms: yield from parts(piece)
    else: yield g

def pack(points):
    return [round(v*10) for p in points for v in p]

city = dict(buildings=[], surfaces=[], junctions=[], relief=[])
counts = Counter()
roads = []
city["network"]=[]
trees = []
water = []
lookup = {}
names={}
controls=json.loads((root/'nodes.json').read_text('utf8'))['elements']
if link:
    controls+=json.loads((root/'westnodes.json').read_text('utf8'))['elements']
    controls=list({t['id']:t for t in controls if area.contains(Point(xy(t['lon'],t['lat'])))}.values())
    city['guide']=pack(guide.coords)
    city['streets']=street_names
city['crossings']=[pack([xy(t['lon'],t['lat'])]) for t in controls if t['tags']['highway']=='crossing']
signals=[Point(xy(t['lon'],t['lat'])) for t in controls if t['tags']['highway']=='traffic_signals' or t['tags'].get('crossing')=='traffic_signals']
branches = Counter()
nodes = {}
plots = []
footprints = []
for w in ways:
    t = w.get('tags',{})
    if 'highway' not in t: continue
    h = t['highway']
    if h in ('construction','proposed','steps','platform','corridor') or t.get('tunnel')=='yes': continue
    line = LineString(coords(w))
    lookup[w['id']] = line
    if not line.intersects(area): continue
    small = h in ('path','footway','cycleway','track','pedestrian')
    width = 1.9 if small else 5 if h=='service' else 12 if h in ('primary','trunk','motorway') else 7
    if not small:
        for part in parts(line.intersection(area)):
            if part.length>4:city['network'].append(pack(part.simplify(2).coords))
    roads.append(line.intersection(area).buffer(width/2,quad_segs=2))
    if not small and h!='service' and 'bridge' not in t:
        for j,(node,pt) in enumerate(zip(w['nodes'],coords(w))):
            branches[node]+=1 if j==0 or j==len(w['nodes'])-1 else 2
            nodes[node]=pt
            if t.get('name'): names.setdefault(node,set()).add(t['name'])
    counts['highways']+=1

for n,k in branches.items():
    pt=Point(nodes[n])
    if k>=3 and road_distance(pt)<1 and (not link or area.contains(pt)):
        signal=any(pt.distance(q)<22 for q in signals)
        city['junctions'].append([*pack([nodes[n]]),signal,' / '.join(sorted(names.get(n,[])))])
# Reserve both directions and keep the terminal extensions clear.
for line in routes:
    for a,b in [(line.coords[0],line.coords[1]),(line.coords[-1],line.coords[-2])]:
        k=60/math.dist(a,b)
        safe=safe.union(LineString([a,(a[0]+k*(a[0]-b[0]),a[1]+k*(a[1]-b[1]))]).buffer(16))
def surface(kind,g):
    for poly in parts(g.simplify(.45)):
        if poly.area>3:
            city['surfaces'].append([kind,pack(poly.exterior.coords[:-1]),*[pack(r.coords[:-1]) for r in poly.interiors]])
            counts[kind]+=1

# Keep road polygons local for GPU culling and bounded triangulation cost.
from shapely.geometry import box
if link:
    # Keep room for a full-size bus through village bends.
    roads.append(guide.buffer(6).intersection(area))
paved = unary_union(roads)
def grid(lo,hi):
    return range(math.floor(lo/500)*500,math.ceil(hi/500)*500,500)
left,top,right,bottom=area.bounds
for x in grid(left,right):
    for z in grid(top,bottom):
        surface('road',clip_by_rect(paved,x,z,x+500,z+500))
if link:
    # Decorative crossings on the guide road, one per junction cluster.
    last=-100
    for d in sorted(guide.project(Point(x/10,z/10)) for x,z,*_ in city['junctions']):
        if d-last<55: continue
        last=d
        a,b=guide.interpolate(d-16),guide.interpolate(d-10)
        angle=math.atan2(b.y-a.y,b.x-a.x)
        from shapely.affinity import rotate, translate
        for i in range(-5,6):
            stripe=rotate(box(-2.6,i-.31,2.6,i+.31),angle,(0,0),use_radians=True)
            surface('crosswalk',translate(stripe,a.x,a.y).intersection(paved))
prepare(safe)
for w in ways:
    t=w.get('tags',{})
    pts = coords(w)
    if pts[0]!=pts[-1] or len(pts)<4:
        if t.get('waterway') in ('river','stream','drain'):
            surface('water',LineString(pts).buffer(6 if t['waterway']=='river' else 2).intersection(area))
        continue
    poly = Polygon(pts).buffer(0)
    if not area.intersects(poly): continue
    if link and not area.contains(poly.centroid) and "building" in t: continue
    if 'building' in t:
        if safe.intersects(poly):
            counts['excluded']+=1
            continue
        footprints.append(poly)
        kind=t['building']
        if t.get('height','').replace('.','',1).isdigit():
            height=float(t['height'])
            counts['height']+=1
        elif t.get('building:levels','').isdigit():
            height=int(t['building:levels'])*3.2
            counts['levels']+=1
        else:
            height={'apartments':54,'residential':30,'house':9,'school':18,'industrial':10,'commercial':27,'hospital':32}.get(kind,15)
            counts['estimated']+=1
        for part in parts(poly):
            if part.area>5:city['buildings'].append([round(height,1),kind,pack(part.exterior.coords[:-1])])
        continue
    key=t.get('natural') or t.get('landuse') or t.get('leisure') or t.get('amenity')
    if key in ('water','reservoir','basin'): kind='water'
    elif key in ('forest','wood','park','orchard'): kind='wood'
    elif key in ('pitch','grass','grassland','meadow','farmland'): kind='green'
    elif key in ('commercial','residential','industrial','school','hospital','parking','construction'): kind='urban'
    else: continue
    g=poly.intersection(area)
    surface(key if kind=='urban' or key in ('pitch','farmland') else kind,g)
    if key in ('residential','industrial','commercial','school','hospital'): plots.append((key,g))
    if kind=='wood': trees.append(g)
    if kind=='water': water.append(g)

# Inferred massing only within vacant mapped urban parcels. Use parcel orientation.
from shapely.affinity import rotate
blocked=unary_union(footprints+trees+water+[safe,paved]).buffer(5)
city['inferred']=[]
building_index=STRtree(footprints)
for key,g in plots:
    if g.area<1500 or len(building_index.query(g,predicate='intersects')) or road_distance(g)>400: continue
    a,b=list(g.minimum_rotated_rectangle.exterior.coords)[:2]
    angle=math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))
    pivot=g.centroid
    free=rotate(g.buffer(-6).difference(blocked),-angle,pivot)
    if free.is_empty:continue
    x0,z0,x1,z1=map(int,free.bounds)
    for x in range(x0,x1,53):
        for z in range(z0,z1,46):
            block=box(x,z,x+29,z+16)
            if free.contains(block):
                footprints.append(rotate(block,angle,pivot))
                height={'hospital':25,'school':16,'commercial':30,'residential':36,'industrial':9}[key]
                city['inferred'].append([height,key,pack(rotate(block,angle,pivot).exterior.coords[:-1])])
# Roadside landscape design. The sites follow real pavement boundaries.
tree_exclusion=guide.buffer(7) if link else safe
clear=unary_union(footprints+water+[tree_exclusion,paved]).buffer(2)
prepare(clear)
city['avenues']=[]
for line in parts(paved.buffer(5).boundary.intersection(path.buffer(180))):
    for distance in range(4,int(line.length),15):
        p=line.interpolate(distance)
        if not clear.contains(p): city['avenues'].extend([round(p.x),round(p.y)])
# Real relief with the driving corridor graded flat, no elevation changes to bus physics.
dem={} if regional else {y:Image.open(root/f'{y}.png').convert('RGB') for y in range(1775,1778)}
forest=unary_union(trees)
forest=forest.difference(paved.buffer(3)).difference(safe)
city['trees']=[]
for x in [] if regional else range(-5000,1500,40):
    row=[]
    for z in range(-5500,2000,40):
        p=Point(x,z)
        u=int(((lon+x/kx+180)/360*4096-3339)*256)
        v=int((1-math.asinh(math.tan(math.radians(lat-z/ky)))/math.pi)*2048*256)
        r,g,b=dem[v//256].getpixel((u,v%256))
        elevation=r*256+g+b/256-32768
        row.append(round(max(0,elevation-42)*min(1,max(0,(road_distance(p)-160)/250))))
        if forest.contains(p) and row[-1]==0:
            city['trees'].extend([x,z])
    city['relief'].append(row)
city['junctions']=sorted(set(map(tuple,city['junctions'])))
from statistics import median
all_roads=unary_union(list(lookup.values()))
for route in [] if regional else geo['routes'].values():
    line=LineString([xy(*p) for p in route['coordinates']])
    samples=[all_roads.distance(line.interpolate(i)) for i in range(0,int(line.length),5)]
    print('Road offsets at 5m: count, median, max (m)',len(samples),median(samples),max(samples))
    inferred=[all_roads.distance(Point(xy(*a))) for a,e in zip(route['coordinates'],route['edges']) if e[0] or e[1] not in lookup]
    if inferred: print('Other edge starts: count, median, max (m)',len(inferred),median(inferred),max(inferred))
    errors=[lookup[e[1]].distance(Point(xy(*a))) for a,e in zip(route['coordinates'],route['edges']) if not e[0] and e[1] in lookup]
    print(len(errors),len(route['edges']),max(errors),sum(errors)/len(errors))
for b in city['buildings']+city['inferred']:
    pts=iter(b[2])
    assert road_distance(Polygon([(x/10,z/10) for x,z in zip(pts,pts)]))>15.8
print(counts,{k:len(v) for k,v in city.items()})
# Each file owns features by centroid and records the actual bounds for streaming.
from collections import defaultdict
chunks=defaultdict(lambda:dict(surfaces=[],buildings=[],inferred=[],trees=[],avenues=[]))
for key,idx in [('surfaces',1),('buildings',2),('inferred',2)]:
    for item in city.pop(key):
        data=item[idx]
        chunks[(data[0]//10000,data[1]//10000)][key].append(item)
for key in ('trees','avenues'):
    coords=iter(city.pop(key))
    for x,z in zip(coords,coords): chunks[(x//1000,z//1000)][key].extend([x,z])
folder=Path('public/districts')
folder.mkdir(exist_ok=True)
city['tiles']=[]
for (x,z),chunk in chunks.items():
    points=[item[1] for item in chunk['surfaces']]
    xs=[x*1000,(x+1)*1000]+[p/10 for line in points for p in line[::2]]
    zs=[z*1000,(z+1)*1000]+[p/10 for line in points for p in line[1::2]]
    filename=f'{x}_{z}.link.json' if link else f'{x}_{z}.json'
    city['tiles'].append([filename,min(xs),min(zs),max(xs),max(zs)])
    (folder/filename).write_text(json.dumps(chunk,separators=(',',':')))
Path('src/cityLink.json' if link else 'src/city329.json' if south else 'src/city327.json').write_text(json.dumps(city,separators=(',',':')))
