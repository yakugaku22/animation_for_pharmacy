/* ============================================================
   リボフラビンの吸収シミュレーター（このページ専用のJS）

   考え方：
   - 黄色い粒 … リボフラビン（ビタミンB2）
   - 青いトラック … 輸送担体（10台で固定）
   - 胃から小腸へ、GER（胃内容排出速度）のスピードで粒が届く
   - 膜で空いているトラックがあれば運ぶ（＝吸収）、無ければ流れて排泄（＝尿へ）
   GERを上げると飽和して排泄が増え、下げると飽和せず吸収率が上がります。
   ============================================================ */
(function(){
  "use strict";
  var canvas=document.getElementById('sim');
  if(!canvas) return;
  var ctx=canvas.getContext('2d');

  // 定数
  var DOSE=60, NUM=10, TCARRY=0.72, TRET=0.72;

  // 状態
  var W=0,H=0, geo={}, COL={};
  var trucks=[], mols=[], pulses=[];
  var delivered=0, absorbed=0, excreted=0, acc=0, urine=0;
  var ger=7, running=false, finished=false, satTimer=0;

  // 画面要素
  var gerI=document.getElementById('ger');
  var gerNum=document.getElementById('gerNum');
  var gerWord=document.getElementById('gerWord');
  var elAbs=document.getElementById('sAbs');
  var elEx=document.getElementById('sEx');
  var elBusy=document.getElementById('sBusy');
  var busyBar=document.getElementById('busyBar');
  var satBadge=document.getElementById('satBadge');
  var resultEl=document.getElementById('result');

  function readColors(){
    var cs=getComputedStyle(document.documentElement);
    function g(n){ return cs.getPropertyValue(n).trim(); }
    COL={bg:g('--surface2'),ink:g('--ink'),muted:g('--muted'),line:g('--line'),
         accent:g('--accent'),ribo:g('--ribo'),good:g('--good'),warn:g('--warn'),
         blood:g('--blood'),surface:g('--surface')};
  }

  function resize(){
    var r=canvas.getBoundingClientRect(); W=r.width; H=r.height;
    var dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    computeGeo();
  }
  function computeGeo(){
    var top=42, bot=66, gutH=H-top-bot;
    geo={top:top,bot:bot,gutH:gutH,
      pyl:Math.round(W*0.24), mem:Math.round(W*0.60), blood:Math.round(W*0.88),
      exX:W-26, exY:H-26};
    for(var i=0;i<trucks.length;i++){
      var t=trucks[i];
      t.homeY=top+(i+0.5)*(gutH/NUM);
      if(t.state==='idle') t.x=geo.mem;
    }
  }
  function makeTrucks(){
    trucks=[];
    for(var i=0;i<NUM;i++) trucks.push({i:i,state:'idle',x:0,homeY:0,t:0,my:0});
    computeGeo();
  }

  function reset(){
    running=false; finished=false;
    delivered=0; absorbed=0; excreted=0; acc=0; urine=0; satTimer=0;
    mols=[]; pulses=[]; makeTrucks();
    resultEl.textContent='GERを選んで「服用する」を押してください。トラックが足りると全部運べますが、足りないと運びきれずに排泄されます。';
    updateHUD(); draw();
  }
  function start(){
    if(finished) reset();
    running=true; last=performance.now();
    resultEl.textContent='運搬中です…トラックの空き具合を見てください。';
  }

  function ease(t){ return t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2; }
  function lerp(a,b,t){ return a+(b-a)*t; }

  function spawn(){
    var y=geo.top+6+Math.random()*(geo.gutH-12);
    var vx=(geo.mem-geo.pyl)/1.15;
    mols.push({x:geo.pyl+4,y:y,vx:vx,state:'lumen'});
  }
  function findIdle(y){
    var best=null,bd=1e9;
    for(var i=0;i<trucks.length;i++){
      var t=trucks[i];
      if(t.state==='idle'){ var d=Math.abs(t.homeY-y); if(d<bd){bd=d;best=t;} }
    }
    return best;
  }

  function step(dt){
    // 胃からの排出（GER）
    acc+=ger*dt;
    while(acc>=1 && delivered<DOSE){ spawn(); delivered++; acc-=1; }

    // 粒の移動
    for(var i=mols.length-1;i>=0;i--){
      var m=mols[i];
      if(m.state==='lumen'){
        m.x+=m.vx*dt;
        if(m.x>=geo.mem){
          var tr=findIdle(m.y);
          if(tr){ tr.state='carry'; tr.t=0; tr.my=m.y; mols.splice(i,1); }
          else { m.state='reject'; }
        }
      } else if(m.state==='reject'){
        var dx=geo.exX-m.x, dy=geo.exY-m.y, d=Math.hypot(dx,dy);
        var sp=Math.max(m.vx,180);
        if(d<8){ excreted++; urine=Math.min(1,urine+1/(DOSE*0.6)); mols.splice(i,1); }
        else { m.x+=dx/d*sp*dt; m.y+=dy/d*sp*dt; }
      }
    }

    // トラックの更新
    var busy=0;
    for(var j=0;j<trucks.length;j++){
      var t=trucks[j];
      if(t.state==='carry'){
        busy++; t.t+=dt/TCARRY; var k=Math.min(1,t.t);
        t.x=lerp(geo.mem,geo.blood,ease(k));
        if(t.t>=1){ absorbed++; pulses.push({x:geo.blood,y:t.my,t:0}); t.state='return'; t.t=0; }
      } else if(t.state==='return'){
        busy++; t.t+=dt/TRET; var k2=Math.min(1,t.t);
        t.x=lerp(geo.blood,geo.mem,ease(k2));
        if(t.t>=1){ t.state='idle'; t.x=geo.mem; }
      }
    }

    for(var p=pulses.length-1;p>=0;p--){ pulses[p].t+=dt; if(pulses[p].t>0.6) pulses.splice(p,1); }

    // 飽和バッジ用のタイマー（ちらつき防止）
    if(busy>=NUM) satTimer=Math.min(satTimer+dt,1); else satTimer=Math.max(satTimer-dt*2,0);

    if(delivered>=DOSE && mols.length===0 && busy===0){ finished=true; running=false; showResult(); }
    updateHUD(busy);
  }

  function showResult(){
    var pct=Math.round(absorbed/DOSE*100);
    var ex=Math.round(excreted/DOSE*100);
    if(ex<=5){
      resultEl.innerHTML='トラックに余裕があったので、ほぼ全部を運べました。吸収率（量的BA）は<b>'+pct+'%</b>です。GERが遅い（食後など）と飽和しにくく、吸収が高まります。';
    }else{
      resultEl.innerHTML='トラックが飽和して運びきれず、<b>'+ex+'%</b>が吸収されずに排泄されました。吸収率（量的BA）は<b>'+pct+'%</b>です。余分なリボフラビンは尿に出て黄色くなります。';
    }
  }
  function updateHUD(busy){
    if(busy===undefined) busy=trucks.filter(function(t){return t.state!=='idle';}).length;
    elAbs.textContent=Math.round(absorbed/DOSE*100);
    elEx.textContent=Math.round(excreted/DOSE*100);
    elBusy.textContent=busy;
    busyBar.style.width=(busy/NUM*100)+'%';
    if(satTimer>0.4){ satBadge.textContent='飽和：全員稼働中'; satBadge.className='badge sat'; busyBar.style.background='var(--warn)'; }
    else{ satBadge.textContent='余裕あり'; satBadge.className='badge ok'; busyBar.style.background='var(--accent)'; }
  }

  // ---- 描画 ----
  function roundRect(x,y,w,h,r){
    ctx.beginPath();ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  function label(txt,x,y,align){
    ctx.fillStyle=COL.muted;ctx.font='600 12px "Zen Kaku Gothic New",sans-serif';
    ctx.textAlign=align||'left';ctx.textBaseline='alphabetic';ctx.fillText(txt,x,y);
  }
  function truck(t){
    var bw=30, bh=Math.min(20,geo.gutH/NUM-6), x=t.x-bw/2, y=t.homeY-bh/2;
    var busy=t.state!=='idle';
    ctx.fillStyle=COL.accent; ctx.globalAlpha=busy?1:.9;
    roundRect(x,y,bw*0.62,bh,4); ctx.fill();
    roundRect(x+bw*0.58,y+bh*0.18,bw*0.42,bh*0.82,4); ctx.fill();
    ctx.globalAlpha=1;
    ctx.fillStyle=COL.bg;
    ctx.beginPath();ctx.arc(x+bw*0.16,y+bh,bh*0.22,0,7);ctx.arc(x+bw*0.46,y+bh,bh*0.22,0,7);ctx.fill();
    ctx.fillStyle=COL.ink;
    ctx.beginPath();ctx.arc(x+bw*0.16,y+bh,bh*0.13,0,7);ctx.arc(x+bw*0.46,y+bh,bh*0.13,0,7);ctx.fill();
    if(busy){ ctx.fillStyle=COL.ribo; ctx.beginPath();ctx.arc(x+bw*0.3,y-2,3.4,0,7);ctx.fill(); }
  }
  function draw(){
    if(!W) return;
    ctx.clearRect(0,0,W,H);
    var top=geo.top, gutH=geo.gutH, pyl=geo.pyl, mem=geo.mem, blood=geo.blood, exX=geo.exX, exY=geo.exY;

    ctx.fillStyle=COL.bg; roundRect(0,top,W,gutH,12); ctx.fill();

    ctx.save(); ctx.globalAlpha=.5; ctx.fillStyle=COL.line; roundRect(0,top,pyl,gutH,12); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha=.16; ctx.fillStyle=COL.blood; roundRect(blood-6,top,W-(blood-6),gutH,12); ctx.fill(); ctx.restore();

    ctx.strokeStyle=COL.line; ctx.lineWidth=2; ctx.setLineDash([4,5]);
    ctx.beginPath();ctx.moveTo(mem,top+4);ctx.lineTo(mem,top+gutH-4);ctx.stroke(); ctx.setLineDash([]);

    label('胃',10,top-10);
    label('幽門（GER）',pyl-4,top-10,'center');
    label('小腸管腔',(pyl+mem)/2,top-10,'center');
    label('刷子縁膜・輸送担体',mem+6,top-10);
    label('血中（吸収）',blood-4,top-10);

    // 胃に残った用量
    var rem=DOSE-delivered;
    ctx.fillStyle=COL.ribo;
    for(var i=0;i<rem;i++){
      var col=i%4, row=Math.floor(i/4);
      var x=12+col*11, y=top+14+row*11;
      if(y>top+gutH-10) break;
      ctx.beginPath();ctx.arc(x,y,3.6,0,7);ctx.fill();
    }

    // 排泄・尿ビーカー
    label('排泄→尿',exX,exY-20,'right');
    var bx=exX-30, by=exY-16, bw2=30, bh2=20;
    ctx.strokeStyle=COL.line;ctx.lineWidth=2;roundRect(bx,by,bw2,bh2,3);ctx.stroke();
    ctx.fillStyle=COL.ribo; ctx.globalAlpha=.85;
    var fh=bh2*urine; roundRect(bx+1.5,by+bh2-fh-1.5,bw2-3,Math.max(0,fh),2); ctx.fill(); ctx.globalAlpha=1;

    // 粒
    for(var a=0;a<mols.length;a++){
      var m=mols[a];
      ctx.fillStyle=COL.ribo; ctx.globalAlpha=m.state==='reject'?.55:1;
      ctx.beginPath();ctx.arc(m.x,m.y,4,0,7);ctx.fill();
    }
    ctx.globalAlpha=1;

    // トラック
    for(var b=0;b<trucks.length;b++) truck(trucks[b]);

    // 吸収パルス
    for(var c=0;c<pulses.length;c++){
      var p=pulses[c], kk=p.t/0.6;
      ctx.strokeStyle=COL.good; ctx.globalAlpha=1-kk; ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(p.x+8,p.y,4+kk*12,0,7);ctx.stroke();
      ctx.fillStyle=COL.good; ctx.globalAlpha=1-kk; ctx.beginPath();ctx.arc(p.x+8,p.y,3,0,7);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  // ---- ミカエリス・メンテン曲線 ----
  function drawMM(){
    var c=document.getElementById('mm'); if(!c) return;
    var cx=c.getContext('2d'); var r=c.getBoundingClientRect();
    var dpr=Math.min(window.devicePixelRatio||1,2);
    c.width=r.width*dpr; c.height=r.height*dpr; cx.setTransform(dpr,0,0,dpr,0,0);
    var w=r.width,h=r.height,pad=26, Vmax=1, Km=0.18;
    cx.clearRect(0,0,w,h);

    cx.strokeStyle=COL.line;cx.lineWidth=1.5;
    cx.beginPath();cx.moveTo(pad,8);cx.lineTo(pad,h-pad);cx.lineTo(w-8,h-pad);cx.stroke();

    var yT=12;
    cx.strokeStyle=COL.muted;cx.setLineDash([4,4]);cx.lineWidth=1;
    cx.beginPath();cx.moveTo(pad,yT);cx.lineTo(w-8,yT);cx.stroke();cx.setLineDash([]);
    cx.fillStyle=COL.muted;cx.font='600 11px "Zen Kaku Gothic New",sans-serif';cx.textAlign='left';
    cx.fillText('Vmax（10台の限界）',pad+4,yT+13);

    cx.strokeStyle=COL.accent;cx.lineWidth=2.4;cx.beginPath();
    var Cmax=1.4;
    for(var i=0;i<=120;i++){
      var C=i/120*Cmax; var v=Vmax*C/(Km+C);
      var x=pad+(C/Cmax)*(w-8-pad);
      var y=(h-pad)-(v/Vmax)*((h-pad)-yT);
      if(i) cx.lineTo(x,y); else cx.moveTo(x,y);
    }
    cx.stroke();

    cx.fillStyle=COL.good;cx.font='700 10px "Zen Kaku Gothic New",sans-serif';cx.textAlign='left';
    cx.fillText('少しずつ',pad+6,h-pad-6);
    cx.fillStyle=COL.warn;cx.textAlign='right';
    cx.fillText('一気に大量',w-12,yT+28);
    cx.fillStyle=COL.muted;cx.font='600 11px "Zen Kaku Gothic New",sans-serif';cx.textAlign='center';
    cx.fillText('薬物濃度 C →',(pad+w)/2,h-6);
    cx.save();cx.translate(11,h/2);cx.rotate(-Math.PI/2);cx.fillText('速度 v',0,0);cx.restore();
  }

  // ---- ループ ----
  var last=performance.now();
  function frame(now){
    var dt=(now-last)/1000; last=now; if(dt>0.05) dt=0.05;
    if(running) step(dt);
    draw();
    requestAnimationFrame(frame);
  }

  // ---- 操作 ----
  function gerText(){
    ger=+gerI.value; gerNum.textContent=ger;
    gerWord.textContent = ger<=4 ? '遅い（食後など）' : (ger>=10 ? '速い（空腹時）' : 'ふつう');
  }
  gerI.addEventListener('input',gerText);
  document.getElementById('run').addEventListener('click',start);
  document.getElementById('reset').addEventListener('click',reset);
  document.getElementById('pBurst').addEventListener('click',function(){gerI.value=13;gerText();reset();start();});
  document.getElementById('pSlow').addEventListener('click',function(){gerI.value=3;gerText();reset();start();});

  // テーマ切り替え（theme.js から通知される）に追従
  document.addEventListener('themechange',function(){ readColors(); draw(); drawMM(); });
  if(window.matchMedia) matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(){ readColors(); draw(); drawMM(); });
  window.addEventListener('resize',function(){ readColors(); resize(); drawMM(); draw(); });

  // ---- 起動 ----
  function boot(){
    gerText(); readColors(); makeTrucks(); resize(); drawMM(); reset();
    requestAnimationFrame(frame);
  }
  if(document.readyState!=='loading') boot();
  else document.addEventListener('DOMContentLoaded',boot);
})();
