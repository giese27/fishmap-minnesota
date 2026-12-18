const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const searchStart = html.indexOf("const search=document.getElementById('lakeSearch')");
assert(searchStart >= 0, 'top-bar lake search handler must exist');
const searchCode = html.slice(searchStart, html.indexOf("if('serviceWorker'", searchStart));
assert(searchCode.includes("search.addEventListener('input',()=>{closeSheet();clearTimeout(timer);"), 'a new top-bar query must dismiss any stale chooser before debounce or network completion');
assert(searchCode.includes('outFields=LAKE_NAME,DOWLKNUM,CTY_NAME'), 'search must request county for disambiguation');
assert(searchCode.includes('if(!features.length)'), 'zero matches must be handled explicitly');
assert(searchCode.includes('if(features.length===1)'), 'a single match should focus directly');
assert(searchCode.includes('Choose a lake'), 'multiple matches must present a chooser');
assert(searchCode.includes('data-top-lake'), 'each result must have a selectable control');
assert(searchCode.includes("addEventListener('click'"), 'result selection must use native keyboard-operable buttons');
assert(searchCode.includes('lakeRepresentativePoint(feature.geometry)'), 'selection must focus the chosen feature geometry');
assert(searchCode.includes('a.CTY_NAME'), 'selected lake details must include county when available');
console.log('Lake search regression checks passed: zero, one, and multiple matches; county; selectable results.');
