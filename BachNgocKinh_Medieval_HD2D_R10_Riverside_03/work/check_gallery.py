"""Validate all R10.2/R10.3 comparisons using the project's Chrome test client."""
from pathlib import Path
script=Path(__file__).resolve().parents[1]/'scripts/proof.py'
client=script.read_text(encoding='utf8')
__file__=str(script)
exec(compile(client[:client.index('with tempfile.TemporaryDirectory(prefix=')],str(script),'exec'))
def run():
    for domain in ['Page','Runtime','Log','Network']:send(domain+'.enable')
    def resize(w,h):
        send('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
    resize(1440,1000)
    send('Page.navigate',url=(out/'So_sanh.html').as_uri())
    for i in range(200):
        if js("return document.readyState==='complete' && !!document.querySelector('#old')"):break
        time.sleep(.05)
    checks=js("""
      const result=[]
      for(let i=0;i<sel.length;i++){
        sel.selectedIndex=i
        sel.dispatchEvent(new Event('change'))
        await Promise.all([el('old').decode(),el('new').decode()])
        for(const id of ['old','new']){
          const n=el(id)
          if(n.naturalWidth!==1920||n.naturalHeight!==1080||!n.src.endsWith('view_'+views[i][0]+'.png'))throw Error(n.src)
        }
        result.push(views[i][0])
      }
      el('next').click()
      if(sel.selectedIndex!==0)throw Error('wrap')
      for(const button of document.querySelectorAll('button[data-pos]')){
        button.click()
        if(range.value!==button.dataset.pos)throw Error('slider')
      }
      cut(50)
      await Promise.all([el('old').decode(),el('new').decode()])
      return result
    """)
    assert len(set(checks))==14,checks
    for w,h,kind in [(1440,1000,'desktop'),(400,875,'mobile')]:
        resize(w,h)
        assert js('return document.documentElement.scrollWidth<=innerWidth')
        (ROOT/'work'/('gallery_'+kind+'.jpg')).write_bytes(base64.b64decode(send('Page.captureScreenshot',format='jpeg',quality=92)['data']))
    resize(1656,1056)
    js("""
      document.body.innerHTML='<div id="board"></div>'
      const board=document.querySelector('#board')
      board.style='padding:20px 20px 0;display:grid;grid-template-columns:800px 800px;gap:10px 16px'
      for(const [n,k] of [[1,'trees'],[2,'walk']]){
        for(const dir of ['before/','']){
          const panel=document.createElement('div')
          const place=n===1?'Tán cây bên bậc thang':'Cỏ ven đường ra bến'
          panel.innerHTML='<div style="font:600 20px/52px Segoe UI;letter-spacing:.01em"><span style="display:inline-block;width:182px;color:'+(dir?'#c2d4d4':'#ffd48e')+'">'+(dir?'R10.2 · Trước':'R10.3 · Mới')+'</span>'+place+'</div><img style="width:800px;position:static;display:block" src="'+dir+'view_'+k+'.png">'
          board.appendChild(panel)
        }
      }
      await Promise.all([...board.querySelectorAll('img')].map(img=>img.decode()))
      await new Promise(requestAnimationFrame)
    """)
    (out/'R10_3_TanCay_Co.png').write_bytes(base64.b64decode(send('Page.captureScreenshot',format='png')['data']))
    assert not any(events.values()),events
    (out/'gallery.json').write_text(json.dumps(dict(pairs=checks,**events),indent=2),encoding='utf8')
    print('Checked',len(checks),'pairs')
exec(compile(client[client.index('with tempfile.TemporaryDirectory(prefix='):],str(script),'exec'))
