import rows from './case-data.js'
import articles, {plans} from './articles.js'
import {museum,resources} from './data.js'
import {countWords,cloudSVG} from './wordcloud.js'
import {scoreGuide} from './catalog-ui.js'
import {NATIONAL_BASELINE,OFFICIAL_PORTALS,ARTIFACT_CATEGORIES,CITIES,cmaSearchUrl,findCity,getCityArtifacts,generateCustomAlliancePlan} from './cities.js'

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
 ['cities','05','全国博物馆联策库','City Alliance'],
 ['radar','06','热点排行与最新前沿','Trend Radar'],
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

const personaProfiles=[
 {role:'文博考据与重器朝圣者',scene:'专程为看小克鼎等核心重器与校史特展而来，看重原件在展信息与学术叙事深度。',pain:'最怕跑空看不到原件，或展板过于学术枯燥缺乏时代故事脉络。',hook:'提前公示重器展出状态，用“重器背后的校园考古故事”做轻量化微展与扫码深读。'},
 {role:'首次到馆的“怕跑空”游客',scene:'刷到小红书攻略产生参观念头，但对校园入校预约、开放楼层与时间存在强烈不确定感。',pain:'预约入口难找、校外人员通行规则不明、展厅分布不清导致临门放弃。',hook:'在笔记置顶与馆口提供“30秒入馆避坑图”，打通预约指引与当日在展清单。'},
 {role:'周末遛娃与研学亲子家庭',scene:'希望周末带孩子在人少安静的博物馆里边玩边学，兼顾趣味性与知识获得感。',pain:'常规通史展太深奥孩子坐不住，缺少互动任务卡与生活化讲解视角。',hook:'用“汉代厨房的晚餐”等生活史切口设计亲子寻宝单，低成本拉升停留时长。'},
 {role:'工艺美学与古代科技好奇者',scene:'对薄胎黑陶、战国青铜尺、古代铸造与织造技艺有强烈好奇，偏爱细节与原理拆解。',pain:'隔着玻璃只能看外形，看不到器物制作工序与尺寸比例的精妙之处。',hook:'展柜旁增设“1分钟工艺图解卡”与尺度对照，吸引高校理工科与手作爱好者。'},
 {role:'城市漫游与“出片打卡”青年',scene:'热衷把百年建筑、光影展厅与季节景观串联成 Citywalk，在社媒分享氛围感大片。',pain:'拍完照就走、缺乏记忆点，或者不清楚馆内最佳拍摄机位与文明拍照提示。',hook:'串联北大楼、北园东晋墓与展厅光影，设置“一镜一故事”打卡签实现流量转留量。'},
 {role:'静音疗愈与慢生活都市客',scene:'厌倦热门大馆排队拥挤，专门寻找周末安静、有书卷气的文化空间放空充电。',pain:'中小馆藏在深闺少人知晓，缺乏面向都市减压人群的慢观展动线与氛围包装。',hook:'放大“人少安静”先天优势，结合《勘书图》推出周末静音慢逛与听觉导览。'},
 {role:'集章控与在地文创收藏粉',scene:'把盖章、明信片、冰箱贴等轻消费当成观展仪式感，乐于在小红书晒图自发种草。',pain:'中小馆文创品类少或缺乏本馆独有纹样故事，观众有消费意愿却无处转化。',hook:'提取小克鼎、金珰、瓦当纹样做低成本联名印章与明信片，用轻文创带动复访。'}
]

function insightsView(a){
 const high=a.filter(r=>r.level>=3)
 const njHigh=high.filter(r=>r.nj).length
 const l5High=high.filter(r=>r.level===5).length
 const pos=high.filter(r=>r.mood==='正面').length
 const neu=high.filter(r=>r.mood==='中性').length
 const neg=high.filter(r=>r.mood==='负面'||r.mood==='混合').length
 const pct=(n,d)=>d?Math.round(100*n/d)+'%':'0%'
 const segs=groups.map((g,i)=>{
  const list=rankQuotes(members(a,i))
  const l5=list.filter(r=>r.level===5).length
  const l4=list.filter(r=>r.level===4).length
  const l3=list.filter(r=>r.level===3).length
  const nj=list.filter(r=>r.nj).length
  const p=list.filter(r=>r.mood==='正面').length
  const nu=list.filter(r=>r.mood==='中性').length
  const ng=list.filter(r=>r.mood==='负面'||r.mood==='混合').length
  const topWords=list.length?countWords(list).words.slice(0,5).map(w=>w.word):[]
  return {i,g,list,l5,l4,l3,nj,p,nu,ng,topWords,profile:personaProfiles[i]}
 })
 const maxSeg=Math.max(1,...segs.map(s=>s.list.length))

 // Real artifact mention ranking computed from r.ids
 const artCounts=new Map()
 for(const r of a){
  for(const id of (r.ids||[])){
   const cur=artCounts.get(id)||{id,all:0,high:0}
   cur.all++;if(r.level>=3)cur.high++
   artCounts.set(id,cur)
  }
 }
 const hotArtifacts=[...artCounts.values()].filter(x=>resources[x.id]).sort((x,y)=>y.all-x.all).slice(0,6)

 return filters(a)+
 `<div class="insight-summary">
  <div class="insight-stat"><small>三级及以上有效需求</small><strong>${fmt(high.length)} 条 <span style="font-size:13px;color:#007a6e">(${pct(high.length,a.length)})</span></strong></div>
  <div class="insight-stat"><small>五级强行动转化主力</small><strong>${fmt(l5High)} 条 <span style="font-size:13px;color:#007a6e">(${pct(l5High,high.length)})</span></strong></div>
  <div class="insight-stat"><small>南大直接相关高意向</small><strong>${fmt(njHigh)} 条 <span style="font-size:13px;color:#007a6e">(${pct(njHigh,high.length)})</span></strong></div>
  <div class="insight-stat"><small>情绪极性（正 / 中 / 负）</small><strong>${pos} / ${neu} / ${neg}</strong><div class="stack-bar" style="height:6px;margin-top:6px"><span class="sb-pos" style="width:${pct(pos,high.length)}"></span><span class="sb-neu" style="width:${pct(neu,high.length)}"></span><span class="sb-neg" style="width:${pct(neg,high.length)}"></span></div></div>
 </div>`+
 `<section class="panel">
  ${title('七大人群需求强度 × 情绪极性对比图谱',tag('点击任意人群直达对应原始评论'))}
  <div class="im-legend">
   <span><i class="sb-l5"></i>5级·具体计划</span><span><i class="sb-l4"></i>4级·条件咨询</span><span><i class="sb-l3"></i>3级·具体好奇</span>
   <span style="margin-left:10px"><i class="sb-pos"></i>正面</span><span><i class="sb-neu"></i>中性</span><span><i class="sb-neg"></i>负面/混合</span>
  </div>
  <div class="insight-matrix">${[...segs].sort((x,y)=>y.list.length-x.list.length).map(s=>{
   const w=Math.max(4,Math.round(100*s.list.length/maxSeg))
   return `<button class="im-row" data-act="group${s.i}">
    <div class="im-name"><strong>${e(s.g)}</strong><small>${e(s.profile.role)}</small></div>
    <div>
     <div class="stack-bar" style="width:${w}%"><span class="sb-l5" style="width:${pct(s.l5,s.list.length)}"></span><span class="sb-l4" style="width:${pct(s.l4,s.list.length)}"></span><span class="sb-l3" style="width:${pct(s.l3,s.list.length)}"></span></div>
     <div style="font-size:11px;color:#5c7278;margin-top:3px">5级 ${s.l5} · 4级 ${s.l4} · 3级 ${s.l3} · 南大直连 ${pct(s.nj,s.list.length)}</div>
    </div>
    <div>
     <div class="stack-bar" style="height:8px"><span class="sb-pos" style="width:${pct(s.p,s.list.length)}"></span><span class="sb-neu" style="width:${pct(s.nu,s.list.length)}"></span><span class="sb-neg" style="width:${pct(s.ng,s.list.length)}"></span></div>
     <div style="font-size:11px;color:#5c7278;margin-top:3px">正${s.p} / 中${s.nu} / 负${s.ng}</div>
    </div>
    <div style="text-align:right;font-weight:700;color:#0e524a">${fmt(s.list.length)} 条<div style="font-size:11px;font-weight:400;color:#62777d">${pct(s.list.length,high.length)}</div></div>
   </button>`
  }).join('')}</div>
 </section>`+
 (hotArtifacts.length?`<section class="panel">
  ${title('馆藏文物真实提及热度榜（基于评论自动匹配 Museum DNA）',tag('Top '+hotArtifacts.length+' 被观众主动提及的藏品'))}
  <div class="dna-hot-grid">${hotArtifacts.map((x,idx)=>{
   const r=resources[x.id]
   return `<div class="dna-hot-card">
    <div>${tag('TOP '+(idx+1))} ${tag(r.era||'馆藏')}</div>
    <strong>${e(r.name)}</strong>
    <small>共被提及 <b>${fmt(x.all)}</b> 次 · 高意向 <b>${fmt(x.high)}</b> 条</small>
   </div>`
  }).join('')}</div>
 </section>`:'')+
 `<div class="notice">以下 7 类观众深度画像全部由当前筛选范围内的三级及以上真实评论实时聚合生成，包含人群特征、痛点卡点、高频诉求词、代表原声与策展转化抓手。</div>`+
 `<div class="persona-grid">${segs.filter(s=>s.list.length).map(s=>{
  const qs=s.list.slice(0,2)
  return `<article class="persona-card">
   <div class="persona-head">
    <div>
     <div class="persona-role">典型人群 · ${e(s.profile.role)}</div>
     <h3>${e(s.g)}</h3>
    </div>
    ${tag(fmt(s.list.length)+' 条 · 占 '+pct(s.list.length,high.length))}
   </div>
   <div class="persona-kpis">
    <div class="persona-kpi"><small>5级强行动</small><strong>${fmt(s.l5)} 条</strong></div>
    <div class="persona-kpi"><small>南大直接相关</small><strong>${fmt(s.nj)} 条 (${pct(s.nj,s.list.length)})</strong></div>
    <div class="persona-kpi"><small>情绪结构</small><strong>正${s.p} · 中${s.nu} · 负${s.ng}</strong></div>
   </div>
   <p class="persona-block"><b>到馆场景：</b>${e(s.profile.scene)}</p>
   <p class="persona-block"><b>核心痛点：</b>${e(s.profile.pain)}</p>
   <p class="persona-block"><b>轻量化抓手：</b>${e(s.profile.hook)}</p>
   ${s.topWords.length?`<div class="persona-kws"><span style="font-size:12px;color:#5a7075">高频诉求词：</span>${s.topWords.map(w=>`<span class="persona-kw">${e(w)}</span>`).join('')}</div>`:''}
   <div class="persona-quotes">${qs.map(r=>`<blockquote class="persona-quote">“${e(r.text.slice(0,92))}${r.text.length>92?'…':''}”<footer>${r.id} · ${r.date} · ${r.level}级意愿 · ${r.mood} · ${r.nj?'南大相关':'区域共性'}</footer></blockquote>`).join('')}</div>
   <p class="muted" style="margin:0">锚定馆藏（Museum DNA）：${e(names(related[s.i]))}</p>
   <div class="toolbar" style="margin-top:auto">${btn('溯源全部 '+fmt(s.list.length)+' 条评论','group'+s.i)}${btn('打开对应策展方案 →','article'+s.i,true)}</div>
  </article>`
 }).join('')||'<p class="muted">当前筛选范围内没有三级及以上评论，可点击上方「清除所有筛选」查看完整画像。</p>'}</div>`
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
  ${title('完整可编辑策展文本（展览起语 · 分单元策展大纲 · 历史文学结语 · 宣发稿）',tag('方案 '+(i+1)+' / 7'))}
  <textarea id="copy" aria-label="完整策划案正文"></textarea>
  <div class="toolbar">${btn('复制完整方案','copy',true)}${btn('保存到本机','save')}${btn('导出方案 (.txt)','download')}${btn('恢复专业原稿','reset')}</div>
  <p class="muted">馆员可直接在此审核、修改并导出落地文档。发布前请核实最新展品排期、入校通行与开放时间。 <a href="https://museum.nju.edu.cn/" target="_blank" rel="noopener">馆方公告 ↗</a></p>
 </section>`
}


let cityQuery='', activeCity=CITIES[0], cityMatches=[], cityZone='全部'
let selectedMuseums=[], selectedArtifactKeys=[], artifactCat='全部品类', step2Enabled=false
let allianceMode='artifact', allianceBudget='std', customPlanText=''

const artKey=a=>a.museum+'||'+a.name

function getEffectiveSelection(){
 const allArts=getCityArtifacts(activeCity)
 const pickedArts=allArts.filter(a=>selectedArtifactKeys.includes(artKey(a)))
 const museumSet=new Set(selectedMuseums)
 pickedArts.forEach(a=>museumSet.add(a.museum))
 const pickedMuseums=activeCity.museums.filter(m=>museumSet.has(m.name))
 return {allArts,pickedArts,pickedMuseums}
}

function syncPlanText(){
 const {pickedArts,pickedMuseums}=getEffectiveSelection()
 customPlanText=pickedMuseums.length?generateCustomAlliancePlan(activeCity,pickedMuseums,allianceMode,allianceBudget,pickedArts):''
}

function selectCityById(id){
 const found=CITIES.find(c=>c.id===id)
 if(found){
  activeCity=found;cityMatches=[];cityZone='全部';artifactCat='全部品类'
  cityQuery=found.id==='suzhou'?'':found.name
  selectedMuseums=[];selectedArtifactKeys=[];customPlanText=''
 }
}
function runCitySearch(q){
 cityQuery=q
 const res=findCity(q)
 activeCity=res.city;cityMatches=res.matches;cityZone='全部';artifactCat='全部品类'
 selectedMuseums=[];selectedArtifactKeys=[];customPlanText=''
}

function cityAllianceView(){
 const c=activeCity
 const zones=c.zones||['全部']
 const shown=cityZone==='全部'?c.museums:c.museums.filter(x=>x.zone===cityZone)
 const {allArts,pickedArts,pickedMuseums}=getEffectiveSelection()
 const shownArts=artifactCat==='全部品类'?allArts:allArts.filter(a=>a.cat===artifactCat)
 const cmaCityUrl=cmaSearchUrl(c.name)
 const matchStrip=cityMatches.length>1?`<div class="city-pills"><span style="font-size:12px;color:#4f686d">同省/区域匹配城市：</span>${cityMatches.map(m=>`<button class="city-pill ${m.id===c.id?'active':''}" data-act="city:${m.id}">${e(m.name)} · ${e(m.total)}</button>`).join('')}</div>`:''
 const modes=[['artifact','★ 文物跨馆联动策展（大馆带小馆）'],['joint','跨馆主题联展 / 单馆微策展'],['overflow','大馆溢流分流慢游线'],['edu','亲子研学与节气社教联动']]
 const budgets=[['lite','极简轻量化（¥1,500–3,000/馆）'],['std','标准微展版（¥3,000–6,000/馆）'],['tour','跨馆巡展版（¥8,000–15,000联合）']]

 return `<div class="city-search-panel">
  <div class="city-search-row">
   <input id="cityQuery" placeholder="输入全国任意城市或省份检索，如：苏州、南京、北京、上海、杭州、西安、成都、武汉、广州、重庆、洛阳、郑州、景德镇、泉州…" value="${e(cityQuery)}">
   ${btn('检索城市','city-search',true)}
   ${c.id!=='suzhou'?btn('切回苏州（PPT 演示默认）','city:suzhou'):''}
  </div>
  <div class="city-pills">
   <span style="font-size:12px;color:#4f686d;font-weight:600">已核验重点城市（12 城）：</span>
   ${CITIES.map(m=>`<button class="city-pill ${m.id===c.id?'active':''}" data-act="city:${m.id}">${e(m.name)}${m.badge?' ★':''} · ${e(m.total)}</button>`).join('')}
  </div>
  ${matchStrip}
  <div class="city-meta-bar">
   <span>全国基线：备案博物馆 <b>${NATIONAL_BASELINE.total}</b>（免费开放率 ${NATIONAL_BASELINE.freeRate} · 年接待 ${NATIONAL_BASELINE.visits}）</span>
   <div class="city-meta-links">
    <a href="${OFFICIAL_PORTALS.nchaRegistry}" target="_blank" rel="noopener">国家文物局·全国博物馆名录系统 ↗</a>
    <a href="${OFFICIAL_PORTALS.nchaSearch}" target="_blank" rel="noopener">国家文物局官网全文检索 ↗</a>
    <a href="${cmaCityUrl}" target="_blank" rel="noopener">中博协官网查「${e(c.name)}」↗</a>
    <a href="${OFFICIAL_PORTALS.cmaDirectory}" target="_blank" rel="noopener">中博协·全国名录库 ↗</a>
   </div>
  </div>
 </div>
 <div class="gov-banner"><strong>${e(c.name)}市备案博物馆名录与文物馆际联策台${c.badge?'（'+e(c.badge)+'）':c.isDynamic?'（全国实时推演）':'（已核验实证城市）'}</strong>：${e(c.banner)}<br><span style="font-size:12.5px;color:#43635f">数据来源：${e(c.source)}</span></div>
 <div class="insight-summary">
  <div class="insight-stat"><small>${e(c.name)}备案博物馆规模</small><strong>${e(c.total)}</strong></div>
  <div class="insight-stat"><small>头部溢流核心馆</small><strong style="font-size:15px;line-height:1.45">${e(c.headMuseum)}</strong></div>
  <div class="insight-stat"><small>已勾选参与联策场馆</small><strong style="color:#007a6e">${pickedMuseums.length} 座馆</strong></div>
  <div class="insight-stat"><small>已勾选联动具体文物</small><strong style="color:#9b2c2c">${pickedArts.length} 件文物</strong></div>
 </div>
 <section class="panel">
  <div class="panel-title"><h3><span class="step-badge">STEP 1</span>先看「${e(c.name)}」当地有哪些博物馆（点名片直达官网 · 按需自由勾选）</h3><div class="toolbar" style="margin:0">${btn('全选当前列表','city-sel-all')}${pickedMuseums.length?btn('清空已选场馆','city-sel-none'):''}</div></div>
  <div class="toolbar">${zones.map(z=>btn(z,'cityzone:'+z,cityZone===z)).join('')}</div>
  <div class="gov-grid">${shown.map(m=>{
   const on=selectedMuseums.includes(m.name)||pickedArts.some(a=>a.museum===m.name)
   return `<div class="gov-card ${m.tone} ${on?'selected':''}">
    <div>${tag(m.zone)} ${tag(m.type)}</div>
    <div class="gov-card-head"><h4><a href="${e(m.url)}" target="_blank" rel="noopener">${e(m.name)} ↗</a></h4></div>
    <div class="gov-stat">${e(m.stats)} · 需求唤醒潜力指数 <b>${m.heat}</b></div>
    <div class="gov-row"><b>可联动文物：</b>${e(m.artifacts||'本馆核心藏品')}</div>
    <div class="gov-row"><b>识别痛点：</b>${e(m.pain)}</div>
    <div class="gov-card-foot">
     <a class="gov-official-link" href="${e(m.url)}" target="_blank" rel="noopener">${e(m.urlLabel||'访问官方网站')} ↗</a>
     <button class="select-toggle ${on?'on':''}" data-act="toggle-m:${e(m.name)}">${on?'✓ 已选入联策':'+ 勾选此馆'}</button>
    </div>
   </div>`
  }).join('')}</div>
 </section>
 <section class="panel">
  <div class="panel-title">
   <h3><span class="step-badge opt">STEP 2 · 可选</span>文物馆际联动 · 按文物品类智能推荐与自由选件（大馆带小馆）</h3>
   <div class="toolbar" style="margin:0">
    ${step2Enabled
     ? `${shownArts.length?btn('一键勾选本品类推荐文物','art-sel-cat'):''}${pickedArts.length?btn('清空已选文物','art-sel-none'):''}${btn(pickedArts.length?'收起面板':'跳过 / 收起此步','step2-toggle')}`
     : `${pickedArts.length?`<span class="tag" style="background:#fdeeee;color:#9b2c2c">已选 ${pickedArts.length} 件文物</span>${btn('清空已选文物','art-sel-none')}`:''}${btn('+ 开启按品类选文物（可选）','step2-toggle',true)}`
    }
   </div>
  </div>
  ${step2Enabled
   ? `<p class="muted" style="margin:0 0 10px">选择想联动的文物品类（如青铜器、陶瓷器、书画文献、金银玉器等），系统即时推荐「${e(c.name)}」大馆与中小馆可产生跨时空对话的馆藏文物；勾选任意文物后自动关联所属场馆。此步也可随时收起跳过。</p>
  <div class="city-pills" style="margin-bottom:10px">${ARTIFACT_CATEGORIES.map(cat=>{
   const cnt=cat==='全部品类'?allArts.length:allArts.filter(a=>a.cat===cat).length
   return `<button class="city-pill ${artifactCat===cat?'active':''}" data-act="artcat:${e(cat)}">${e(cat)} (${cnt})</button>`
  }).join('')}</div>
  ${shownArts.length
   ? `<div class="art-grid">${shownArts.map(a=>{
      const k=artKey(a), on=selectedArtifactKeys.includes(k)
      const parent=c.museums.find(m=>m.name===a.museum)
      const isHead=a.role==='大馆领衔'
      return `<div class="art-card ${isHead?'head-role':''} ${on?'selected':''}">
       <div>${tag(a.cat)} ${tag(a.era)} <span class="role-pill ${isHead?'':'sub'}">${e(a.role)}</span></div>
       <h4>${e(a.name)}</h4>
       <div class="art-sub">所属场馆：${parent?`<a href="${e(parent.url)}" target="_blank" rel="noopener" style="color:#007a6e;font-weight:600;text-decoration:none">${e(a.museum)} ↗</a>`:e(a.museum)}</div>
       <p class="art-reason">${e(a.reason)}</p>
       <div class="art-card-foot">
        <span style="font-size:12px;color:#5a7075">${isHead?'头部叙事起笔':'中小馆同题呼应'}</span>
        <button class="select-toggle ${on?'on':''}" data-act="toggle-a:${e(k)}">${on?'✓ 已选入联展':'+ 勾选此文物'}</button>
       </div>
      </div>`
     }).join('')}</div>`
   : `<div class="empty-builder">当前「${e(c.name)}」示例库中暂未单独标注【${e(artifactCat)}】类目文物，可点击上方其他品类，或直连国家文物局/中博协官网检索该市全量馆藏。</div>`
  }`
   : `<p class="muted" style="margin:0">此步为<b>可选项</b>：如只需基于 <b>STEP 1</b> 所选博物馆生成联策方案，可直接跳过进入 <b>STEP 3</b>；如需精细到具体器物做「文物跨馆对话（大馆带小馆）」，可点击右侧按钮展开并按青铜器、陶瓷器、书画文献、金银玉器等品类勾选文物。</p>`
  }
 </section>
 <section class="panel">
  <div class="panel-title"><h3><span class="step-badge">STEP 3</span>自定义联策与推荐策展方案工作台</h3>${tag(pickedMuseums.length?(pickedArts.length?('已选 '+pickedMuseums.length+' 座馆 · '+pickedArts.length+' 件文物'):('已选 '+pickedMuseums.length+' 座馆（未限定具体文物）')):'待勾选场馆')}</div>
  <div class="builder-box">
   <div class="builder-row">
    <label>① 已选定联动博物馆（共 ${pickedMuseums.length} 座）：</label>
    <div class="selected-chips">${pickedMuseums.length?pickedMuseums.map(m=>`<span class="sel-chip">${e(m.name)}<button title="移除" data-act="toggle-m:${e(m.name)}">×</button></span>`).join(''):'<span class="muted">暂未勾选博物馆（请在上方 STEP 1 勾选，或在 STEP 2 按文物勾选自动关联）。</span>'}</div>
   </div>
   ${(pickedArts.length||step2Enabled)?`<div class="builder-row">
    <label>② 已选定联动文物 · 可选（共 ${pickedArts.length} 件）：</label>
    <div class="selected-chips">${pickedArts.length?pickedArts.map(a=>`<span class="sel-chip" style="background:#9b2c2c">${e(a.name)} · ${e(a.cat)}<button title="移除" data-act="toggle-a:${e(artKey(a))}">×</button></span>`).join(''):'<span class="muted">未限定具体文物（可不选，系统将基于所选博物馆自动匹配特色馆藏生成方案）。</span>'}</div>
   </div>`:''}
   <div class="builder-row">
    <label>${(pickedArts.length||step2Enabled)?'③':'②'} 选择联策 / 策展模式：</label>
    <div class="toolbar" style="margin:0">${modes.map(([k,lab])=>btn(lab,'amode:'+k,allianceMode===k)).join('')}</div>
   </div>
   <div class="builder-row">
    <label>${(pickedArts.length||step2Enabled)?'④':'③'} 选择轻量化预算档位：</label>
    <div class="toolbar" style="margin:0">${budgets.map(([k,lab])=>btn(lab,'abudget:'+k,allianceBudget===k)).join('')}</div>
   </div>
   <div class="toolbar" style="margin:4px 0 0">
    ${btn('✨ 生成定制联策与策展方案','gen-alliance',true)}
    ${customPlanText?btn('复制定制方案','copy-alliance'):''}
    ${customPlanText?btn('导出方案 (.txt)','dl-alliance'):''}
   </div>
  </div>
  ${customPlanText
   ? `<textarea id="allianceOut" aria-label="自定义联策与策展方案正文"></textarea>`
   : `<div class="empty-builder">当前未默认勾选任何场馆。请先在 <b>STEP 1</b> 勾选你想联动的博物馆（<b>STEP 2</b> 文物选件为可选项，可直接跳过，也可按需展开按品类选件），再点击上方「✨ 生成定制联策与策展方案」。</div>`
  }
 </section>
 <section class="panel">
  ${title('零爬虫依赖 · 在「'+c.name+'」落地后的三条可持续合规数据源',tag('回应数据合规与可持续性'))}
  <div class="source-grid">
   <div class="source-card"><strong>① 展厅出口“一分钟扫码微问卷”</strong><p>零合规风险、馆方自有数据沉淀：${e(c.name)}各中小馆观众离馆前勾选最爱展品与改进建议，实时回流博觅工作台。</p></div>
   <div class="source-card"><strong>② ${e(c.name)} 12345 与公共文化工单</strong><p>打通政务热线与场馆意见箱中的预约、讲解、交通等高频反馈，变被动处置为主动策展与分流优化。</p></div>
   <div class="source-card"><strong>③ 经授权的公开文旅点评聚合</strong><p>在平台合规框架下定期汇总公开游记与攻略脱敏文本，捕捉潜在未到馆人群的真实种草动机。</p></div>
  </div>
 </section>`
}

let radarQ='', radarTab='hot', radarEngine='bing', frontierCat='全部', livePapers=[], liveLoading=false, liveError=''
const SEARCH_ENGINES=[
 {id:'bing',name:'必应全网搜',build:q=>`https://www.bing.com/search?q=${encodeURIComponent(q+' 博物馆')}`},
 {id:'cnki',name:'中国知网论文',build:q=>`https://kns.cnki.net/kns8s/defaultresult/index?kw=${encodeURIComponent(q)}`},
 {id:'xhs',name:'小红书公众热议',build:q=>`https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(q+' 博物馆')}`},
 {id:'cma',name:'中博协官网',build:q=>cmaSearchUrl(q||'博物馆')},
 {id:'icom',name:'ICOM 国际博协（国际）',build:q=>`https://icom.museum/en/?s=${encodeURIComponent(q||'museum')}`}
]
const HOT_QUICK_KWS=['三星堆特展','美洲古代文明大展','纹章九州','博物馆疗愈','AI数字策展','中小博物馆提升','八大山人']
const FRONTIER_CATS=['全部','前沿展览','学术研究','AI与数字策展','权威发言','行业新动向']

const hotTopicRank=[
 {kw:'双星耀世：三星堆与金沙古蜀文明展',score:99,tag:'爆款特展',desc:'中国国家博物馆 2026 年度现象级大展（中博热搜榜 TOP 1），公众对古蜀文明与器物细节讨论度最高'},
 {kw:'世界树之巅：美洲古代文明大展',score:97,tag:'国际大展',desc:'上海博物馆 2026 史诗特展，全馆 6,000㎡ 沉浸式空间 + VR 探秘，引领“为一个展奔赴一座城”'},
 {kw:'纹章九州：中国古代的纹饰和纹样',score:95,tag:'中小馆范本',desc:'苏州吴文化博物馆出品，以“纹样美学”小切口冲上中博热搜榜 TOP 2，最值得中小馆借鉴'},
 {kw:'博物馆疗愈与静音慢观展',score:93,tag:'公众热潮',desc:'2026 都市高压青年高频情绪诉求，中小馆“人少安静”的先天优势正成为爆款卖点'},
 {kw:'出片式观展如何转为深度体验',score:91,tag:'运营焦点',desc:'小红书打卡风潮下，馆员最关注如何用故事化展签与轻导览把“拍完就走”转化为深度留存'},
 {kw:'大音希声：八大山人诞辰 400 周年大展',score:88,tag:'书画大展',desc:'上海博物馆东馆集结全球 20 余家机构约 180 件/组作品，引发传统文化与写意美学热议'},
 {kw:'古希腊的旅程 / 丝路回响',score:85,tag:'区域引进',desc:'良渚博物院、闵行博物馆等区域馆通过高质量巡展与主题联展成功破圈'},
 {kw:'文创盖章、轻社交与周末亲子研学',score:83,tag:'高频消费',desc:'观众自发传播率最高的互动形式，低成本即可显著拉升中小馆复访率'}
]

let frontierUpdatedAt='', frontierItems=[
 {cat:'前沿展览',date:'2026-01',source:'上海博物馆 / 国家文物局官网',
  title:'上海博物馆《世界树之巅：美洲古代文明大展》与 6,000㎡ 沉浸式 VR 空间',
  summary:'继古埃及大展后，上博 2026 年汇聚超千件中南美洲文物，首次腾出整座人民广场馆打造单一文明 IP，并配套《雨林探秘：玛雅大冒险》《飞越马丘比丘》两场 VR 沉浸式体验。',
  kws:'世界树之巅 美洲古代文明 上海博物馆 沉浸式 VR 特展 玛雅 印加',
  url:'http://www.ncha.gov.cn/art/2026/1/31/art_723_201035.html'},
 {cat:'前沿展览',date:'2026-02',source:'中博热搜榜 · 全国热门展览推介',
  title:'中博热搜榜爆款双样本：国博《双星耀世》与苏州吴文化博物馆《纹章九州》',
  summary:'头部大馆以三星堆—金沙超级 IP 领跑，而地方馆吴文化博物馆凭借《纹章九州——中国古代的纹饰和纹样》跻身全国热搜前列，证明中小馆以精致母题切入同样能出圈。',
  kws:'三星堆 金沙 双星耀世 纹章九州 吴文化博物馆 苏州 爆款 展览 热搜榜',
  url:'https://exp.taoart.com/exponent/exhibit/rank-list.htm'},
 {cat:'前沿展览',date:'2026-05-18',source:'国家文物局指导 · 中国博物馆协会',
  title:'第二十三届（2025年度）全国博物馆十大陈列展览精品推介名单揭晓',
  summary:'2026 年国际博物馆日中国主会场正式公布全国十大陈列展览精品，集中呈现当代中国博物馆在叙事结构、跨界合作与中小馆在地表达上的最高策展水准。',
  kws:'十大陈列展览精品 2026 国际博物馆日 策展 获奖 国家文物局',
  url:'https://www.chinamuseum.org.cn/cma/detail.html?id=12&contentId=14634'},
 {cat:'前沿展览',date:'2026-01',source:'上海博物馆东馆 · 跨界与书画大展',
  title:'文学与书画双线突破：《从莎士比亚到 J.K. 罗琳》&《八大山人诞辰 400 周年大展》',
  summary:'上博携手英国国家肖像馆首次推出 82 位英国作家肖像与手迹展（含《哈利·波特》注释手稿），岁末更集结全球 20 余家机构呈现史上最大规模八大山人书画展。',
  kws:'八大山人 莎士比亚 哈利波特 上海博物馆 书画 文学 跨界 展览',
  url:'https://www.jfdaily.com/news/detail?id=1059141'},
 {cat:'学术研究',date:'2026-11-24',source:'中国国家博物馆 × 全国科技名词委',
  title:'2026 年度博物馆学学科前沿热词正式发布（八大前沿方向）',
  summary:'“中小博物馆提升、联结世界的桥梁、藏品规范管理、数字策展、出片式观展、博物馆沉浸式叙事、数字孪生博物馆、博物馆疗愈”入选，标志着学界从“以物为中心”加速转向“以观众体验为中心”。',
  kws:'博物馆学 前沿热词 数字策展 博物馆疗愈 出片式观展 沉浸式叙事 数字孪生 国博 研究',
  url:'https://www.chnmuseum.cn/zx/gbxw/202611/t20261124_283670.shtml'},
 {cat:'学术研究',date:'2026-03-18',source:'《中国博物馆》编辑部（国家级核心期刊）',
  title:'《中国博物馆》2026 前沿议题：十五五博物馆高质量发展、社会价值评估与智慧博物馆',
  summary:'明确 2026 年核心学术选题方向：博物馆社会责任与观众价值评估、藏品保护管理、运营机制创新、智慧博物馆新技术应用以及“联结世界的桥梁”学理阐释。',
  kws:'中国博物馆 期刊 论文 学术研究 价值评估 智慧博物馆 十五五',
  url:'https://www.chinamuseum.org.cn/cma/detail.html?id=29&contentId=14529'},
 {cat:'AI与数字策展',date:'2026-07-06',source:'全球前沿案例 · DATALAND（洛杉矶）',
  title:'全球首座 AI 艺术博物馆「DATALAND」开幕：观众心跳与体温实时参与生成展陈',
  summary:'首展《机器梦想：雨林》引入生物传感手环与生态数据实时运算，使展厅画面与香氛随观众生理节律动态变化，探索 AI 从“辅助工具”迈向“与观众共创活展厅”的国际前沿。',
  kws:'AI 人工智能 数字策展 沉浸式 DATALAND 互动 艺术博物馆 前沿',
  url:'https://www.harpersbazaar.com/tw/life/trips/a71541521/dataland-refik-anadol-machine-dreams-rainforest/'},
 {cat:'AI与数字策展',date:'2026',source:'中国博物馆协会 · 学术研讨会',
  title:'文博界 AI 应用前沿共识：严守学术伦理边界，警惕“技术炫技”，坚持人机协同',
  summary:'针对生成式 AI 进入策展与社教一线，学界提出“AI 拓宽听觉与草稿效率、专业馆员掌握学术终审权”的人机协同原则，避免脱离藏品语境的算法幻觉。',
  kws:'AI 伦理 生成式人工智能 数字策展 人机协同 技术炫技 学术规范',
  url:'https://www.chinamuseum.org.cn/cma/detail.html?id=11&contentId=14440'},
 {cat:'权威发言',date:'2026-10-20',source:'国家文物局副局长 邓超 · 国新办新闻发布会',
  title:'“十五五”启动《全国中小博物馆提升计划》，推动 6,000 余座中小馆系统赋能',
  summary:'明确通过政策倾斜、区域大馆带小馆与轻量化工具下沉，使中小博物馆从“边缘补缺”转向“系统赋能”，补齐公共文化服务体系短板。',
  kws:'中小博物馆提升 十五五 邓超 国家文物局 6000 权威发言 系统赋能 政策',
  url:'https://xinwen.bjd.com.cn/content/s6ad72cabe4b039a8e2f28f90.html'},
 {cat:'权威发言',date:'2026-05-11',source:'国家文物局 · 2026 国际博物馆日新闻发布会',
  title:'2026 国际博物馆日中国主会场权威发布：以精品联展与在地社教回应“联结世界的桥梁”',
  summary:'国家文物局在国新办发布会上强调，要通过省市馆联动办展与特色社会教育活动，让不同层级的博物馆都能成为普通人平等享有的公共文化空间。',
  kws:'国家文物局 新闻发布会 权威发言 国际博物馆日 联结世界的桥梁 联展 社教',
  url:'http://www.scio.gov.cn/xwfb/bwxwfb/gbwfbh/wwj/202605/t20260514_989165.html'},
 {cat:'权威发言',date:'2026-01-28',source:'上海博物馆馆长 褚晓波 · 新年展览发布会',
  title:'上博馆长褚晓波：再造“史诗级”超级大展，以全球视野与沉浸式叙事回应观展热潮',
  summary:'提出继古埃及文明大展之后，通过《世界树之巅》等 18 场年度特展与 VR 沉浸体验，贯通古今、融汇中西，持续把“为一个展奔赴一座城”的热度转化为文化深度。',
  kws:'褚晓波 上海博物馆 权威发言 馆长 世界树之巅 沉浸式 大展',
  url:'https://www.jfdaily.com/news/detail?id=1059141'},
 {cat:'行业新动向',date:'2026-05-18',source:'国际博物馆协会（ICOM） / 国家文物局',
  title:'2026 国际博物馆日主题“联结世界的桥梁”与全国 7,188 座备案馆新格局',
  summary:'2026 年 5·18 公布全国备案博物馆已达 7,188 座（超 91% 免费开放），年办展 4.5 万个、接待观众 15.6 亿人次，中小馆差异化突围成为行业核心命题。',
  kws:'联结世界的桥梁 7188 备案博物馆 ICOM 国际博物馆日 行业数据',
  url:'https://www.chinamuseum.org.cn/cma/detailss.html?id=18&contentId=14564'}
]


async function loadFrontierFeed(){
 try{
  const res=await fetch('./frontier-data.json?t='+Math.floor(Date.now()/3600000))
  if(!res.ok)return
  const data=await res.json()
  if(Array.isArray(data.items)&&data.items.length){
   frontierItems=data.items
   frontierUpdatedAt=data.updatedAt?data.updatedAt.slice(0,16).replace('T',' ')+' UTC':''
   if(page==='radar')render()
  }
 }catch{}
}
if(typeof fetch==='function'&&typeof location!=='undefined'&&/^https?:/.test(location.protocol))loadFrontierFeed()

async function fetchLivePapers(q){
 liveLoading=true;liveError='';livePapers=[];render()
 try{
  const term=(q&&q.trim())?q.trim():'museum curation exhibition audience'
  const url=`https://api.openalex.org/works?search=${encodeURIComponent(term)}&sort=publication_date:desc&per-page=6&select=id,title,publication_year,publication_date,primary_location,authorships,doi`
  const resp=await fetch(url)
  if(!resp.ok)throw new Error('HTTP '+resp.status)
  const data=await resp.json()
  livePapers=(data.results||[]).map(w=>({
   title:w.title||'Untitled Paper',
   date:w.publication_date||String(w.publication_year||''),
   source:w.primary_location?.source?.display_name||'OpenAlex 国际学术索引',
   authors:(w.authorships||[]).slice(0,3).map(a=>a.author?.display_name).filter(Boolean).join(', ')||'学术团队',
   url:w.doi?w.doi:(w.primary_location?.landing_page_url||w.id)
  }))
  if(!livePapers.length)liveError='OpenAlex 暂未检索到相关国际论文，可切换上方必应 / 知网 / ICOM 国际博协继续检索。'
 }catch(err){
  liveError='当前预览环境受跨域或离线限制，无法直连 OpenAlex 接口；请直接点击上方「🔍 立即全网搜索」或任意引擎直达按钮进行实时检索。'
 }
 liveLoading=false;render()
}

function radarView(a){
 const q=radarQ.trim()
 const activeEng=SEARCH_ENGINES.find(x=>x.id===radarEngine)||SEARCH_ENGINES[0]
 const matched=frontierItems.filter(d=>{
  const catOk=frontierCat==='全部'||d.cat===frontierCat
  const qOk=!q||[d.title,d.summary,d.source,d.kws,d.cat].some(s=>s.toLowerCase().includes(q.toLowerCase()))
  return catOk&&qOk
 })
 const publicRank=groups.map((g,i)=>{
  const list=members(a,i)
  return {idx:i,kw:g,count:list.length,nj:list.filter(r=>r.nj).length,desc:focus[i]}
 }).sort((x,y)=>y.count-x.count)

 return `<section class="panel">
  ${title('实时检索引擎 · 全网搜索最新博物馆热点、展览与前沿研究',tag('真实外部搜索引擎 + 站内前沿库即时联动'))}
  <div class="city-pills" style="margin-bottom:10px">${SEARCH_ENGINES.map(eng=>`<button type="button" class="city-pill ${radarEngine===eng.id?'active':''}" data-act="reng:${eng.id}">${e(eng.name)}</button>`).join('')}</div>
  <form id="radarSearchForm" class="radar-search-box" action="${e(activeEng.build(q||'2026 博物馆 前沿展览'))}" method="get" target="_blank" onsubmit="return false">
   <input id="radarQuery" placeholder="输入关键词按回车或点击搜索，如：三星堆特展、博物馆疗愈、AI数字策展、苏州博物馆…" value="${e(radarQ)}">
   ${btn('🔍 用「'+activeEng.name+'」实时搜索','radar-go',true)}
   ${btn(liveLoading?'拉取中…':'⚡ 站内拉取国际最新论文','radar-openalex')}
   ${q?btn('清空','radar-clear'):''}
  </form>
  <div class="city-pills" style="margin:8px 0 6px"><span style="font-size:12px;color:#5a7075;align-self:center">热搜直点：</span>${HOT_QUICK_KWS.map(kw=>`<button type="button" class="city-pill" data-act="rkw:${e(kw)}">${e(kw)}</button>`).join('')}</div>
  <div class="radar-ext-bar">
   <span>一键切换真实搜索引擎直达${q?'「'+e(q)+'」':''}：</span>
   ${SEARCH_ENGINES.map(eng=>`<a href="${e(eng.build(q||'2026 博物馆 前沿展览 研究'))}" target="_blank" rel="noopener">${e(eng.name)} ↗</a>`).join('')}
  </div>
  ${(liveLoading||liveError||livePapers.length)?`<div style="margin-top:12px;padding:12px;border-radius:10px;background:#f4f9f8;border:1px solid #d4e6e2">
   <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>⚡ OpenAlex 实时国际博物馆学最新论文${q?'（关键词：'+e(q)+'）':''}</strong>${livePapers.length?btn('收起论文结果','radar-clear-live'):''}</div>
   ${liveLoading?'<p class="muted" style="margin:0">正在实时连接 OpenAlex 学术库拉取最新发表论文…</p>':''}
   ${liveError?`<p class="muted" style="margin:0">${e(liveError)}</p>`:''}
   ${livePapers.length?`<div class="quote-grid">${livePapers.map(p=>`<div class="auth-card">${tag('实时论文')} ${tag(p.date)}<h4>${e(p.title)}</h4><div class="auth-meta"><span>${e(p.source)} · ${e(p.authors)}</span><a href="${e(p.url)}" target="_blank" rel="noopener">查看论文原文 ↗</a></div></div>`).join('')}</div>`:''}
  </div>`:''}
 </section>
 <section class="panel">
  ${title('博物馆热度排行榜 · 当下最多人关注的展览与话题',`<div class="toolbar" style="margin:0">${btn('2026 全网热门展览与关注榜','rtab:hot',radarTab==='hot')}${btn('本馆评论真实需求热度榜','rtab:public',radarTab==='public')}</div>`)}
  ${radarTab==='hot'
   ? `<div class="rank-list">${hotTopicRank.map((item,idx)=>`<button class="rank-item" data-act="rkw:${e(item.kw.split('：')[0])}"><span class="rank-num ${idx===0?'top1':idx===1?'top2':idx===2?'top3':''}">${idx+1}</span><div class="rank-body"><strong>${e(item.kw)}</strong><small>${e(item.desc)}</small></div><div class="rank-score">${item.score}<br><span style="font-size:11px;font-weight:400;color:#62777d">${e(item.tag)}</span></div></button>`).join('')}</div>`
   : `<div class="rank-list">${publicRank.map((item,idx)=>`<button class="rank-item" data-act="article${item.idx}"><span class="rank-num ${idx===0?'top1':idx===1?'top2':idx===2?'top3':''}">${idx+1}</span><div class="rank-body"><strong>${e(item.kw)}</strong><small>${e(item.desc)}</small></div><div class="rank-score">${fmt(item.count)} 条<br><span style="font-size:11px;font-weight:400;color:#62777d">南大相关 ${fmt(item.nj)}</span></div></button>`).join('')}</div>`
  }
 </section>
 <section class="panel">
  ${title('最新前沿与权威发言 · 2026 前沿展览、学术研究、AI 策展与权威发声',tag('匹配 '+matched.length+' / '+frontierItems.length+' 条'+(frontierUpdatedAt?' · 自动更新 '+frontierUpdatedAt:' · 每日自动抓取就绪')))}
  <div class="city-pills" style="margin-bottom:10px">${FRONTIER_CATS.map(cat=>{
   const cnt=cat==='全部'?frontierItems.length:frontierItems.filter(x=>x.cat===cat).length
   return `<button class="city-pill ${frontierCat===cat?'active':''}" data-act="fcat:${e(cat)}">${e(cat)} (${cnt})</button>`
  }).join('')}</div>
  <div class="quote-grid">${matched.length?matched.map(d=>`<div class="auth-card">${tag(d.cat)} ${tag(d.date)}<h4>${e(d.title)}</h4><p>${e(d.summary)}</p><div class="auth-meta"><span>${e(d.source)}</span><a href="${e(d.url)}" target="_blank" rel="noopener">查看原文 / 展览详情 ↗</a></div></div>`).join(''):`<p class="muted">本地精选前沿库暂无直接匹配条目，请点击上方「🔍 用${e(activeEng.name)}实时搜索」或切换任意搜索引擎直达全网最新结果。</p>`}</div>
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
 if(page==='cities')return cityAllianceView()
 if(page==='radar')return radarView(a)
 if(page==='dna')return dna()
 if(page==='insights')return insightsView(a)
 return filters(a)+(page==='social'?`<section class="panel">${title('小红书 · 高频诉求词云（已过滤停用词）',btn('进入分析 · '+fmt(a.length)+' 条','analysis',true))}${a.length?cloudSVG(countWords(a).words):'暂无关键词'}</section>`: `<section class="panel">${title('已载入 '+fmt(a.length)+' 条评论分析结果',btn('查看需求画像 →','insights',true))}</section>`+scoreGuide())+table(a)
}

const key=()=>'bomi-plan-v3-'+chosen
function render(){
 const h=location.hash.slice(1);const n=nav.find(v=>v[0]===(h==='gov'?'cities':h))||nav[0]
 page=n[0]
 const guideLink=page==='guide'?'':' · <a href="#guide">统计口径与操作指南</a>'
 $('#app').innerHTML=`<aside><a class="brand" href="#overview"><span class="brand-icon">◈</span><span>博觅 <em>BOMI</em><small>MUSERADAR · 中小馆策展工作台</small></span></a><div class="workspace-label">民意感知 → 策展与活动</div><nav>${nav.map(([id,num,t,en])=>`<a href="#${id}" class="${id===page?'active':''}"><span>${num}</span><div>${t}<small>${en}</small></div></a>`).join('')}</nav></aside><div class="shell"><header>工作空间 / ${n[2]}<div class="museum-badge">当前试点：南京大学博物馆 · 支持多馆云端接入</div></header><main><div class="page-heading"><div><div class="eyebrow">BOMI · 中小博物馆观众洞察与体验策划工作台</div><h1>${n[2]}</h1><p>内置小红书样本 · 1,000 条评论 · 127 篇笔记${guideLink}</p></div></div>${body(filter())}</main></div>`
 if(page==='studio'){$('#copy').value=articles[chosen];try{$('#copy').value=localStorage.getItem(key())??articles[chosen]}catch{}}
 if(page==='cities'&&$('#allianceOut'))$('#allianceOut').value=customPlanText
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
 if(ev.isComposing)return
 if(ev.target.id==='query'){
  f.q=ev.target.value.trim();pg=0
  const pos=ev.target.selectionStart;render();$('#query').focus({preventScroll:true});$('#query').setSelectionRange(pos,pos)
 }else if(ev.target.id==='radarQuery'){
  radarQ=ev.target.value
  const pos=ev.target.selectionStart;render();$('#radarQuery').focus({preventScroll:true});$('#radarQuery').setSelectionRange(pos,pos)
 }
})
document.addEventListener('compositionend',ev=>{if(ev.target.id==='query'||ev.target.id==='radarQuery')ev.target.dispatchEvent(new Event('input',{bubbles:true}))})
document.addEventListener('click',async ev=>{
 const link=ev.target.closest('[data-cloud-word]')
 if(link){ev.preventDefault();f.q=link.dataset.cloudWord;return go('analysis')}
 const k=ev.target.closest('[data-act]')?.dataset.act
 if(!k)return
 if(nav.some(n=>n[0]===k))return go(k)
 if(k.startsWith('article')){chosen=+k.slice(7);try{sessionStorage.setItem('nju-active',chosen)}catch{}return go('studio')}
 if(k.startsWith('group')){f.group=groups[+k.slice(5)];f.levels=[3,4,5].filter(l=>!f.levels?.length||f.levels.includes(l));return go('analysis')}
 if(k.startsWith('level')||k==='high'){f.levels=k==='high'?[3,4,5].filter(l=>!f.levels?.length||f.levels.includes(l)):[+k.slice(5)];return go('analysis')}
 if(k.startsWith('cityzone:')){cityZone=k.slice(9);return render()}
 if(k.startsWith('city:')){selectCityById(k.slice(5));return render()}
 if(k==='city-search'){const inp=$('#cityQuery');runCitySearch(inp?inp.value:cityQuery);return render()}
 if(k.startsWith('toggle-m:')){const nm=k.slice(9);const hasM=selectedMuseums.includes(nm)||selectedArtifactKeys.some(ak=>ak.startsWith(nm+'||'));if(hasM){selectedMuseums=selectedMuseums.filter(x=>x!==nm);selectedArtifactKeys=selectedArtifactKeys.filter(ak=>!ak.startsWith(nm+'||'))}else{selectedMuseums=[...selectedMuseums,nm]}if(customPlanText)syncPlanText();return render()}
 if(k==='step2-toggle'){step2Enabled=!step2Enabled;return render()}
 if(k.startsWith('artcat:')){artifactCat=k.slice(7);return render()}
 if(k.startsWith('toggle-a:')){const ak=k.slice(9);selectedArtifactKeys=selectedArtifactKeys.includes(ak)?selectedArtifactKeys.filter(x=>x!==ak):[...selectedArtifactKeys,ak];if(customPlanText)syncPlanText();return render()}
 if(k==='art-sel-cat'){const all=getCityArtifacts(activeCity);const shown=artifactCat==='全部品类'?all:all.filter(a=>a.cat===artifactCat);selectedArtifactKeys=Array.from(new Set([...selectedArtifactKeys,...shown.map(artKey)]));if(customPlanText)syncPlanText();return render()}
 if(k==='art-sel-none'){selectedArtifactKeys=[];if(customPlanText)syncPlanText();return render()}
 if(k==='city-sel-all'){const shown=cityZone==='全部'?activeCity.museums:activeCity.museums.filter(x=>x.zone===cityZone);selectedMuseums=Array.from(new Set([...selectedMuseums,...shown.map(m=>m.name)]));if(customPlanText)syncPlanText();return render()}
 if(k==='city-sel-none'){selectedMuseums=[];selectedArtifactKeys=[];customPlanText='';return render()}
 if(k.startsWith('amode:')){allianceMode=k.slice(6);if(customPlanText)syncPlanText();return render()}
 if(k.startsWith('abudget:')){allianceBudget=k.slice(8);if(customPlanText)syncPlanText();return render()}
 if(k==='gen-alliance'){const {pickedMuseums,pickedArts}=getEffectiveSelection();if(!pickedMuseums.length){notify('请先在 STEP 1 勾选至少一座博物馆（或展开 STEP 2 勾选文物）');return}syncPlanText();render();notify(pickedArts.length?('已生成方案：'+pickedMuseums.length+' 座馆 · '+pickedArts.length+' 件文物'):('已生成方案：'+pickedMuseums.length+' 座馆（未限定具体文物）'));return}
 if(k==='copy-alliance'){const el=$('#allianceOut');if(el){try{await navigator.clipboard.writeText(el.value);notify('已复制定制联策方案')}catch{el.select();notify('请手动复制方案正文')}}return}
 if(k==='dl-alliance'){const el=$('#allianceOut');if(el)download('博觅-'+activeCity.name+'-定制联策方案.txt',el.value);return}
 if(k.startsWith('rtab:')){radarTab=k.slice(5);return render()}
 if(k.startsWith('reng:')){radarEngine=k.slice(5);return render()}
 if(k.startsWith('fcat:')){frontierCat=k.slice(5);return render()}
 if(k.startsWith('rkw:')){radarQ=k.slice(4);return render()}
 if(k==='radar-go'){const inp=$('#radarQuery');const q=(inp?inp.value:radarQ).trim();radarQ=q;const eng=SEARCH_ENGINES.find(x=>x.id===radarEngine)||SEARCH_ENGINES[0];window.open(eng.build(q||'2026 博物馆 前沿展览 研究'),'_blank','noopener');return render()}
 if(k==='radar-openalex'){const inp=$('#radarQuery');radarQ=(inp?inp.value:radarQ).trim();fetchLivePapers(radarQ);return}
 if(k==='radar-clear-live'){livePapers=[];liveError='';return render()}
 if(k==='radar-clear'){radarQ='';livePapers=[];liveError='';return render()}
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
document.addEventListener('keydown',ev=>{
 if(ev.key==='Enter'&&ev.target&&ev.target.id==='cityQuery'){ev.preventDefault();runCitySearch(ev.target.value);render()}
})
render()

document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='radarQuery'){ev.preventDefault();const q=ev.target.value.trim();radarQ=q;const eng=SEARCH_ENGINES.find(x=>x.id===radarEngine)||SEARCH_ENGINES[0];window.open(eng.build(q||'2026 博物馆 前沿展览 研究'),'_blank','noopener');render()}})
