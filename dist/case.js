import rows from './case-data.js'
import articles, {plans} from './articles.js'
import {museum,resources} from './data.js'
import {countWords,cloudSVG} from './wordcloud.js'
import {scoreGuide} from './catalog-ui.js'

const $=s=>document.querySelector(s)
const e=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>Number(n||0).toLocaleString('zh-CN')

// Display order of the 7 curatorial themes
const groups=['历史文化','参观障碍与预约','亲子教育与研学','工艺与古代科技','摄影与空间体验','周末休闲','文创与收藏']
// CRITICAL FIX: case-data.js uses data.js raw theme indices (0=亲子,1=摄影,2=历史,3=工艺,4=周末,5=预约,6=文创).
// Mapping r.g -> display index fixes all 1,000 comments' theme alignment without modifying case-data.js!
const rawToDisplay=[2,4,0,3,5,1,6]
const groupOf=r=>r.g>=0&&r.g<rawToDisplay.length?rawToDisplay[r.g]:-1

const focus=[
 '以小克鼎与校园考古为轴，把高冷学术展板转化为有故事的微展',
 '打通校区、预约授权与楼层开放时间差，消除首次到馆障碍',
 '用“汉代厨房的晚餐”切入生活史，精准承接亲子研学需求',
 '从薄胎黑陶与战国青铜尺切入，打造理工科也爱看的古代工程课',
 '串联北大楼百年建筑与北园东晋墓，把出片打卡升维为城市漫游',
 '放大中小馆安静优势，结合《勘书图》落地 2026“博物馆疗愈”',
 '以小克鼎、金珰与瓦当纹样构建集章与文创叙事闭环'
]
const related=[[0,7,9,10],[0,9],[5,3,4],[4,8,0],[7,6],[9,6,4],[0,7]]
const levels=['','证据不足或排斥','泛兴趣或回顾','具体好奇','意愿或条件咨询','具体计划或行动']
const nav=[
 ['overview','◈','任务总览','Overview'],
 ['social','01','小红书评论','Comments'],
 ['analysis','02','分析与五级筛选','Analyze'],
 ['insights','03','需求画像','Audiences'],
 ['studio','04','策展与活动方案','Curatorial Studio'],
 ['dna','▧','博物馆知识库','Museum DNA'],
 ['guide','?','操作指南','Guide']
]
// Chronological display order for Museum DNA without altering resources[] indices referenced by case-data.js
const dnaEraOrder=[1,2,3,4,0,8,5,6,7,9,10,11]

let f={},pg=0,chosen=0,page
try{chosen=Number(sessionStorage.getItem('nju-active'))||0;if(!articles[chosen])chosen=0}catch{}

const btn=(label,act,primary=false)=>`<button data-act="${act}" class="${primary?'primary':''}">${e(label)}</button>`
const title=(t,right='')=>`<div class="panel-title"><h3>${e(t)}</h3>${right}</div>`
const tag=t=>`<span class="tag">${e(t)}</span>`
const names=ids=>ids.map(i=>resources[i]?.name).filter(Boolean).join('、')
const topic=r=>groups[groupOf(r)]||'未归类'
const match=r=>r.nj&&r.ids.length?'本馆相关且提及藏品':'未确认直接匹配'

const filter=()=>rows.filter(r=>(!f.q||[r.id,r.text,r.title].some(s=>s.includes(f.q)))&&(!f.group||topic(r)===f.group)&&(!f.mood||f.mood===r.mood)&&(!f.scope||r.nj===(f.scope==='南大相关讨论'))&&(!f.match||f.match===match(r))&&(!f.from||r.date>=f.from)&&(!f.to||r.date<=f.to)&&(!f.levels?.length||f.levels.includes(r.level)))
const members=(a,i)=>a.filter(r=>groupOf(r)===i&&r.level>=3)

// Smart representative quote selector: prefers NJU-relevant, complete, clean museum visitor voices
const noiseRe=/考试大纲|参考书目|专硕|博士生补助|联系方式已隐去|相亲|留子|调监控/
function rankQuotes(list){
 return [...list].sort((a,b)=>{
  const an=noiseRe.test(a.text)?1:0, bn=noiseRe.test(b.text)?1:0
  if(an!==bn)return an-bn
  if(a.nj!==b.nj)return Number(b.nj)-Number(a.nj)
  if(b.level!==a.level)return b.level-a.level
  const al=Math.abs(a.text.length-36), bl=Math.abs(b.text.length-36)
  return al-bl
 })
}

function select(key,label,opts){return `<select aria-label="${label}" data-key="${key}"><option value="">${label}</option>${opts.map(o=>`<option ${f[key]===o?'selected':''}>${o}</option>`).join('')}</select>`}
function filters(a){return `<section class="panel">${title('当前范围 · '+fmt(a.length)+' / '+fmt(rows.length)+' 条',btn('清除所有筛选','clear'))}<div class="filters"><input id="query" placeholder="搜索评论、编号或笔记" value="${e(f.q)}">${select('group','全部主题',[...groups,'未归类'])}${select('scope','全部样本范围',['南大相关讨论','其他及未确认'])}${select('mood','全部情绪',['正面','中性','负面','混合'])}${select('match','全部馆藏匹配',['本馆相关且提及藏品','未确认直接匹配'])}${['from','to'].map((k,i)=>`<label>${i?'截止':'开始'}日期<input data-key="${k}" type="date" value="${e(f[k])}"></label>`).join('')}</div><div class="level-filters">${levels.slice(1).map((l,i)=>`<label class="level-chip"><input type="checkbox" value="${i+1}" ${f.levels?.includes(i+1)?'checked':''}>${i+1} 级 · ${l}</label>`).join('')}</div></section>`}

function cards(a){return `<div class="casecards">${groups.map((g,i)=>{
 const list=rankQuotes(members(a,i))
 if(!list.length)return ''
 const njCount=list.filter(r=>r.nj).length
 return `<section class="panel">${tag(fmt(list.length)+' 条 · 南大相关 '+fmt(njCount)+' 条')}<h3>${g}</h3><p>${focus[i]}</p><blockquote>${e(list[0].text.slice(0,96))}${list[0].text.length>96?'…':''}</blockquote><p class="muted">关联馆藏：${names(related[i])}</p><div class="toolbar">${btn('溯源评论','group'+i)}${btn('打开策展与活动方案','article'+i,true)}</div></section>`
}).join('')||'<p>当前范围没有三级及以上评论，可清除筛选查看全部画像。</p>'}</div>`}

function overview(a){
 const high=a.filter(r=>r.level>=3)
 return `<section class="hero"><div><span class="tag light">博觅 BOMI · 南京大学博物馆试点</span><h2>听见观众的真实提问，<br>长出有温度的策展与活动。</h2><p>面向政府统筹与中小博物馆基层馆员：汇聚公开评论、解码文化诉求、锚定本馆藏品，一键生成可落地的微展览与社教活动方案。</p>${btn('进入五级意愿分析 →','analysis',true)}</div><div class="radar-art"><div class="orbit o1"></div><div class="orbit o2"></div><div class="orbit o3"></div><b>◈</b><span class="radar-label l1">评论证据</span><span class="radar-label l2">需求画像</span><span class="radar-label l3">策展与活动</span></div></section>
 <div class="kpis">${[['内置评论样本',fmt(a.length),'social'],['三级及以上有效需求',fmt(high.length),'high'],['识别需求主题',fmt(groups.filter((_,i)=>members(a,i).length).length),'insights'],['策展与活动方案',fmt(plans.length),'studio']].map(([t,n,k])=>`<button class="kpi" data-act="${k}"><span>${t} ↗</span><strong>${n}</strong></button>`).join('')}</div>
 ${Object.keys(f).length?btn('清除跨页筛选','clear'):''}
 <section class="panel">${title('参观需求五级分布','点击任意等级直达原始评论')}${levels.slice(1).map((l,i)=>{const n=a.filter(r=>r.level===i+1).length;return `<button class="barrow" data-act="level${i+1}">${i+1} 级 · ${l}<span><i style="width:${100*n/(a.length||1)}%;background:${['#dc6666','#dc6666','#edb43c','#edb43c','#009681'][i]}"></i></span>${fmt(n)} 条</button>`}).join('')}</section>
 ${cards(a)}`
}

function insightsView(a){
 const high=a.filter(r=>r.level>=3)
 const njHigh=high.filter(r=>r.nj).length
 const pos=high.filter(r=>r.mood==='正面').length
 const neu=high.filter(r=>r.mood==='中性').length
 const neg=high.filter(r=>r.mood==='负面'||r.mood==='混合').length
 const topIdx=groups.map((_,i)=>[i,members(a,i).length]).sort((x,y)=>y[1]-x[1])[0]?.[0]??0
 return filters(a)+
 `<div class="insight-summary">
  <div class="insight-stat"><small>三级及以上高意向评论</small><strong>${fmt(high.length)} 条</strong></div>
  <div class="insight-stat"><small>南大直接相关讨论</small><strong>${fmt(njHigh)} 条</strong></div>
  <div class="insight-stat"><small>首要诉求主题</small><strong>${groups[topIdx]}</strong></div>
  <div class="insight-stat"><small>情绪结构（正 / 中 / 负）</small><strong>${pos} / ${neu} / ${neg}</strong></div>
 </div>`+
 `<div class="notice">以下 7 类人群画像仅基于三级及以上有效需求评论聚合，优先展示南京大学博物馆直接相关原声；外馆高意向评论作为区域共性需求参考。</div>`+
 cards(a)
}

function table(a){
 const raw=page==='social'
 const max=Math.max(1,Math.ceil(a.length/25));pg=Math.min(pg,max-1)
 return `<section class="panel">${title(raw?'原始评论样本（内置 1,000 条）':'评论与判断依据（点击高亮核验）',btn('导出筛选结果','export'))}<div class="table-wrap"><table><thead><tr><th>日期 / 编号</th><th>原始评论与笔记</th>${raw?'':'<th>需求 / 情绪</th><th>主题与依据</th>'}</tr></thead><tbody>${a.slice(pg*25,pg*25+25).map(r=>`<tr><td>${r.date}<br>${r.id}<br>${tag(r.nj?'南大相关':'其他及未确认')}</td><td style="min-width:260px">${!raw&&r.evidence?e(r.text).replace(e(r.evidence),()=>'<mark>'+e(r.evidence)+'</mark>'):e(r.text)}<p class="muted">笔记 ${r.note} · ${e(r.title||'无标题')}</p></td>${raw?'':`<td><span class="opportunity-score">${r.level} 级<span class="opportunity-bar ${r.level<3?'red':r.level<5?'yellow':'green'}"></span></span><br>${r.mood}</td><td style="min-width:165px">${tag(topic(r))}<p>${r.reason}</p>${e(r.tag)} ${r.ids.length?'提及 '+names(r.ids):''}</td>`}</tr>`).join('')}</tbody></table></div>${a.length?'':'没有符合条件的评论。'}<div class="toolbar">${pg?btn('上一页','prev'):''} 第 ${pg+1} / ${max} 页 ${pg+1<max?btn('下一页','next'):''}</div></section>`
}

function studio(a){
 const i=chosen, p=plans[i]
 const evList=rankQuotes(members(a,i)).slice(0,3)
 return `<section class="panel">
  <div class="toolbar">${groups.map((g,j)=>btn(g,'article'+j,i===j)).join('')}</div>
  <h2 style="margin:14px 0 6px">${e(p.title)}</h2>
  <p style="margin:0 0 12px;color:#455b60">${e(p.subtitle)}</p>
  <div class="studio-meta">
   <div class="studio-meta-card"><small>目标服务客群</small><strong>${e(p.audience)}</strong></div>
   <div class="studio-meta-card"><small>轻量化预算与人手</small><strong>${e(p.budget)}<br>${e(p.staff)}</strong></div>
   <div class="studio-meta-card"><small>政府 / 馆方评估指标</small><strong>${e(p.kpi)}</strong></div>
   <div class="studio-meta-card"><small>锚定本馆藏品（Museum DNA）</small><strong>${e(names(related[i]))}</strong></div>
  </div>
  <div class="studio-pillars">
   <div class="studio-pillar"><h4>① 微展览策展思路</h4><p>${e(p.curation)}</p></div>
   <div class="studio-pillar"><h4>② 配套社教与公教活动</h4><p>${e(p.activity)}</p></div>
   <div class="studio-pillar"><h4>③ 高质感宣发钩子</h4><p>${e(p.socialHook)}</p></div>
  </div>
 </section>
 <section class="panel">
  ${title('支撑本方案的真实观众原声（证据溯源）',btn('查看该主题全部 '+fmt(members(a,i).length)+' 条评论 →','group'+i))}
  <div class="evidence-strip">${evList.length?evList.map(r=>`<div class="evidence-item"><p>“${e(r.text.slice(0,110))}${r.text.length>110?'…':''}”</p><span>${r.id} · ${r.date} · ${r.level} 级意愿 · ${r.nj?'南大相关':'区域共性样本'}</span></div>`).join(''):'<p class="muted">当前筛选条件下暂无对应评论，可清除筛选查看完整证据。</p>'}</div>
 </section>
 <section class="panel">
  ${title('完整可编辑策划案（微展大纲 + 社教排期 + 宣发稿）',tag('方案 '+(i+1)+' / 7'))}
  <textarea id="copy" aria-label="完整策划案正文"></textarea>
  <div class="toolbar">${btn('复制完整方案','copy',true)}${btn('保存到本机','save')}${btn('导出方案 (.txt)','download')}${btn('恢复专业原稿','reset')}</div>
  <p class="muted">馆员可直接在此审核、修改并导出落地文档。发布前请核实最新展品排期、入校通行与开放时间。 <a href="https://museum.nju.edu.cn/" target="_blank" rel="noopener">馆方公告 ↗</a></p>
 </section>`
}

function dna(){
 return `<section class="panel"><h2>${museum.name}</h2><p>${museum.address}</p><p>${museum.intro}</p><p>${museum.booking}</p><a href="${museum.sourceUrl}" target="_blank" rel="noopener">官方网站 ↗</a></section>
 <div class="casecards">${dnaEraOrder.map(idx=>{
  const r=resources[idx]
  return `<section class="panel">${tag(r.era)}<h3>${r.name}</h3><p>${r.intro}</p><a href="${r.sourceUrl}" target="_blank" rel="noopener">馆藏资料 ↗</a></section>`
 }).join('')}</div>`
}

const guide=`<section class="panel"><h2>从公众声音到微策展与活动方案</h2>
<p>① <strong>小红书评论样本</strong>：内置 127 篇公开笔记下的 1,000 条精选评论（因社媒平台权限限制，采用脱敏预置样本演示），点击词云可直达原句溯源。</p>
<p>② <strong>五级意愿分析</strong>：按需求等级、情绪、主题或日期多维筛选；黄色高亮显示判断线索，意愿分反映发言当下诉求，供馆员参考而不替代专业判断。</p>
<p>③ <strong>需求画像</strong>：仅聚合三级及以上有效需求评论，优先展示南京大学博物馆直接相关原声，外馆高意向讨论作为区域共性选题参考。</p>
<p>④ <strong>策展与活动方案</strong>：面向中小博物馆基层馆员与文旅主管部门，每类主题均提供“微展览策展大纲 + 社教活动排期 + 高质感宣发稿”三段式方案，并直连评论原声与本馆藏品依据。所有方案支持在线编辑、本地保存与导出。</p>
<p>本原型坚持零硬件轻量化部署与“人机协同”文博伦理：AI 负责拓宽听觉与生成草稿，学术严谨性与策展最终决策权始终归属博物馆专业人员。</p></section>`

function body(a){
 if(page==='overview')return overview(a)
 if(page==='studio')return studio(a)
 if(page==='guide')return guide
 if(page==='dna')return dna()
 if(page==='insights')return insightsView(a)
 return filters(a)+(page==='social'?`<section class="panel">${title('小红书 · 高频诉求词云（已过滤停用词）',btn('进入分析 · '+fmt(a.length)+' 条','analysis',true))}${a.length?cloudSVG(countWords(a).words):'暂无关键词'}</section>`: `<section class="panel">${title('已载入 '+fmt(a.length)+' 条评论分析结果',btn('查看需求画像 →','insights',true))}</section>`+scoreGuide())+table(a)
}

const key=()=>'bomi-plan-v2-'+chosen
function render(){
 const n=nav.find(v=>v[0]===location.hash.slice(1))||nav[0]
 page=n[0]
 const guideLink=page==='guide'?'':' · <a href="#guide">统计口径与操作指南</a>'
 $('#app').innerHTML=`<aside><a class="brand" href="#overview"><span class="brand-icon">◈</span><span>博觅 <em>BOMI</em><small>MUSERADAR · 中小馆策展工作台</small></span></a><div class="workspace-label">民意感知 → 策展与活动</div><nav>${nav.map(([id,num,t,en])=>`<a href="#${id}" class="${id===page?'active':''}"><span>${num}</span><div>${t}<small>${en}</small></div></a>`).join('')}</nav></aside><div class="shell"><header>工作空间 / ${n[2]}<div class="museum-badge">当前试点：南京大学博物馆 · 支持多馆云端接入</div></header><main><div class="page-heading"><div><div class="eyebrow">BOMI · 中小博物馆观众洞察与体验策划工作台</div><h1>${n[2]}</h1><p>内置小红书样本 · 1,000 条评论 · 127 篇笔记${guideLink}</p></div></div>${body(filter())}</main></div>`
 if(page==='studio'){$('#copy').value=articles[chosen];try{$('#copy').value=localStorage.getItem(key())??articles[chosen]}catch{}}
}

function go(p){pg=0;if(p===page)render();else location.hash=p;scrollTo(0,0)}
onhashchange=()=>{pg=0;render();scrollTo(0,0)}
function notify(t){$('#toast').textContent=t;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2500)}
function download(name,text){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)}

document.addEventListener('change',ev=>{
 const el=ev.target
 if(el.dataset.key)f[el.dataset.key]=el.value
 else if(el.type==='checkbox')f.levels=Array.from(document.querySelectorAll('.level-chip input:checked'),v=>+v.value)
 else return
 pg=0;render()
})
document.addEventListener('input',ev=>{
 if(ev.target.id!=='query'||ev.isComposing)return
 f.q=ev.target.value.trim();pg=0
 const pos=ev.target.selectionStart;render();$('#query').focus({preventScroll:true});$('#query').setSelectionRange(pos,pos)
})
document.addEventListener('compositionend',ev=>{if(ev.target.id==='query')ev.target.dispatchEvent(new Event('input',{bubbles:true}))})
document.addEventListener('click',async ev=>{
 const link=ev.target.closest('[data-cloud-word]')
 if(link){ev.preventDefault();f.q=link.dataset.cloudWord;return go('analysis')}
 const k=ev.target.closest('[data-act]')?.dataset.act
 if(!k)return
 if(nav.some(n=>n[0]===k))return go(k)
 if(k.startsWith('article')){chosen=+k.slice(7);try{sessionStorage.setItem('nju-active',chosen)}catch{}return go('studio')}
 if(k.startsWith('group')){f.group=groups[+k.slice(5)];f.levels=[3,4,5].filter(l=>!f.levels?.length||f.levels.includes(l));return go('analysis')}
 if(k.startsWith('level')||k==='high'){f.levels=k==='high'?[3,4,5].filter(l=>!f.levels?.length||f.levels.includes(l)):[+k.slice(5)];return go('analysis')}
 if(k==='clear'){f={};pg=0;return render()}
 if(['next','prev'].includes(k)){pg+=k==='next'?1:-1;render();$('.table-wrap').scrollIntoView({block:'start'});return}
 if(k==='export')return download('博觅-评论分析.json',JSON.stringify(filter().map(r=>({...r,topic:topic(r),exhibits:names(r.ids)})),null,2))
 try{
  if(k==='copy'){await navigator.clipboard.writeText($('#copy').value);notify('已复制完整策划方案')}
  if(k==='download')download('博觅-'+groups[chosen]+'-策展与活动方案.txt',$('#copy').value)
  if(k==='save'){localStorage.setItem(key(),$('#copy').value);notify('已保存至此浏览器')}
  if(k==='reset'&&confirm('用专业原稿替换本机草稿？')){localStorage.removeItem(key());render()}
 }catch{$('#copy').select();notify('浏览器限制了此操作，请手动复制或导出')}
})
render()
