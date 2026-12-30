(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// header + menu
const bg=$('.burger');bg.onclick=()=>{const o=document.body.classList.toggle('menu');bg.setAttribute('aria-expanded',o);bg.setAttribute('aria-label',o?'סגירת תפריט':'פתיחת תפריט')};
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu')){bg.click();bg.focus()}});
addEventListener('click',e=>{if(document.body.classList.contains('menu')&&(!e.target.closest('.top')||e.target.closest('.nav a')))bg.click()});
// lightbox
const dl=$('dialog');if(dl)$$('.wall button').forEach(b=>b.onclick=()=>{const i=$('img',b),o=$('img',dl);o.src=b.dataset.full;o.alt=i.alt;dl.showModal()});if(dl)dl.onclick=e=>{if(e.target===dl)dl.close()};
// where the visitor came from (kept for the visit, sent with the form)
const Q=new URLSearchParams(location.search);let SRC={source:'אתר',campaign:''};
try{SRC=JSON.parse(sessionStorage.getItem('src'))||SRC;if(['gclid','gbraid','wbraid'].some(k=>Q.has(k))||(Q.get('utm_source')==='google'&&/cpc|ppc|paid/.test(Q.get('utm_medium')||'')))SRC.source='גוגל';if(Q.get('utm_campaign'))SRC.campaign=Q.get('utm_campaign');sessionStorage.setItem('src',JSON.stringify(SRC))}catch(e){}
// form -> CRM, then WhatsApp
const f=$('#lead');if(f)f.onsubmit=e=>{e.preventDefault();if(f.dataset.sent)return;f.dataset.sent=1;setTimeout(()=>delete f.dataset.sent,4000);const d=new FormData(f),v=k=>(d.get(k)||'').trim(),x=v('msg');
 const u='https://wa.me/972542600053?text='+encodeURIComponent(`היי נעמה, הגעתי מהאתר. שמי ${v('name')}, ואני מתעניינת ב${v('service')}.${x?' '+x:''}`);
 
 (window.dataLayer=window.dataLayer||[]).push({event:'lead_form_success',form_name:'contact',service:v('service')});setTimeout(()=>{location.href=u},600)};
// brand film: a still until it is clicked, then plays with sound
const fl=$('#film');if(fl){$('#playfilm').onclick=e=>{e.currentTarget.remove();fl.controls=true;fl.play();fl.focus()}}
})();
