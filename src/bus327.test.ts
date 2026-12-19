import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const script = readFileSync(resolve(root, 'src/bus327.js'), 'utf8');

describe('327 bus simulator integration', () => {
  it('loads the app through Vite without external CDN importmap', () => {
    expect(html).toContain('<title>广州公交 327 路模拟驾驶</title>');
    expect(html).toContain('<script type="module" src="/src/main.ts"></script>');
    expect(html).not.toContain('cdn.jsdelivr.net');
    expect(html).not.toContain('importmap');
  });

  it('contains all required HUD and menu element IDs', () => {
    for (const id of [
      'gl',
      'drops',
      'menu',
      'dirOpts',
      'wxOpts',
      'startBtn',
      'hud',
      'routeMap',
      'gauge',
      'result',
    ]) {
      expect(html).toContain(`id="${id}"`);
    }
  });

  it('embeds Three.js module import, route geodata, and both directions', () => {
    expect(script).toContain("import * as THREE from 'three';");
    expect(script).toContain('const ROUTE_GEO =');
    expect(script).toContain("routeNo: '327'");
    expect(script).toContain('萝岗香雪（梅花世界）总站');
    expect(script).toContain('长岭路（贤江西）总站');
  });
});
