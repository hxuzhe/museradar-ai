import rows from './case-data.js'
import articles from './articles.js'
import {museum,resources} from './data.js'
import {countWords,cloudSVG} from './wordcloud.js'
import {scoreGuide} from './catalog-ui.js'
const $=s=>document.querySelector(s)
const e=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const groups=['历史文化','参观障碍与预约','亲子教育与研学','工艺与古代科技','摄影与空间体验','周末休闲','文创与收藏']
const focus=['从国宝流传讲到校园考古','讲清入校、展厅和展期','从汉代厨房引出亲子问答','从材料与制作讲古人的技术','给校园照片配一段六朝故事','按开放日安排半天看展','把器物纹样带进日常生活']
const related=[[0,7,9],[0,9],[5,3,4],[4,8,0],[7,6],[6,4],[0,7]]
const levels=['','证据不足或排斥','泛兴趣或回顾','具体好奇','意愿或条件咨询','具体计划或行动']
const nav=[['overview','◈','任务总览','Overview'],['social','01','小红书评论','Comments'],['analysis','02','分析与五级筛选','Analyze'],['insights','03','需求画像','Audiences'],['studio','04','宣传方案','Marketing'],['dna','▧','博物馆知识库','Museum DNA'],['guide','?','操作指南','Guide']]
let f={},pg=0,chosen=0,page
try{chosen=Number(sessionStorage.getItem("nju-active"))||0;if(!articles[chosen])chosen=0}catch{}
const btn=(label,act,primary=false)=>`<button data-act="${act}" class="${primary?'primary':''}">${e(label)}</button>`
const title=(t,right='')=>`<div class="panel-title"><h3>${e(t)}</h3>${right}</div>`
const tag=t=>`<span class="tag">${e(t)}</span>`
const names=ids=>ids.map(i=>resources[i].name).join('、')
const topic=r=>groups[r.g]||'未归类'
const match=r=>r.nj&&r.ids.length?'本馆相关且提及藏品':'未确认直接匹配'
const filter=()=>rows.filter(r=>(!f.q||[r.id,r.text,r.title].some(s=>s.includes(f.q)))&&(!f.group||topic(r)===f.group)&&(!f.mood||f.mood===r.mood)&&(!f.scope||r.nj===(f.scope==='南大相关讨论'))&&(!f.match||f.match===match(r))&&(!f.from||r.date>=f.from)&&(!f.to||r.date<=f.to)&&(!f.levels?.length||f.levels.includes(r.level)))
const members=(a,i)=>a.filter(r=>r.g===i&&r.level>=3)
function select(key,label,opts){return `<select aria-label="${label}" data-key="${key}"><option value="">${label}</option>${opts.map(o=>`<option ${f[key]===o?'selected':''}>${o}</option>`).join('')}</select>`}
function filters(a){return `<section class="panel">${title('当前范围 · '+a.length+' / '+rows.length+' 条',btn('清除所有筛选','clear'))}<div class="filters"><input id="query" placeholder="搜索评论、编号或笔记" value="${e(f.q)}">${select('group','全部主题',[...groups,'未归类'])}${select('scope','全部样本',['南大相关讨论','其他及未确认'])}${select('mood','全部情绪',['正面','中性','负面','混合'])}${select('match','全部资源',['本馆相关且提及藏品','未确认直接匹配'])}${['from','to'].map((k,i)=>`<label>${i?'截止':'开始'}日期<input data-key="${k}" type="date" value="${e(f[k])}"></label>`).join('')}</div><div class="level-filters">${levels.slice(1).map((l,i)=>`<label class="level-chip"><input type="checkbox" value="${i+1}" ${f.levels?.includes(i+1)?'checked':''}>${i+1} 级 · ${l}</label>`).join('')}</div></section>`}
function cards(a){return `<div class="casecards">${groups.map((g,i)=>{
 const list=members(a,i).sort((a,b)=>b.level-a.level)
 if(!list.length)return ''
 return `<section class="panel">${tag(list.length+' 条 · 其中南大相关 '+list.filter(r=>r.nj).length+' 条')}<h3>${g}</h3><p>${focus[i]}</p><blockquote>${e(list[0].text.slice(0,105))}</blockquote><p>选题关联馆藏 · ${names(related[i])}</p><div class="toolbar">${btn('查看评论','group'+i)}${btn('打开宣传方案','article'+i,true)}</div></section>`
}).join('')||'<p>当前范围没有三级及以上评论，可清除筛选查看全部画像。</p>'}</div>`}
function overview(a){return `<section class="hero"><div><span class="tag light">南京大学博物馆 · 小红书专题</span><h2>从观众的提问里，<br>找到下一篇选题。</h2><p>阅读原文，了解参观意愿，再为不同群体选择宣传文章。</p>${btn('开始分析 →','analysis',true)}</div><div class="radar-art"><div class="orbit o1"></div><div class="orbit o2"></div><div class="orbit o3"></div><b>◈</b><span class="radar-label l1">评论证据</span><span class="radar-label l2">需求画像</span><span class="radar-label l3">宣传文章</span></div></section><div class="kpis">${[['范围内评论',a.length,'social'],['三级及以上',a.filter(r=>r.level>=3).length,'high'],['有效需求主题',groups.filter((_,i)=>members(a,i).length).length,'insights'],['全文库文章',articles.length,'studio']].map(([t,n,k])=>`<button class="kpi" data-act="${k}"><span>${t} ↗</span><strong>${n}</strong></button>`).join('')}</div>${Object.keys(f).length?btn('清除跨页筛选','clear'):''}<section class="panel">${title('参观需求分布','点击等级查看评论')}${levels.slice(1).map((l,i)=>{const n=a.filter(r=>r.level===i+1).length;return `<button class="barrow" data-act="level${i+1}">${i+1} 级 · ${l}<span><i style="width:${100*n/(a.length||1)}%;background:${['#dc6666','#dc6666','#edb43c','#edb43c','#009681'][i]}"></i></span>${n} 条</button>`}).join('')}</section>${cards(a)}`}
function table(a){
 const raw=page==='social'
 const max=Math.max(1,Math.ceil(a.length/25));pg=Math.min(pg,max-1)
 return `<section class="panel">${title(raw?'原始评论':'评论与判断依据',btn('导出筛选结果','export'))}<div class="table-wrap"><table><thead><tr><th>日期 / 编号</th><th>原始评论与笔记</th>${raw?'':'<th>需求 / 情绪</th><th>主题与依据</th>'}</tr></thead><tbody>${a.slice(pg*25,pg*25+25).map(r=>`<tr><td>${r.date}<br>${r.id}<br>${tag(r.nj?'南大相关':'其他及未确认')}</td><td style="min-width:260px">${!raw&&r.evidence?e(r.text).replace(e(r.evidence),()=>'<mark>'+e(r.evidence)+'</mark>'):e(r.text)}<p class="muted">笔记 ${r.note} · ${e(r.title||'无标题')}</p></td>${raw?'':`<td><span class="opportunity-score">${r.level} 级<span class="opportunity-bar ${r.level<3?'red':r.level<5?'yellow':'green'}"></span></span><br>${r.mood}</td><td style="min-width:165px">${tag(topic(r))}<p>${r.reason}</p>${e(r.tag)} ${r.ids.length?'提及 '+names(r.ids):''}</td>`}</tr>`).join('')}</tbody></table></div>${a.length?'':'没有符合条件的评论。'}<div class="toolbar">${pg?btn('上一页','prev'):''} 第 ${pg+1} / ${max} 页 ${pg+1<max?btn('下一页','next'):''}</div></section>`}
function studio(a){
 const i=chosen
 return `<section class="panel"><div class="toolbar">${groups.map((g,j)=>btn(g,'article'+j,i===j)).join('')}</div><p>${focus[i]} · 当前筛选中有 ${members(a,i).length} 条三级及以上评论。切换筛选不会改写文章。</p><p>关联馆藏 · ${names(related[i])}</p></section><section class="panel">${title('小红书 · 宣传长文',tag('第 '+(i+1)+' / 7 篇'))}<textarea id="copy" aria-label="文章正文"></textarea><div class="toolbar">${btn('复制全文','copy',true)}${btn('保存到本机','save')}${btn('导出文章','download')}${btn('恢复原稿','reset')}</div><p class="muted">编辑后请保存。发布前请核实展品状态、校园通行与开放时间。 <a href="https://museum.nju.edu.cn/" target="_blank" rel="noopener">馆方公告 ↗</a></p></section>`
}
function dna(){return `<section class="panel"><h2>${museum.name}</h2><p>${museum.address}</p><p>${museum.intro}</p><p>${museum.booking}</p><a href="${museum.sourceUrl}">馆方官网 ↗</a></section><div class="casecards">${resources.map(r=>`<section class="panel">${tag(r.era)}<h3>${r.name}</h3><p>${r.intro}</p><a href="${r.sourceUrl}" target="_blank" rel="noopener">馆藏资料 ↗</a></section>`).join('')}</div>`}
const guide=`<section class="panel"><h2>从评论到宣传文章</h2><p>① 小红书评论收录 127 篇笔记下的 1,000 条精选评论，点击词云查看原句。样本经需求倾向初筛，不能估算整体受众比例。</p><p>② 分析页按等级、情绪、主题或时间筛选。结果由文本规则事先整理，黄色高亮显示判断线索，可能误判。分数反映发言时的意愿，不能当成到馆概率。</p><p>③ 需求画像仅统计三级及以上评论。每条取一个主要主题。南大相关由笔记与原文关键词识别，外馆讨论只作选题参考。直接匹配要求南大语境且原文提及藏品，文章关联馆藏为编辑推荐。</p><p>④ 点击群体下的「打开宣传方案」阅读对应文章。七篇原稿均可编辑、保存、复制及导出。草稿只保存于当前浏览器。</p><p>无需账号和模型。旧版工作空间与本案例分开，已有数据不被覆盖。</p></section>`

let loading=false, loadTimer
function loadResults(){
 clearTimeout(loadTimer)
 loading=filter().length>0
 render()
 if(loading)loadTimer=setTimeout(()=>{
   loading=false
   if(page==='analysis')render()
 },1250)
}
function enter(){
 clearTimeout(loadTimer)
 loading=false
 if(location.hash==='#analysis')loadResults()
 else render()
}
function body(a){
 if(page==='analysis'&&loading)return `<section class="panel result-load" role="status" aria-live="polite"><h3>正在加载 ${a.length} 条评论的分析结果</h3><div><i></i></div><p>需求等级 · 情绪 · 原文证据</p></section>`

 if(page==='overview')return overview(a)
 if(page==='studio')return studio(a)
 if(page==='guide')return guide
 if(page==='dna')return dna()
 if(page==='insights')return filters(a)+`<div class="notice">当前范围中 ${a.filter(r=>r.level>=3).length} 条三级及以上评论，归为 ${groups.filter((_,i)=>members(a,i).length).length} 类需求。外馆样本仅供选题参考。</div>`+cards(a)
 return filters(a)+(page==='social'?`<section class="panel">${title('小红书 · 评论词云',btn('开始分析 · '+a.length+' 条','analysis',true))}${a.length?cloudSVG(countWords(a).words):'暂无关键词'}</section>`: `<section class="panel">${title('已加载 '+a.length+' 条分析结果',btn('重新加载','reload'))}</section>`+scoreGuide()+`<div class="notice">按评论当时的表达分级，点击「需求画像」查看三级及以上主题。 ${btn('需求画像 →','insights')}</div>`)+table(a)
}
const key=()=>'nju-article-v1-'+chosen
function render(){
 const n=nav.find(v=>v[0]===location.hash.slice(1))||nav[0]
 page=n[0]
 $('#app').innerHTML=`<aside><a class="brand" href="#overview"><span class="brand-icon">◈</span><span>MuseRadar <em>AI</em><small>AUDIENCE INTELLIGENCE</small></span></a><div class="workspace-label">需求发现 → 宣传内容</div><nav>${nav.map(([id,num,t,en])=>`<a href="#${id}" class="${id===page?'active':''}"><span>${num}</span><div>${t}<small>${en}</small></div></a>`).join('')}</nav></aside><div class="shell"><header>工作空间 / ${n[2]}<div>南京大学博物馆</div></header><main><div class="page-heading"><div><div class="eyebrow">MUSERADAR / AUDIENCE INTELLIGENCE</div><h1>${n[2]}</h1><p>小红书 · 1,000 条精选评论 · 127 篇笔记 · <a href="#guide">统计口径与操作指南</a></p></div></div>${body(filter())}</main></div>`
 if(page==='studio'){$('#copy').value=articles[chosen];try{$('#copy').value=localStorage.getItem(key())??articles[chosen]}catch{}}
}
function go(p){pg=0;if(p===page)render();else location.hash=p;scrollTo(0,0)}
onhashchange=()=>{pg=0;enter();scrollTo(0,0)}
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
 if(k==='reload')return loadResults()
 if(nav.some(n=>n[0]===k))return go(k)
 if(k.startsWith('article')){chosen=+k.slice(7);try{sessionStorage.setItem('nju-active',chosen)}catch{}return go('studio')}
 if(k.startsWith('group')){f.group=groups[+k.slice(5)];f.levels=[3,4,5].filter(l=>!f.levels?.length||f.levels.includes(l));return go('analysis')}
 if(k.startsWith('level')||k==='high'){f.levels=k==='high'?[3,4,5].filter(l=>!f.levels?.length||f.levels.includes(l)):[+k.slice(5)];return go('analysis')}
 if(k==='clear'){f={};pg=0;return render()}
 if(['next','prev'].includes(k)){pg+=k==='next'?1:-1;render();$('.table-wrap').scrollIntoView({block:'start'});return}
 if(k==='export')return download('评论分析.json',JSON.stringify(filter().map(r=>({...r,topic:topic(r),exhibits:names(r.ids)})),null,2))
 try{
 if(k==='copy'){await navigator.clipboard.writeText($('#copy').value);notify('已复制全文')}
 if(k==='download')download(groups[chosen]+'.txt',$('#copy').value)
 if(k==='save'){localStorage.setItem(key(),$('#copy').value);notify('已保存至此浏览器')}
 if(k==='reset'&&confirm('用原稿替换本机草稿？')){localStorage.removeItem(key());render()}
 }catch{$('#copy').select();notify('浏览器限制了此操作，请手动复制或导出')}
})
enter()
