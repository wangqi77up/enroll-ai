// 星号表示单项必填，经营数据另按组合条件校验。
export const groups = [
  ['个人信息','请问您的中文姓名、性别和出生日期是？','两寸免冠证件照','中文姓名*','英文姓名','性别*','出生日期*','国籍*','出生地点*'],
  // 保留旧分组位置用于兼容已保存草稿，页面不再单独展示出生信息。
  ['', ''],
  ['证件信息','请在卡片内填写证件信息，请勿在聊天框发送证件号。','证件类型*','证件号码*','是否持有有效美国签证*','签证到期时间'],
  ['联系方式','您希望通过什么方式接收通知？','办公电话','手机号码*','电子邮箱*','通讯地址*','衣服尺码','LinkedIn账号'],
  ['指定联系人信息','需要指定其他联系人吗？可直接跳过。','联系人中文姓名','联系人英文姓名','联系人性别','与申请人关系','联系人手机号码','联系人电子邮箱'],
  ['工作经验','您工作了多少年？其中管理和现单位任职各几年？','全职工作年限*','管理年限*','现单位任职年限*'],
  ['现任单位','您在哪家公司担任什么职务？','现任单位中文名称*','职务*','雇员人数*','企业性质*','现任单位英文名称','现任单位网址'],
  ['所属企业-行业类别','请填写 1～10 个行业，以顿号分隔。金融行业请注明“金融”。','行业类别*','其他行业说明'],
  ['经营数据','请至少填写一项上年经营数据，单位为亿元人民币。公司资产不计入。','上年销售额','上年利润额','资产管理规模','公司资产','其他年度业务量指标'],
  ['上市情况','您的公司是否已上市？','是否上市*','证券交易所','股票代码'],
  ['工作履历','请核对这段工作经历的起止年月、单位和职务。','工作开始时间*','工作结束时间*','工作单位*','担任职务*'],
  ['教育经历','请填写就读时间、学校、专业及学历。','学习开始时间*','学习结束时间*','毕业院校*','学习专业*','学历或学位*'],
  ['企业简介','请介绍企业的主营业务、市场地位和核心优势。','企业简介*'],
  ['申请原因','您为什么申请全球企业家计划？请用自己的话描述。','申请原因*'],
  ['发展目标','您希望通过学习实现哪些发展目标？','发展目标*'],
  ['成就与荣誉','请介绍主要职业成就与社会荣誉。','成就与荣誉*'],
  ['学习情况','您是否还在申请其他课程，或参加过商学院培训？','是否同时申请其他院校课程*','是否参加过其他商学院培训*'],
  ['兴趣与意愿','您有哪些兴趣爱好？请本人选择参与意愿。','兴趣爱好*','是否愿意担任班委*','是否愿意接待参访*']
, ['签名页','','申请人声明*','申请人签名*','申请日期*','我已阅读并理解以上保密说明，同意以上申请人声明，并确认所有报名信息真实、准确、完整，提交本次报名申请。*']
]
// 按原表卡片统一工作经验批次，保留旧索引供已有草稿迁移。
groups[5]=['工作经验','',
  '全职工作年限*','管理年限*','现任单位中文名称*','现任单位英文名称','现单位任职年限*',
  '职务*','雇员人数*','现任单位网址','企业性质*','公司资产','上年销售额','上年利润额',
  '资产管理规模','其他年度业务量指标','是否上市*','证券交易所','股票代码']
for(const index of [6,8,9])groups[index]=['','']
export type Values = Record<string,string>
export const limits: Record<string,number> = {企业简介:800,申请原因:1000,发展目标:1000,成就与荣誉:1200,兴趣爱好:50}
export const finance = ['上年销售额','上年利润额','资产管理规模']

// 分支切换后，隐藏字段同时退出校验和摘要。
export function fields(i:number,v:Values){
  // 每段履历独立编号，追加时不改变已有字段的键。
  const base=groups[i].slice(2)
  if(i===10||i===11){
    const count=Number(v['段数'+i]||1)
    return Array.from({length:count},(_,n)=>base.map(k=>n?k.replace('*','（'+(n+1)+'）*'):k)).flat()
  }
  return base.filter(k=>{
    if(k==='签证到期时间') return v.是否持有有效美国签证==='是'
    if(['股票代码','证券交易所'].includes(k)) return v.是否上市==='是'
    return k!=='资产管理规模'||v.行业类别?.includes('金融')
  })
}

// 对话仅解析明确格式，未知内容交由用户在卡片中核对。
export function extract(i:number,text:string,v:Values):Values{
  const result:Values={}
  if(i>=12&&i<=15)return {[groups[i][0]]:text}
  const set=(key:string,value?:string)=>{if(value) result[key]=value}
  for(const item of text.split(/[，,；\n]/)){
    const pair=item.trim().match(/^(.+?)(?:是|改为|改成|[:：])(.+)$/)
    if(pair && groups[i].slice(2).some(k=>k.replace('*','')===pair[1])) set(pair[1],pair[2].trim())
  }
  if(i===0&&!result.中文姓名){
    set('中文姓名',text.match(/^(?:我叫|我是|姓名[：:]?)?([\u4e00-\u9fa5]{2,4})(?=[，,\s]|$)/)?.[1])
    set('性别',text.match(/[男女]/)?.[0])
    const date=text.match(/(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})/)
    if(date) set('出生日期',date.slice(1).map(n=>n.padStart(2,'0')).join('-'))
  }
  if(i===3){
    set('手机号码',text.match(/1\d{10}/)?.[0])
    set('电子邮箱',text.match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0])
  }
  if(i===5){
    // 将口语年限转成数字，避免把管理经历当作工龄。
    text=text.replace(/[零一二三四五六七八九十两]+(?=年)/g,year=>{
      const digit=(x:string)=>'零一二三四五六七八九'.indexOf(x.replace('两','二'))
      const [a,b]=year.split('十')
      return String(b===undefined?digit(a):(a?digit(a):1)*10+digit(b))
    })
    set('全职工作年限',text.match(/(?<!管理)工作\s*(\d+)年/)?.[1])
    set('管理年限',text.match(/(?:管理工作|管理|带团队)(?:是)?\s*(\d+)年/)?.[1])
    set('现单位任职年限',text.match(/(?:现单位|公司)\s*(\d+)年/)?.[1])
  }
  const first=fields(i,v).map(k=>k.replace('*','')).find(k=>!v[k]&&k!=='两寸免冠证件照')
  if(!Object.keys(result).length && first && i!==2 && i!==8 && (!first.startsWith('是否')||/^[是否]$/.test(text))) set(first,text)
  return result
}

// 支持从多行文本提取明确标注的字段。证件号码和本人意愿只在卡片确认。
export function parseMaterial(text:string){
  const data:Values={}
  const aliases:Values={姓名:'中文姓名',手机:'手机号码',邮箱:'电子邮箱',公司:'现任单位中文名称',职位:'职务',公司名称:'现任单位中文名称',电话:'手机号码',地址:'通讯地址'}
  const allowed=groups.slice(0,13).flatMap(g=>g.slice(2).map(k=>k.replace('*','')))
  for(const line of text.split(/[\n；;]/)){
    const match=line.trim().match(/^([^:：]{1,24})[:：](.+)$/)
    if(!match)continue
    const k=Object.hasOwn(aliases,match[1].trim())?aliases[match[1].trim()]:match[1].trim()
    if(allowed.includes(k)&&k!=='证件号码'&&!k.startsWith('是否')&&match[2].trim()){
      if(data[k]&&data[k]!==match[2].trim())throw Error(k+'存在多个值，请先核对。')
      data[k]=match[2].trim()
    }
  }
  if(!Object.keys(data).length)throw Error('未找到字段，请按“姓名：林晨”的格式每行填写一项。')
  return data
}

// 必填空格、日期倒置和行业数量在写入确认值之前统一拦截。
export function validate(i:number,v:Values){
  const list=fields(i,v)
  for(const raw of list){
    const k=raw.replace('*','')
    const x=v[k]?.trim()
    if(raw.endsWith('*')&&!x)return '请填写'+k
    if(!x)continue
    if(k.endsWith('性别')&&!['男','女'].includes(x))return '请重新选择性别'
    if(k.startsWith('是否')&&!['是','否'].includes(x))return '请重新选择'+k
    if(k==='行业类别'){
      const names=x.split(/[、,，]/).map(y=>y.trim())
      if(names.some(y=>!y)||new Set(names).size!==names.length||names.length>10)return '请填写 1～10 个不重复的行业'
    }
    if(k==='出生日期'&&new Date(x)>new Date())return '出生日期不能晚于今天'
  }
  if(i===10||i===11){
    const width=groups[i].length-2
    for(let n=0;n<list.length;n+=width){
      if(v[list[n].slice(0,-1)]>v[list[n+1].slice(0,-1)])return '第'+(n/width+1)+'段结束时间不能早于开始时间'
    }
  }
  return ''
}


// 口述经营数据先统一到亿元。币种和年度由用户明确确认后才进入候选区。
export function revenue(text:string){
  const found=text.match(/(销售额|利润额?|资产管理规模)(?:为|是|有|约)?\s*([零一二三四五六七八九两十百千\d.]+)(亿|万|元)/)
  if(!found)return
  const [,name,amount,unit]=found
  let value=Number(amount)
  if(!Number.isFinite(value)){
    let part=0
    value=0
    for(const char of amount.replaceAll('两','二')){
      const digit='零一二三四五六七八九'.indexOf(char)
      if(digit>=0)part=digit
      else{
        const factor=({十:10,百:100,千:1000} as Record<string,number>)[char]
        if(!factor)return
        value+=(part||1)*factor
        part=0
      }
    }
    value+=part
  }
  const key=name==='销售额'?'上年销售额':name==='资产管理规模'?name:'上年利润额'
  return {key,value:String(value/(unit==='万'?10000:unit==='元'?100000000:1))}
}
