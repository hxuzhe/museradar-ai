import rows from './case-data.js'
import articles, {plans} from './articles.js'
import {museum,resources} from './data.js'
import {countWords,cloudSVG} from './wordcloud.js'
import {scoreGuide} from './catalog-ui.js'
import {NATIONAL_BASELINE,CITIES,findCity} from './cities.js'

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
 ['radar','06','学界热点与权威雷达','Trend Radar'],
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
  ${title('完整可编辑策展文本（展览起语 · 分单元策展大纲 · 历史文学结语 · 宣发稿）',tag('方案 '+(i+1)+' / 7'))}
  <textarea id="copy" aria-label="完整策划案正文"></textarea>
  <div class="toolbar">${btn('复制完整方案','copy',true)}${btn('保存到本机','save')}${btn('导出方案 (.txt)','download')}${btn('恢复专业原稿','reset')}</div>
  <p class="muted">馆员可直接在此审核、修改并导出落地文档。发布前请核实最新展品排期、入校通行与开放时间。 <a href="https://museum.nju.edu.cn/" target="_blank" rel="noopener">馆方公告 ↗</a></p>
 </section>`
}


let cityQuery='', activeCity=CITIES[0], cityMatches=[], cityZone='全部'

function selectCityById(id){
 const found=CITIES.find(c=>c.id===id)
 if(found){activeCity=found;cityMatches=[];cityZone='全部';cityQuery=found.id==='suzhou'?'':found.name}
}
function runCitySearch(q){
 cityQuery=q
 const res=findCity(q)
 activeCity=res.city
 cityMatches=res.matches
 cityZone='全部'
}

function cityAllianceView(){
 const c=activeCity
 const zones=c.zones||['全部']
 const shown=cityZone==='全部'?c.museums:c.museums.filter(x=>x.zone===cityZone)
 const nchaUrl='https://www.baidu.com/s?wd='+encodeURIComponent('site:ncha.gov.cn '+c.name+' 备案博物馆')
 const cmaUrl='https://www.baidu.com/s?wd='+encodeURIComponent('site:chinamuseum.org.cn '+c.name+' 博物馆')
 const matchStrip=cityMatches.length>1?`<div class="city-pills"><span style="font-size:12px;color:#4f686d">同省/区域匹配城市：</span>${cityMatches.map(m=>`<button class="city-pill ${m.id===c.id?'active':''}" data-act="city:${m.id}">${e(m.name)} · ${e(m.total)}</button>`).join('')}</div>`:''
 return `<div class="city-search-panel">
  <div class="city-search-row">
   <input id="cityQuery" placeholder="输入全国任意城市或省份检索方案，如：苏州、南京、北京、上海、杭州、西安、成都、武汉、广州、重庆、洛阳、郑州、景德镇、泉州…" value="${e(cityQuery)}">
   ${btn('检索并生成方案','city-search',true)}
   ${c.id!=='suzhou'?btn('切回苏州（PPT 演示默认）','city:suzhou'):''}
  </div>
  <div class="city-pills">
   <span style="font-size:12px;color:#4f686d;font-weight:600">已核验重点城市（12 城）：</span>
   ${CITIES.map(m=>`<button class="city-pill ${m.id===c.id?'active':''}" data-act="city:${m.id}">${e(m.name)}${m.badge?' ★':''} · ${e(m.total)}</button>`).join('')}
  </div>
  ${matchStrip}
  <div class="city-meta-bar">
   <span>全国基线：备案博物馆 <b>${NATIONAL_BASELINE.total}</b>（免费开放率 ${NATIONAL_BASELINE.freeRate} · 年接待 ${NATIONAL_BASELINE.visits}） · 支持全国任意地级市即时检索</span>
   <div class="city-meta-links">
    <a href="${nchaUrl}" target="_blank" rel="noopener">国家文物局查「${e(c.name)}」名录 ↗</a>
    <a href="${cmaUrl}" target="_blank" rel="noopener">中博协查「${e(c.name)}」动态 ↗</a>
   </div>
  </div>
 </div>
 <div class="gov-banner"><strong>${e(c.name)}市备案博物馆联策与分流方案${c.badge?'（'+e(c.badge)+'）':c.isDynamic?'（全国通用联策引擎实时推演）':'（已核验实证城市库）'}</strong>：${e(c.banner)}<br><span style="font-size:12.5px;color:#43635f">数据来源：${e(c.source)}</span></div>
 <div class="insight-summary">
  <div class="insight-stat"><small>${e(c.name)}备案博物馆规模</small><strong>${e(c.total)}</strong></div>
  <div class="insight-stat"><small>头部溢流核心馆</small><strong style="font-size:15px;line-height:1.45">${e(c.headMuseum)}</strong></div>
  <div class="insight-stat"><small>中小馆赋能示范</small><strong>${c.museums.length} 座${c.isDynamic?'类目':'代表馆'}</strong></div>
  <div class="insight-stat"><small>智能撮合跨馆联展</small><strong>${c.alliances.length} 组方案</strong></div>
 </div>
 <section class="panel">
  ${title(c.name+'代表中小馆 · 民意痛点与博觅赋能矩阵','按片区/类型筛选查看赋能方案')}
  <div class="toolbar">${zones.map(z=>btn(z,'cityzone:'+z,cityZone===z)).join('')}</div>
  <div class="gov-grid">${shown.map(m=>`<div class="gov-card ${m.tone}">${tag(m.zone)} ${tag(m.type)}<h4>${e(m.name)}</h4><div class="gov-stat">${e(m.stats)} · 需求唤醒潜力指数 <b>${m.heat}</b></div><div class="gov-row"><b>识别痛点：</b>${e(m.pain)}</div><div class="gov-row"><b>博觅赋能：</b>${e(m.action)}</div></div>`).join('')}</div>
 </section>
 <section class="panel">
  ${title(c.name+' · 跨馆联展与“大馆帮小馆”智能撮合方案',tag('落实“十五五”中小博物馆提升计划'))}
  <div class="alliance-grid">${c.alliances.map(al=>`<div class="alliance-card">${tag(al.tag)}<h4>${e(al.title)}</h4><p>${e(al.desc)}</p><p class="muted"><strong>预期协同成效：</strong>${e(al.impact)}</p></div>`).join('')}</div>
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

let radarQ='', radarTab='academic'
const academicRank=[
 {kw:'中小博物馆提升',score:98,tag:'政策核心',desc:'“十五五”国家文物局重点计划，覆盖全国 6,000+ 座中小馆'},
 {kw:'联结世界的桥梁',score:95,tag:'国际共识',desc:'2026 年 5·18 国际博物馆日主题（ICOM 80 周年），强调多元倾听'},
 {kw:'数字策展',score:93,tag:'技术前沿',desc:'2026 国博年度热词：从硬件堆砌转向以观众为中心的参与式策展'},
 {kw:'博物馆疗愈',score:91,tag:'人群新潮',desc:'2026 国博年度热词：都市高压青年的静音慢观展与情绪价值'},
 {kw:'出片式观展',score:88,tag:'学界热议',desc:'如何将年轻人浅层打卡拍照转化为有学术根基的深度文化共鸣'},
 {kw:'博物馆沉浸式叙事',score:85,tag:'体验升级',desc:'以故事感、生活史与多感官体验重构中小馆传统展板语言'},
 {kw:'数字孪生博物馆',score:82,tag:'智慧底座',desc:'文物预防性保护与虚实融合映射，需兼顾基层馆轻量化成本'},
 {kw:'藏品规范管理',score:79,tag:'治理底线',desc:'夯实基层藏品数字化档案，支撑一馆一知识库与跨馆联展'}
]
const authorityDocs=[
 {source:'国家文物局 · 国新办新闻发布会',date:'2026-10-20',tag:'权威发言',speaker:'国家文物局副局长 邓超',
  title:'“十五五”启动《全国中小博物馆提升计划》，推动 6,000 余座中小馆系统赋能',
  summary:'明确通过政策倾斜与资源下沉，使中小博物馆从“边缘补缺”转向“系统赋能”，补齐公共文化服务体系短板，实现博物馆网络更广覆盖与结构均衡。',
  kws:'中小博物馆提升 十五五 邓超 国家文物局 6000 系统赋能 政策',
  url:'https://xinwen.bjd.com.cn/content/s6ad72cabe4b039a8e2f28f90.html'},
 {source:'中国国家博物馆 × 全国科技名词委',date:'2026-11-24',tag:'学科热词',speaker:'联合权威发布',
  title:'2026 年度博物馆学学科前沿热词正式发布',
  summary:'“中小博物馆提升、联结世界的桥梁、藏品规范管理、数字策展、出片式观展、博物馆沉浸式叙事、数字孪生博物馆、博物馆疗愈”八大热词入选，直指参与式策展与情绪价值转化。',
  kws:'中小博物馆提升 数字策展 出片式观展 博物馆疗愈 沉浸式叙事 数字孪生 藏品规范管理 国博 热词',
  url:'https://www.chnmuseum.cn/zx/gbxw/202611/t20261124_283670.shtml'},
 {source:'国际博物馆协会（ICOM） / 中国博物馆协会',date:'2026-05-18',tag:'国际主题',speaker:'2026 国际博物馆日',
  title:'“博物馆：联结世界的桥梁”（Museums Uniting a Divided World）',
  summary:'值国际博协成立 80 周年之际，强调博物馆作为包容性公共空间的核心使命——让普通人多元的声音得以被倾听，减少文化享有上的不平等。',
  kws:'联结世界的桥梁 ICOM 国际博物馆日 包容 多元 倾听 观众',
  url:'https://www.chinamuseum.org.cn/cma/detailss.html?id=18&contentId=14564'},
 {source:'中国博物馆协会 · 学术研讨会',date:'2026',tag:'AI 伦理共识',speaker:'“新时代博物馆的文化使命与创新服务”研讨会',
  title:'文博学界共识：生成式 AI 须严守伦理边界，警惕“技术炫技”',
  summary:'学界强调人工智能应用于博物馆策展与社教服务时，必须尊重学术规范与历史厚重感，坚持人机协同，不能让算法生成凌驾于专业馆员把关之上。',
  kws:'AI 伦理 生成式人工智能 技术炫技 人机协同 学术规范 数字策展',
  url:'https://www.chinamuseum.org.cn/cma/detail.html?id=11&contentId=14440'},
 {source:'文化和旅游部 · 统计公报',date:'2026',tag:'权威统计',speaker:'2025 年文化和旅游发展统计公报',
  title:'全国博物馆年办展 3.2 万个、接待观众 16.4 亿人次（同比增长 6.2%）',
  summary:'在 16.4 亿人次观展热潮背后，国家一级馆仅占全国备案馆不足 5%，大量中小博物馆亟需低成本观众洞察工具以承接“博物馆热”。',
  kws:'16.4亿 统计公报 博物馆热 展览 客流 中小博物馆',
  url:'https://www.chinamuseum.org.cn/cma/detail.html?contentId=14694&id=13'},
 {source:'苏州市统计局 & 江苏省文物局',date:'2026-04 / 2026-11',tag:'地方实践',speaker:'苏州 50 座备案博物馆最新动态',
  title:'苏州全市备案博物馆达 50 座，2026 年 11 月平望酱文化博物馆新获备案',
  summary:'展现地市级“百馆之城”既有头部顶流（苏博）、又有高密度姑苏非遗馆群与吴江平望酱文化馆等非国有新馆的真实生态，为博觅区域试点提供样本。',
  kws:'苏州 50座 平望酱文化博物馆 统计公报 备案 非国有 中小博物馆提升',
  url:'https://tjgb.hongheiku.com/djs/69636.html'}
]

function radarView(a){
 const q=radarQ.trim()
 const enc=encodeURIComponent(q||'中小博物馆提升 2026 博物馆学热点')
 const matched=authorityDocs.filter(d=>!q||[d.title,d.summary,d.speaker,d.source,d.kws,d.tag].some(s=>s.toLowerCase().includes(q.toLowerCase())))
 const publicRank=groups.map((g,i)=>{
  const list=members(a,i)
  return {idx:i,kw:g,count:list.length,nj:list.filter(r=>r.nj).length,desc:focus[i]}
 }).sort((x,y)=>y.count-x.count)

 return `<section class="panel">
  ${title('实时检索 · 博物馆学界热点与权威发言',tag('站内权威库即时筛选 + 外源实时直达'))}
  <div class="radar-search-box">
   <input id="radarQuery" placeholder="输入关键词实时检索，如：中小博物馆、博物馆疗愈、数字策展、AI 伦理、邓超…" value="${e(radarQ)}">
   ${q?btn('清空检索','radar-clear'):''}
  </div>
  <div class="radar-ext-bar">
   <span>一键全网实时检索权威源：</span>
   <a href="https://www.baidu.com/s?wd=${encodeURIComponent('site:ncha.gov.cn '+(q||'中小博物馆'))}" target="_blank" rel="noopener">国家文物局实时搜 ↗</a>
   <a href="https://www.baidu.com/s?wd=${encodeURIComponent('site:chinamuseum.org.cn '+(q||'博物馆 2026'))}" target="_blank" rel="noopener">中国博物馆协会实时搜 ↗</a>
   <a href="https://www.baidu.com/s?wd=${encodeURIComponent('site:chnmuseum.cn '+(q||'博物馆学 热词'))}" target="_blank" rel="noopener">国家博物馆实时搜 ↗</a>
   <a href="https://kns.cnki.net/kns8s/defaultresult/index?kw=${enc}" target="_blank" rel="noopener">中国知网学术实时搜 ↗</a>
  </div>
 </section>
 <section class="panel">
  ${title('博物馆热度排行榜（点击热词联动下方权威解读）',`<div class="toolbar" style="margin:0">${btn('2026 学界前沿热词榜','rtab:academic',radarTab==='academic')}${btn('公众真实需求热度榜','rtab:public',radarTab==='public')}</div>`)}
  ${radarTab==='academic'
   ? `<div class="rank-list">${academicRank.map((item,idx)=>`<button class="rank-item" data-act="rkw:${e(item.kw)}"><span class="rank-num ${idx===0?'top1':idx===1?'top2':idx===2?'top3':''}">${idx+1}</span><div class="rank-body"><strong>${e(item.kw)}</strong><small>${e(item.desc)}</small></div><div class="rank-score">${item.score}<br><span style="font-size:11px;font-weight:400;color:#62777d">${e(item.tag)}</span></div></button>`).join('')}</div>`
   : `<div class="rank-list">${publicRank.map((item,idx)=>`<button class="rank-item" data-act="article${item.idx}"><span class="rank-num ${idx===0?'top1':idx===1?'top2':idx===2?'top3':''}">${idx+1}</span><div class="rank-body"><strong>${e(item.kw)}</strong><small>${e(item.desc)}</small></div><div class="rank-score">${fmt(item.count)} 条<br><span style="font-size:11px;font-weight:400;color:#62777d">南大相关 ${fmt(item.nj)}</span></div></button>`).join('')}</div>`
  }
 </section>
 <section class="panel">
  ${title('权威发言与政策共识速查（已核验原文出处）',tag('匹配 '+matched.length+' / '+authorityDocs.length+' 条'))}
  <div class="quote-grid">${matched.length?matched.map(d=>`<div class="auth-card">${tag(d.tag)} ${tag(d.date)}<h4>${e(d.title)}</h4><p>${e(d.summary)}</p><div class="auth-meta"><span>${e(d.source)} · ${e(d.speaker)}</span><a href="${d.url}" target="_blank" rel="noopener">查看官方原文 ↗</a></div></div>`).join(''):'<p class="muted">本地权威库暂无直接匹配条目，可点击上方「国家文物局 / 知网学术实时搜」一键检索全网最新动态。</p>'}</div>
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
 if(k.startsWith('rtab:')){radarTab=k.slice(5);return render()}
 if(k.startsWith('rkw:')){radarQ=k.slice(4);return render()}
 if(k==='radar-clear'){radarQ='';return render()}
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
