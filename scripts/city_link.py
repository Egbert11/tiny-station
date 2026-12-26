"""Trace a game-only two-way street guide between existing service vertices."""
import json
import math
import networkx as nx
from shapely.geometry import LineString


def corridor(root, services, xy):
    graph = nx.Graph()
    for file in ('ways.json', 'west.json'):
        for way in json.loads((root / file).read_text('utf8'))['elements']:
            tags = way['tags']
            if tags.get('tunnel') == 'yes' or tags['highway'].removesuffix('_link') not in (
                'primary', 'secondary', 'trunk', 'tertiary', 'unclassified', 'residential'
            ):
                continue
            points = [(p['lon'], p['lat']) for p in way['geometry']]
            name = tags.get('name', '')
            for a, b in zip(points, points[1:]):
                distance = math.dist(xy(*a), xy(*b))
                graph.add_edge(a, b, weight=distance if name else distance * 1.3, name=name)
    start = tuple(services['329']['1']['stations'][1]['p'])
    end = tuple(services['396']['2']['coordinates'][9])
    path = nx.shortest_path(graph, start, end, 'weight')
    names = []
    for i, (a, b) in enumerate(zip(path, path[1:])):
        name = graph[a][b]['name']
        if name and (not names or names[-1][1] != name):
            names.append([i, name])
    line = LineString([xy(*p) for p in path])
    print('Maogang to Guangpu', round(line.length), names)
    return line, names
