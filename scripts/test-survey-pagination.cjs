const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
assert.match(html, /outFields:[^\n]*srv_status/, 'DNR survey query requests the official survey status field');
assert.match(html, /Survey status:/, 'lake results display the returned survey status without deriving one');
const start = html.indexOf('async function fetchSurveyHistory(');
const end = html.indexOf('function validDOW(value)', start);
assert(start >= 0 && end > start, 'isolated survey pagination helper must exist');
const fetchSurveyHistory = vm.runInNewContext(html.slice(start, end) + '; fetchSurveyHistory', { URLSearchParams });
const row = (survey_id, fw_id = 10) => ({ attributes: { survey_id, fw_id, srv_date: 1000 + survey_id } });
const response = (features, exceededTransferLimit = false) => ({ ok: true, json: async () => ({ features, exceededTransferLimit }) });

(async () => {
  const requests = [];
  const pages = [response([row(1), row(2)], true), response([row(3)], false)];
  const rows = await fetchSurveyHistory([10, 20], 7, () => true, async url => { requests.push(new URL(url)); return pages.shift(); });
  assert.deepEqual(Array.from(rows, r => r.attributes.survey_id), [1, 2, 3], 'all pages are aggregated once in order');
  assert.equal(requests.length, 2, 'two pages require exactly two requests');
  assert.equal(requests[0].searchParams.get('resultOffset'), null, 'first page uses the default offset');
  assert.equal(requests[1].searchParams.get('resultOffset'), '2', 'next offset advances by the actual page length');
  assert.equal(requests[1].searchParams.get('orderByFields'), 'srv_date DESC,survey_id ASC', 'equal dates have a stable secondary order');
  assert.equal(requests[0].searchParams.get('where'), 'fw_id IN (10,20)', 'query is scoped to selected lakes');

  const one = await fetchSurveyHistory([10], 1, () => true, async () => response([row(4)]));
  assert.equal(one.length, 1, 'single-page result is returned');
  await assert.rejects(() => fetchSurveyHistory([10], 1, () => true, async () => ({ ok: false, status: 503 })), /HTTP 503/, 'non-2xx page is not reported as complete');
  await assert.rejects(() => fetchSurveyHistory([10], 1, () => true, async () => ({ ok: true, json: async () => ({ error: { message: 'bad query' } }) })), /bad query/, 'ArcGIS JSON errors are surfaced');
  await assert.rejects(() => fetchSurveyHistory([10], 1, () => true, async () => response([], true)), /empty page/, 'empty truncated page cannot loop or masquerade as complete');
  let repeat = 0;
  await assert.rejects(() => fetchSurveyHistory([10], 1, () => true, async () => { repeat++; return response([row(8)], true); }), /repeated a survey page/, 'repeated page is rejected');
  assert.equal(repeat, 2, 'repeated page detection stops after one repeated response');
  let calls = 0;
  const stale = await fetchSurveyHistory([10], 3, () => false, async () => { calls++; return response([row(9)], true); });
  assert.equal(stale, null, 'stale search is cancelled');
  assert.equal(calls, 0, 'stale search does not start another network request');
  let current = true;
  const staleAfterPage = await fetchSurveyHistory([10], 4, () => current, async () => { current = false; return response([row(10)], true); });
  assert.equal(staleAfterPage, null, 'search superseded during a page is discarded');
  console.log('DNR survey pagination tests passed: single/multiple pages, offsets, stable order, HTTP/JSON errors, empty/repeated pages, and stale-search cancellation.');
})().catch(error => { console.error(error); process.exitCode = 1; });

const urlHelperStart = html.indexOf('function safeExternalUrl(value){');
const urlHelperEnd = html.indexOf('function lakeRepresentativePoint(', urlHelperStart);
assert(urlHelperStart >= 0 && urlHelperEnd > urlHelperStart, 'production safeExternalUrl helper must exist before lake geometry helpers');
const safeExternalUrl = vm.runInNewContext(html.slice(urlHelperStart, urlHelperEnd) + '; safeExternalUrl', { URL });
assert.equal(safeExternalUrl('https://www.dnr.state.mn.us/lakefind/surveys.html'), 'https://www.dnr.state.mn.us/lakefind/surveys.html');
assert.equal(safeExternalUrl('http://example.com/report'), 'http://example.com/report');
assert.equal(safeExternalUrl('javascript:alert(1)'), '');
assert.equal(safeExternalUrl('data:text/html,boom'), '');
assert.equal(safeExternalUrl('//evil.example/path'), '');
assert.equal(safeExternalUrl('not a URL'), '');
assert.equal(safeExternalUrl('   '), '');
