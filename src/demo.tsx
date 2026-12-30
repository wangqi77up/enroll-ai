import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {groups,fields,finance,limits,extract,type Values} from './questions'
import './demo.css'

// 单用户演示使用独立命名空间，重填不会影响工作台。
const key='enroll-ai:gcpp2:demo:1'
const end=groups.length
const fresh=()=>({
  index:-1, input:'', draft:{} as Values, confirmed:{} as Values,
  skipped:[] as number[], done:[] as number[], log:[] as string[],
  time:new Date().toTimeString().slice(0,5)
})
type State=ReturnType<typeof fresh>
// 存储不可用时保留内存中的交互能力。
function restore():State{
  try{return JSON.parse(localStorage.getItem(key)||'null')??fresh()}
  catch{return fresh()}
}

// 资料和语音仅用虚构样例，避免将本地文件发送至外部。
const samples:Record<string,[number,Values]>={
  拍名片:[6,{现任单位中文名称:'云帆示例科技有限公司',职务:'总经理'}],
  粘贴官网:[12,{企业简介:'云帆示例科技专注于智能制造，为工厂提供生产管理软件。'}],
  上传简历:[5,{全职工作年限:'20',管理年限:'15',现单位任职年限:'8'}],
  语音:[0,{中文姓名:'林晨',性别:'女',出生日期:'1988-06-18'}]
}
const icons:Record<string,string>={
  进度:'M3 6h18M3 12h12M3 18h18',
  重填:'M4 12a8 8 0 1 0 2-5M4 3v6h6',
  拍名片:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  上传简历:'M5 3h10l4 4v14H5ZM9 16v-5m-2 2 2-2 2 2M14 3v5h5',
  粘贴官网:'M10 14l4-4M8 10l-3 3a4 4 0 0 0 6 6l3-3M16 14l3-3a4 4 0 0 0-6-6l-3 3',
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
  const [error,warn]=useState('')
  const [failed,fail]=useState(false)
  const [panel,show]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const chat=useRef<HTMLElement>(null)
  const {index:i,draft:v,confirmed:c}=s
  const active=i>=0&&i<end
  const list=active?fields(i,v):[]
  const required=groups.flatMap((_,j)=>fields(j,c)).filter(k=>k.endsWith('*')).map(k=>k.slice(0,-1))
  const count=required.filter(k=>c[k]).length+Number(finance.some(k=>c[k]))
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
    if(chat.current)chat.current.scrollTop=i===-1?0:chat.current.scrollHeight
  },[i,s.log.length,error])

  // 修改只写入候选值，历史确认内容保留到下一次明确确认。
  function update(change:Partial<State>){
    warn('')
    set({...s,...change})
  }
  function send(){
    const text=s.input.trim()
    if(!text)return
    if(/^重新填写[。！!]?$/u.test(text)){show('重新填写');return}
    if(/^(跳过|稍后填写)$/.test(text)&&active){advance(true);return}
    if(/[?？]|学费|开课|代写|帮我写/.test(text)){
      update({input:'',log:[...s.log,text,'#'+(/代写|帮我写/.test(text)?'个人自述需本人完成。可以从您遇到的挑战和学习期待说起。':'请向招生老师核实项目详情。我们继续填写吧。')]})
      return
    }
    const index=active?i:0
    const data=/^(直接聊|开始|帮我填写报名表|你好)$/.test(text)?{}:extract(index,text,v)
    update({index,input:'',draft:{...v,...data},log:[...s.log,text]})
  }

  // 校验通过才进入进度；暂缓项放到普通问题之后统一补问。
  function advance(skip:boolean){
    const confirmed={...c}
    if(!skip){
      for(const raw of groups[i].slice(2)){
        const k=raw.replace('*','')
        const value=v[k]?.trim()
        if(!list.includes(raw)||!value){delete confirmed[k];continue}
        if(limits[k]&&value.length>limits[k])return warn(k+'超过字数限制')
        if(k==='行业类别'&&!(value.split(/[、,，]/).filter(Boolean).length<=10))return warn('最多选择 10 个行业')
        confirmed[k]=value
      }
      if(i===7&&!confirmed.行业类别?.includes('金融'))delete confirmed.资产管理规模
      if(i===8&&!finance.some(k=>confirmed[k]))return warn('请至少填写一项适用的经营数据')
      if((i===10||i===11)&&v[list[0].slice(0,-1)]>v[list[1].slice(0,-1)])return warn('结束时间不能早于开始时间')
    }
    const done=s.done.filter(j=>j!==i && !(j===8&&!finance.some(k=>confirmed[k])))
    if(!skip||i===4)done.push(i)
    const skipped=s.skipped.filter(j=>j!==i)
    if(skip&&i!==4)skipped.push(i)
    const next=groups.findIndex((_,j)=>!done.includes(j)&&!skipped.includes(j))
    const index=next>=0?next:skipped[0]??end
    update({confirmed,done,skipped,index,log:[...s.log,groups[i][0]+(skip?' · 已跳过':' · 已确认')]})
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
      <article>您好，我是 <b>AI 报名表填写助手</b>。对话信息仅用于填写报名表，不会外传。<p>中途退出后，再次进入会继续上次的填写。如需重新填写，请跟我说“<button className="link" onClick={()=>show('重新填写')}>重新填写</button>”。</p></article>
      <article>我们来填写全球企业家计划（GCPP）二期班的报名表。您可以先发一张名片，也可以直接聊。</article>
      {s.log.map((line,n)=>line.startsWith('#')?<article key={n}>{line.slice(1)}</article>:<aside key={n}>{line}</aside>)}
      {i===-1&&<button className="start" onClick={()=>update({index:0,log:[...s.log,'直接聊']})}>{icon('直接聊')}直接聊，开始填写</button>}
      {active&&<form onSubmit={e=>{e.preventDefault();advance(false)}}>
        <strong>{groups[i][0]}</strong><p>{groups[i][1]}</p>
        {list.map(raw=>{
          const k=raw.replace('*','')
          const opts=k.endsWith('性别')?['男','女']:k.startsWith('是否')?['是','否']:null
          const type=k.includes('日期')||k==='签证到期时间'?'date':k.endsWith('时间')?'month':k.includes('邮箱')?'email':/年限|人数/.test(k)||finance.includes(k)||k==='公司资产'?'number':'text'
          const props={required:raw.endsWith('*'),value:v[k]||'',onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>update({draft:{...v,[k]:e.target.value}})}
          return <label key={k}>{k}{props.required&&<em> *</em>}
            {opts?<select {...props}><option value="">请选择</option>{opts.map(o=><option key={o}>{o}</option>)}</select>:
            limits[k]?<textarea {...props} maxLength={limits[k]} placeholder={'限 '+limits[k]+' 字'}/>:
            <input {...props} type={type} pattern={k.includes('手机号码')?'1[0-9]{10}':undefined} min={type==='number'&&k!=='上年利润额'?0:undefined} step={type==='number'&&!/年限|人数/.test(k)?'any':undefined}/>}
            {c[k]&&c[k]!==v[k]&&<small>原值：{k==='证件号码'?'已隐藏':c[k]}</small>}
          </label>
        })}
        {i===5&&Number(v.管理年限)>Number(v.全职工作年限)&&<p>管理年限超过工龄，请复核。</p>}
        {error&&<em>{error}</em>}
        <div className="actions"><button type="button" onClick={()=>advance(true)}>稍后填写</button><button className="primary">确认无误</button></div>
      </form>}
      {i===end&&<article><strong>报名草稿摘要</strong>{Object.entries(c).map(([k,x])=><p key={k}>{k}：{k==='证件号码'?'••••':x}</p>)}<p>已完成核对。演示到此结束，未签名或提交。</p></article>}
    </section>
    <footer>
      {failed&&<button onClick={save}>未保存，点击重试</button>}
      <nav>{Object.keys(samples).slice(0,3).map(k=><button key={k} onClick={()=>show(k)}>{icon(k)}{k}</button>)}</nav>
      {/* 由浏览器统一处理回车与点击，防止回车同时触发弹窗按钮。 */}
      <form className="box" onSubmit={e=>{e.preventDefault();send()}}>
        <button type="button" aria-label="拍名片" onClick={()=>show('拍名片')}>{icon('拍名片')}</button>
        <input placeholder="发消息或输入回答…" aria-label="消息" value={s.input} onChange={e=>update({input:e.target.value})}/>
        <button type="button" aria-label="模拟语音" onClick={()=>show('语音')}>{icon('语音')}</button>
        <button aria-label="发送" className="primary" disabled={!s.input.trim()} onClick={send}>{icon('发送')}</button>
      </form>
      <small>本地演示 · 请使用虚构信息 · 同一浏览器可续填</small>
    </footer>
    <dialog ref={dialog} onCancel={()=>show('')}>
      <strong>{panel}</strong>
      {panel==='填写进度'?groups.map(([name],j)=><button key={name} className="item" onClick={()=>{update({index:j});show('')}}>{name}<span>{j===i?'当前':s.skipped.includes(j)?'稍后填写':s.done.includes(j)?'已完成':'待填写'} 〉</span></button>):
      panel==='重新填写'?<p>重新填写会清空本次对话和报名草稿，确定继续吗？</p>:
      samples[panel]&&<p>模拟识别结果：{Object.values(samples[panel][1]).join('，')}。将更新对应候选项，请核对后确认。</p>}
      <div className="actions"><button onClick={()=>show('')}>关闭</button>
        {panel==='重新填写'?<button className="primary" onClick={()=>{set(fresh());warn('');show('')}}>确认重新填写</button>:
        samples[panel]&&<button className="primary" onClick={()=>{
          const [index,data]=samples[panel]
          update({index,draft:{...v,...data},log:[...s.log,panel+'（模拟）']})
          show('')
        }}>使用示例</button>}
      </div>
    </dialog>
  </main>
}
createRoot(document.getElementById('root')!).render(<Demo/>)
