"""Exercise the actual offline build with Chrome + websocket-client on a temporary profile."""
from pathlib import Path
import base64, hashlib, json, os, subprocess, sys, tempfile, time
import urllib.request
import websocket
import io, numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'proof'
out.mkdir(exist_ok=True)
browser=next(p for p in [Path(os.getenv('CHROME','chrome')),Path('C:/Program Files/Google/Chrome/Application/chrome.exe')] if p.is_file())
page=(ROOT/'index.html').as_uri()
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
def size(w,h):
    send('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
def shot(n):
    (out/(n+'.png')).write_bytes(base64.b64decode(send('Page.captureScreenshot',format='png')['data']))
def go(suffix):
    send('Page.navigate',url=page+suffix);time.sleep(.45)
    for _ in range(80):
        if js("return !!window.ready"):return
        time.sleep(.1)
    raise RuntimeError(str(events)[:900])
def settle():
    js("await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    for i in range(200):
        if js('return window.ready&&window.pending===0'):
            q=js("return survey01.inspect()")
            assert not q['missing']
            return q
        time.sleep(.04)
    raise RuntimeError((js("return survey01.inspect()"),str(events)[:500]))
def view(x,y,s,**kw):
    js(f'survey01.show({x},{y},{s},{json.dumps(kw)})')
    return settle()
def run():
    send('Page.enable');send('Runtime.enable');send('Log.enable');send('Network.enable')
    size(2560,1536);go('?sheet');stats={}
    stats['world']=view(480,288,0,names=True)
    assert stats['world']['count']==9
    shot('01D_9_vung')
    view(480,288,0,names=False,plots=True,grid=False);shot('01D_Dat_du_kien')
    size(1536,920)
    frames=[
      ('01_Thi_tran',578,245,6.4),('02_Nong_trai',336,244,6.25),
      ('03_Dam_Tay',93,167,6.3),('04_Dong_Co',264,88,5.2),
      ('05_Lang_Bac',515,96,9),('06_Rung_Dong',689,87,6.2),
      ('07_Den_Tho',811,200,7.5),('08_Riverside',458,471,4.2),
      ('09_Dao_Tan_Tich',145,423,6.1),('10_Cau_go',225,109,32),
      ('11_Cau_da',698,246,32),('12_Bac_thang',308,110,32),('13_Ben_ca',460,536,19),
      ('14_Vach_den',811,204,32),('15_Loi_ruong',299,247,8.2),
      ('16_Luoi_1m',365,220,32),('17_Quang_truong',569,244,32),('18_Suoi',276,55,32),
      ('19_Vach_tay',114,303,12),('20_Cua_song',771,256,7.2),('21_Bac_dong_co',198,93,9),
      ('22_Bac_cao',190,60,32),('23_Hai_thac',261,37,12),('24_Bo_dong',844,309,10)]
    for name,x,y,s in frames:
        stats[name]=view(x,y,s,names=False,grid=name=='16_Luoi_1m',plots=name in ('15_Loi_ruong','16_Luoi_1m'))
        if s==32:assert stats[name]['grid']==[32,32]
        shot(name)
    size(1440,900);go('');settle();shot('Trinh_xem')
    assert js("return document.getElementById('site').options.length")==37
    assert js("return document.getElementById('zone').options.length")==10
    for i in range(9):
        js(f"const o=document.getElementById('zone');o.value='{i}';o.dispatchEvent(new Event('change'))")
        assert settle()['region']==i
        for j in range(js("return document.getElementById('site').options.length")-1):
            js(f"const o=document.getElementById('site');o.value='{i}-{j}';o.dispatchEvent(new Event('change'))")
            z=settle()
            assert (z['region'],z['site'])==(i,j)
            assert z['grid'][0]==z['grid'][1]
    print('36 targets',flush=True)
    for key in ['grid','trees','plots','names']:
        initial=settle()['state'][key]
        js(f"document.getElementById('{key}').click()")
        assert settle()['state'][key]!=initial
    js("document.getElementById('home').click()");assert settle()['zoom']==1
    js("document.getElementById('in').click()");assert settle()['zoom']>1
    js("document.getElementById('out').click()");assert settle()['zoom']==1
    for width,height in [(390,844),(768,1024),(1024,576),(360,760)]:
        size(width,height);time.sleep(.12);settle()
        dim=js("return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.getElementById('map').clientHeight]")
        assert dim[0]<=width and dim[1]<=height and dim[2]>160,dim
    size(1440,900);go('?vung=4');assert settle()['region']==3
    js("document.getElementById('zoom').click()")
    assert settle()['grid']==[32,32]
    js("document.getElementById('grid').click()")
    assert settle()['step']==1
    send('Page.navigate',url=(ROOT/'duyet.html').as_uri());time.sleep(.8)
    check=js("""const imgs=[...document.images];for(const i of imgs)i.loading='eager';
      await Promise.all(imgs.map(i=>i.decode()));
      const buttons=[...document.querySelectorAll('nav button')];
      for(const b of buttons){b.click();await document.getElementById('view').decode();await document.getElementById('guide').decode()}
      buttons[1].click();await document.getElementById('view').decode();
      return [imgs.length,document.querySelectorAll('#zones figure').length,buttons.length]""")
    assert check==[26,9,6],check
    size(1480,1090);time.sleep(.15)
    js("""document.querySelectorAll('nav button')[4].click();await Promise.all(['view','guide'].map(n=>document.getElementById(n).decode()));
      const f=document.getElementById('focus'); f.selectedIndex=1;f.dispatchEvent(new Event('change'));
      const s=document.getElementById('slide');s.value=48;s.dispatchEvent(new Event('input'));""")
    time.sleep(.15)
    assert js("return document.getElementById('frame').classList.contains('split')")
    shot('So_sanh_Dong_Co')
    size(390,844);time.sleep(.2)
    assert js("return document.documentElement.scrollWidth")<=390
    size(1480,1090)
    js("""document.querySelectorAll('nav button')[5].click();await Promise.all(['view','guide'].map(n=>document.getElementById(n).decode()))""")
    time.sleep(.15);shot('So_sanh_Vach')
    send('Page.navigate',url=(ROOT/'nguon.html').as_uri());time.sleep(.55)
    nsrc=js("""await Promise.all([...document.images].map(i=>i.decode()));
      const input=document.getElementById('search');input.value='stairs';input.dispatchEvent(new Event('input'));
      return [document.images.length,document.querySelectorAll('article:not([hidden])').length]""")
    assert nsrc==[len(json.loads((ROOT/'source/harvest.json').read_text('utf8'))),3],nsrc
    stats.update(sources=nsrc)
    stats.update(events=events,sitesTested=36,gallery=check,viewports=[[390,844],[768,1024],[1024,576],[360,760]],native=[32,32])
    (out/'chrome.json').write_text(json.dumps(stats,ensure_ascii=False,indent=1),'utf8')
    print(str(events)[:900])
    assert not any(events.values())
with tempfile.TemporaryDirectory(prefix='01d_check-') as tmp:
    profile=Path(tmp)/'profile'
    cmd=[str(browser),'--headless=new','--no-first-run','--no-default-browser-check','--disable-extensions',
         '--disable-background-networking','--disable-sync','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0',
         '--remote-debugging-address=127.0.0.1','--user-data-dir='+str(profile),'about:blank']
    proc=subprocess.Popen(cmd,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        active=profile/'DevToolsActivePort'
        for _ in range(200):
            try:
                port=int(active.read_text().splitlines()[0])
                break
            except (FileNotFoundError,PermissionError,IndexError,ValueError):
                pass
            if proc.poll() is not None:raise RuntimeError('Chrome exited during startup')
            time.sleep(.05)
        else:raise TimeoutError("Chrome startup")
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/json/list',timeout=5) as reply:
            tab=next(t for t in json.load(reply) if t['type']=='page')
        ws=websocket.create_connection(tab['webSocketDebuggerUrl'],suppress_origin=True,skip_utf8_validation=True,timeout=110)
        try:run()
        finally:
            ws.send(json.dumps({'id':seq+1,'method':'Browser.close'}))
            ws.close()
            proc.wait(timeout=12)
    finally:
        if proc.poll() is None:proc.terminate();proc.wait(timeout=10)