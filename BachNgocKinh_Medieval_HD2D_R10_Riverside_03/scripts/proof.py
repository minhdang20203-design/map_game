"""Exercise the actual offline build with Chrome + websocket-client on a temporary profile."""
from pathlib import Path
import base64, hashlib, json, os, subprocess, sys, tempfile, time
import urllib.request
import websocket

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'proof'
out.mkdir(exist_ok=True)
browser=next(p for p in [Path(os.getenv('CHROME','chrome')),Path('C:/Program Files/Google/Chrome/Application/chrome.exe')] if p.is_file())
page=(ROOT/'index.html').as_uri()
shots='rimCourt rimLeaves fireGate castPier bakeryFinal innFinal farmFinal forgeFinal libraryFinal dockFinal gateFinal roofFinal wellFinal noonDial duskDial nightDial day0 day1 day2 day3 day4 day5 day6 day7 day8 day9 smith smithPortrait smithEvening smithEast smithRaise smithRest smithWalk 0 1 4 closeup stairs clock cliff trees dusk night map inn well gate cathedral tower pier west east pine south forecourt steps door vespers approach'.split()
jobs=sys.argv[1:] or ['route',*shots]
if jobs!=['gallery'] and not set(jobs)<=set(shots+['route','model','live','play','entry','smithTest','life','clip','rehearse','bench','album','stages','finalTest','review','soundTest','touch','compareFade','details','coverage']):raise ValueError(jobs)
width=int(os.getenv('R6_WIDTH','1920'))
height=width*9//16
sys.stdout.reconfigure(encoding='utf8')
events={'consoleErrors':[],'pageErrors':[],'logErrors':[],'warnings':[],'external':[]}
def on_event(msg):
    method=msg.get('method','')
    p=msg.get('params',{})
    if method=='Runtime.exceptionThrown':
        details=p['exceptionDetails']
        events['pageErrors'].append(details.get('exception',{}).get('description',details.get('text')))
    if method=='Runtime.consoleAPICalled' and p['type'] in ('error','warning','assert'):
        target='warnings' if p['type']=='warning' else 'consoleErrors'
        events[target].append(' '.join(str(a.get('value',a.get('description','')))[:420] for a in p['args']))
    if method=='Log.entryAdded' and p['entry']['level']=='error':
        events['logErrors'].append(p['entry']['text'][:500])
    if method=='Network.requestWillBeSent':
        url=p['request']['url']
        if url.startswith(('http:','https:')):events['external'].append(url[:200])

seq=0
def send(method,**params):
    global seq
    seq+=1
    ws.send(json.dumps(dict(id=seq,method=method,params=params)))
    while True:
        msg=json.loads(ws.recv())
        if msg.get('id')==seq:
            if 'error' in msg:raise RuntimeError(msg['error'])
            return msg.get('result',{})
        on_event(msg)

def js(expr):
    r=send('Runtime.evaluate',expression='(async()=>{'+expr+'})()',awaitPromise=True,returnByValue=True)
    if 'exceptionDetails' in r:raise RuntimeError(r['result'].get('description',r['exceptionDetails']))
    return r['result'].get('value')

def visit(suffix):
    send('Page.navigate',url=page+suffix)
    for _ in range(400):
        if js("return location.href.split('?')[0].endsWith('/index.html') && document.readyState==='complete' && !!window.r9Ready"):break
        if events['pageErrors']:raise RuntimeError(events)
        time.sleep(.05)
    else:raise RuntimeError('No R9 runtime')
    return js("await r9Ready;return {title:document.title,wait:document.getElementById('wait').style.opacity,ms:performance.now()}")

def tour():
    return js("""
      await r9Ready
      const key=k=>{for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{key:k}))}
      await new Promise(ok=>setTimeout(ok,1600))
      const c=document.getElementById('world'),times=[],regions=new Set()
      const frame=()=>new Promise(ok=>requestAnimationFrame(ok))
      const start=await frame()
      let prev=start,stage=0
      key('t')
      do {
        const t=await frame()
        times.push(t-prev);prev=t
        if(t-start>12200*(stage+1)&&stage<2){key('n');stage++}
        regions.add(document.querySelector('#district').textContent)
      } while (prev-start<61000&&document.getElementById('tour').getAttribute('aria-pressed')==='true')
      times.sort((a,b)=>a-b)
      const elapsed=(prev-start)/1000
      return {width:c.width,height:c.height,elapsed,fps:times.length/elapsed,regions:[...regions],
              p95:times[Math.floor(times.length*.95)],max:times.at(-1),over25:times.filter(t=>t>25).length,
              gl:c.getContext('webgl2').getError(),completed:elapsed>33&&elapsed<61&&stage===2}
    """)

def record(showcase):
    # Fixed simulation interval prevents GPU readback and video encoding from changing game speed.
    js("return (await r9Ready).capture('day0',%d,%d).length"%(width,height))
    js("document.querySelectorAll('#title,nav,#fieldbar,#hint,#veil,#wait').forEach(el=>el.style.display='none')")
    def picture(i):
        result=js(f"return (await r9Ready).reelFrame({i},{str(showcase).lower()})")
        if result=='dialog':
            result=send('Page.captureScreenshot',format='jpeg',quality=98)['data']
        return base64.b64decode(result)
    if showcase:
        for i in (22,99,157,207,253,305,377,423,521,584):
            (out/f'reel_{i}.jpg').write_bytes(picture(i))
        return
    target=out/'R9_HoanThien.mp4'
    silent=Path(tmp)/'film.mp4'
    pcm=Path(tmp)/'mix.pcm'
    args=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30',
          '-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
          '-c:v','libx264','-preset','fast','-crf','15','-threads','6','-colorspace','bt709','-color_trc','bt709',
          '-color_primaries','bt709','-movflags','+faststart',str(silent)]
    with subprocess.Popen(args,stdin=subprocess.PIPE) as enc:
        for i in range(600):
            enc.stdin.write(picture(i))
            if i%60==59:print('video',i+1,flush=True)
        enc.stdin.close()
        if enc.wait():raise RuntimeError('ffmpeg failed')
    audio=js('return await (await r9Ready).reelAudio()')
    pcm.write_bytes(base64.b64decode(audio.pop('pcm')))
    print('mix',audio,flush=True)
    assert .001<audio['rms']<audio['peak']<1 and pcm.stat().st_size==3840000 and audio['events']['hammer']>=2
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(silent),'-f','s16le','-ar','48000','-ac','2','-i',str(pcm),
        '-map','0:v:0','-map','1:a:0','-c:v','copy','-af','loudnorm=I=-20:TP=-2:LRA=12','-ar','48000','-c:a','aac','-b:a','192k','-t','20','-movflags','+faststart',str(target)],check=True)
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=duration,nb_frames,width,height,r_frame_rate,codec_name','-of','json',str(target)]))['streams'][0]
    assert int(probe['nb_frames'])==600 and float(probe['duration'])==20 and probe['width']==width
    probe['audio']=audio
    (out/'reel.json').write_text(json.dumps(probe,indent=2),encoding='utf8')
    print('video',probe)
    return probe

def compare_fade():
    previous=ROOT.parent/'_R9_archive_before_life'/'before_actor_fade'/'index.html'
    assert hashlib.sha256(previous.read_bytes()).hexdigest()=='f29575a1dfd24428ae001283426f5c55080668e2eb387e9f0e810f355da5a5c4'
    folder=out/'fade'
    folder.mkdir(exist_ok=True)
    names=('west','east','south')
    for prefix,html in [('old',previous),('new',ROOT/'index.html')]:
        url=html.as_uri()+'?test'
        send('Page.navigate',url=url)
        for _ in range(500):
            if js("return location.href==="+json.dumps(url)+"&&document.readyState==='complete'&&!!window.r9Ready"):break
            time.sleep(.05)
        else:raise RuntimeError(prefix)
        for n in names:
            data=js(f"return (await r9Ready).capture('{n}',1920,1080)")
            (folder/f'{prefix}_{n}.png').write_bytes(base64.b64decode(data))
    send('Emulation.setDeviceMetricsOverride',width=1400,height=1220,deviceScaleFactor=1,mobile=False)
    markup="""<!doctype html><meta charset="utf-8"><title>R9 · Tầm nhìn</title><style>
    *{box-sizing:border-box}body{margin:0;padding:24px;background:#101a20;color:#fff2d9;font:18px 'Segoe UI',sans-serif}
    header{display:flex;justify-content:space-between;align-items:baseline;padding:0 0 16px;border-bottom:1px solid #485055}
    h1{font:normal 31px Georgia;margin:0}span{color:#eec17d}
    section{display:grid;grid-template-columns:1fr 1fr;gap:12px}article{position:relative;overflow:hidden;height:316px;background:#192427}
    img{position:absolute;top:-436px;left:-548px}h2{font:600 18px/36px 'Segoe UI';margin:9px 0 2px;color:#ffcf8b}
    b{position:absolute;top:10px;left:10px;padding:5px 10px;background:#101720ec;border-left:3px solid #efb870;font:15px 'Segoe UI'}
    </style><header><h1>Bạch Ngọc Kinh &nbsp; <span>R9</span></h1><span>Tầm nhìn nhân vật &nbsp; / &nbsp; Ảnh trong game ở tỉ lệ 1:1</span></header>"""
    for key,label in zip(names,['Dưới tán cây','Sau nhà gác','Khi chỉ một phần cơ thể bị che']):
        markup+='<h2>'+label+'</h2><section>'
        for side,title in [('old','Trước'),('new','Sau')]:
            markup+=f'<article><a href="{side}_{key}.png"><img src="{side}_{key}.png"></a><b>{title}</b></article>'
        markup+='</section>'
    board=folder/'compare.html'
    board.write_text(markup,encoding='utf-8')
    send('Page.navigate',url=board.as_uri())
    for _ in range(300):
        if js("return document.images.length===6 && document.readyState==='complete'"):break
        time.sleep(.05)
    size=js("await Promise.all(Array.from(document.images,v=>v.decode()));return document.body.offsetHeight")
    png=send('Page.captureScreenshot',format='png',clip=dict(x=0,y=0,width=1400,height=size,scale=1))
    (folder/'R9_Mo_nhan_vat.png').write_bytes(base64.b64decode(png['data']))
    assert not any(events.values()),events
    print('Compared',names,size)

def sound_test():
    # Measure identical, seeded Web Audio scenes at near/far listener positions.
    visit('?test')
    result=js((ROOT/'src'/'sound.js').read_text(encoding='utf8').split('const townAudio=')[0]+"""
      function clamp(x,a,b){return Math.min(b,Math.max(a,x))}
      const results={}
      for(const [name,x,z] of [['water',0,-8],['wheel',-4,-3.4],['fire',10,-2.55],['far',-27,33]]){
        const ctx=new OfflineAudioContext(2,48000,48000),mix=villageMix(ctx)
        for(let j=0;j<30;j++)mix.tick(j/30,{x,z},1,false,0,'stone')
        const buffer=await ctx.startRendering()
        let sum=0
        for(let k=0;k<2;k++)for(const v of buffer.getChannelData(k))sum+=v*v
        results[name]=+(20*Math.log10(Math.sqrt(sum/96000))).toFixed(2)
      }
      return results
    """)
    print(result)
    assert all(result[k]>result['far']+5 for k in ['water','wheel','fire'])
    assert not any(events.values()),events
    (out/'distance_dbfs.json').write_text(json.dumps(result,indent=2),encoding='utf8')

def check_review():
    album=(out/'R9_Duyet.html').as_uri()
    def navigate_album(suffix):
        send('Page.navigate',url=album+suffix)
        for _ in range(300):
            if js("return location.href==="+json.dumps(album+suffix)+" && document.readyState==='complete'"):return
            time.sleep(.05)
        raise RuntimeError('Album did not finish loading')
    navigate_album('')
    review=js("""
      const v=document.querySelector('video'),results=[]
      const all=()=>Promise.all(Array.from(document.images,i=>i.decode()))
      await all()
      for(let i=0;i<12;i++){
        const pair=[...document.querySelectorAll('#compare img')]
        await Promise.all(pair.map(x=>x.decode()))
        results.push(pair.map(x=>[x.src.split('/').at(-1),x.naturalWidth,x.naturalHeight]))
        document.querySelector('#next').click()
      }
      if(v.readyState<1)await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=no})
      return {pairs:results,grid:document.querySelectorAll('.grid img').length,wrap:document.querySelector('#counter').textContent,duration:v.duration}
    """)
    assert review['grid']==10 and review['wrap']=='1 / 12' and abs(review['duration']-20)<.03
    assert len(set(p[0][0] for p in review['pairs']))==12
    assert all(len(p)==2 and p[0]==p[1] and p[0][1:]==[1920,1080] for p in review['pairs'])
    send('Emulation.setDeviceMetricsOverride',width=1640,height=2350,deviceScaleFactor=1,mobile=False)
    navigate_album('?board')
    height=js("await Promise.all(Array.from(document.images,i=>i.decode()));return document.getElementById('board').offsetHeight")
    board=send('Page.captureScreenshot',format='jpeg',quality=96,clip=dict(x=0,y=0,width=1640,height=height,scale=1))
    (out/'R9_Truoc_Sau.jpg').write_bytes(base64.b64decode(board['data']))
    print('Album',len(review['pairs']),review['grid'],review['duration'],height)
    review.update(events)
    (out/'review.json').write_text(json.dumps(review,indent=2),encoding='utf8')
    assert not any(events.values()),events

def reactions():
    def state():return js('return (await r9Ready).finalState()')
    def key(k):
        for mode in ('keyDown','keyUp'):send('Input.dispatchKeyEvent',type=mode,key=k,code='Key'+k.upper())
    visit('?test')
    js("(await r9Ready).visitBakery()")
    time.sleep(.6)
    initial=state()
    print('initial',initial,flush=True)
    assert initial['audio']['state']=='locked' and initial['marker'] and initial['nearest']=='baker'
    (out/'E.png').write_bytes(base64.b64decode(send('Page.captureScreenshot',format='png')['data']))
    key('e')
    time.sleep(.25)
    greeting=state()
    print('greet',greeting,flush=True)
    assert greeting['speaker']=='baker' and greeting['audio']['state']=='running'
    (out/'Greet.png').write_bytes(base64.b64decode(send('Page.captureScreenshot',format='png')['data']))
    key('e')
    assert not state().get('speaker')
    send('Emulation.setTouchEmulationEnabled',enabled=True)
    send('Input.dispatchTouchEvent',type='touchStart',touchPoints=[initial['touch']])
    send('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
    time.sleep(.13)
    touched=state()
    assert touched['speaker']=='baker',touched
    key('n')
    js("window.go(0)")
    assert not state()['marker'] and not state().get('speaker')
    check=js('return (await r9Ready).auditFinal()')
    js("document.querySelector('#sound').click()")
    time.sleep(.15)
    assert state()['audio']['muted']
    visit('?test&reload')
    restored=state()
    assert restored['audio']['muted'] and restored['audio']['state']=='locked'
    key('v')
    time.sleep(.18)
    assert not state()['audio']['muted']
    check.update(initial=initial,greet=greeting,tap=touched,restored=restored,**events)
    (out/'interactions.json').write_text(json.dumps(check,ensure_ascii=False,indent=1),encoding='utf8')
    print('interaction',check['periods'],check['audio'],check['surfaces'],flush=True)
    assert len(check['callers'])==10 and all(row['views'] and all(v['turned'] and v['talk'] for v in row['views']) for row in check['callers'])
    levels=check['periods']
    assert levels[0]['lit']==0<levels[1]['lit']<levels[2]['lit']<levels[3]['lit']==levels[3]['total']
    assert [levels[k]['dialMinute'] for k in (0,3,4)]==[495,1055,1270]
    assert check['hammer']==[4,8] and check['audio']['events']['hammer']==2
    assert all(check['audio']['events'][k]>0 for k in ['wood','stone','grass','bell','cricket','bird','greeting'])
    assert check['surfaces']['stone']['dust']>0 and check['surfaces']['grass']['dust']>0
    assert not any(events.values()),events

def benchmark():
    # Compare the two untouched local builds in one browser, with the same viewport, camera sequence and warmup.
    rows=[]
    for name,html in [('R8',ROOT.parent/'BachNgocKinh_Medieval_HD2D_R8'/'index.html'),('R9',ROOT/'index.html')]:
        send('Page.navigate',url=html.as_uri())
        for _ in range(400):
            if js(f"return location.href==={json.dumps(html.as_uri())} && document.readyState==='complete' && !!window.r6Ready"):break
            time.sleep(.05)
        else:raise RuntimeError('Benchmark load '+name)
        stats=js("""
          await r6Ready
          const canvas=document.querySelector('#world'), gl=canvas.getContext('webgl2')
          const wait=()=>new Promise(ok=>requestAnimationFrame(ok))
          const visits=[0,2,4,7,8,9,5,6,1,3]
          for(const i of visits){window.go(i,0,.752);await wait();await wait()}
          const frames=[],calls=[]
          for(const i of visits){
            window.go(i,0,.752)
            await wait()
            const start=await wait();let now=start,count=0
            while(now-start<1200){now=await wait();count++}
            frames.push([i,count,now-start])
          }
          let total=0
          const keys=['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']
          const original=keys.map(k=>gl[k])
          keys.forEach((k,j)=>gl[k]=function(...args){total++;return original[j].apply(gl,args)})
          for(const i of visits){total=0;window.go(i,0,.752);calls.push(total)}
          keys.forEach((k,j)=>gl[k]=original[j])
          return {width:canvas.width,height:canvas.height,frames,calls,gl:gl.getError()}
        """)
        stats['fps']=sum(s[1] for s in stats['frames'])*1000/sum(s[2] for s in stats['frames'])
        stats.update(name=name,sha256=hashlib.sha256(html.read_bytes()).hexdigest())
        print(name,'fps',stats['fps'],'calls',stats['calls'],flush=True)
        rows.append(stats)
    a,b=rows
    delta=max(y-x for x,y in zip(a['calls'],b['calls']))
    report=dict(results=rows,maxAdditionalDraws=delta,fpsDeltaPercent=(b['fps']/a['fps']-1)*100,**events)
    (out/'benchmark.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    assert all(not r['gl'] and min(r['calls'])>0 for r in rows) and not any(events.values())
    assert delta<=25 and report['fpsDeltaPercent']>=-10,report

def run():
    browser_version=send('Browser.getVersion')['product']
    for domain in ['Page','Runtime','Log','Network']:send(domain+'.enable')
    send('Emulation.setDeviceMetricsOverride',width=width,height=height,deviceScaleFactor=1,mobile=False)
    if jobs==['bench']:return benchmark()
    if jobs==['finalTest']:return reactions()
    if jobs==['compareFade']:return compare_fade()
    if jobs==['touch']:
        send('Emulation.setDeviceMetricsOverride',width=412,height=915,deviceScaleFactor=1,mobile=True)
        send('Emulation.setTouchEmulationEnabled',enabled=True)
        visit('?test&mobile')
        first=js("const api=await r9Ready;api.visitBakery();return api.finalState()")
        time.sleep(.52)
        send('Input.dispatchTouchEvent',type='touchStart',touchPoints=[first['touch']])
        send('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
        time.sleep(.3)
        result=js("return (await r9Ready).finalState()")
        print(first,result)
        (out/'mobile.png').write_bytes(base64.b64decode(send('Page.captureScreenshot',format='png')['data']))
        assert first['audio']['state']=='locked' and result['speaker']=='baker' and result['audio']['state']=='running'
        assert not any(events.values()),events
        (out/'touch.json').write_text(json.dumps(dict(first=first,result=result,**events),ensure_ascii=False,indent=1),encoding='utf8')
        return
    if jobs==['review']:return check_review()
    if jobs==['soundTest']:return sound_test()
    if jobs==['album']:
        send('Page.navigate',url=(out/'R9_Duyet_Buoc2.html').as_uri())
        for _ in range(200):
            if js("return document.readyState==='complete'&&document.querySelector('video')?.readyState>=1"):break
            time.sleep(.05)
        result=js("""
          const links=[...document.querySelectorAll('.shot')], video=document.querySelector('video')
          await Promise.all(links.map(a=>a.querySelector('img').decode()))
          links[0].click()
          const dialog=document.querySelector('dialog'), shown=dialog.open
          document.querySelector('#prev').click()
          const wrap=document.querySelector('#large').src.endsWith('view_day9.png')
          document.querySelector('#next').click()
          const next=document.querySelector('#large').src.endsWith('view_day0.png')
          document.querySelector('#close').click()
          // Still proof sheet from the gallery. The playable MP4 stays in the offline album.
          video.style.display='none'
          const main=document.querySelector('main')
          main.style.padding='12px 0 22px'
          document.querySelectorAll('header').forEach(x=>x.style.padding='12px 0')
          return {count:links.length,video:video.duration,shown,wrap,next,closed:!dialog.open,
            full:links.every(a=>a.querySelector('img').naturalWidth===1920),
            height:document.documentElement.scrollHeight}
        """)
        assert result['count']==10 and result['video']==20 and all(result.values()),result
        board=send('Page.captureScreenshot',format='jpeg',quality=96,captureBeyondViewport=True,
                   clip=dict(x=0,y=0,width=width,height=result['height'],scale=1))
        (out/'R9_10_diem.jpg').write_bytes(base64.b64decode(board['data']))
        assert not any(events.values()),events
        print(result)
        return
    if jobs==['gallery']:
        send('Page.navigate',url=(out/'index.html').as_uri())
        for _ in range(200):
            if js("return !!document.querySelector('#album option') && document.readyState==='complete'"):break
            time.sleep(.05)
        summary=js("""
          const el=id=>document.getElementById(id),sel=el('album'),cases=[]
          for(const opt of sel.options){
            sel.value=opt.value
            sel.dispatchEvent(new Event('change'))
            const pair=!el('rawOld').hidden
            for(const img of (pair?[el('old'),el('fresh')]:[el('fresh')])){
              await img.decode()
              if(img.naturalWidth!==1920||img.naturalHeight!==1080)throw Error('bad image '+img.src)
            }
            if(pair){
              el('before').click()
              if(el('drag').value!=='100')throw Error('before')
              el('both').click()
              if(el('drag').value!=='50')throw Error('middle')
              el('drag').value='38'
              el('drag').dispatchEvent(new Event('input'))
              if(!getComputedStyle(el('old')).clipPath.includes('62%'))throw Error('slide')
              if(el('rawOld').href!==el('old').src)throw Error('old link')
            }
            el('after').click()
            if(el('drag').value!=='0')throw Error('after')
            if(el('raw').href!==el('fresh').src)throw Error('link')
            el('zoom').click()
            if(el('viewer').clientWidth!==1920)throw Error('1:1')
            el('zoom').click()
            cases.push({view:sel.value,pair})
          }
          el('next').click()
          if(!location.hash.endsWith('#forecourt'))throw Error('loop')
          await Promise.all([el('fresh').decode(),el('old').decode()])
          return cases
        """)
        assert len(summary)==26 and sum(int(c['pair']) for c in summary)==22
        assert not any(events.values()),events
        screen=send('Page.captureScreenshot',format='jpeg',quality=94)
        (out/'review.jpg').write_bytes(base64.b64decode(screen['data']))
        # Capture a compact, fixed-angle comparison directly from the four Chrome frames.
        send('Emulation.setDeviceMetricsOverride',width=1680,height=1114,deviceScaleFactor=1,mobile=False)
        js("""
          const rows=[['west','2.1  ·  Rìa rừng phía tây'],['forecourt','2.2  ·  Sân Đại Giáo Đường']]
          document.body.innerHTML='<div id="board"></div>'
          const board=document.getElementById('board')
          board.style='padding:20px 28px 0;display:grid;grid-template-columns:804px 804px;gap:12px 16px;'
          for(const [key,label] of rows){
            for(const dir of ['r75/','']){
              const panel=document.createElement('div')
              panel.style='background:#1b222b'
              panel.innerHTML='<div style="padding:0 19px;font:600 24px/67px Segoe UI;color:#f5f0e4"><span style="display:inline-block;color:#f0be76;width:112px">'+(dir?'R7.5':'R8')+'</span>'+label+'</div><img style="width:804px;display:block" src="'+dir+'view_'+key+'.png">'
              board.appendChild(panel)
            }
          }
          await Promise.all([...board.querySelectorAll('img')].map(el=>el.decode()))
          await new Promise(requestAnimationFrame)
        """)
        board=send('Page.captureScreenshot',format='jpeg',quality=96)
        (out/'R75_R8.jpg').write_bytes(base64.b64decode(board['data']))
        (out/'gallery.json').write_text(json.dumps(dict(cases=summary,**events),indent=1),encoding='utf8')
        print('Gallery',len(summary),'cameras, 22 pairs',events)
        return
    if 'stages' in jobs:
        ws.settimeout(1200)
        runs=[]
        for k in range(1,7):
            visit('?test&stage='+str(k))
            check=js("return (await r9Ready).auditPlay()")
            assert check['streetCount']==k
            (out/f'stage_{k}.json').write_text(json.dumps(check,ensure_ascii=False,indent=1),encoding='utf8')
            print(k,{n:v for n,v in check.items() if n!='list'},flush=True)
            runs.append(check)
        assert not any(v for k,v in events.items() if k!='warnings'),events
        assert all(not any(c[n] for n in ('hiddenRatio','hidden','bodyHits','pierced')) for c in runs)
        return
    boot=visit('?test')
    print(browser_version,boot)
    report=js('return (await r9Ready).reportTown('+json.dumps('route' in jobs)+')')
    report.update(boot=boot,browser=browser_version,resolution=[width,height],sha256=hashlib.sha256((ROOT/'index.html').read_bytes()).hexdigest())
    print(report['device'],report['webgl'],len(report['sizes']),'PNGs, missing',report['unmapped'])
    print('Gardens',report['flora']['gardens'],'total herbs',report['flora']['herbs'],'lights',len(report['fixtures']))
    for job in jobs:
        if job=='model':
            data=base64.b64decode(js("return (await r9Ready).exportTown()"))
            assert data[:4]==b'glTF'
            (ROOT/'BachNgocKinh_R9.glb').write_bytes(data)
        if job not in shots:continue
        data=base64.b64decode(js(f"return (await r9Ready).capture('{job}',{width},{height})"))
        assert data[:8]==b'\x89PNG\r\n\x1a\n'
        (out/('view_'+job+'.png')).write_bytes(data)
        print(job,len(data),flush=True)
    if 'details' in jobs:
        details=report['details']=js("return (await r9Ready).auditDetails()")
        (out/'details.json').write_text(json.dumps(details,indent=1),encoding='utf8')
        print('details',{k:v for k,v in details.items() if k!='casts'},flush=True)
        assert details['uniqueFrames']==4 and details['frames']==[[0,1,2,3]]*2
        assert details['outOfPhase']>0 and details['movingSparks']==6 and not details['gl']
        assert len(details['casts'])==12
        for c in details['casts']:
            assert c['vertical'] and c['attached'] and c['drop']>0 and c['clearance']>0 and not c['hits'] and c['tipErrorPx']<.01,c
    if 'coverage' in jobs:
        ws.settimeout(1200)
        grid=js("return (await r9Ready).auditCoverage()")
        (out/'coverage.json').write_text(json.dumps(grid,indent=1),encoding='utf8')
        report['coverage']={k:v for k,v in grid.items() if k!='points'}
        print('coverage',report['coverage'],flush=True)
        assert grid['measured']==grid['sampled'] and not grid['gl']
    if 'clip' in jobs or 'rehearse' in jobs:
        report['clip']=record('rehearse' in jobs)
    if 'life' in jobs:
        life=report['life']=js("return (await r9Ready).auditLife()")
        (out/'life.json').write_text(json.dumps(life,ensure_ascii=False,indent=1),encoding='utf8')
        print('life',[(p['id'],p['minimum']) for p in life['portraits']],[list(x['seen']) for x in life['views']],flush=True)
    if 'smithTest' in jobs:
        smith=report['smith']=js("return (await r9Ready).auditSmith()")
        (out/'smith.json').write_text(json.dumps(smith,indent=1),encoding='utf8')
        print('smithTest',{k:v for k,v in smith.items() if k not in ('frames','rest')},flush=True)
    if 'entry' in jobs:
        entry=report['entry']=js("return (await r9Ready).auditEntry()")
        (out/'entry.json').write_text(json.dumps(entry,indent=1),encoding='utf8')
        print('entry',{k:v for k,v in entry.items() if k!='frames'},len(entry['frames']),'frames',flush=True)
    if 'play' in jobs:
        ws.settimeout(1200)
        report['play']=js('return (await r9Ready).auditPlay()')
        (out/'play.json').write_text(json.dumps(report['play'],ensure_ascii=False,indent=1),encoding='utf8')
        print('play',{k:v for k,v in report['play'].items() if k!='list'})
    if 'live' in jobs:
        report['normalBoot']=visit('')
        report['live']=tour()
        print(report['live'])
    js('return document.title')
    report.update(events)
    target=out/('checks.json' if 'route' in jobs else 'preview.json')
    target.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
    print({k:len(v) for k,v in events.items()},report.get('errors',[]))
    assert not any(v for k,v in events.items() if k!='warnings'),events
    assert all(not report.get(k) for k in ['gl','errors','invalid','unsupported','blocked','invalidFilters','nonMatte','unmapped'])
    assert boot['wait']=='0' and len(report['sizes'])==29 and len(report['heroes'])==2
    assert 6<=len(report['fixtures'])<=8 and len(report['layers'])==14
    assert all(a['solid'] and a['hi']>a['lo'] and a['halo']==0 for a in report['samples'].values())
    herbs=report['flora']['herbs']
    assert 2500<=sum(herbs)<=4500 and .60<=(herbs[0]+herbs[3])/sum(herbs)<=.76
    assert report['gardenBatches']==6
    if 'route' in jobs:
        assert report['buttons']==14 and report['targets']==90
        assert report['tilt']>.05 and report['restoredTilt']<.0001
    if 'life' in jobs:
        assert len(life['views'])==10 and all(v['seen'] for v in life['views'])
        assert len(life['portraits'])==10 and all(p['minimum']>=.75 and abs(p['distance']-2.2)<.001 for p in life['portraits'])
        assert not any(life[k] for k in ('gl','offGround','badWater','overlap'))
        assert life['flight']>1 and life['landed'] and life['follow']>.65 and life['returned']<.1
        assert list(map(lambda s:len(s['present']),life['shifts']))==[21,22,20]
        assert life['shifts'][2]['activeJobs'].count('lantern')==2
    if 'smithTest' in jobs:
        assert smith['location']==[10,-1.5,0] and smith['radius']==.35
        assert smith['anvilBlocked'] and smith['blocked']==16 and smith['approach']
        assert abs(smith['distance']-2.2)<.001 and smith['minimum']>=.75 and not smith['gl']
        assert smith['atlas']==[1280,1152] and 4<=smith['fps']<=8
        assert {f['cell'] for f in smith['frames']}==set(range(6))
        assert max(f['footError'] for f in smith['frames'])<.0001
        assert smith['strikes']==[4,8]==[f['tick'] for f in smith['frames'] if f['cell']==2]
        assert {f['cell'] for f in smith['rest']}=={4,5} and not any(f['sparks'] for f in smith['rest'])
        assert 0<smith['withActors']-smith['withoutActors']<=25
    if 'entry' in jobs:
        assert entry['rise']<=.2 and entry['going']>=.3 and entry['courtDepth']>=4 and entry['centerWidth']>=1.8
        assert entry['stand'] and entry['turns']==2 and not entry['invalid'] and not entry['gl']
        assert len(entry['frames'])>=40 and entry['blockedByWorld']==0
    if 'play' in jobs:
        play=report['play']
        assert play['hiddenRatio']==0 and play['hidden']==0 and not play['bodyHits'] and not play['pierced'],{k:v for k,v in play.items() if k!='list'}
    if 'live' in jobs:assert report['live']['completed'] and not report['live']['gl']

with tempfile.TemporaryDirectory(prefix='bach-r9-') as tmp:
    profile=Path(tmp)/'profile'
    cmd=[str(browser),'--headless=new','--no-first-run','--no-default-browser-check','--disable-extensions',
         '--disable-background-networking','--disable-sync','--enable-gpu','--remote-debugging-port=0',
         '--remote-debugging-address=127.0.0.1','--user-data-dir='+str(profile),'about:blank']
    proc=subprocess.Popen(cmd,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        active=profile/'DevToolsActivePort'
        for _ in range(200):
            if active.exists() and active.stat().st_size:break
            if proc.poll() is not None:raise RuntimeError('Chrome exited during startup')
            time.sleep(.05)
        port=int(active.read_text().splitlines()[0])
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/json/list',timeout=5) as reply:
            tab=next(t for t in json.load(reply) if t['type']=='page')
        ws=websocket.create_connection(tab['webSocketDebuggerUrl'],suppress_origin=True,timeout=110)
        try:run()
        finally:
            ws.send(json.dumps({'id':seq+1,'method':'Browser.close'}))
            ws.close()
            proc.wait(timeout=12)
    finally:
        if proc.poll() is None:proc.terminate();proc.wait(timeout=10)
