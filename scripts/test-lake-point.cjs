const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const start = html.indexOf('function lakeRepresentativePoint(g){');
const end = html.indexOf('function renderSpots(){', start);
assert(start >= 0 && end > start, 'lakeRepresentativePoint helper must exist');
const pointFor = vm.runInNewContext(html.slice(start, end) + '; lakeRepresentativePoint');

function inside(point, rings) {
  let hit = false;
  for (const ring of rings) {
    let inRing = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if (((a[1] > point[1]) !== (b[1] > point[1])) &&
          point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inRing = !inRing;
    }
    if (inRing) hit = !hit;
  }
  return hit;
}

const concave = [[0,0],[4,0],[4,1],[1,1],[1,4],[0,4],[0,0]];
const concavePoint = pointFor({rings:[concave]});
assert(concavePoint && inside(concavePoint,[concave]), 'concave polygon focus must be inside water');

const outer = [[0,0],[10,0],[10,10],[0,10],[0,0]];
const hole = [[4,4],[6,4],[6,6],[4,6],[4,4]];
const holePoint = pointFor({rings:[outer,hole],centroid:{x:5,y:5}});
assert(holePoint && inside(holePoint,[outer,hole]), 'focus must not fall inside a polygon hole');

const west = [[0,0],[2,0],[2,2],[0,2],[0,0]];
const east = [[8,0],[10,0],[10,2],[8,2],[8,0]];
const multipartPoint = pointFor({rings:[west,east],centroid:{x:5,y:1}});
assert(multipartPoint && inside(multipartPoint,[west,east]), 'multipart focus must lie in one component');

assert.equal(pointFor({rings:[]}), null, 'missing polygon rings must return null');
console.log('Lake representative-point tests passed: concave, hole, multipart, missing geometry.');
