def ed(p,L):
    s=open(p,encoding='utf-8').read()
    for a,b in L:
        assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
ed('site/main.js',[
("? 215 : 206 : 300}px","? 176 : 206 : 300}px"),
("px2.fillText(txt.slice(0, 2), 372, 330); px2.fillText(txt.slice(2), 748, 330);","px2.fillText(txt.slice(0, 2), 424, 300); px2.fillText(txt.slice(2), 752, 285);"),
("$('real2').onclick = () => { shift = 0;","const over = () => Date.now() >= target;\n$('real2').onclick = () => { if (over()) return $('now').onclick(); shift = 0;"),
("document.body.classList.toggle('happy', sec <= 0); }","document.body.classList.toggle('happy', sec <= 0); $('real2').textContent = over() ? 'See midnight again' : 'Back to the countdown'; }"),
])
ed('site/index.html',[("<h1>Sydney Opera House, counting down to 2027</h1>","<h1>Sydney Opera House<span>, counting down to 2027</span></h1>"),
(".happy #year{display:block}",".happy h1 span{display:none}.happy #year{display:block}")])
ed('tools/clicks.cjs',[("await p.waitForTimeout(4000);ok('opened","await p.waitForTimeout(9000);ok('opened"),
("ok('no errors after midnight'","await p.click('#real2');await p.waitForTimeout(700);ok('see midnight again replays',await vis(p,'#clock')&&await left(p)<=11);ok('no errors after midnight'")])
