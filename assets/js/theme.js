/* ============================================================
   テーマ切り替え（全ページ共通）
   - 「表示を切り替える」ボタン（id="themeBtn"）で light / dark を切り替えます
   - 選んだテーマは端末内（localStorage）に保存します（ログイン不要）
   - 切り替えたら themechange イベントを出すので、各ページはこれを受けて
     canvas などを描き直せます
   ※ちらつき防止のため、各ページの <head> の先頭で保存済みテーマを
     先に反映しています（下記の1行）。
     <script>try{var t=localStorage.getItem('kokushi-theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}</script>
   ============================================================ */
(function(){
  "use strict";
  var KEY='kokushi-theme';
  function current(){
    var set=document.documentElement.getAttribute('data-theme');
    if(set) return set;
    return (window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)?'dark':'light';
  }
  function apply(t){
    document.documentElement.setAttribute('data-theme',t);
    try{ localStorage.setItem(KEY,t); }catch(e){}
    document.dispatchEvent(new CustomEvent('themechange',{detail:t}));
  }
  window.KokushiTheme={current:current,apply:apply};

  function wire(){
    var btn=document.getElementById('themeBtn');
    if(btn) btn.addEventListener('click',function(){ apply(current()==='dark'?'light':'dark'); });
  }
  if(document.readyState!=='loading') wire();
  else document.addEventListener('DOMContentLoaded',wire);
})();
