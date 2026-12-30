import { useEffect, useRef, useState } from 'react'

// 只使用明确支持端侧处理的识别器，避免浏览器默认的联网识别。
interface LocalRecognizer {
  processLocally: boolean
  lang: string
  continuous: boolean
  onresult: (event: {results: ArrayLike<ArrayLike<{transcript:string}>>}) => void
  onend: () => void
  onerror: () => void
  start(): void
  stop(): void
  abort(): void
}
type Options = {langs:string[],processLocally:true}
interface Engine {
  new(): LocalRecognizer
  available(options:Options): Promise<string>
  install(options:Options): Promise<boolean>
}
const browser = window as Window & {SpeechRecognition?:Engine,webkitSpeechRecognition?:Engine}
const engine = browser.SpeechRecognition || browser.webkitSpeechRecognition
const options:Options = {langs:['zh-CN'],processLocally:true}

// 每次按压拥有独立会话，避免授权迟到或旧转写结果写入下一条消息。
interface Session {
  id:number
  y:number
  cancel:boolean
  released:boolean
  recorder?:MediaRecorder
  speech?:LocalRecognizer
  text:string
  timer?:number
}

// 录音仅保留在本页内存，转写结果回填输入框供本人校对。
export function useVoice(append:(value:string)=>void){
  const current=useRef<Session|null>(null)
  const [status,setStatus]=useState('')
  const [audio,setAudio]=useState('')
  const [busy,setBusy]=useState(false)
  const [pack,setPack]=useState('')
  const callback=useRef(append)
  callback.current=append
  useEffect(()=>()=>{if(audio)URL.revokeObjectURL(audio)},[audio])

  // 用户主动安装语言包时才下载资源，不上传录音。
  async function install(){
    if(!engine?.install)return
    setPack('installing')
    try{
      const ready=await engine.install(options)
      setPack(ready?'available':'downloadable')
      setStatus(ready?'中文语音包已就绪，请重新按住说话。':'安装未完成，可重试或使用文字。')
    }catch{setPack('downloadable');setStatus('浏览器未能安装中文语音包。')}
  }

  // 松开、失焦及系统中断都必须释放麦克风。
  function end(cancel=false,id?:number){
    const job=current.current
    if(!job||(id!==undefined&&job.id!==id))return
    clearTimeout(job.timer)
    job.released=true
    if(cancel||job.cancel||!job.recorder){
      current.current=null
      setBusy(false)
      setStatus(cancel||job.cancel?'已取消录音':'请在允许麦克风权限后重新按住说话。')
    }else{
      setStatus('正在整理语音…')
    }
    if(job.recorder?.state==='recording')job.recorder.stop()
    job.recorder?.stream.getTracks().forEach(track=>track.stop())
    if(current.current!==job)job.speech?.abort()
    else job.speech?.stop()
  }
  useEffect(()=>{
    const cancel=()=>end(true)
    const hide=()=>{if(document.hidden)cancel()}
    window.addEventListener('blur',cancel)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      window.removeEventListener('blur',cancel)
      document.removeEventListener('visibilitychange',hide)
      cancel()
    }
  },[])

  // 录音和本地识别分别结束，两者完成后才开放下一次输入。
  async function start(id:number,y:number){
    if(current.current||pack==='installing')return
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
      setStatus('此浏览器无法录音，请使用本机或 HTTPS 页面，或改用文字。')
      return
    }
    const job:Session={id,y,cancel:false,released:false,text:''}
    current.current=job
    setBusy(true)
    setStatus('正在开启麦克风…')
    const support=engine?.available?.(options).catch(()=>'unavailable')
    let stream:MediaStream|undefined
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(current.current!==job){stream.getTracks().forEach(t=>t.stop());return}
      const recorder=job.recorder=new MediaRecorder(stream)
      const chunks:Blob[]=[]
      let stopped=false
      let recognized=false
      const finish=()=>{
        if(current.current!==job||!stopped||!recognized)return
        current.current=null
        clearTimeout(job.timer)
        setBusy(false)
        if(chunks.length)setAudio(URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType})))
        if(job.text)callback.current(job.text)
        setStatus(job.text?'请核对转写，再点击发送。':chunks.length?'可回听并补写文字。本次未获得本机转写。':'未录到声音，请重新按住说话。')
      }
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      recorder.onstop=()=>{
        stopped=true
        if(current.current!==job)return
        if(!job.released)end(false,id)
        // 部分浏览器识别结束事件可能缺失，超时后仍提供回听。
        job.timer=window.setTimeout(()=>{job.speech?.abort();recognized=true;finish()},3500)
        finish()
      }
      recorder.onerror=()=>{if(current.current===job){end(true);setStatus('录音中断，请重试。')}}
      recorder.start()
      setAudio('')
      setStatus('正在录音，松开结束，上滑取消')
      job.timer=window.setTimeout(()=>end(false,id),60000)
      const state=await support
      if(current.current!==job)return
      setPack(state||'unavailable')
      if(!job.released&&state==='available'&&engine&&'processLocally' in engine.prototype){
        const speech=job.speech=new engine()
        speech.processLocally=true
        speech.lang='zh-CN'
        speech.continuous=true
        speech.onresult=e=>{job.text=Array.from(e.results,r=>r[0].transcript).join('').trim()}
        speech.onend=speech.onerror=()=>{recognized=true;finish()}
        try{speech.start()}catch{job.speech=undefined;recognized=true}
      }else{recognized=true;finish()}
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      if(current.current===job){end(true);setStatus('无法使用麦克风，请检查权限和设备，或使用文字。')}
    }
  }

  // 捕获指针，手指滑出按钮后仍可松开结束。键盘支持空格和回车。
  const controls:React.ButtonHTMLAttributes<HTMLButtonElement>={
    onContextMenu:e=>e.preventDefault(),
    onPointerDown:e=>{
      if(!e.isPrimary||e.button!==0)return
      e.currentTarget.setPointerCapture(e.pointerId)
      void start(e.pointerId,e.clientY)
    },
    onPointerMove:e=>{
      const job=current.current
      if(!job?.recorder||job.id!==e.pointerId||job.released)return
      job.cancel=job.y-e.clientY>55
      setStatus(job.cancel?'松开取消录音':'正在录音，松开结束，上滑取消')
    },
    onPointerUp:e=>end(false,e.pointerId),
    onPointerCancel:e=>end(true,e.pointerId),
    onLostPointerCapture:e=>{if(!current.current?.released)end(true,e.pointerId)},
    onKeyDown:e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)void start(-1,0)}},
    onKeyUp:e=>{if([' ','Enter'].includes(e.key))end(false,-1)},
    onBlur:()=>end(true,-1)
  }
  function clear(){end(true);setAudio('');setStatus('')}
  return {controls,status,busy,audio,clear,install,pack}
}
