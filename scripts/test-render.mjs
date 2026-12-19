import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {posts} from '../dist/data.js';
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),source=readFileSync(new URL('../dist/legacy-workspace.js',import.meta.url),'utf8'),data=readFileSync(new URL('../dist/data.js',import.meta.url),'utf8');
assert.ok(html.includes('./case.js'));assert.ok(!html.includes('src="./app.js'));assert.equal(posts.length,0);assert.ok(!data.includes("from './real-reviews.js'"));assert.ok(!source.includes("case 'samples':"));assert.ok(!source.includes("case 'history-demo':"));assert.ok(source.includes('删除任务及评论'));
import rows from '../dist/case-data.js'
import articles from '../dist/articles.js'
assert.equal(rows.length,1000)
assert.equal(new Set(rows.map(r=>r.id)).size,1000)
assert.equal(new Set(rows.map(r=>r.note)).size,127)
assert(rows.every(r=>r.text.includes(r.evidence)&&r.level>=1&&r.level<=5&&r.mood&&r.reason))
assert.equal(articles.length,7)
articles.forEach((a,i)=>{assert(a.length>500);assert(rows.some(r=>r.g===i&&r.level>=3))})
console.log('PASS: offline case, 1000 assessments and seven articles')
