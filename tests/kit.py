#!/usr/bin/env python3
"""Touch tests for designs 31-75, with real touch events (CDP) in headless Chromium.

Usage: python3 -m http.server 8391 --bind 127.0.0.1   (from the repo root, in another shell)
       python3 tests/kit.py [31 32 ...]
Needs Playwright for Python. It cannot check the real keyboard or pull-to-refresh: use a phone for those.
"""
import asyncio, base64, glob, math, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8391')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = [(360, 640), (360, 780), (430, 932)]
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')


class Run:
    def __init__(self, page, cdp, name):
        self.p, self.cdp, self.name, self.fails = page, cdp, name, []

    def check(self, ok, what):
        if not ok:
            self.fails.append(what)
            print(f'  FAIL {self.name}: {what}', flush=True)

    async def swipe(self, x1, y1, x2, y2, steps=12, ms=16, hold=0, release=True):
        async def send(kind, pts):
            await self.cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
        await send('touchStart', [{'x': x1, 'y': y1}])
        await self.p.wait_for_timeout(hold)
        for i in range(1, steps + 1):
            await send('touchMove', [{'x': x1 + (x2 - x1) * i / steps, 'y': y1 + (y2 - y1) * i / steps}])
            await self.p.wait_for_timeout(ms)
        if release:
            await send('touchEnd', [])

    async def pinch(self, x, y, d1, d2, steps=12):
        pts = lambda d: [{'x': x, 'y': y - d, 'id': 0}, {'x': x, 'y': y + d, 'id': 1}]
        await self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pts(d1)})
        for i in range(1, steps + 1):
            await self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pts(d1 + (d2 - d1) * i / steps)})
            await self.p.wait_for_timeout(16)
        await self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await self.p.wait_for_timeout(700)

    async def load(self, query='', hash_='#home'):
        await self.p.goto('about:blank')
        await self.p.goto(f'{BASE}/{self.name}{query}{hash_}')
        await self.p.wait_for_function('window.kitReady')
        await self.p.wait_for_timeout(350)

    ev = lambda self, js, arg=None: self.p.evaluate(js, arg)
    chat_id = lambda self: self.ev("(document.querySelector('.chat').hidden || location.hash==='#home') ? null : location.hash.slice(6)")

    async def closed(self):
        try:
            await self.p.wait_for_function("document.querySelector('.chat').hidden", timeout=2500)
            return True
        except Exception:
            return False

    async def top_hit(self, sel):
        """True when the element can really be tapped at its centre."""
        return await self.ev("""s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          const t=document.elementFromPoint(x,y);return r.width>0&&x<innerWidth&&y<innerHeight&&!!t&&(e===t||e.contains(t))}""", sel)


AUDIT = """()=>{
  const out=[], vis=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true});
  const root=document.querySelector('dialog[open]')||(document.querySelector('.chat').hidden?document.querySelector('.home'):document.querySelector('.chat'));
  if(document.documentElement.scrollWidth>innerWidth+1) out.push('page wider than screen');
  for(const e of root.querySelectorAll('button,input:not([type=file]),textarea,summary')){
    if(!vis(e)||e.closest('[data-small],[inert]')||getComputedStyle(e).pointerEvents==='none') continue; const r=e.getBoundingClientRect(); if(!r.width) continue;
    let w=r.width,hh=r.height; if(e.matches('.more')){w+=14;hh+=14}
    if(e.type==='radio') continue;
    if(w<43.5||hh<43.5) out.push(`small target ${e.className||e.name||e.tagName} ${Math.round(w)}x${Math.round(hh)}`);
    if(!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels?.length)) out.push('no name '+e.className);
  }
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n;n=w.nextNode();){ if(!n.data.trim()||!vis(n.parentElement)) continue; const s=parseFloat(getComputedStyle(n.parentElement).fontSize);
    if(s<14) out.push(`text ${s}px: ${n.data.slice(0,24)}`);
    if(['INPUT','TEXTAREA'].includes(n.parentElement.tagName)&&s<16) out.push('field under 16px'); }
  return [...new Set(out)].slice(0,8)}"""


async def common(r, w, h):
    p = r.p
    await r.load()
    ids = await r.ev("kitStore.sorted().map(a=>a.id)")
    r.check(len(ids) == 14, '14 agents')
    r.check(await r.ev("['wait','block','work','done','idle'].map(x=>kitStore.state.agents.filter(a=>a.phase===x).length).join()") == '2,1,4,4,3', 'phases 2,1,4,4,3')
    r.check(await r.ev("kitStore.state.agents.filter(a=>a.msgs.length>=30).length") >= 6, '6 long chats')
    r.check(await r.ev("kitStore.state.agents.some(a=>a.name.length===60)"), '60-character name: ' + str(await r.ev("Math.max(...kitStore.state.agents.map(a=>a.name.length))")))
    for a in await r.ev(AUDIT):
        r.check(False, f'home {w}x{h}: {a}')

    # unread: the divider is visible and the chat opens there
    await r.load('', '#chat/f1a70c31')
    r.check(await r.ev("(()=>{const m=document.querySelector('.mark'),l=document.querySelector('.log');if(!m)return false;const a=m.getBoundingClientRect(),b=l.getBoundingClientRect();return a.top>=b.top-2&&a.bottom<=b.bottom+2})()"), 'opens at the unread divider')
    for a in await r.ev(AUDIT):
        r.check(False, f'chat {w}x{h}: {a}')

    # long chat: scroll up and down without closing it
    await r.load('', '#chat/c3d914e7')
    box = await p.locator('.log').bounding_box()
    cx, top, bot = box['x'] + box['width'] / 5, box['y'] + 25, box['y'] + box['height'] - 25
    start = await r.ev("document.querySelector('.log').scrollTop")
    r.check(start > 500, 'long chat opens at the end')
    await r.swipe(cx, top, cx, bot); await p.wait_for_timeout(900)
    mid = await r.ev("document.querySelector('.log').scrollTop")
    r.check(mid < start - 60 and await r.chat_id() == 'c3d914e7', f'scrolls up and stays open ({start}->{mid})')
    await r.swipe(cx, bot, cx, top, steps=6); await p.wait_for_timeout(900)
    r.check(await r.ev("document.querySelector('.log').scrollTop") > mid, 'scrolls down')
    # reading above: a new message does not move the reader
    await r.ev("document.querySelector('.log').scrollTop=400"); await p.wait_for_timeout(200)
    await r.ev("kitStore.compact('c3d914e7')"); await p.wait_for_timeout(250)
    r.check(abs(await r.ev("document.querySelector('.log').scrollTop") - 400) < 3, 'a new message does not move the reader')
    r.check(await r.top_hit('.jump'), 'jump button can be tapped')
    await p.locator('.jump').tap(); await p.wait_for_timeout(1000)
    r.check(await r.ev("(()=>{const l=document.querySelector('.log');return l.scrollHeight-l.scrollTop-l.clientHeight<5})()"), 'jump button goes to the end')
    # at the top: a short pull returns, a long one closes
    await r.ev("document.querySelector('.log').scrollTop=0"); await p.wait_for_timeout(150)
    await r.swipe(cx, top, cx, top + 50, steps=14, ms=30, release=False); await p.wait_for_timeout(250)
    await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await p.wait_for_timeout(500)
    r.check(await r.chat_id() == 'c3d914e7', 'short pull returns')
    await r.swipe(cx, top, cx, top + 230); r.check(await r.closed(), 'long pull from the top closes')

    # every chat opens by direct link and closes by pulling the header
    for i in ids:
        await r.ev("i=>{location.hash='#chat/'+i}", i); await p.wait_for_timeout(120)
        r.check(await r.ev("document.querySelector('.who .name').textContent") == await r.ev("i=>kitStore.get(i).name", i), f'chat {i}')
    hb = await p.locator('.head .who').bounding_box()
    await p.wait_for_timeout(500)
    await r.swipe(hb['x'] + 20, hb['y'] + 12, hb['x'] + 20, min(h - 10, hb['y'] + 330))
    if not await r.closed():  # Dúo stops halfway first
        hb = await p.locator('.head .who').bounding_box()
        await r.swipe(hb['x'] + 20, hb['y'] + 12, hb['x'] + 20, min(h - 5, hb['y'] + 330))
    r.check(await r.closed(), 'pulling the header closes')


async def flow(r, w, h):
    p, ev = r.p, r.ev
    await r.load('', '#chat/1c5fa96e')
    n0 = await ev("kitStore.get('1c5fa96e').msgs.length")
    ta = p.locator('.box textarea')
    await ta.tap(); await ta.fill('uno\ndos\ntres\ncuatro\ncinco\nseis\nsiete')
    r.check(125 <= (await ta.bounding_box())['height'] <= 133, 'composer grows to 5 lines')
    await ta.fill('Borrador <b>guardado</b>'); await p.wait_for_timeout(450)
    await p.reload(); await p.wait_for_function('window.kitReady'); await p.wait_for_timeout(300)
    r.check(await ta.input_value() == 'Borrador <b>guardado</b>', 'draft survives a reload')
    await ta.press('Enter'); r.check('\n' in await ta.input_value(), 'Enter adds a line on a phone')
    await p.locator('.send').tap()
    r.check(await p.locator('.msg.me').last.locator('b').count() == 0, 'messages are text, not HTML')
    states = set()
    for _ in range(45):
        if 'read' in states:
            break
        states.add(await ev("document.querySelector('.msg.me:last-of-type [data-st]')?.dataset.st || [...document.querySelectorAll('.msg.me [data-st]')].at(-1).dataset.st")); await p.wait_for_timeout(90)
    r.check({'sending', 'sent', 'delivered', 'read'} <= states, f'delivery states {states}')
    r.check(await p.locator('.workbar').is_visible(), 'the agent is writing')
    # queue two messages while it works, send one now, reload in the middle
    for t in ('En cola A', 'En cola B'):
        await ta.fill(t); await p.locator('.send').tap()
    r.check(await p.locator('.queue > div').count() == 2, 'two queued messages')
    r.check(await r.top_hit('.queue .btn') and await r.top_hit('.send'), 'queue and send can be tapped')
    await p.locator('.queue .btn').last.tap()
    await p.reload(); await p.wait_for_function('window.kitReady')
    await p.wait_for_timeout(15000)
    texts = await ev("kitStore.get('1c5fa96e').msgs.slice(%d).filter(m=>m.from==='me').map(m=>m.text.trim())" % n0)
    r.check(sorted(texts) == sorted(['Borrador <b>guardado</b>', 'En cola A', 'En cola B']), f'nothing lost or repeated: {texts}')
    r.check(await ev("kitStore.get('1c5fa96e').msgs.slice(%d).filter(m=>m.from==='agent').length" % n0) == 3, 'three replies')
    r.check(await ev("kitStore.get('1c5fa96e').phase") == 'done' and await ev("kitStore.get('1c5fa96e').unread") == 0, 'finished and read')
    # failure and retry
    await p.locator('.head .icon').last.tap(); await p.wait_for_timeout(350)
    for a in await ev(AUDIT):
        r.check(False, f'options {w}x{h}: {a}')
    await p.get_by_text('Probar un fallo de envío').tap(); await p.wait_for_timeout(400)
    await ta.fill('Fallará'); await p.locator('.send').tap(); await p.wait_for_timeout(1200)
    await p.get_by_text('Reintentar').tap(); await p.wait_for_timeout(7000)
    r.check(await ev("kitStore.get('1c5fa96e').msgs.filter(m=>m.text==='Fallará'&&m.st==='read').length") == 1, 'retry sends it once')
    # attach, remove, attach again, quote
    f = {'name': 'foto.png', 'mimeType': 'image/png', 'buffer': PNG}
    await p.locator('.foot input[type=file]').set_input_files([f, {'name': 'notas.txt', 'mimeType': 'text/plain', 'buffer': b'hola'}])
    r.check(await p.locator('.foot .att progress').count() > 0 and await p.locator('.send').is_disabled(), 'attachment progress blocks sending')
    await p.wait_for_timeout(900)
    await p.locator('.foot .att button').last.tap()
    r.check(await p.locator('.foot .att').count() == 1, 'attachment removed')
    await p.locator('.msg.agent .more').last.tap(); await p.wait_for_timeout(350)
    await p.get_by_text('Citar en tu respuesta').tap(); await p.wait_for_timeout(350)
    await ta.fill('Con foto y cita'); await p.locator('.send').tap(); await p.wait_for_timeout(300)
    last = p.locator('.msg.me').last
    r.check(await last.locator('.quote').count() == 1 and await last.locator('img').count() == 1, 'quote and photo in the message')
    # photo full screen, then "back" closes the photo first and the chat next
    await last.locator('.photos button').tap(); await p.wait_for_timeout(350)
    r.check(await p.locator('dialog.photo[open]').count() == 1, 'photo opens')
    await p.go_back(); await p.wait_for_timeout(350)
    r.check(await p.locator('dialog.photo').count() == 0 and await r.chat_id() == '1c5fa96e', 'back closes only the photo')
    await p.go_back(); r.check(await r.closed(), 'back closes the chat')
    # stop with two taps
    await r.load('', '#chat/d4f20b96')
    stop = p.locator('.workbar .btn')
    await stop.tap(); r.check(await ev("kitStore.get('d4f20b96').phase") == 'work', 'one tap does not stop')
    await ta.fill('Tras parar'); await p.locator('.send').tap()
    r.check(await r.top_hit('.workbar .btn'), 'stop can be tapped')
    await stop.tap(); await p.wait_for_timeout(700)
    r.check(await ev("kitStore.get('d4f20b96').phase==='idle'&&kitStore.get('d4f20b96').queue.length===1"), 'second tap stops and keeps the queue')
    # code copy and album
    await r.load('', '#chat/f1a70c31')
    await p.context.grant_permissions(['clipboard-read', 'clipboard-write'])
    await p.locator('.code button').first.scroll_into_view_if_needed(); await p.locator('.code button').first.tap(); await p.wait_for_timeout(200)
    r.check('LIMIT_MB' in await ev('navigator.clipboard.readText()'), 'code copied')
    r.check(await p.locator('.photos.many').first.locator('img').count() == 4, 'album of four')
    # short window, like an open keyboard
    await p.evaluate("document.querySelector('.log').scrollTop=1e6"); await p.wait_for_timeout(150)
    await p.set_viewport_size({'width': w, 'height': 360}); await p.wait_for_timeout(450)
    r.check(await r.top_hit('.box textarea') and await r.top_hit('.send'), 'composer visible with the keyboard')
    if r.name >= '41':
        r.check(await ev("(()=>{const s=document.querySelector('.stage').getBoundingClientRect(),k=s.height/innerHeight;return k>=.25&&k<=.334&&['.name','.ctx'].every(q=>{const e=document.querySelector('.stage '+q).getBoundingClientRect();return e.height>10&&e.top>=s.top-1&&e.bottom<=s.bottom+1})})()"), 'name and context fit with the keyboard')
    r.check(await ev("(()=>{const a=[...document.querySelectorAll('.msg')].at(-1).getBoundingClientRect(),f=document.querySelector('.foot').getBoundingClientRect(),l=document.querySelector('.log').getBoundingClientRect();return a.bottom<=f.top+2&&l.height>60})()"), 'last message visible with the keyboard')
    await p.screenshot(path=os.path.join(os.environ.get('SHOTS', '/tmp'), f'{r.name[:2]}-keyboard.png')) if os.environ.get('SHOTS') else None
    await p.set_viewport_size({'width': w, 'height': h})


async def home_actions(r, w, h):
    p, ev = r.p, r.ev
    await r.load()
    # new task: empty is blocked, then it is born
    await p.locator('.add').first.tap(); await p.wait_for_timeout(400)
    for a in await ev(AUDIT):
        r.check(False, f'new task {w}x{h}: {a}')
    await p.get_by_text('Empezar el encargo').tap(); await p.wait_for_timeout(100)
    r.check('Falta' in await p.locator('dialog .err').inner_text() and await ev("kitStore.state.agents.length") == 14, 'empty task is blocked')
    await p.locator('[name=project]').fill('Atlas'); await p.locator('[name=name]').fill('Encargo de prueba')
    await p.go_back(); await p.wait_for_timeout(400)
    await p.locator('.add').first.tap(); await p.wait_for_timeout(400)
    r.check(await p.locator('[name=name]').input_value() == 'Encargo de prueba', 'closing keeps the form')
    await p.locator('[name=text]').fill('Haz una prueba')
    await p.locator('.new-task input[type=file]').set_input_files([{'name': 'plan.txt', 'mimeType': 'text/plain', 'buffer': b'x'}]); await p.wait_for_timeout(900)
    await p.get_by_text('Empezar el encargo').tap(); await p.wait_for_timeout(1100)
    new = await r.chat_id()
    r.check(bool(new) and await ev("i=>{const a=kitStore.get(i);return a.phase==='work'&&a.model==='Opus'&&a.effort==='medio'&&a.msgs[0].files.length===1}", new), 'the task is born working in its chat')
    await p.go_back(); r.check(await r.closed(), 'back from the new chat')
    r.check(await ev("i=>!!document.querySelector(`.home .orb[data-agent=\"${i}\"]`)", new), 'the new figure is on the home')
    r.check(await ev("!document.querySelector('.home .orb.away')&&!document.querySelector('.flight')"), 'no figure is left hidden or flying')


async def home_next(r, w, h):
    """41-50: every title and last reply is written on the home, and both can be read and tapped."""
    p, ev = r.p, r.ev
    for n in () if r.name >= '61' else (14, 30):
        await r.load('' if n == 14 else '?agents=30')
        bad = await ev("""n=>{const out=[],feed=document.querySelector('.feed'),list=kitStore.sorted();
          if(document.querySelectorAll('.item').length!==n) out.push('items');
          for(const a of list){const o=feed.querySelector(`.orb[data-agent="${a.id}"]`),it=o?.closest('.item'); if(!it){out.push('missing '+a.id);continue}
            it.scrollIntoView({block:'center'}); feed.dispatchEvent(new Event('scroll')); const f=feed.getBoundingClientRect();
            if(it.querySelector('.name').textContent!==a.name) out.push('title '+a.id);
            const last=[...a.msgs].reverse().find(m=>m.from==='agent')?.text||'Todavía no ha contestado';
            if(it.querySelector('.reply').textContent!==last) out.push('reply '+a.id);
            for(const s of ['.name','.line','.reply']){const e=it.querySelector(s),q=e.getBoundingClientRect(),x=q.x+Math.min(30,q.width/2),y=q.y+q.height/2,t=document.elementFromPoint(x,y);
              if(!e.checkVisibility({opacityProperty:true,visibilityProperty:true})||q.height<14||q.left<0||q.right>innerWidth||q.top<f.top-1||q.bottom>f.bottom+1||!it.contains(t)) out.push(`${s} hidden ${a.id} ${Math.round(q.top)}-${Math.round(q.bottom)} of ${Math.round(f.top)}-${Math.round(f.bottom)}`)}
            // texts of one item never touch another item's texts
            const mine=it.querySelector('.txt').getBoundingClientRect();
            for(const other of document.querySelectorAll('.item')){ if(other===it) continue; const q=other.querySelector('.txt').getBoundingClientRect();
              if(q.left<mine.right-1&&q.right>mine.left+1&&q.top<mine.bottom-1&&q.bottom>mine.top+1) out.push('overlap '+a.id)}}
          feed.scrollTop=1e6; const end=[...document.querySelectorAll('.item')].map(i=>i.querySelector('.txt').getBoundingClientRect().bottom).reduce((x,y)=>Math.max(x,y));
          if(end>document.querySelector('.home>.add').getBoundingClientRect().top) out.push('the end is under the button');
          if(feed.scrollWidth>feed.clientWidth+1) out.push('sideways scroll');
          return out.slice(0,6)}""", n)
        for x in bad:
            r.check(False, f'home with {n}: {x}')
    await r.load()
    text = await p.locator('.gauges').inner_text()
    r.check('38 %' in text and '61 %' in text and '5 horas' in text and 'semana' in text.lower() and text.count('hasta') == 2, f'usage in text: {text!r}')
    r.check(await ev("[...document.querySelectorAll('.gauges span')].every(e=>{const q=e.getBoundingClientRect(),g=e.parentElement.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth&&q.top>=g.top&&q.bottom<=g.bottom+1})"), 'usage text fits')
    if r.name >= '61':
        await r.load('?agents=30')
    b = await p.locator('.feed').bounding_box()
    await r.swipe(w / 2, b['y'] + b['height'] * .8, w / 2, b['y'] + b['height'] * .2); await p.wait_for_timeout(500)
    r.check(await ev("(f=>f.scrollTop>60||f.scrollHeight<=f.clientHeight+60)(document.querySelector('.feed'))") and await r.chat_id() is None, 'the list scrolls with a finger')
    if r.name >= '61':
        await r.load()
    # every chat: figure, context and its name side by side
    for i in (await ev("kitStore.sorted().map(a=>a.id)")):
        await ev("i=>{location.hash='#chat/'+i}", i); await p.wait_for_timeout(700 if i == 'f1a70c31' else 90)
        ok = await ev("""i=>{const s=document.querySelector('.stage').getBoundingClientRect(),c=document.querySelector('.ctx').getBoundingClientRect(),o=document.querySelector('.stage>.orb').getBoundingClientRect(),
          n=document.querySelector('.stage .name').getBoundingClientRect(),d=document.querySelector('.stage>.icon:last-of-type').getBoundingClientRect(),k=s.height/innerHeight;
          const out=[]; if(k<.25||k>.334) out.push('stage '+k.toFixed(2)); if(o.width<innerHeight*.12) out.push('small figure '+o.width);
          if(document.querySelector('.ctx').textContent!==`Contexto ${kitStore.get(i).mem} %`) out.push('context');
          if(c.bottom>s.bottom||c.right>innerWidth||n.top<s.top) out.push('text outside the stage'); if(n.right>d.left&&n.top<d.bottom-6) out.push('name under the button'); return out.join()}""", i)
        r.check(not ok, f'chat {i}: {ok}')
    r.check(not await ev("/[·•]/.test(document.body.innerText)"), 'no dot separators')


async def all_seen(r, w, h):
    """61-65: the 14 titles and replies are on the screen at once, and the chat keeps the other chats under the figure."""
    p, ev = r.p, r.ev
    await r.load(); await p.wait_for_timeout(1200)
    for x in await ev("""()=>{const out=[],feed=document.querySelector('.feed'),add=document.querySelector('.home>.add').getBoundingClientRect(),g=document.querySelector('.gauges');
      const boxes=[],use=[...g.querySelectorAll('.five,.week')].map(e=>e.getBoundingClientRect());
      // figures may stick out of a list that cannot scroll (66-70)
      const roomy=/\\/7[789]-/.test(location.pathname); // 77 to 79 scroll on purpose
      if(!roomy&&getComputedStyle(feed).overflowY!=='visible'&&feed.scrollHeight>feed.clientHeight+1) out.push('it scrolls '+feed.scrollHeight+'/'+feed.clientHeight);
      for(const a of kitStore.sorted()){const it=feed.querySelector(`.orb[data-agent="${a.id}"]`).closest('.item'),last=[...a.msgs].reverse().find(m=>m.from==='agent')?.text||'Todavía no ha contestado';
        if(roomy) it.scrollIntoView({block:'center'});
        if(!a.name.startsWith(it.querySelector('.name').textContent.replace('…',''))) out.push('title '+a.name);
        const said=it.querySelector('.reply').textContent.replace('…','').trim(); if(said.length<6||!last.startsWith(said)) out.push('reply '+said);
        for(const s of ['.name','.reply']) for(const q of it.querySelector(s).getClientRects()){
          if(q.width<8) continue; // the space that hangs at the end of a line
          const t=document.elementFromPoint(q.x+Math.min(20,q.width/2),q.y+q.height/2);
          if(q.height<12||q.width<3||q.top<0||q.left<0||q.right>innerWidth||q.bottom>innerHeight||!it.contains(t)) out.push(`${s} hidden ${a.name} ${[q.x,q.y,q.right,q.bottom].map(Math.round)}`);
          for(const o of [add,...use]) if(q.left<o.right-1&&q.right>o.left+1&&q.top<o.bottom-3&&q.bottom>o.top+3) out.push(`${s} under the button or the usage: ${a.name}`);
          boxes.push([a.name+s,new DOMRect(q.x,q.y+feed.scrollTop,q.width,q.height),getComputedStyle(it.querySelector(s)).display==='inline'])}}
      boxes.forEach(([x,a,inl],i)=>boxes.slice(i+1).forEach(([y,b])=>{const k=inl?9:2;if(a.left<b.right-2&&a.right>b.left+2&&a.top<b.bottom-k&&a.bottom>b.top+k)out.push(`overlap ${x} / ${y}`)}));
      return out.slice(0,8)}"""):
        r.check(False, f'home {w}x{h}: {x}')
    await r.load('?agents=30')
    r.check(await ev("""()=>{const feed=document.querySelector('.feed');return [...document.querySelectorAll('.item')].length===30&&[...document.querySelectorAll('.item')].every(it=>{it.scrollIntoView({block:'center'});const f=feed.getBoundingClientRect();return ['.name','.reply'].every(s=>{const q=it.querySelector(s).getBoundingClientRect();return q.height>=12&&q.top>=f.top-2&&q.bottom<=f.bottom+2})})}"""), '30 chats can be reached by scrolling')
    # the other chats, inside a chat
    await r.load('', '#chat/1c5fa96e'); await p.wait_for_timeout(300)
    r.check(await ev("(()=>{const o=[...document.querySelectorAll('.other')];return o.length===13&&!o.some(e=>e.firstChild.dataset.agent==='1c5fa96e')&&o.every(e=>e.querySelector('.name').textContent&&e.querySelector('.reply').textContent)})()"), 'the other 13 chats, with title and reply')
    b = await p.locator('.others').bounding_box(); y = b['y'] + b['height'] / 2
    await r.swipe(w * .8, y, w * .2, y); await p.wait_for_timeout(700)
    r.check(await ev("document.querySelector('.others').scrollLeft") > 60 and await r.chat_id() == '1c5fa96e', 'the strip slides')
    await ev("document.querySelector('.others').scrollLeft=0"); await p.wait_for_timeout(200)
    first = await ev("document.querySelector('.other .orb').dataset.agent"); depth = await ev('history.length')
    await p.locator('.other').first.tap(); await p.wait_for_timeout(700)
    r.check(await r.chat_id() == first and await ev('history.length') == depth, 'touching one changes the chat')
    await p.go_back(); r.check(await r.closed(), 'and back goes home')


async def chooser(r, w, h):
    """61-75: every picker has real radio buttons and its own gesture."""
    p, ev = r.p, r.ev
    chosen = lambda: ev("(a=>a.model+' '+a.effort)(kitStore.get('1c5fa96e'))")
    async def opened(model='Sonnet', effort='medio'):
        await r.load(); await ev("([m,e])=>kitStore.set('1c5fa96e',{model:m,effort:e})", [model, effort])
        await ev("location.hash='#chat/1c5fa96e'"); await p.wait_for_timeout(900)
        await p.locator('.setup').tap(); await p.wait_for_timeout(1100)
    await opened()
    r.check(await chosen() == 'Sonnet medio', f'opening changes nothing: {await chosen()}')
    for a in await ev(AUDIT):
        r.check(False, f'picker {w}x{h}: {a}')
    r.check(await ev("(()=>{const d=document.querySelector('dialog[open]');return d.scrollHeight<=d.clientHeight+1&&d.getBoundingClientRect().top>=0})()"), 'the whole picker fits')
    for k, words in (('m', ['Haiku', 'Fable', 'Opus', 'Sonnet']), ('e', ['alto', 'bajo', 'medio'])):
        for word in words:
            at = await ev("([k,v])=>{const e=[...document.querySelectorAll(`.group-${k} .opt`)].find(x=>x.textContent===v);if(document.querySelector('.group').scrollHeight>document.querySelector('.group').clientHeight+4)e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();return [q.x+Math.min(q.width/2,60),q.y+q.height/2,q.width,q.height,q.left,q.right]}", [k, word])
            r.check(at[2] >= 43 and at[3] >= 43 and at[4] >= 0 and at[5] <= w, f'{word} can be tapped {at}')
            await p.touchscreen.tap(at[0], at[1]); await p.wait_for_timeout(700)
            r.check(word in (await chosen()).split(), f'tap chooses {word}: {await chosen()}')
            r.check(word in await p.locator('.chosen').text_content(), f'{word} is written')
    await ev("document.querySelector('.group-m input:checked').focus()"); await p.keyboard.press('ArrowDown'); await p.wait_for_timeout(500)
    r.check(await chosen() == 'Haiku medio', f'arrow keys choose too: {await chosen()}')
    n = r.name[:2]; await opened(); b = await p.locator('.choose').bounding_box()
    x0, y0, cw, ch = b['x'], b['y'], b['width'], b['height']
    if n == '61':
        await r.swipe(x0 + cw * .5, y0 + ch * .4, x0 + cw * .93, y0 + ch * .82); await p.wait_for_timeout(400)
        r.check(await chosen() == 'Sonnet alto', f'opening the fan: {await chosen()}')
        await r.swipe(x0 + cw * .9, y0 + ch * .82, x0 + cw * .58, y0 + ch * .2); await p.wait_for_timeout(400)
        r.check(await chosen() == 'Sonnet bajo', f'closing the fan: {await chosen()}')
    if n == '62':
        g = await p.locator('.group-m').bounding_box(); x, y = g['x'] + 60, g['y'] + g['height'] / 2
        await r.swipe(x, y, x, y - 62, hold=30); await p.wait_for_timeout(1300)
        r.check((await chosen()).split()[0] == 'Haiku', f'turning the word: {await chosen()}')
    if n == '63':
        await r.swipe(x0 + cw / 2, y0 + ch * .42, x0 + cw * .85, y0 + ch * .05); await p.wait_for_timeout(400)
        r.check((await chosen()).split()[0] == 'Opus', f'dragging to a corner: {await chosen()}')
        await opened()
        await r.swipe(x0 + cw * .4, y0 + ch * .42, x0 + cw * .4 + 75, y0 + ch * .42); await p.wait_for_timeout(400)
        r.check(await chosen() == 'Sonnet alto', f'stretching divides it: {await chosen()}')
    if n == '64':
        q = await p.locator('.group-m .opt').first.bounding_box(); x, y = q['x'] + q['width'] / 2, q['y'] + q['height'] * .6
        for ms, want in ((520, 'Fable bajo'), (960, 'Fable medio'), (1600, 'Fable alto')):
            await opened()
            await r.swipe(x, y, x, y, steps=1, hold=ms); await p.wait_for_timeout(500)
            r.check(await chosen() == want, f'{ms} ms: {await chosen()}')
    if n == '65':
        cx, cy, R = x0 + cw / 2, y0 + ch / 2, min(cw, ch) / 2 - 4
        for radius, want in ((.84, 'Opus medio'), (.5, 'Opus bajo')):
            turn = math.pi / 2 if radius > .6 else math.pi * 2 / 3
            pts = [(cx + R * radius * math.cos(-math.pi / 2 + turn * i / 14), cy + R * radius * math.sin(-math.pi / 2 + turn * i / 14)) for i in range(15)]
            await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': pts[0][0], 'y': pts[0][1]}]})
            for px, py in pts[1:]:
                await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': px, 'y': py}]}); await p.wait_for_timeout(16)
            await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await p.wait_for_timeout(400)
            r.check(await chosen() == want, f'turning a ring: {await chosen()} / {want}')
    moves = []
    if n == '66':
        free = ch - 132; cx, cy, R = cw / 2, free / 2, min(free / 2 - 4, cw / 2 - 6)
        moves = [((cx, cy), (cx, cy + R * .97), 'Sonnet alto'), ((cx, cy + R * .97), (cx, cy + R * .5), 'Sonnet bajo')]
    if n == '67':
        cx, cy = cw - 10, ch - 44; R = min(cx - 4, cy - 2); inner, deep = R * .2, R * .58 / 3
        cell = lambda m, e: (cx - math.cos((m + .5) * math.pi / 8) * (inner + (e + .5) * deep), cy - math.sin((m + .5) * math.pi / 8) * (inner + (e + .5) * deep))
        moves = [(cell(2, 1), cell(0, 2), 'Fable alto'), (cell(0, 2), cell(3, 0), 'Haiku bajo')]
    if n == '68':
        y = lambda k: 34 + (ch - 68) * k
        moves = [((cw * .4, y(2 / 3)), (cw * .4, y(.02)), 'Fable medio'), ((cw * .6, y(.5)), (cw * .6, y(.97)), 'Fable bajo')]
    if n == '69':
        x, y = cw / 2, ch / 2
        moves = [((x, y), (x - 84, y), 'Haiku medio'), ((x, y), (x, y - 66), 'Haiku alto'), ((x, y), (x + 164, y), 'Opus alto')]
    if n == '70':
        bx, by = cw / 2, ch - 168
        def pull(m, power):
            a = math.pi * (1.04 + m * .307); dx, dy = -math.cos(a) * (cw / 2 - 40), by - 138 - math.sin(a) * 66; d = math.hypot(dx, dy)
            return bx + dx / d * power, by + dy / d * power
        moves = [((bx, by), pull(1, 98), 'Opus alto'), ((bx, by), pull(3, 40), 'Haiku bajo'), ((bx, by), (bx, by - 60), 'Haiku bajo')]
    if n >= '71':
        spots = await ev("document.querySelector('.choose').spots")
        moves = [(spots[a][:2], spots[b][:2], want) for a, b, want in ((7, 2, 'Fable alto'), (2, 9, 'Haiku bajo'), (9, 4, 'Opus medio'))]
    for (ax, ay), (zx, zy), want in moves:
        await r.swipe(x0 + ax, y0 + ay, x0 + zx, y0 + zy, hold=60); await p.wait_for_timeout(1100)
        r.check(await chosen() == want, f'gesture: {await chosen()} / {want}')
    await p.go_back(); await p.wait_for_timeout(400)
    r.check(await p.locator('dialog[open]').count() == 0 and await r.chat_id() == '1c5fa96e', 'back closes only the picker')
    r.check((await chosen()).split()[0] in await p.locator('.setup').inner_text(), 'the button shows the choice')


async def g61(r, w, h):
    p, ev = r.p, r.ev
    await r.load(); await p.wait_for_timeout(900)
    b = await p.locator('.feed').bounding_box()
    at = lambda: ev("[...document.querySelectorAll('.item')].findIndex(e=>e.classList.contains('open'))")
    r.check(await at() == 0, f'the first fold starts open: {await at()}')
    await r.swipe(w / 2, b['y'] + 20, w / 2, b['y'] + b['height'] * 9.5 / 14, ms=30); await p.wait_for_timeout(1000)
    r.check(await at() == 9 and await r.chat_id() is None, f'sliding opens the fold under the finger: {await at()}')
    want = await ev("document.querySelector('.item.open .orb').dataset.agent")
    await p.locator('.item.open').tap(); await p.wait_for_timeout(700)
    r.check(await r.chat_id() == want, 'touching it opens its chat')


async def bigger(r, w, h):
    """71-79: the chats that need you have the biggest figures, with any number of chats."""
    for q in (1, 6, 14, 30):
        await r.load(f'?agents={q}'); await r.p.wait_for_timeout(900)
        size = await r.ev("[...document.querySelectorAll('.item')].map(e=>[/wait|block/.test(e.dataset.phase),e.querySelector('.orb').getBoundingClientRect().width])")
        need, rest = [s for c, s in size if c], [s for c, s in size if not c]
        r.check(not need or not rest or min(need) > max(rest), f'{q} chats: {min(need or [0]):.0f} / {max(rest or [0]):.0f}')
    if r.name[:2] == '76':
        sizes = "[...document.querySelectorAll('.item:not(.duo) .orb')].map(e=>{const q=e.getBoundingClientRect(),f=e.closest('.feed').getBoundingClientRect(),x=q.x+q.width/2-f.x,R=q.width*.425+2;return [q.width,x-R>=0&&x+R<=f.width]})"
        for q in (1, 6, 14, 30):
            await r.load(f'?agents={q}'); await r.p.wait_for_timeout(900); mine = await r.ev(sizes)
            r.name, own = '67-priority.html', r.name
            await r.load(f'?agents={q}'); await r.p.wait_for_timeout(900); base = await r.ev(sizes)
            r.name = own
            r.check(len(mine) == len(base) and all(a[0] >= b[0] - 1 for a, b in zip(mine, base)), f'{q} chats: figures at least as big as in 67')
            r.check(all(a[1] for a in mine), f'{q} chats: whole rings on the screen')
    if r.name[:2] in ('78', '79'):
        await r.load()
        r.check(await r.ev("[...document.querySelectorAll('.item')].every(e=>!e.querySelector('.glyph').checkVisibility()&&e.getAttribute('aria-label').includes(e.querySelector('[data-f=state]').textContent))"), 'no signs of state, but the label says it')
        r.check(await r.ev("(n=>n.length===kitStore.state.agents.filter(a=>a.unread).length&&n.every(e=>e.checkVisibility()))([...document.querySelectorAll('.item .new:not([hidden])')])"), 'the new messages are still counted')
    if r.name[:2] == '79':
        cards = "[...document.querySelectorAll('.item')].map(e=>{const q=e.getBoundingClientRect(),o=e.querySelector('.orb').getBoundingClientRect(),t=e.style.getPropertyValue('--tint');return [q.top,q.bottom,q.left,q.right,o.top>=q.top-1&&o.bottom<=q.bottom+1&&o.left>=q.left-1&&o.right<=q.right+1,t,kitTint(e.querySelector('.orb').dataset.agent)]})"
        for q in (1, 6, 14, 30):
            await r.load(f'?agents={q}'); await r.p.wait_for_timeout(900)
            await r.ev("import('./kit/orbs.js').then(m=>{window.kitTint=m.tint})")
            c = await r.ev(cards)
            r.check(all(x[4] for x in c), f'{q} chats: every figure inside its card')
            r.check(all(x[5] and x[5] == x[6] for x in c), f'{q} chats: every card in the colour of its figure')
            r.check(all(not (a[0] < b[1] - 1 and b[0] < a[1] - 1 and a[2] < b[3] - 1 and b[2] < a[3] - 1) for i, a in enumerate(c) for b in c[i + 1:]), f'{q} chats: no card over another')
    if r.name[:2] in ('77', '78'):
        look = "(()=>{const f=document.querySelector('.feed'),px=(e,s)=>parseFloat(getComputedStyle(e.querySelector(s)).fontSize);return {long:f.classList.contains('long'),high:document.querySelector('.spots').offsetHeight,items:[...document.querySelectorAll('.item')].map(e=>[e.querySelector('.orb').getBoundingClientRect().width,px(e,'.name'),px(e,'.reply')])}})()"
        for q in (1, 6, 14, 30):
            await r.load(f'?agents={q}'); await r.p.wait_for_timeout(900); mine = await r.ev(look)
            r.name, own = '76-blend.html', r.name
            await r.load(f'?agents={q}'); await r.p.wait_for_timeout(900); base = await r.ev(look)
            r.name = own
            first = 0 if q > 6 else 1  # with few chats only the texts are always bigger
            r.check(len(mine['items']) == q == len(base['items']) and all(a[k] > b[k] for a, b in zip(mine['items'], base['items']) for k in range(first, 3)), f'{q} chats: bigger than in 76')
            r.check(mine['high'] >= base['high'] * 1.2 if q > 6 else not mine['long'], f"{q} chats: {mine['high']} high, {base['high']} in 76")
    if r.name[:2] == '75':
        r.check(await r.ev("(()=>{const f=document.querySelector('.feed').getBoundingClientRect(),q=document.querySelector('.item').getBoundingClientRect();return q.top>=f.top&&q.bottom<=f.bottom+1})()"), 'with 30 chats the urgent one is on the screen')


async def picker(r, w, h):
    """41-60: one gesture chooses model and effort."""
    p, ev = r.p, r.ev
    await r.load('', '#chat/1c5fa96e'); await p.wait_for_timeout(300)
    chosen = lambda: ev("(a=>a.model+' '+a.effort)(kitStore.get('1c5fa96e'))")
    start = await chosen()
    await p.locator('.setup').tap(); await p.wait_for_timeout(500)
    r.check(await chosen() == start, 'opening changes nothing')
    for a in await ev(AUDIT):
        r.check(False, f'picker {w}x{h}: {a}')
    r.check(await ev("(()=>{const d=document.querySelector('dialog[open]').getBoundingClientRect(),q=document.querySelector('.pad').getBoundingClientRect();return q.top>=0&&q.bottom<=innerHeight+1&&q.left>=d.left&&q.right<=d.right})()"), 'the whole picker fits')
    r.check(await ev("[...document.querySelectorAll('.tag')].every(e=>{const q=e.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth})"), 'labels fit')
    near = await ev("(()=>{const a=[...document.querySelectorAll('.spot')].map(e=>e.getBoundingClientRect());let m=1e3;a.forEach((x,i)=>a.slice(i+1).forEach(y=>{m=Math.min(m,Math.hypot(x.x-y.x,x.y-y.y))}));return m})()")
    r.check(near >= 40, f'places are apart ({near:.0f}px)')
    spots = await ev("[...document.querySelectorAll('.spot')].map(e=>{const q=e.getBoundingClientRect();return [q.x+24,q.y+24,e.firstChild.getAttribute('aria-label').replace(', esfuerzo','')]})")
    r.check(len(spots) == 12, '12 places')
    for x, y, name in spots:
        await p.touchscreen.tap(x, y); await p.wait_for_timeout(40)
        r.check(await chosen() == name, f'tap chooses {name}')
    # one stroke through all of them
    touch = lambda kind, pts: r.cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
    await touch('touchStart', [{'x': spots[0][0], 'y': spots[0][1]}])
    for x, y, name in spots:
        await touch('touchMove', [{'x': x + 5, 'y': y + 4}]); await p.wait_for_timeout(40)
        r.check(await chosen() == name, f'dragging chooses {name}')
    await touch('touchEnd', []); await p.wait_for_timeout(200)
    last = spots[-1][2]
    r.check(await chosen() == last and await p.locator('dialog[open]').count() == 1, 'letting go keeps the last place')
    r.check(await ev("document.querySelector('.chosen').textContent.replace(' esfuerzo','').replace(/\\s+/g,' ').trim()") == last, 'the choice is written')
    await ev("document.querySelector('.spot input:checked').focus()"); await p.keyboard.press('ArrowUp'); await p.wait_for_timeout(100)
    r.check(await chosen() == spots[-2][2], 'arrow keys choose too')
    await p.go_back(); await p.wait_for_timeout(400)
    r.check(await p.locator('dialog[open]').count() == 0 and await r.chat_id() == '1c5fa96e', 'back closes only the picker')
    r.check(spots[-2][2].split()[0] in await p.locator('.setup').inner_text(), 'the button shows the choice')
    await p.locator('.project').tap(); await p.wait_for_timeout(400)
    for a in await ev(AUDIT):
        r.check(False, f'project sheet: {a}')
    await p.locator('dialog [name=project]').fill('Atlas'); await p.get_by_text('Usar este proyecto').tap(); await p.wait_for_timeout(400)
    r.check(await ev("kitStore.get('1c5fa96e').project") == 'Atlas', 'the project changes')


async def new_chat(r, w, h):
    """41-50: a new chat is a chat, with the same options, and is born with its first message."""
    p, ev = r.p, r.ev
    options = lambda: ev("[...document.querySelectorAll('dialog[open] .row')].map(e=>e.firstChild.textContent)")
    controls = lambda: ev("[...document.querySelectorAll('.chat button,.chat textarea')].filter(e=>!e.closest('.log,.others')&&e.checkVisibility()).map(e=>e.className)")
    await r.load('', '#chat/1c5fa96e'); await p.wait_for_timeout(300)
    old = await controls()
    await p.locator('.head .icon').last.tap(); await p.wait_for_timeout(350); old_rows = await options()
    await r.load()
    await p.locator('.home>.add').tap(); await p.wait_for_timeout(900)
    fresh = await r.chat_id()
    r.check(bool(fresh) and await ev("kitStore.sorted().length") == 14, 'opens a chat that is not on the home yet')
    for a in await ev(AUDIT):
        r.check(False, f'new chat {w}x{h}: {a}')
    r.check(await controls() == old, f'same controls: {await controls()} / {old}')
    r.check(await p.locator('.send').is_disabled(), 'an empty chat cannot be sent')
    await p.locator('.head .icon').last.tap(); await p.wait_for_timeout(350)
    r.check(await options() == old_rows and len(old_rows) == 6, f'same options: {await options()} / {old_rows}')
    await p.get_by_text('Modelo y esfuerzo').first.tap(); await p.wait_for_timeout(500)
    if r.name >= '61':
        await ev("document.querySelector('.group-m .opt:nth-child(3) input').click();document.querySelector('.group-e .opt:nth-child(3) input').click()"); await p.wait_for_timeout(700)
    else:
        spot = p.locator('.spot').nth(8); b = await spot.bounding_box()
        await p.touchscreen.tap(b['x'] + 24, b['y'] + 24); await p.wait_for_timeout(100)
    await p.go_back(); await p.wait_for_timeout(400)
    await p.locator('.project').tap(); await p.wait_for_timeout(400)
    await p.locator('dialog [name=project]').fill('Faro'); await p.get_by_text('Usar este proyecto').tap(); await p.wait_for_timeout(400)
    ta = p.locator('.box textarea')
    await ta.fill('Revisa el menú.\nCon calma'); await p.wait_for_timeout(450)
    await p.go_back(); r.check(await r.closed(), 'back leaves the new chat')
    await p.reload(); await p.wait_for_function('window.kitReady'); await p.wait_for_timeout(300)
    r.check(await ev("kitStore.sorted().length") == 14, 'leaving creates nothing')
    await p.locator('.home>.add').tap(); await p.wait_for_timeout(900)
    r.check(await r.chat_id() == fresh and await ta.input_value() == 'Revisa el menú.\nCon calma', 'the draft is still there')
    r.check(await ev("(a=>[a.model,a.effort,a.project].join())(kitStore.get(location.hash.slice(6)))") == 'Sonnet,alto,Faro', 'and so are its settings')
    await p.locator('.foot input[type=file]').set_input_files([{'name': 'plan.txt', 'mimeType': 'text/plain', 'buffer': b'x'}]); await p.wait_for_timeout(900)
    await p.locator('.send').tap(); await p.wait_for_timeout(300)
    r.check(await ev("i=>{const a=kitStore.get(i);return !a.fresh&&a.name.startsWith('Revisa el menú')&&a.model==='Sonnet'&&a.effort==='alto'&&a.project==='Faro'&&a.msgs[0].files.length===1}", fresh), 'the first message creates it')
    r.check(await p.locator('.hello').count() == 0, 'the welcome text goes away')
    await p.wait_for_function("i=>kitStore.get(i).msgs.some(m=>m.from==='agent')", arg=fresh, timeout=20000)
    await p.go_back(); r.check(await r.closed(), 'back from the new chat')
    r.check(await ev("i=>{const it=document.querySelector(`.feed .orb[data-agent=\"${i}\"]`)?.closest('.item');return !!it&&it.querySelector('.reply').textContent.replace('…','')&&[...kitStore.get(i).msgs].reverse().find(m=>m.from==='agent').text.startsWith(it.querySelector('.reply').textContent.replace('…',''))}", fresh), 'it is on the home with its reply')
    r.check(await ev("!document.querySelector('.home .orb.away')&&!document.querySelector('.flight')"), 'no figure is left hidden or flying')
    await p.locator('.home>.add').tap(); await p.wait_for_timeout(900)
    r.check(await r.chat_id() not in (None, fresh), 'the next one is another chat')


async def stress(r, w, h):
    p, ev, new = r.p, r.ev, r.name >= '41'
    await r.load()
    # usage sheet and demo reset (two taps)
    await p.locator('.gauges .five' if r.name >= '61' else '.gauges' if new else '.usage').tap(); await p.wait_for_timeout(350)
    reset = p.get_by_text('Restablecer demo'); await reset.tap()
    await p.get_by_text('Toca otra vez para borrar').tap(); await p.wait_for_timeout(500)
    r.check(await ev("kitStore.state.agents.length") == 14, 'demo reset')
    for n in (0, 1, 30):
        await r.load(f'?agents={n}')
        r.check(await ev("kitStore.state.agents.length") == n, f'{n} agents')
        for a in await ev(AUDIT):
            r.check(False, f'home {n} agents: {a}')
        if n == 0:
            r.check(await p.locator('.empty').is_visible() and await r.top_hit('.empty .btn'), 'empty state')
            await p.locator('.empty .btn').tap(); await p.wait_for_timeout(350)
            if new:
                await p.locator('.box textarea').fill('Primero'); await p.locator('.send').tap()
            else:
                for k in ('project', 'name', 'text'):
                    await p.locator(f'[name={k}]').fill('Primero')
                await p.get_by_text('Empezar el encargo').tap()
            await p.wait_for_timeout(900)
            r.check(bool(await r.chat_id()) and await ev("kitStore.sorted().length") == 1, 'first task from the empty state')
            await p.go_back(); r.check(await r.closed(), 'back to a home with one agent')
        if n == 30:
            fps = await ev("new Promise(d=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<1000?requestAnimationFrame(f):d(n)};f()})")
            print(f'  {r.name} {w}x{h}: {fps} fps with 30 agents (headless, no GPU)', flush=True)
    # damaged data and blocked storage
    await r.load(); key = await ev("Object.keys(localStorage).find(k=>/:14$/.test(k))")
    for bad in ('{rota', '{"v":1,"agents":[{"id":1}]}', 'null'):
        await ev("([k,v])=>localStorage.setItem(k,v)", [key, bad]); await r.load()
        r.check(await ev("kitStore.state.agents.length") == 14, f'starts with damaged data {bad}')


# How each design reaches and opens agents with its own gesture. Filled in with each design.
async def center(r, sel):
    b = await r.p.locator(sel).first.bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2


async def g31(r, w, h):
    await r.load()
    seen = set()
    for _ in range(30):
        seen |= set(await r.ev("[...document.querySelectorAll('.bob')].filter(b=>{const q=b.getBoundingClientRect();return q.left>=-60&&q.right<=innerWidth+60}).map(b=>b.querySelector('.orb').dataset.agent)"))
        await r.swipe(w - 40, h * .3, 60, h * .3, steps=8); await r.p.wait_for_timeout(350)
    r.check(len(seen) == 14, f'swiping reaches all 14 ({len(seen)})')
    for i in range(4):
        await r.p.locator('.jumpto').nth(i).tap(); await r.p.wait_for_timeout(700)
    await r.p.locator('.jumpto').first.tap(); await r.p.wait_for_timeout(900)
    x, y = await center(r, '.bob .orb')
    await r.swipe(x, y, x, y + 40); await r.p.wait_for_timeout(600)
    r.check(await r.chat_id() is None, 'a short pull does not open')
    await r.swipe(x, y, x, min(h - 4, y + 150)); await r.p.wait_for_timeout(700)
    r.check(bool(await r.chat_id()), 'pulling the thread opens the chat')


async def g32(r, w, h):
    p = r.p
    await r.load()
    level = lambda: r.ev("document.querySelector('.grid').dataset.level")
    await r.pinch(w / 2, h / 2, 120, 50); r.check(await level() == '0', 'pinching in moves away')
    r.check(await r.ev("[...document.querySelectorAll('.cell')].filter(c=>c.getBoundingClientRect().top<innerHeight-70).length") >= 12, 'most faces fit on one screen')
    await r.pinch(w / 2, h / 2, 50, 130); r.check(await level() == '1', 'pinching out comes closer')
    await r.pinch(w / 2, h / 2, 50, 130); r.check(await level() == '2', 'closest distance')
    await r.ev("document.querySelector('.view').scrollTop=0"); await p.wait_for_timeout(400)
    seen = set()
    for _ in range(40):
        seen |= set(await r.ev("[...document.querySelectorAll('.cell')].filter(c=>{const q=c.getBoundingClientRect();return q.top<innerHeight/2&&q.bottom>innerHeight/2}).map(c=>c.dataset.id)"))
        await r.swipe(w / 2, h * .72, w / 2, h * .28, steps=6); await p.wait_for_timeout(350)
    r.check(len(seen) == 14, f'scrolling one by one reaches all 14 ({len(seen)})')
    await r.pinch(w / 2, h / 2, 50, 130); r.check(bool(await r.chat_id()), 'one more step opens the chat')
    await r.pinch(w / 2, h / 2, 130, 50); r.check(await r.closed(), 'pinching in closes the chat')
    for n in ('0', '1', '2'):
        while int(await level()) > int(n):
            await p.get_by_label('Alejar').tap(); await p.wait_for_timeout(500)
        while int(await level()) < int(n):
            await p.get_by_label('Acercar').tap(); await p.wait_for_timeout(500)
        for a in await r.ev(AUDIT):
            r.check(False, f'level {n}: {a}')


async def g33(r, w, h):
    p = r.p
    await r.load()
    labels, seen = [], set()
    for _ in range(5):
        labels.append(await r.ev("[...document.querySelectorAll('.face')].find(f=>!f.inert).getAttribute('aria-label')"))
        for _ in range(5):
            seen |= set(await r.ev("(()=>{const f=[...document.querySelectorAll('.face')].find(f=>!f.inert),b=f.getBoundingClientRect();return [...f.querySelectorAll('.item')].filter(i=>{const q=i.getBoundingClientRect();return q.top<b.bottom-40&&q.bottom>b.top+80}).map(i=>i.querySelector('.orb').dataset.agent)})()"))
            await r.swipe(w / 2, h * .75, w / 2, h * .35, steps=6); await p.wait_for_timeout(300)
        await r.swipe(w * .8, h * .4, w * .15, h * .4); await p.wait_for_timeout(750)
    r.check(len(set(labels)) == 5 and len(seen) == 14, f'turning reaches 5 faces and all 14 ({labels}, {len(seen)})')
    await p.locator('.tab').nth(2).tap(); await p.wait_for_timeout(700)
    await p.locator('.face:not([inert]) .item').first.tap(); await p.wait_for_timeout(700)
    first = await r.chat_id()
    box = await p.locator('.log').bounding_box()
    await r.swipe(w * .85, box['y'] + 120, w * .2, box['y'] + 125); await p.wait_for_timeout(600)
    second = await r.chat_id()
    r.check(first and second and first != second, 'turning sideways in the chat changes agent')
    await p.locator('.next button').first.tap(); await p.wait_for_timeout(300)
    r.check(await r.chat_id() == first, 'the button goes back to the previous agent')
    await p.go_back(); r.check(await r.closed(), 'one back leaves the chat')


async def g34(r, w, h):
    p = r.p
    await r.load()
    ids = await r.ev("kitStore.sorted().map(a=>a.id)")
    for i in ids:
        s = p.locator(f'.ship[data-id="{i}"]')
        await s.scroll_into_view_if_needed(); await p.wait_for_timeout(60)
        if not await s.evaluate("e=>e.classList.contains('docked')"):
            await s.tap(position={'x': 40, 'y': 30}); await p.wait_for_timeout(60)
        r.check(await r.ev("document.querySelector('.berth .orb').dataset.agent") == i, f'tap docks {i}')
    await r.load()
    async def drag(nth, bay, want=True):
        x, y = await center(r, f'.ship:nth-child({nth}) .orb')
        await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        await p.wait_for_timeout(420)
        r.check(await p.locator('.lift').count() == 1, 'holding lifts the figure')
        b = await p.locator(f'.bay[data-act={bay}]').bounding_box()
        tx, ty = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
        for k in range(1, 13):
            await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + (tx - x) * k / 12, 'y': y + (ty - y) * k / 12}]}); await p.wait_for_timeout(16)
        if os.environ.get('SHOTS') and bay == 'Anclar' and h == 640:
            await p.screenshot(path=os.environ['SHOTS'] + '/34-lift.png')
        await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await p.wait_for_timeout(700)
    third = ids[2]
    await drag(3, 'Anclar'); r.check(await r.ev("i=>kitStore.get(i).pinned", third), 'dropping on Anclar pins it')
    await r.ev("kitStore.reset()"); await p.wait_for_timeout(200)
    await drag(2, 'Parar'); r.check(await p.locator('dialog[open]').count() == 1 and await r.ev("i=>kitStore.get(i).phase", ids[1]) == 'work', 'Parar asks first')
    await p.get_by_text('Parar el turno').tap(); await p.get_by_text('Toca otra vez para pararlo').tap(); await p.wait_for_timeout(450)
    r.check(await r.ev("i=>kitStore.get(i).phase", ids[1]) == 'idle', 'confirming stops it')
    await r.ev("kitStore.reset()"); await p.wait_for_timeout(200)
    await drag(3, 'Nombre'); await p.locator('dialog [name=name]').fill('Nombre nuevo'); await p.get_by_text('Guardar el nombre').tap(); await p.wait_for_timeout(450)
    r.check(await r.ev("i=>kitStore.get(i).name", third) == 'Nombre nuevo', 'renamed')
    await drag(3, 'Chat'); r.check(await r.chat_id() == third, 'dropping on Chat opens it')


async def g35(r, w, h):
    p = r.p
    await r.load()
    ids = await r.ev("kitStore.sorted().map(a=>a.id)")
    b = await p.locator('.home .wave').bounding_box()
    y = b['y'] + b['height'] - 30
    seen = []
    await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 12, 'y': y}]})
    for k in range(0, 61):
        await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 12 + (w - 24) * k / 60, 'y': y}]}); await p.wait_for_timeout(12)
        seen.append(await r.ev("document.querySelector('.focus .orb').dataset.agent"))
        if k == 30 and os.environ.get('SHOTS') and h == 640:
            await p.wait_for_timeout(300); await p.screenshot(path=os.environ['SHOTS'] + '/35-drag.png')
    await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await p.wait_for_timeout(300)
    r.check(set(seen) == set(ids) and await r.chat_id() is None, f'one stroke passes all 14 ({len(set(seen))})')
    for _ in range(13):
        await p.get_by_label('Agente anterior').tap()
    r.check(await r.ev("document.querySelector('.focus .orb').dataset.agent") == ids[0], 'arrows reach the first')
    await r.swipe(w / 2, y, w / 2 + 12, y - 110); await p.wait_for_timeout(700)
    first = await r.chat_id(); r.check(bool(first), 'sliding up opens the chat')
    hb = await p.locator('.chat .wave').bounding_box()
    await r.swipe(hb['x'] + hb['width'] * .5, hb['y'] + 40, hb['x'] + hb['width'] - 14, hb['y'] + 40); await p.wait_for_timeout(500)
    r.check(await r.chat_id() == ids[-1], 'the header wave changes agent')


async def g36(r, w, h):
    p = r.p
    await r.load()
    await p.wait_for_timeout(200)
    before = await r.ev("[...document.querySelectorAll('.part .state')].map(x=>x.textContent).join()")
    await r.swipe(150, h * .5, 340, h * .5); await p.wait_for_timeout(200)
    await r.swipe(150, h * .5, 340, h * .5); await p.wait_for_timeout(300)
    r.check(await p.locator('.when b').inner_text() != 'Ahora', 'dragging goes back in time')
    r.check(await r.ev("[...document.querySelectorAll('.part .state')].map(x=>x.textContent).join()") != before, 'figures show their past state')
    if os.environ.get('SHOTS') and h == 640:
        await p.screenshot(path=os.environ['SHOTS'] + '/36-past.png')
    await p.locator('.transport .btn').first.tap(); await p.wait_for_timeout(200)
    r.check(await p.locator('.when b').inner_text() == 'Ahora', 'Ahora returns')
    await p.locator('.transport input').fill('-600'); r.check('Hace 10 h' in await p.locator('.when span').inner_text(), 'the slider travels too')
    seen = set()
    for _ in range(14):
        seen |= set(await r.ev("[...document.querySelectorAll('.part')].filter(c=>{const q=c.getBoundingClientRect();return q.top<innerHeight-90&&q.bottom>120}).map(c=>c.querySelector('.orb').dataset.agent)"))
        await r.swipe(w / 2, h * .75, w / 2, h * .3, steps=6); await p.wait_for_timeout(300)
    r.check(len(seen) == 14, f'scrolling reaches all 14 ({len(seen)})')
    await p.locator('.part').last.tap(); await p.wait_for_timeout(600); r.check(bool(await r.chat_id()), 'tap opens')
    await r.load('', '#chat/3e71cf80'); await p.wait_for_timeout(200)
    b = await p.locator('.mini').bounding_box()
    await r.swipe(b['x'] + b['width'] - 10, b['y'] + 30, b['x'] + 4, b['y'] + 30)
    r.check(await r.ev("document.querySelector('.log').scrollTop") < 60 and await r.chat_id(), 'the score of the chat moves through it')


async def g37(r, w, h):
    p = r.p
    await r.load()
    ids, opened = await r.ev("kitStore.sorted().map(a=>a.id)"), set()
    rows = []
    for k in range(4):
        rows.append(await r.ev("[...document.querySelectorAll('.seat.front')].map(s=>s.querySelector('.orb').dataset.agent)"))
        for i in rows[-1]:
            x, y = await center(r, f'.seat .orb[data-agent="{i}"]')
            await p.touchscreen.tap(x, y); await p.wait_for_timeout(120)
            if await r.ev("i=>document.querySelector(`.seat[aria-pressed=true] .orb`).dataset.agent===i", i):
                opened.add(i)
            if await r.ev("location.hash") != '#home':
                await p.go_back(); await r.closed()
        if k < 3:
            b = await p.locator('.stage').bounding_box()
            await r.swipe(w / 2, b['y'] + 60, w / 2, b['y'] + 190); await p.wait_for_timeout(750)
            if k == 0 and os.environ.get('SHOTS') and h == 640:
                await p.screenshot(path=os.environ['SHOTS'] + '/37-row2.png')
    r.check(sum(len(x) for x in rows) == 14 and opened == set(ids), f'rows reach all 14 ({[len(x) for x in rows]}, {len(opened)})')
    for _ in range(3):
        await p.get_by_label('Fila de delante').tap(); await p.wait_for_timeout(250)
    await p.wait_for_timeout(500)
    x, y = await center(r, f'.seat .orb[data-agent="{ids[4]}"]')
    await p.touchscreen.tap(x, y); await p.wait_for_timeout(750)
    r.check(await r.ev("document.querySelector('.seat[aria-pressed=true] .orb').dataset.agent") == ids[4], 'tapping a back seat brings its row')
    await p.get_by_text('Abrir chat').tap(); await p.wait_for_timeout(700)
    await p.locator('.mates button').first.tap(); await p.wait_for_timeout(300)
    r.check(await r.chat_id() not in (None, ids[4]), 'a row mate opens from the chat')


async def g38(r, w, h):
    p = r.p
    await r.load()
    seen = set()
    for _ in range(22):
        seen |= set(await r.ev("[...document.querySelectorAll('.para')].filter(c=>{const q=c.getBoundingClientRect();return q.top<innerHeight-100&&q.bottom>60}).map(c=>c.querySelector('.orb').dataset.agent)"))
        await r.swipe(w / 2, h * .75, w / 2, h * .3, steps=6); await p.wait_for_timeout(300)
    r.check(len(seen) == 14, f'reading down reaches all 14 ({len(seen)})')
    await r.load()
    b = await p.locator('.para').first.bounding_box(); y = b['y'] + 50
    await r.swipe(80, y, 130, y); await p.wait_for_timeout(500); r.check(await r.chat_id() is None, 'a short pull does not open')
    await r.swipe(w - 60, y, w - 200, y); await p.wait_for_timeout(500)
    r.check(await p.locator('dialog[open]').count() == 1, 'pulling left shows the options')
    await p.go_back(); await p.wait_for_timeout(400)
    await r.swipe(80, y, 230, y); await p.wait_for_timeout(700); r.check(bool(await r.chat_id()), 'pulling right opens the chat')


async def g39(r, w, h):
    import math
    p = r.p
    await r.load()
    ids = await r.ev("kitStore.sorted().map(a=>a.id)")
    b = await p.locator('.coil').bounding_box()
    R = min(b['width'] * .4, (b['height'] - 100) / 1.72); cx, cy = b['x'] + b['width'] / 2, b['y'] + b['height'] - 70 - R
    seen = set()
    for _ in range(16):
        seen.add(await r.ev("[...document.querySelectorAll('.node')].sort((a,b)=>b.style.zIndex-a.style.zIndex)[0].querySelector('.orb').dataset.agent"))
        pt = lambda deg: {'x': cx + R * .8 * math.cos(math.radians(deg)), 'y': cy + R * .8 * math.sin(math.radians(deg))}
        await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [pt(150)]})
        for k in range(1, 19):
            await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [pt(150 - 2.7 * k)]}); await p.wait_for_timeout(14)
        await p.wait_for_timeout(60)
        await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [pt(150 - 2.7 * 18 + .01)]})
        await r.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await p.wait_for_timeout(500)
        if os.environ.get('SHOTS') and h == 640 and len(seen) == 5:
            await p.screenshot(path=os.environ['SHOTS'] + '/39-turned.png')
    r.check(len(seen) >= 13, f'turning passes the figures ({len(seen)})')
    r.check(await r.ev("document.querySelector('.info .name').textContent") == await r.ev("i=>kitStore.get(i).name", ids[-1]), 'turning reaches the last one')
    n = 13
    while await p.get_by_label('Agente anterior').is_enabled() and n > -2:
        await p.get_by_label('Agente anterior').tap(); n -= 1
    r.check(n == 0, 'arrows go through all 14')
    await p.wait_for_timeout(600)
    x, y = await center(r, f'.node .orb[data-agent="{ids[3]}"]'); await p.touchscreen.tap(x, y); await p.wait_for_timeout(900)
    x, y = await center(r, f'.node .orb[data-agent="{ids[3]}"]'); await p.touchscreen.tap(x, y); await p.wait_for_timeout(700)
    r.check(await r.chat_id() == ids[3], 'tap brings a figure and a second tap opens it')


async def g40(r, w, h):
    p = r.p
    await r.load()
    ids = await r.ev("kitStore.sorted().map(a=>a.id)")
    b = await p.locator('.peek').bounding_box()
    await r.swipe(90, b['y'] + 30, 90, b['y'] - 60); await p.wait_for_timeout(700)
    first = await r.chat_id(); r.check(bool(first), 'raising the panel opens the chat')
    top = lambda: r.ev("document.querySelector('.chat').getBoundingClientRect().top")
    half = await top(); r.check(h * .35 < half < h * .5, f'chat opens on the lower half ({half})')
    n = 0
    for i in ids:  # every agent can be reached above the split, with the chat open
        one = p.locator(f'.one[data-id="{i}"]')
        await one.scroll_into_view_if_needed(); await p.wait_for_timeout(90)
        bb = await one.locator('.orb').bounding_box()
        if bb['y'] + bb['height'] / 2 < half:
            await p.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); await p.wait_for_timeout(120)
            n += await r.chat_id() == i
    r.check(n == 14, f'all 14 open from the crew with the chat open ({n})')
    hb = await p.locator('.head .who').bounding_box()
    await p.wait_for_timeout(500)
    await r.swipe(hb['x'] + 30, hb['y'] + 10, hb['x'] + 30, hb['y'] - 180); await p.wait_for_timeout(600)
    r.check(await top() == 0, 'moving the split up fills the screen')
    for a in await r.ev(AUDIT):
        r.check(False, f'full chat: {a}')
    await p.locator('.split').tap(); await p.wait_for_timeout(600); r.check(abs(await top() - half) < 2, 'tapping the split returns to half')
    await p.go_back(); r.check(await r.closed(), 'one back closes it')


async def holds(r, w, h):
    """Long press on the first visible figure: pin, rename and stop change the home."""
    p, ev = r.p, r.ev
    await r.load()
    hit = await ev("""()=>{for(const c of document.querySelectorAll('.home .orb')){if(!c.checkVisibility({opacityProperty:true}))continue;const q=c.getBoundingClientRect(),x=q.x+q.width/2,y=q.y+q.height/2;
      const t=document.elementFromPoint(x,y);if(q.width>24&&t&&t.closest('button,a')?.contains(c))return{x,y,id:c.dataset.agent}}}""")
    r.check(bool(hit), 'a figure can be pressed')
    if not hit:
        return
    if not r.name.startswith('34'):
        await r.swipe(hit['x'], hit['y'], hit['x'], hit['y'], steps=1, hold=650); await p.wait_for_timeout(500)
        r.check(await p.locator('dialog[open] .row').count() >= 3, 'long press shows the actions and letting go presses nothing')
        before = await ev("i=>kitStore.get(i).pinned", hit['id'])
        await p.get_by_text('Quitar el anclaje' if before else 'Anclar arriba').tap(); await p.wait_for_timeout(450)
        r.check(await ev("i=>kitStore.get(i).pinned", hit['id']) != before and await r.chat_id() is None, 'pin changes')
    await r.load()


async def main():
    only = sys.argv[1:]
    files = sorted(os.path.basename(f) for f in glob.glob(f'{ROOT}/[3-7][0-9]-*.html'))
    files = [f for f in files if f[:2] >= '31' and (not only or f[:2] in only)]
    total = 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for f in files:
            for k, (w, h) in enumerate(SIZES):
                ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
                page = await ctx.new_page()
                page.set_default_timeout(5000)
                r = Run(page, await ctx.new_cdp_session(page), f)
                page.on('pageerror', lambda e, r=r: r.check(False, f'page error: {e}'))
                page.on('console', lambda m, r=r: r.check(False, f'console: {m.text}') if m.type == 'error' else None)
                new = f[:2] >= '41'
                for part in (common, globals().get(f'g{f[:2]}'), home_next if new else None, all_seen if f[:2] >= '61' else None, bigger if f[:2] >= '71' else None,
                             (chooser if f[:2] >= '61' else picker) if new else None, holds,
                             new_chat if new else home_actions, stress, flow if k != 1 else None):
                    if not part:
                        continue
                    try:
                        await part(r, w, h)
                    except Exception as e:
                        r.check(False, f'{part.__name__} stopped: {str(e).splitlines()[0]}')
                        if os.environ.get('SHOTS'):
                            await page.screenshot(path=f"{os.environ['SHOTS']}/fail-{f[:2]}-{part.__name__}-{h}.png")
                print(f'{f} {w}x{h}: {"OK" if not r.fails else str(len(r.fails)) + " failures"}', flush=True)
                total += len(r.fails)
                await ctx.close()
            # desktop: mouse and Enter
            ctx = await b.new_context(viewport={'width': 1280, 'height': 800})
            page = await ctx.new_page()
            r = Run(page, await ctx.new_cdp_session(page), f)
            page.on('pageerror', lambda e, r=r: r.check(False, f'page error: {e}'))
            await r.load('', '#chat/1c5fa96e')
            await page.locator('.box textarea').fill('Desde el PC'); await page.locator('.box textarea').press('Enter'); await page.wait_for_timeout(300)
            r.check(await page.locator('.msg.me', has_text='Desde el PC').count() == 1, 'Enter sends on a computer')
            await page.keyboard.press('Escape'); r.check(await r.closed(), 'Escape closes the chat')
            await page.close()
            # blocked storage
            page = await ctx.new_page()
            await page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
            r.p = page; await r.load()
            r.check(await r.ev("kitStore.state.agents.length") == 14, 'starts without storage')
            if f[:2] >= '41':
                # no WebGL, and reduced motion
                await page.close()
                page = await ctx.new_page(); await page.emulate_media(reduced_motion='reduce')
                page.on('pageerror', lambda e, r=r: r.check(False, f'no WebGL: {e}'))
                await page.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:g.call(this,k,...a)}")
                r.p = page; await r.load()
                r.check(await page.locator('.item').count() == 14, 'works without WebGL')
                if f[:2] >= '61':
                    await page.wait_for_timeout(1200)
                    hidden = await r.ev("(()=>{const end=document.querySelector('.home>.add').getBoundingClientRect();return [...document.querySelectorAll('.item')].filter(i=>{if(/\\/7[789]-/.test(location.pathname))i.scrollIntoView({block:'center'});return [...i.querySelectorAll('.name,.reply')].some(e=>{const q=e.getBoundingClientRect();return q.height<10||q.top<0||q.bottom>innerHeight+1||q.bottom>end.top+1&&q.right>end.left&&q.left<end.right})}).length})()")
                    r.check(hidden == 0, f'reduced motion still shows all 14 titles and replies: {hidden} hidden')
                await page.locator('.item').first.click(); await page.wait_for_timeout(500)
                r.check(bool(await r.chat_id()), 'a chat opens without WebGL')
            total += len(r.fails)
            print(f'{f} desktop: {"OK" if not r.fails else "failures"}', flush=True)
            await ctx.close()
        await b.close()
    print('TOTAL FAILURES', total)
    sys.exit(bool(total))

if __name__ == '__main__':
    asyncio.run(main())
