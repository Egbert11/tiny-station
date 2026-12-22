"""Match station names to nearby OSM stops and infer continuous bus game routes."""
import json, math, networkx as nx, re, sys, subprocess
from pathlib import Path
from shapely.geometry import Point
from shapely.strtree import STRtree
root=Path(sys.argv[1])
def load(name): return json.loads((root/(name+'.json')).read_text('utf8'))['elements']
routes=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {LOCAL_ROUTES} from './src/localRoutes.js';
import {ROUTE_396} from './src/routes396.js';
console.log(JSON.stringify([ROUTE_396,...LOCAL_ROUTES]));
"""]))
def normalize(n):
    n=re.sub('[①②③④⑤⑥公交]','',n).replace('（','(').replace('）',')').replace('总站','').removesuffix('站')
    return n
def base(n): return normalize(n.split('（')[0].split('(')[0]).removesuffix('站')
def meters(p):return (p[0]*102350,p[1]*111319)
def dist(p,q):return math.dist(meters(p),meters(q))
stops=[(t.get('tags',{}).get('name',''),(t['lon'],t['lat'])) for t in load('stops') if 113.407<t['lon']<113.60 and 23.145<t['lat']<23.241]
def choices(name):
    alias={'黄埔区图书馆南门':'黄埔区图书馆(香雪馆)','永宁南A站':'永宁南','峻福路南':'峻福路'}.get(name,name)
    def key(n):return normalize(n).replace('(','').replace(')','')
    exact=[p for n,p in stops if key(n)==key(alias)]
    return exact or [p for n,p in stops if base(n)==base(alias)]
relations=load('relations')
ordered={r['id']:[(n['lon'],n['lat']) for n in r['members'] if n['type']=='node'] for r in relations}
roads=load('ways')
busways={m['ref'] for r in relations for m in r['members'] if m['type']=='way'}
G=nx.Graph()
for w in roads:
    t=w['tags']
    if t['highway'] in ('pedestrian','track','bridleway','corridor','platform','proposed','raceway'): continue
    pts=[(p['lon'],p['lat']) for p in w['geometry']]
    factor=1.5 if t['highway'] in ('residential','service','unclassified') else 1
    if w['id'] in busways: factor=.79
    for a,b in zip(pts,pts[1:]):
        if dist(a,b)>.05:G.add_edge(a,b,weight=dist(a,b)*factor,name=t.get('name',''),osm=w['id'])
G=G.subgraph(max(nx.connected_components(G),key=len))
points=list(G)
index=STRtree([Point(meters(p)) for p in points])
# Relation 7378788 appends the Yongshun Avenue stop after the terminus.
if ordered[7378788][-1][0]>113.54: ordered[7378788].insert(11,ordered[7378788].pop())
geo={}
for r in routes:
    result=geo[r['routeNo']]={}
    for d,info in r['directions'].items():
        names=info['stations']
        candidates=[choices(n) for n in names]
        if r['routeNo']=='328': candidates=[[p] for p in ordered[7730321]]
        if r['routeNo']=='446' and len(names)==len(ordered[7378742 if d=='1' else 7378788]):
            candidates=[[p] for p in ordered[7378742 if d=='1' else 7378788]]
        anchors=[]
        for i,cs in enumerate(candidates):
            if not cs:anchors.append(None);continue
            neighbors=[q for q in (candidates[max(0,i-1)],candidates[min(len(names)-1,i+1)]) if q]
            def score(p):return sum(min(dist(p,t) for t in q) for q in neighbors)
            anchors.append(min(cs,key=score))
        coords=[];stations=[];edges=[]
        for i,p in enumerate(anchors):
            if not p:continue
            nearby=index.query_nearest(Point(meters(p)))
            node=points[int(nearby[0])]
            if coords and node==coords[-1]:
                others=[q for q in candidates[i] if 32<dist(q,p)<230]
                if others:node=points[index.nearest(Point(meters(others[0])))]
            if coords:
                path=nx.shortest_path(G,coords[-1],node,'weight')
                for a,b in zip(path,path[1:]):
                    e=G[a][b]
                    coords.append(b);edges.append([1,e['osm'],e['name'] or '支路'])
            else: coords.append(node)
            stations.append((i,len(coords)-1))
        assert stations[0][0]==0 and stations[-1][0]==len(names)-1,names
        stationData=[]
        for (a,u),(b,v) in zip(stations,stations[1:]):
            for i in range(a,b):
                idx=round(u+(v-u)*(i-a)/(b-a))
                stationData.append(dict(p=coords[idx],vertex=idx,schematic=True,member=False))
        stationData.append(dict(p=coords[-1],vertex=len(coords)-1,schematic=True,member=False))
        result[d]=dict(schematic=True,coordinates=coords,edges=edges,stations=stationData)
        print(r['routeNo'],d,round(sum(dist(p,q) for p,q in zip(coords,coords[1:]))),[n for n,c in zip(names,candidates) if not c],[(names[i],names[i+1]) for i,(p,q) in enumerate(zip(stationData,stationData[1:])) if p['p']==q['p']])
Path('src/services.json').write_text(json.dumps(geo,ensure_ascii=False,separators=(',',':')),'utf8')
