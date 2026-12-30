import { polish } from './polish'
import { fieldLabel } from './fieldLabels'
import { englishLabel } from './englishLabels'
import { useVoice } from './useVoice'
import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {groups,fields,finance,limits,extract,validate,parseMaterial,revenue,type Values} from './questions'
import './demo.css'

// 单用户演示使用独立命名空间，重填不会影响工作台。
const key='enroll-ai:gcpp2:demo:1'
const end=groups.length
// 申请日期采用本机当天日期，进入签字时再次更新。
const today=()=>new Date().toLocaleDateString('sv-SE')
const fresh=()=>({
  index:-1, workPart:0, input:'', draft:{申请日期:today()} as Values, confirmed:{} as Values,
  skipped:[] as number[], done:[] as number[], log:[] as string[],
  time:new Date().toTimeString().slice(0,5)
})
type State=ReturnType<typeof fresh>
// 存储不可用时保留内存中的交互能力。
function restore():State{
  try{
    const stored=JSON.parse(localStorage.getItem(key)||'null') as State|null
    if(!stored)return fresh()
    // 旧草稿的出生信息回到个人信息核对，字段值继续保留。
    if(stored.index===1)stored.index=0
    if([6,8,9].includes(stored.index))stored.index=5
    stored.done=stored.done.filter(j=>![6,8,9].includes(j))
    stored.skipped=stored.skipped.filter(j=>![6,8,9].includes(j))
    // 原有子批次确认结果保留，合并卡片有缺项时要求重新核对。
    if(fields(5,stored.confirmed).some(raw=>raw.endsWith('*')&&!stored.confirmed[raw.slice(0,-1)])||!finance.some(k=>stored.confirmed[k])){
      stored.done=stored.done.filter(j=>j!==5)
    }
    stored.skipped=stored.skipped.filter(j=>j!==1)
    if(!stored.confirmed.国籍||!stored.confirmed.出生地点)stored.done=stored.done.filter(j=>j!==0)
    delete stored.draft.报名资料及个人信息说明
    delete stored.confirmed.报名资料及个人信息说明
    stored.draft.申请日期=today()
    return stored
  }
  catch{return fresh()}
}

const icons:Record<string,string>={
  进度:'M3 6h18M3 12h12M3 18h18',
  重填:'M4 12a8 8 0 1 0 2-5M4 3v6h6',
  拍名片:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  上传简历:'M5 3h10l4 4v14H5ZM9 16v-5m-2 2 2-2 2 2M14 3v5h5',
  粘贴官网:'M10 14l4-4M8 10l-3 3a4 4 0 0 0 6 6l3-3M16 14l3-3a4 4 0 0 0-6-6l-3 3',
  键盘:'M23 12a11 11 0 1 1-22 0 11 11 0 1 1 22 0M6.6 8h.3m3.3 0h.3m3.3 0h.3m3.3 0h.3M6.6 12h.3m3.3 0h.3m3.3 0h.3m3.3 0h.3M9 16h6',
  更多:'M23 12a11 11 0 1 1-22 0 11 11 0 1 1 22 0M6 12h12M12 6v12',
  语音:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v3',
  发送:'M12 20V4m-7 7 7-7 7 7',
  直接聊:'M4 18 3 21l5-2a9 8 0 1 0-4-3Z'
}
// 线性图标随按钮继承色彩。
function icon(name:string){
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d={icons[name]}/></svg>
}

// 同一对话内完成回答、核对、暂缓和草稿回顾。
function Demo(){
  const [s,set]=useState(restore)
  const [revision,review]=useState<{field:string,original:string,output:string,source:string}>()
  const [undo,remember]=useState<Values>({})
  const requestId=useRef(0)
  // 离开当前问题时作废尚未完成的请求，避免误改其他字段。
  useEffect(()=>{requestId.current++;review(undefined)},[s.index])
  async function suggest(field:string,original:string){
    const id=++requestId.current
    review({field,original,output:'',source:'正在润色…'})
    const result=await polish(field,original,limits[field])
    if(requestId.current===id)review({field,original,...result})
  }
  const [introCount,introduce]=useState(1)
  // 新对话分三条依次出现；恢复已有报名时直接展示，避免等待重复开场。
  useEffect(()=>{
    if(s.index!==-1){introduce(3);return}
    introduce(1)
    const second=window.setTimeout(()=>introduce(2),700)
    const third=window.setTimeout(()=>introduce(3),1400)
    return ()=>{clearTimeout(second);clearTimeout(third)}
  },[s.index,s.time])
  const [error,warn]=useState('')
  const [failed,fail]=useState(false)
  const [panel,show]=useState('')
  const [money,quote]=useState<ReturnType<typeof revenue>>()
  const [material,write]=useState('')
  const [candidate,preview]=useState<Values>({})
  const [notice,tell]=useState('')
  const [photo,view]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const drawing=useRef(false)
  const [signatureDraft,signDraft]=useState('')
  const [editingSignature,editSignature]=useState(false)
  const chat=useRef<HTMLElement>(null)
  const {index:i,draft:v,confirmed:c}=s
  const active=i>=0&&i<end
  const list=active?fields(i,v):[]
  // 工作经验沿用原栏目，按字段顺序分成三段，分段位置随草稿保存。
  const workPart=s.workPart??0
  const signatureStep=i===18&&v.申请人声明==='已确认'
  const visible=i===18?list.filter(raw=>signatureStep?raw!=='申请人声明*':raw==='申请人声明*'):i===5?list.filter(raw=>{
    const position=groups[5].slice(2).indexOf(raw)
    return workPart===0?position<6:workPart===1?position>=6&&position<14:position>=14
  }):list
  const required=groups.flatMap((_,j)=>fields(j,v)).filter(k=>k.endsWith('*')).map(k=>k.slice(0,-1))
  const count=required.filter(k=>c[k]&&c[k]===v[k]?.trim()).length+Number(finance.some(k=>c[k]&&c[k]===v[k]))
  // 按当前步骤校验按钮：签名和声明完成即可确认签名页，之前暂缓的栏目随后补齐。
  const incomplete=visible.some(raw=>raw.endsWith('*')&&!v[raw.slice(0,-1)]?.trim())
  const financeMissing=i===5&&workPart===1&&!finance.some(k=>list.includes(k)&&v[k]?.trim())
  // 提交入口需汇总校验之前已确认字段，暂缓内容不能直接结束报名。
  const readyBeforeSignature=groups.every((group,j)=>!group[0]||j===18||fields(j,c).every(raw=>!raw.endsWith('*')||Boolean(c[raw.slice(0,-1)]?.trim())))&&finance.some(k=>c[k]?.trim())
  const disabled=(i===18&&!signatureStep)?false:incomplete||financeMissing||(i===18&&signatureStep&&!readyBeforeSignature)
  // 给输入中的文本和未确认的编辑同样提供续填能力。
  function save(){
    try{localStorage.setItem(key,JSON.stringify(s));fail(false)}
    catch{fail(true)}
  }
  useEffect(save,[s])
  useEffect(()=>{
    if(panel)dialog.current?.showModal()
    else dialog.current?.close()
  },[panel])
  useEffect(()=>{
    if(!chat.current)return
    const card=chat.current.querySelector('form,.summary')
    if(card&&!error)card.scrollIntoView({block:'start'})
    else chat.current.scrollTop=i===-1?0:chat.current.scrollHeight
  },[i,s.workPart,s.log.length,error])

  // 仅在内存中预览图片。关闭时释放地址，原件不进入草稿。
  useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo)},[photo])
  function close(){
    show('');tell('');write('');preview({});view('')
  }
  // 应用材料后回到第一个变化的分组。相同值不打断，冲突由本人选择。
  function apply(data:Values){
    const draft={...v,...data}
    const changed=groups.flatMap((_,j)=>fields(j,draft).some(raw=>{
      const k=raw.replace('*','')
      return data[k]&&data[k]!==v[k]
    })?[j]:[])
    if(!changed.length){tell('没有新的适用字段，原值已保留。');return}
    update({draft,index:changed[0],done:s.done.filter(j=>!changed.includes(j)),log:[...s.log,'#已整理 '+changed.length+' 组信息，请逐组核对。']})
    close()
  }
  // 修改只写入候选值，历史确认内容保留到下一次明确确认。
  function update(change:Partial<State>){
    warn('')
    const next={...s,...change}
    if(change.index!==undefined&&change.index!==s.index)next.workPart=0
    if(change.draft){
      next.done=s.done.filter(j=>!fields(j,next.draft).some(raw=>{
        const k=raw.replace('*','')
        return next.draft[k]!==v[k]
      })&&next.draft['段数'+j]===v['段数'+j])
    }
    set(next)
  }
  // 语音追加到已有文字后，避免未经核对直接改动报名信息。
  // 默认按住说话，有未发文字或转写结果时显示输入框，避免隐藏草稿。
  const [typing,typeMode]=useState(Boolean(s.input))
  const [more,toggleMore]=useState(false)
  const voice=useVoice(text=>{
    typeMode(true)
    toggleMore(false)
    set(prev=>({...prev,input:prev.input+text}))
  })
  function send(){
    if(voice.busy)return
    voice.clear()
    const text=s.input.trim()
    if(!text)return
    if(/^重新填写[。！!]?$/u.test(text)){show('重新填写');return}
    if(/^(跳过|稍后填写)$/.test(text)&&active){advance(true);return}
    if(/证件号码|身份证号|\d{17}[\dXx]/.test(text)){
      update({index:2,input:'',log:[...s.log,'#请在证件卡片中填写号码，避免出现在聊天记录里。']});return
    }
    if(/[?？]|学费|开课|代写|帮我写/.test(text)){
      update({input:'',log:[...s.log,text,'#'+(/代写|帮我写/.test(text)?'个人自述需本人完成。可以从您遇到的挑战和学习期待说起。':'请向招生老师核实项目详情。我们继续填写吧。')]})
      return
    }
    const amount=revenue(text)
    if(amount){
      if(amount.key==='资产管理规模'&&!v.行业类别?.includes('金融')){
        update({input:'',log:[...s.log,text,'#资产管理规模仅适用于金融行业，请先核对行业类别。']});return
      }
      quote(amount);show('确认经营数据');return
    }
    const index=active?i:0
    // 跨组纠错只定位明确的字段，不推断具体是哪段经历。
    const correction=text.match(/^(?:把)?(?:刚才的)?(.+?)改(?:成|为)(.+)$/)
    if(correction){
      const target=groups.findIndex((_,j)=>fields(j,v).some(k=>k.replace('*','')===correction[1]))
      if(target>=0){
        if((target===10||target===11)&&Number(v['段数'+target])>1&&!correction[1].includes('（')){
          update({index:target,input:'',log:[...s.log,'#请选择对应的履历直接修改。']});return
        }
        update({index:target,input:'',draft:{...v,[correction[1]]:correction[2]},log:[...s.log,text]});return
      }
    }
    const data=/^(直接聊|开始|帮我填写报名表|你好)$/.test(text)?{}:extract(index,text,v)
    update({index,input:'',draft:{...v,...data},log:[...s.log,text]})
  }

  // 校验通过才进入进度；暂缓项放到普通问题之后统一补问。
  function advance(skip:boolean){
    if(!skip&&i===18&&!signatureStep){
      update({draft:{...v,申请人声明:'已确认',申请日期:today()}})
      return
    }
    if(!skip&&disabled)return
    // 前两段通过当前可见字段的原生校验后继续，最后一段统一确认整个栏目。
    // 经营数据所在段即刻拦截，零值视为已填写，公司资产不参与三选一。
    if(!skip&&i===5&&workPart===1&&!finance.some(k=>list.includes(k)&&v[k]?.trim())){
      warn('公司上年销售额、公司上年度利润额、资产管理规模三项中至少填写一项。')
      return
    }
    if(!skip&&i===5&&workPart<2){
      update({workPart:workPart+1})
      return
    }
    const confirmed={...c}
    if(!skip){
      const issue=validate(i,v)
      if(issue){
        if(i===5){
          const missing=groups[5].slice(2).findIndex(raw=>raw.endsWith('*')&&!v[raw.slice(0,-1)]?.trim())
          if(missing>=0)set({...s,workPart:missing<6?0:missing<14?1:2})
        }
        return warn(issue)
      }
      // 删除已移除的履历和失效分支，防止旧值进入摘要。
      if(i===10||i===11){
        for(const raw of fields(i,c))delete confirmed[raw.slice(0,-1)]
        confirmed['段数'+i]=v['段数'+i]||'1'
      }
      for(const raw of new Set([...groups[i].slice(2),...list])){
        const k=raw.replace('*','')
        const value=v[k]?.trim()
        if(!list.includes(raw)||!value){delete confirmed[k];continue}
        if(limits[k]&&value.length>limits[k])return warn(k+'超过字数限制')
        if((finance.includes(k)||k==='公司资产'||/年限|人数/.test(k))&&!Number.isFinite(Number(value)))return warn('请核对'+k)
        confirmed[k]=value
      }
      if(i===7&&!confirmed.行业类别?.includes('金融'))delete confirmed.资产管理规模
      if(i===5&&!finance.some(k=>confirmed[k]))return warn('请至少填写一项适用的经营数据')
      if((i===10||i===11)&&v[list[0].slice(0,-1)]>v[list[1].slice(0,-1)])return warn('结束时间不能早于开始时间')
    }
    const done=s.done.filter(j=>j!==i && !(j===5&&!finance.some(k=>confirmed[k])))
    if(!skip||i===4)done.push(i)
    const skipped=s.skipped.filter(j=>j!==i)
    if(skip&&i!==4)skipped.push(i)
    const next=groups.findIndex((group,j)=>group[0]&&!done.includes(j)&&!skipped.includes(j))
    // 最终摘要前核对所有必填；签名页可先确认，缺项返回对应栏目补齐。
    const missing=groups.findIndex((group,j)=>group[0]&&fields(j,confirmed).some(raw=>raw.endsWith('*')&&!confirmed[raw.slice(0,-1)]?.trim()))
    const index=next>=0?next:skipped[0]??(missing>=0?missing:!finance.some(k=>confirmed[k])?5:end)
    const draft={...v}
    if(!skip){
      for(const raw of groups[i].slice(2))if(!list.includes(raw))delete draft[raw.replace('*','')]
      if(i===7&&!confirmed.行业类别?.includes('金融'))delete draft.资产管理规模
    }
    warn('')
    set({...s,draft,confirmed,done,skipped,index,workPart:0,log:[...s.log,groups[i][0]+(skip?' · 已跳过':' · 已确认')]})
    if(index===i)warn('还有必填信息未完成，请补齐后查看摘要。')
  }

  return <main>
    <header>
      <button aria-label="查看进度" onClick={()=>show('填写进度')}>{icon('进度')}</button>
      <div><strong>填写报名表</strong><small>AI 生成可能有误，请注意核实</small></div>
      <button aria-label="重新填写" onClick={()=>show('重新填写')}>{icon('重填')}</button>
    </header>
    <button className="progress" onClick={()=>show('填写进度')}>
      <span>必填已确认 <b>{count} / {required.length+1}</b></span>
      <progress value={count} max={required.length+1}/>
      <span>{failed?'未保存':'已保存至本机'}  〉</span>
    </button>
    <section ref={chat}>
      <time>{s.time}</time>
      <article>您好，我是 <b>AI 报名表填写助手</b>，您填写提交的报名资料将由招生办公室负责翻译发送至哥伦比亚大学商学院高管教育进行审核，我们确保，对以上您提供的个人信息严格保密。</article>
      {introCount>=2&&<article>中途退出后，再次进入会继续上次的填写。如需重新填写，请跟我说“<button className="link" onClick={()=>show('重新填写')}>重新填写</button>”。</article>}
      {introCount>=3&&<article>您可以上传一些个人及企业相关资料，比如名片、公司官网、企业简章等，让我帮您更快的填写信息</article>}
      {s.log.map((line,n)=>line.startsWith('#')?<article key={n}>{line.slice(1)}</article>:<aside key={n}>{line}</aside>)}
      {i===-1&&introCount>=3&&<button className="start" onClick={()=>update({index:0,log:[...s.log,'直接聊']})}>{icon('直接聊')}直接聊，开始填写</button>}
      {active&&<form onSubmit={e=>{e.preventDefault();advance(false)}}>
        {/* 其他信息的三道论述题直接展示完整问题，不再重复显示概括标题。 */}
        {![13,14,15].includes(i)&&<strong>{i===18?(signatureStep?'申请人签名':'申请人声明'):groups[i][0]} <span className="english">{englishLabel(groups[i][0])}</span></strong>}
        {photo&&<><img src={photo} alt="本机参考资料"/><button type="button" onClick={()=>view('')}>关闭图片</button></>}
        {visible.map(raw=>{
          const k=raw.replace('*','')
          // 附件存入本机草稿，签名由本人手写，声明必须逐项确认。
          if(k==='两寸免冠证件照')return <label key={k}>{k} <span className="english">2-inch passport-style photo</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
              const file=e.target.files?.[0];if(!file)return
              if(file.size>2*1024*1024)return warn('请选择 2 MB 以内的证件照')
              const reader=new FileReader()
              reader.onload=()=>update({draft:{...v,[k]:String(reader.result)}})
              reader.onerror=()=>warn('照片读取失败，请重试')
              reader.readAsDataURL(file)
            }}/>{v[k]&&<img src={v[k]} alt="两寸免冠证件照"/>}
          </label>
          if(i===18){
            if(k==='申请日期')return <p key={k}>申请日期 <span className="english">Date</span>：{v[k]||today()}</p>
            if(k==='申请人声明')return <div key={k}>
              <p>本人谨此声明：我所提交的所有资料信息均真实可靠完整，我同意在必要的情况下提交原件以确认我的报名资格，报名表中个人自述完全由我本人完成，并愿对因虚报资料导致的申请失败或学籍的取消承担全部责任。我理解并同意报名材料归项目办公室所有，无论录取与否均不退回的约定。</p>
              <p className="english">I certify that all information and materials submitted in this application are true, accurate and complete. I understand that original documentation may be requested to verify my eligibility. I confirm that the personal statement included in this application has been completed independently by me. I understand that submission of false or misleading information may result in the rejection of my application or the revocation of admission. I further understand and agree that all application materials submitted become the property of the program office and will not be returned, regardless of the admission decision.</p>
            </div>
            if(k==='申请人签名')return <div key={k} className="signature"><label>{k}<em> *</em> <span className="english">Applicant Signature</span></label>
              {/* 书写与确认图片互斥显示，落笔只更新草稿，确认后才作为有效签名。 */}
              {v[k]&&!editingSignature?<img src={v[k]} alt="已确认签名"/>:<>
              <canvas width="440" height="160" aria-label="手写签名" style={{width:'100%',touchAction:'none',border:'1px solid #dce1eb'}}
                onPointerDown={e=>{
                  drawing.current=true;e.currentTarget.setPointerCapture(e.pointerId)
                  const r=e.currentTarget.getBoundingClientRect(),ctx=e.currentTarget.getContext('2d')!
                  ctx.beginPath();ctx.moveTo((e.clientX-r.left)*440/r.width,(e.clientY-r.top)*160/r.height)
                }} onPointerMove={e=>{
                  if(!drawing.current)return
                  const r=e.currentTarget.getBoundingClientRect(),ctx=e.currentTarget.getContext('2d')!
                  ctx.lineTo((e.clientX-r.left)*440/r.width,(e.clientY-r.top)*160/r.height);ctx.lineWidth=2;ctx.stroke()
                }} onPointerUp={e=>{if(drawing.current){drawing.current=false;signDraft(e.currentTarget.toDataURL())}}} onPointerCancel={()=>{drawing.current=false}}/>
              <button type="button" className="primary" disabled={!signatureDraft} onClick={()=>{
                update({draft:{...v,[k]:signatureDraft}});editSignature(false);signDraft('')
              }}>确认签名</button></>}
              {v[k]&&!editingSignature&&<button type="button" onClick={()=>{
                signDraft('');editSignature(true);update({draft:{...v,[k]:''}})
              }}>修改签名</button>}
              <button type="button" onClick={e=>{
                e.currentTarget.parentElement?.querySelector('canvas')?.getContext('2d')?.clearRect(0,0,440,160)
                drawing.current=false;signDraft('');editSignature(true);update({draft:{...v,[k]:''}})
              }}>清空</button>
            </div>
            if(k!=='申请日期')return <label key={k} className="declaration">
              {k==='报名资料及个人信息说明'&&<p>您填写提交的报名资料将由招生办公室负责翻译发送至哥伦比亚大学商学院高管教育进行审核，我们确保，对以上您提供的个人信息严格保密。</p>}
              {k==='申请人声明'&&<p>本人谨此声明：我所提交的所有资料信息均真实可靠完整，我同意在必要的情况下提交原件以确认我的报名资格，报名表中个人自述完全由我本人完成，并愿对因虚报资料导致的申请失败或学籍的取消承担全部责任。我理解并同意报名材料归项目办公室所有，无论录取与否均不退回的约定。</p>}
              <input type="checkbox" required checked={v[k]==='已确认'} onChange={e=>update({draft:{...v,[k]:e.target.checked?'已确认':''}})}/>{k}<em> *</em>
            </label>
          }
          const opts=k.endsWith('性别')?['男','女']:k.startsWith('是否')?['是','否']:null
          const type=k.includes('日期')||k==='签证到期时间'?'date':k.endsWith('时间')?'month':k.includes('邮箱')?'email':/年限|人数/.test(k)||finance.includes(k)||k==='公司资产'?'number':'text'
          const props={required:raw.endsWith('*'),value:v[k]||'',onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>update({draft:{...v,[k]:e.target.value}})}
          // 同一字段共用单选组名，保留浏览器必填校验和键盘方向键切换。
          if(opts)return <fieldset key={k} className="choices">
            <legend>{fieldLabel(k)}{props.required&&<em> *</em>} <span className="english">{englishLabel(k)}</span></legend>
            <div>{opts.map(option=><label key={option}>
              <input type="radio" name={k} value={option} checked={props.value===option}
                required={props.required} onChange={props.onChange}/>
              {option}
            </label>)}</div>
            {!props.required&&props.value&&<button type="button" className="link" onClick={()=>update({draft:{...v,[k]:''}})}>清除选择</button>}
            {c[k]&&c[k]!==v[k]&&<small>原值：{c[k]}</small>}
          </fieldset>
          const canPolish=['企业简介','申请原因','发展目标','成就与荣誉'].includes(k)
          return <div key={k}><label className={[13,14,15].includes(i)?'essay-question':undefined}>{fieldLabel(k)}{props.required&&<em> *</em>} <span className="english">{englishLabel(k)}</span>
            {limits[k]?<textarea {...props} maxLength={limits[k]} className={['申请原因','发展目标','成就与荣誉'].includes(k)?'application-reason':undefined} placeholder={k==='申请原因'?'可结合个人成长、企业发展、当前面临的挑战及学习需求等方面进行说明。（限1000字）':k==='发展目标'?'可从个人能力提升、企业战略发展、国际化布局及行业资源拓展等方面进行说明。（限1000字）':k==='成就与荣誉'?'可从职业成就、企业业绩、行业贡献、社会职务及所获荣誉等方面进行说明。（限1200字）':'限 '+limits[k]+' 字'}/>:
            <input {...props} type={k==='证件号码'?'password':type} autoComplete="off"
              onClick={e=>{
                // 日期与年月共用原生日历入口，覆盖输入框空白区域的点击。
                if(type!=='date'&&type!=='month')return
                try{e.currentTarget.showPicker?.()}catch{/* 浏览器限制弹出时保留原生图标操作。 */}
              }}
              pattern={k.includes('手机号码')?'1[0-9]{10}':undefined} min={type==='number'&&k!=='上年利润额'?0:undefined} step={type==='number'&&!/年限|人数/.test(k)?'any':undefined}/>}
            {c[k]&&c[k]!==v[k]&&<small>原值：{k==='证件号码'?'已隐藏':c[k]}</small>}
          </label>
          {canPolish&&<div className="polish-tools">
            <span>{props.value.length} / {limits[k]}</span>
            {undo[k]&&<button type="button" onClick={()=>{
              update({draft:{...v,[k]:undo[k]}});remember({...undo,[k]:''});review(undefined)
            }}>撤销润色</button>}
            <button type="button" className="link" disabled={!props.value.trim()||revision?.output===''} onClick={()=>suggest(k,props.value)}>AI 润色</button>
          </div>}
          {revision?.field===k&&revision.original===props.value&&<div className="revision" role="status">
            <small>{revision.source}</small>
            {revision.output&&<>
              <p>{revision.output===props.value?'未发现需要调整的内容。':revision.output}</p>
              {revision.output.length>limits[k]&&<em>字数超限，请保留原文。</em>}
              <div className="actions"><button type="button" onClick={()=>review(undefined)}>保留原文</button>
              <button type="button" className="primary" disabled={revision.output===props.value||revision.output.length>limits[k]} onClick={()=>{
                remember({...undo,[k]:props.value});update({draft:{...v,[k]:revision.output}});review(undefined)
              }}>采用润色</button></div>
            </>}
          </div>}
          </div>
        })}
        {i===5&&workPart===1&&<p className="finance-note">
          注：公司上年销售额、公司上年度利润额、资产管理规模三项中至少填写一项。
          <span className="english">Note: At least one of annual revenue, annual profit, or assets under management is required.</span>
        </p>}
        {/* 各栏目按自身段数提示补充经历，不改变原有必填校验。 */}
        {(i===10||i===11)&&Number(v['段数'+i]||1)<2&&
          <p role="status">目前只有 1 段{groups[i][0]}，请至少添加 2 段。</p>}
        {(i===10||i===11)&&<div className="actions">
          <button type="button" className="link" onClick={()=>update({draft:{...v,['段数'+i]:String(Number(v['段数'+i]||1)+1)}})}>＋ 添加{groups[i][0]}</button>
          {Number(v['段数'+i])>1&&<button type="button" onClick={()=>{
            if(!window.confirm('移除最后一段经历？确认整组后生效。'))return
            const draft={...v,['段数'+i]:String(Number(v['段数'+i])-1)}
            for(const raw of list)if(!fields(i,draft).includes(raw))delete draft[raw.slice(0,-1)]
            update({draft})
          }}>移除末段</button>}
        </div>}
        {(i===10||i===11)&&list.some((raw,n)=>{
          // 同月交接也可能是正常情况，只提示核对，不阻断确认。
          const width=groups[i].length-2
          if(n%width||!v[raw.slice(0,-1)])return false
          for(let j=0;j<n;j+=width){
            if(v[raw.slice(0,-1)]<=v[list[j+1].slice(0,-1)]&&v[list[j].slice(0,-1)]<=v[list[n+1].slice(0,-1)])return true
          }
          return false
        })&&<p>经历时间有重叠，请核实起止年月。</p>}
        {i===5&&Number(v.管理年限)>Number(v.全职工作年限)&&<p>管理年限超过工龄，请复核。</p>}
        {error&&<em>{error}</em>}
        <div className="actions"><button type="button" onClick={()=>advance(true)}>稍后填写</button>{i===5&&workPart>0&&<button type="button" onClick={()=>update({workPart:workPart-1})}>上一段</button>}<button className="primary" disabled={disabled}>{i===18&&!signatureStep?'同意，下一步签字':i===5&&workPart<2?'继续填写':i===18&&signatureStep?'提交':'确认无误'}</button></div>
      </form>}
      {i===end&&<article role="status"><strong>填写已完成</strong><p>报名资料已在本机保存。</p><small>当前为本地版本，尚未发送至招生办公室。</small></article>}
    </section>
    <footer>
      {failed&&<button onClick={save}>未保存，点击重试</button>}
      {voice.status&&<small role="status">{voice.status}</small>}
      {voice.audio&&<div className="playback">
        <audio controls src={voice.audio} aria-label="回听录音"/>
        <button type="button" onClick={voice.clear}>移除录音</button>
      </div>}
      {voice.pack==='downloadable'&&!voice.busy&&<button className="link" onClick={voice.install}>下载本机中文语音包以启用转写</button>}
      {voice.pack==='installing'&&<small>正在安装中文语音包…</small>}
      {/* 语音与文字共用中间区域，切换时保留未发送的文字。 */}
      <form className="box" onSubmit={e=>{e.preventDefault();if(typing)send()}}>
        <button type="button" className="tool" aria-label={typing?'切换到语音':'切换到键盘'} disabled={voice.busy}
          onClick={()=>{typeMode(!typing);toggleMore(false)}}>{icon(typing?'语音':'键盘')}</button>
        {typing?<input autoFocus placeholder="发消息或输入回答…" aria-label="消息" value={s.input}
          onFocus={()=>toggleMore(false)} onChange={e=>update({input:e.target.value})}/>:
          <button type="button" className="hold" aria-label="按住说话" aria-pressed={voice.busy} disabled={voice.pack==='installing'} {...voice.controls}>{voice.busy?'松开结束':'按住 说话'}</button>}
        {typing&&s.input.trim()?<button aria-label="发送" className="primary">发送</button>:
          <button type="button" className="tool" aria-label="更多操作" disabled={voice.busy} aria-expanded={more}
            onClick={()=>toggleMore(!more)}>{icon('更多')}</button>}
      </form>
      {more&&<nav aria-label="快捷操作">
        {['上传图片','导入资料','填写进度'].map((name,n)=>
          <button key={name} onClick={()=>{toggleMore(false);show(name)}}>{icon(['拍名片','上传简历','进度','直接聊'][n])}{name}</button>)}
        <small>仅保存在此浏览器 · 请勿在公共设备填写</small>
      </nav>}
    </footer>
    <dialog ref={dialog} onCancel={close}>
      <strong>{panel}</strong>
      {panel==='填写进度'?groups.map(([name],j)=>name&&<button key={name} className="item" onClick={()=>{update({index:j});show('')}}>{name}<span>{j===i?'当前':s.skipped.includes(j)?'稍后填写':s.done.includes(j)?'已完成':'待填写'} 〉</span></button>):
      panel==='重新填写'?<p>重新填写会清空本次对话和报名草稿，确定继续吗？</p>:
      panel==='确认经营数据'&&money?<p>您输入的是“{s.input}”。请确认这笔{money.key}属于上一年度，且币种是人民币。其他年度或币种请关闭并重新填写。</p>:
      panel==='导入资料'?<>
        <p>粘贴文字或选择 UTF-8 文本文件，每行一项。证件号码请在专用卡片填写。</p>
        <input type="file" accept=".txt,text/plain" onChange={async e=>{
          const file=e.target.files?.[0]
          if(!file)return
          // 限制文件大小，避免一次性解码大文件影响移动端响应。
          if(file.size>100000)return tell('请选择 100 KB 以内的文本文件。')
          try{write(await file.text());preview({});tell('')}
          catch{tell('读取失败，请直接粘贴文字。')}
        }}/>
        <textarea value={material} aria-label="资料文字" placeholder={'姓名：林晨\n手机：13800000000\n公司：云帆科技'} onChange={e=>{write(e.target.value);preview({});tell('')}}/>
        {Object.entries(candidate).map(([k,x])=><p key={k}>{k}：{x}
          {v[k]&&v[k]!==x&&<button className="link" onClick={()=>preview({...candidate,[k]:v[k]})}>保留原值「{v[k]}」</button>}
        </p>)}
        <em>{notice}</em>
      </>:panel==='上传图片'?<>
        <p>选择图片后可对照填写，图片只在当前页面预览，不自动识别。</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
          const file=e.target.files?.[0]
          if(!file)return
          if(!['image/jpeg','image/png','image/webp'].includes(file.type))return tell('请选择 JPG、PNG 或 WebP 图片')
          view(URL.createObjectURL(file))
          if(!active)update({index:0})
          show('');tell('')
        }}/>
        <em>{notice}</em>
      </>:<p>本机按规则整理信息。例如“我叫林晨，女，1988年6月18日”或“把职务改成总经理”。可在进度中切换信息组，点击确认后计入进度。输入“重新填写”可清空本机草稿。按住说话，松开结束，上滑取消。每次最长 60 秒。本机支持中文识别时可核对转写后发送，录音仅供本页回听。</p>}
      <div className="actions"><button onClick={()=>{show('');tell('');write('');preview({})}}>关闭</button>
        {panel==='重新填写'?<button className="primary" onClick={()=>{voice.clear();remember({});review(undefined);typeMode(false);toggleMore(false);set(fresh());warn('');close()}}>确认重新填写</button>:
        panel==='确认经营数据'&&money?<button className="primary" onClick={()=>{
          update({index:5,input:'',draft:{...v,[money.key]:money.value},log:[...s.log,s.input,'#'+money.key+'为 '+money.value+' 亿元人民币，请核对后确认。']})
          close()
        }}>确认上年度人民币</button>:
        panel==='导入资料'&&<button className="primary" onClick={()=>{
          if(Object.keys(candidate).length)return apply(candidate)
          try{preview(parseMaterial(material));tell('')}
          catch(err){tell(err instanceof Error?err.message:'请核对文字格式')}
        }}>{Object.keys(candidate).length?'应用候选值':'提取字段'}</button>}
      </div>
    </dialog>
  </main>
}
createRoot(document.getElementById('root')!).render(<Demo/>)
