import gzip,base64,json,re,collections
from pathlib import Path
a,b=json.loads(gzip.decompress(base64.b64decode(Path('server/xhs-curated.payload').read_text())))
def clean(t):
    return re.sub(r'https?://\S+|@[^，。\s]+|[\w.+-]+@[\w.-]+|\d{7,}|(?:微信|电话|vx|加我)[:： ]*[\w-]{5,}', '〔隐去〕',t,flags=re.I)
patterns=['孩子|小朋友|儿童|亲子|娃|小孩|研学|小学生|儿子|女儿','调色|反光|摄影|拍摄|拍照|出片|机位|拍的|相机|照片|汉服|建筑|光影','历史|文化|考古|文物|国宝|真迹|真品|原件|原版|展品|朝代|古墓|展览|书画|特展','铸造|工艺|青铜|陶器|瓷器|黑陶|制作|烧制|蚕丝|复刻|技术|纹样','周末|周六|周日|周天|假期|暑假|寒假|旅游|旅行|好玩|逛|打卡|散步|行程|半天|值得去','未授权|随便进|能参观|参观时间|入场|来访|预约|入校|进校|入馆|校外|进不去|讲解|导览|门票|抢票|排队|开放|开门|收费|闭馆|几点|怎么进|怎么约|有票|能进|可以进|进去|带我进|要约|好约|买票|多少钱|费用|几楼|地铁|路线|地址|在哪|位置|周三','文创|集章|盖章|纪念品|冰箱贴|印章|徽章|手账|明信片|周边产品|摆件|文具|文具店|买到|有卖']
resources=['小克鼎','丁村','筒形罐','尖底瓶','蛋壳黑陶','陶灶','鸡头壶|鸡首壶','金珰|金铛','青铜尺','勘书图|挑耳图','大观帖','玉卮']
out=[]
for t,d,k,i in a:
    t=clean(t)
    title=clean(b[k][0])
    nj=bool(re.search('南京大学|南大博物馆|南大鼓楼|星云楼|南大仙林|南大校园',title+t) or re.search('南京大学博物馆',b[k][1][:80]))
    hits=[re.search(p,t) for p in patterns]
    ids=[j for j,r in enumerate(resources) if re.search(r,t)]
    g=next((j for j in [6,0,1,3,5,2,4] if hits[j]),2 if ids else 4 if re.search('去|玩|逛|看展|来过|博物馆',t) else -1)
    def find(p):return re.search(p,t)
    neg=find('不想去|不想再|不会再去|不愿去|不打算去|不值得去|不推荐去')
    plan=find('来访审批已通过|正准备去|带娃预约了下午|约了南博|[0-9]+号准备去|想去南京大学 明天|明天想去南京大学|明天去|已[经]?约[好到]|我预约成功了|已买票|抢到票了|在去.{0,6}路上|(?:明天|后天|这周[末六日]|下周[一二三四五六日天]?|今天下午).{0,6}(?:打算去|准备去|就去|要去|去看|去逛|去参观|去$)')
    want=find('想去|准备去|打算去|计划去|下次去|想看|想带|要去|求带|带我进|怎么约|怎么进|求预约|求讲解|求链接|想约|想参观|想买|想逛')
    past=find('去过|逛过|参观过|看过|去的时候|上次去|刚去|去完|去了|看完|逛完|讲得|讲的很好|听过')
    ask=find('请问|怎么|哪里|哪儿|多少|什么|能否|可以吗|有没有|吗|么[？?]|[?？]|求问|好奇')
    if find('没预约上|约不到|没抢到|约不上|约满') and not neg:l,x,r=4,find('没预约上|约不到|没抢到|约不上|约满'),'存在预约障碍，尚未确认行程'
    elif neg:l,x,r=1,neg,'明确表达排斥'
    elif plan and not find('没预约上|约满|不能去|去不了'):l,x,r=5,plan,'出现具体行程或预约行动'
    elif want:l,x,r=4,want,'表达下一步意愿'
    elif past and not ask:l,x,r=2,past,'以往体验，未明确新计划'
    elif ask and hits[5] and not past:l,x,r=4,hits[5],'询问参观条件，尚未确认行程'
    elif ask and g>=0:l,x,r=3,ask,'对具体话题提出疑问'
    elif past:l,x,r=2,past,'包含过往体验'
    elif g>=0 and (find('喜欢|感兴趣|想知道|期待|好奇|推荐一下')):l,x,r=3,find('喜欢|感兴趣|想知道|期待|好奇|推荐一下') or find('|'.join(resources)),'表达具体兴趣'
    elif g>=0:l,x,r=2,hits[g] or find('|'.join(resources)) or find('去|玩|逛|看展|来过|博物馆'),'话题相关，未明确行动'
    else:l,x,r=1,None,'缺少可识别的需求线索'
    pos=find('喜欢|推荐|好看|很好|不错|精彩|太棒|值得|感谢|开心|期待|有趣|惊艳')
    bad=find('失望|可惜|遗憾|不喜欢|无聊|太贵|约不到|难约|抢不到|吐槽|不推荐|不值得|不好|糟糕|后悔|太难') or neg
    mood='混合' if pos and bad and pos.start()<bad.start() else '负面' if bad else '正面' if pos else '中性'
    if g<0 and l>=3:g=4
    if g<0 and l==2:l,x,r=1,None,'缺少可识别的需求线索'
    if find('考研|跨考|辅导考|考博|初试|博士生补助'):g,l,x,r=-1,1,None,'学业咨询，未见参观需求'
    out.append(dict(id='XHS-'+str(i),text=t,date=d,title=title,note=list(b).index(k)+1,nj=nj,g=g,level=l,mood=mood,ids=ids,reason=r,evidence=x[0] if x else '',tag=hits[g][0] if g>=0 and hits[g] else ''))
assert len(out)==len(set(r['id'] for r in out))==1000
print(collections.Counter(r['g'] for r in out),collections.Counter(r['level'] for r in out),len(set(r['note'] for r in out)))
Path('dist/case-data.js').write_text('export default '+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('},{','},\n{'),encoding='utf8')
