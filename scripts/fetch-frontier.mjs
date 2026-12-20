import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../dist/frontier-data.json');
const UA = 'Mozilla/5.0 (compatible; MuseRadar-BOMI/1.0; +https://github.com/hxuzhe/museradar-ai)';

const BASELINE_ITEMS = [
  {
    cat: '前沿展览',
    date: '2026-01',
    source: '上海博物馆 / 国家文物局官网',
    title: '上海博物馆《世界树之巅：美洲古代文明大展》与 6,000㎡ 沉浸式 VR 空间',
    summary: '继古埃及大展后，上博 2026 年汇聚超千件中南美洲文物，首次腾出整座人民广场馆打造单一文明 IP，并配套《雨林探秘：玛雅大冒险》《飞越马丘比丘》两场 VR 沉浸式体验。',
    kws: '世界树之巅 美洲古代文明 上海博物馆 沉浸式 VR 特展 玛雅 印加',
    url: 'http://www.ncha.gov.cn/art/2026/1/31/art_723_201035.html'
  },
  {
    cat: '前沿展览',
    date: '2026-02',
    source: '中博热搜榜 · 全国热门展览推介',
    title: '中博热搜榜爆款双样本：国博《双星耀世》与苏州吴文化博物馆《纹章九州》',
    summary: '头部大馆以三星堆—金沙超级 IP 领跑，而地方馆吴文化博物馆凭借《纹章九州——中国古代的纹饰和纹样》跻身全国热搜前列，证明中小馆以精致母题切入同样能出圈。',
    kws: '三星堆 金沙 双星耀世 纹章九州 吴文化博物馆 苏州 爆款 展览 热搜榜',
    url: 'https://exp.taoart.com/exponent/exhibit/rank-list.htm'
  },
  {
    cat: '前沿展览',
    date: '2026-05-18',
    source: '国家文物局指导 · 中国博物馆协会',
    title: '第二十三届（2025年度）全国博物馆十大陈列展览精品推介名单揭晓',
    summary: '2026 年国际博物馆日中国主会场正式公布全国十大陈列展览精品，集中呈现当代中国博物馆在叙事结构、跨界合作与中小馆在地表达上的最高策展水准。',
    kws: '十大陈列展览精品 2026 国际博物馆日 策展 获奖 国家文物局',
    url: 'https://www.chinamuseum.org.cn/cma/detail.html?id=12&contentId=14634'
  },
  {
    cat: '前沿展览',
    date: '2026-01',
    source: '上海博物馆东馆 · 跨界与书画大展',
    title: '文学与书画双线突破：《从莎士比亚到 J.K. 罗琳》&《八大山人诞辰 400 周年大展》',
    summary: '上博携手英国国家肖像馆首次推出 82 位英国作家肖像与手迹展（含《哈利·波特》注释手稿），岁末更集结全球 20 余家机构呈现史上最大规模八大山人书画展。',
    kws: '八大山人 莎士比亚 哈利波特 上海博物馆 书画 文学 跨界 展览',
    url: 'https://www.jfdaily.com/news/detail?id=1059141'
  },
  {
    cat: '学术研究',
    date: '2026-11-24',
    source: '中国国家博物馆 × 全国科技名词委',
    title: '2026 年度博物馆学学科前沿热词正式发布（八大前沿方向）',
    summary: '“中小博物馆提升、联结世界的桥梁、藏品规范管理、数字策展、出片式观展、博物馆沉浸式叙事、数字孪生博物馆、博物馆疗愈”入选，标志着学界从“以物为中心”加速转向“以观众体验为中心”。',
    kws: '博物馆学 前沿热词 数字策展 博物馆疗愈 出片式观展 沉浸式叙事 数字孪生 国博 研究',
    url: 'https://www.chnmuseum.cn/zx/gbxw/202611/t20261124_283670.shtml'
  },
  {
    cat: '学术研究',
    date: '2026-03-18',
    source: '《中国博物馆》编辑部（国家级核心期刊）',
    title: '《中国博物馆》2026 前沿议题：十五五博物馆高质量发展、社会价值评估与智慧博物馆',
    summary: '明确 2026 年核心学术选题方向：博物馆社会责任与观众价值评估、藏品保护管理、运营机制创新、智慧博物馆新技术应用以及“联结世界的桥梁”学理阐释。',
    kws: '中国博物馆 期刊 论文 学术研究 价值评估 智慧博物馆 十五五',
    url: 'https://www.chinamuseum.org.cn/cma/detail.html?id=29&contentId=14529'
  },
  {
    cat: 'AI与数字策展',
    date: '2026-07-06',
    source: '全球前沿案例 · DATALAND（洛杉矶）',
    title: '全球首座 AI 艺术博物馆「DATALAND」开幕：观众心跳与体温实时参与生成展陈',
    summary: '首展《机器梦想：雨林》引入生物传感手环与生态数据实时运算，使展厅画面与香氛随观众生理节律动态变化，探索 AI 从“辅助工具”迈向“与观众共创活展厅”的国际前沿。',
    kws: 'AI 人工智能 数字策展 沉浸式 DATALAND 互动 艺术博物馆 前沿',
    url: 'https://www.harpersbazaar.com/tw/life/trips/a71541521/dataland-refik-anadol-machine-dreams-rainforest/'
  },
  {
    cat: 'AI与数字策展',
    date: '2026',
    source: '中国博物馆协会 · 学术研讨会',
    title: '文博界 AI 应用前沿共识：严守学术伦理边界，警惕“技术炫技”，坚持人机协同',
    summary: '针对生成式 AI 进入策展与社教一线，学界提出“AI 拓宽听觉与草稿效率、专业馆员掌握学术终审权”的人机协同原则，避免脱离藏品语境的算法幻觉。',
    kws: 'AI 伦理 生成式人工智能 数字策展 人机协同 技术炫技 学术规范',
    url: 'https://www.chinamuseum.org.cn/cma/detail.html?id=11&contentId=14440'
  },
  {
    cat: '权威发言',
    date: '2026-10-20',
    source: '国家文物局副局长 邓超 · 国新办新闻发布会',
    title: '“十五五”启动《全国中小博物馆提升计划》，推动 6,000 余座中小馆系统赋能',
    summary: '明确通过政策倾斜、区域大馆带小馆与轻量化工具下沉，使中小博物馆从“边缘补缺”转向“系统赋能”，补齐公共文化服务体系短板。',
    kws: '中小博物馆提升 十五五 邓超 国家文物局 6000 权威发言 系统赋能 政策',
    url: 'https://xinwen.bjd.com.cn/content/s6ad72cabe4b039a8e2f28f90.html'
  },
  {
    cat: '权威发言',
    date: '2026-05-11',
    source: '国家文物局 · 2026 国际博物馆日新闻发布会',
    title: '2026 国际博物馆日中国主会场权威发布：以精品联展与在地社教回应“联结世界的桥梁”',
    summary: '国家文物局在国新办发布会上强调，要通过省市馆联动办展与特色社会教育活动，让不同层级的博物馆都能成为普通人平等享有的公共文化空间。',
    kws: '国家文物局 新闻发布会 权威发言 国际博物馆日 联结世界的桥梁 联展 社教',
    url: 'http://www.scio.gov.cn/xwfb/bwxwfb/gbwfbh/wwj/202605/t20260514_989165.html'
  },
  {
    cat: '权威发言',
    date: '2026-01-28',
    source: '上海博物馆馆长 褚晓波 · 新年展览发布会',
    title: '上博馆长褚晓波：再造“史诗级”超级大展，以全球视野与沉浸式叙事回应观展热潮',
    summary: '提出继古埃及文明大展之后，通过《世界树之巅》等 18 场年度特展与 VR 沉浸体验，贯通古今、融汇中西，持续把“为一个展奔赴一座城”的热度转化为文化深度。',
    kws: '褚晓波 上海博物馆 权威发言 馆长 世界树之巅 沉浸式 大展',
    url: 'https://www.jfdaily.com/news/detail?id=1059141'
  },
  {
    cat: '行业新动向',
    date: '2026-05-18',
    source: '国际博物馆协会（ICOM） / 国家文物局',
    title: '2026 国际博物馆日主题“联结世界的桥梁”与全国 7,188 座备案馆新格局',
    summary: '2026 年 5·18 公布全国备案博物馆已达 7,188 座（超 91% 免费开放），年办展 4.5 万个、接待观众 15.6 亿人次，中小馆差异化突围成为行业核心命题。',
    kws: '联结世界的桥梁 7188 备案博物馆 ICOM 国际博物馆日 行业数据',
    url: 'https://www.chinamuseum.org.cn/cma/detailss.html?id=18&contentId=14564'
  }
];

async function fetchWithTimeout(url, ms = 12000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json, application/xml, text/xml, */*' },
      signal: ac.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function cleanXmlText(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDate(raw) {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw).slice(0, 10) : d.toISOString().slice(0, 10);
}

function parseRssItems(xml, cat, defaultSource, limit = 6) {
  const items = [];
  const matches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of matches.slice(0, limit)) {
    const title = cleanXmlText((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = cleanXmlText((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const desc = cleanXmlText((block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '');
    const pubDate = cleanXmlText((block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
    const src = cleanXmlText((block.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || '') || defaultSource;
    if (!title || !link) continue;
    items.push({
      cat,
      date: formatDate(pubDate),
      source: `${src}（自动抓取）`,
      title,
      summary: desc ? desc.slice(0, 160) : `来自 ${src} 的最新文博动态，点击右下角链接查看原文详情。`,
      kws: `${cat} ${title} ${src}`,
      url: link,
      auto: true
    });
  }
  return items;
}

async function fetchOpenAlex(query, cat, limit = 6) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&sort=publication_date:desc&per-page=${limit}&filter=from_publication_date:2025-01-01&select=id,title,publication_date,publication_year,primary_location,authorships,doi`;
  const text = await fetchWithTimeout(url);
  const data = JSON.parse(text);
  return (data.results || [])
    .filter(w => w.title)
    .map(w => {
      const venue = w.primary_location?.source?.display_name || 'OpenAlex 国际学术索引';
      const authors = (w.authorships || []).slice(0, 3).map(a => a.author?.display_name).filter(Boolean).join(', ');
      return {
        cat,
        date: w.publication_date || String(w.publication_year || ''),
        source: `${venue}（自动抓取）`,
        title: w.title,
        summary: `国际最新博物馆学研究论文${authors ? ' · 作者：' + authors : ''}，收录于 ${venue}。点击查看论文原文与摘要。`,
        kws: `${cat} ${w.title} ${venue} 国际 论文`,
        url: w.doi || w.primary_location?.landing_page_url || w.id,
        auto: true
      };
    });
}

async function main() {
  const tasks = [
    {
      name: 'Google News · 博物馆前沿展览',
      run: async () => parseRssItems(
        await fetchWithTimeout('https://news.google.com/rss/search?q=' + encodeURIComponent('博物馆 特展 OR 新展 OR 策展') + '&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'),
        '前沿展览', '文博前沿资讯', 6
      )
    },
    {
      name: 'Google News · 国家文物局/中博协权威发言',
      run: async () => parseRssItems(
        await fetchWithTimeout('https://news.google.com/rss/search?q=' + encodeURIComponent('国家文物局 OR 中国博物馆协会 博物馆') + '&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'),
        '权威发言', '文博权威发布', 5
      )
    },
    {
      name: 'ICOM 国际博协官网动态',
      run: async () => parseRssItems(
        await fetchWithTimeout('https://icom.museum/en/feed/'),
        '行业新动向', 'ICOM 国际博物馆协会', 5
      )
    },
    {
      name: 'OpenAlex · 国际博物馆学最新论文',
      run: async () => fetchOpenAlex('museum curation exhibition visitor experience', '学术研究', 6)
    },
    {
      name: 'OpenAlex · AI 与数字策展前沿论文',
      run: async () => fetchOpenAlex('museum artificial intelligence digital curation immersive', 'AI与数字策展', 5)
    }
  ];

  const liveItems = [];
  let succeeded = 0;
  for (const t of tasks) {
    try {
      const got = await t.run();
      console.log(`[OK] ${t.name}: ${got.length} items`);
      liveItems.push(...got);
      if (got.length) succeeded++;
    } catch (err) {
      console.warn(`[WARN] ${t.name} skipped: ${err.message}`);
    }
  }

  // Merge: keep curated 2026 baseline + freshly fetched live items (deduped by URL/title)
  const seen = new Set();
  const merged = [];
  for (const item of [...BASELINE_ITEMS, ...liveItems]) {
    const key = (item.url || '').trim().toLowerCase() + '|' + (item.title || '').trim().slice(0, 24).toLowerCase();
    if (!item.title || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }

  // Fallback to previous file if live fetch yielded 0 and previous had more items
  let finalItems = merged;
  if (liveItems.length === 0) {
    try {
      const prev = JSON.parse(await readFile(OUT_PATH, 'utf8'));
      if (Array.isArray(prev.items) && prev.items.length > merged.length) {
        finalItems = prev.items;
      }
    } catch {}
  }

  const payload = {
    updatedAt: new Date().toISOString(),
    liveSourcesSucceeded: succeeded,
    totalSources: tasks.length,
    items: finalItems.slice(0, 40)
  };

  await writeFile(OUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${payload.items.length} frontier items to ${OUT_PATH} (${succeeded}/${tasks.length} live sources).`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
