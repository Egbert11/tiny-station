import north from './city327.json';
import south from './city329.json';

export default {
  relief: north.relief,
  network: north.network.concat(south.network),
  junctions: north.junctions.concat(south.junctions),
  crossings: north.crossings.concat(south.crossings),
  tiles: north.tiles.concat(south.tiles),
};
