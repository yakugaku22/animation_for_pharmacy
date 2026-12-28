/* ============================================================
   一覧（ハブ）ページの表示
   concepts.js の window.CONCEPTS を読んで、分野ごとにカードを並べます。
   ふだんここを編集する必要はありません。増やすのは concepts.js だけです。
   ============================================================ */
(function(){
  "use strict";
  function esc(s){
    return String(s).replace(/[&<>"]/g,function(m){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m];
    });
  }
  function render(){
    var list=document.getElementById('list');
    if(!list) return;
    var data=window.CONCEPTS||[];
    if(!data.length){ list.innerHTML='<p class="empty">まだコンテンツがありません。</p>'; return; }

    var order=[], groups={};
    data.forEach(function(c){
      if(!groups[c.field]){ groups[c.field]=[]; order.push(c.field); }
      groups[c.field].push(c);
    });

    var html='';
    order.forEach(function(f){
      html+='<section class="field"><h2>'+esc(f)+'分野</h2><div class="grid">';
      groups[f].forEach(function(c){
        html+='<a class="concept-card" href="'+esc(c.href)+'">'
            + (c.tag?'<span class="tag">'+esc(c.tag)+'</span>':'')
            + '<h3>'+esc(c.title)+'</h3>'
            + '<p>'+esc(c.desc||'')+'</p></a>';
      });
      html+='</div></section>';
    });
    list.innerHTML=html;
  }
  if(document.readyState!=='loading') render();
  else document.addEventListener('DOMContentLoaded',render);
})();
