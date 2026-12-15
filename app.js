(function(){
  /* ---------- Soft Focus: spring-driven blur-in for every heading (h1-h6) ----------
     Each word springs from {opacity 0, blur 10px} to {opacity 1, blur 0px}.
     Spring: tension 180, friction 24, mass 1. Stagger 60ms. Plays once, when the heading first scrolls into view.
     No CSS transitions or keyframes: a shared requestAnimationFrame loop integrates the springs. */
  var Soft=(function(){
    var K=180,C=24,M=1,STAGGER=60,BLUR=10,PREC=0.005,HERO_DELAY=480;
    var reduce=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
    var active=[],raf=0,last=0,io=null;
    function paint(s){
      var p=s.x,o=p<0?0:(p>1?1:p),b=BLUR*(1-p);
      s.n.style.opacity=String(o);
      s.n.style.filter=b>0.01?'blur('+b.toFixed(2)+'px)':'';
    }
    function tick(now){
      var dt=Math.min(0.064,(now-last)/1000);last=now;
      for(var i=active.length-1;i>=0;i--){
        var s=active[i];
        if(now<s.t0)continue;
        var n=Math.max(1,Math.ceil(dt*240)),h=dt/n;
        for(var j=0;j<n;j++){s.v+=((-K*(s.x-1)-C*s.v)/M)*h;s.x+=s.v*h;}
        var done=Math.abs(s.v)<PREC&&Math.abs(s.x-1)<PREC;
        if(done){s.x=1;s.v=0;}
        paint(s);
        if(done){active.splice(i,1);}
      }
      raf=active.length?requestAnimationFrame(tick):0;
    }
    function stop(el){
      var st=el._soft;if(!st)return;
      st.springs.forEach(function(s){var k=active.indexOf(s);if(k>-1)active.splice(k,1);});
      st.springs=[];
      if(io)io.unobserve(el);
    }
    function play(el){
      var st=el._soft;if(!st||st.played)return;
      st.played=true;
      var t=performance.now()+(el.closest&&el.closest('.hero')?HERO_DELAY:0);
      st.nodes.forEach(function(n,i){
        var s={n:n,x:0,v:0,t0:t+i*STAGGER};
        st.springs.push(s);active.push(s);
      });
      if(!raf){last=performance.now();raf=requestAnimationFrame(tick);}
    }
    function build(el,text){
      stop(el);
      el.textContent='';el.setAttribute('aria-label',text);
      el.style.display='flex';el.style.flexWrap='wrap';el.style.columnGap='0.3em';
      el.style.justifyContent=(el.closest&&el.closest('.hero'))?'center':'';
      var nodes=[];
      text.trim().split(/\s+/).forEach(function(w){
        var s=document.createElement('span');
        s.textContent=w;s.setAttribute('aria-hidden','true');
        s.style.opacity='0';s.style.filter='blur('+BLUR+'px)';s.style.willChange='opacity, filter';
        el.appendChild(s);nodes.push(s);
      });
      el._soft={nodes:nodes,springs:[],played:false};
      if(io)io.observe(el);else play(el);
    }
    if('IntersectionObserver' in window&&!reduce){
      io=new IntersectionObserver(function(entries){
        entries.forEach(function(e){if(e.isIntersecting){play(e.target);io.unobserve(e.target);}});
      },{threshold:0.01});
    }
    return {
      mount:function(el){if(reduce||!el)return;build(el,el.textContent);},
      set:function(el,text){if(reduce){el.textContent=text;return;}build(el,text);},
      mountAll:function(){Array.prototype.forEach.call(document.querySelectorAll('h1,h2,h3,h4,h5,h6'),function(h){Soft.mount(h);});}
    };
  })();
  Soft.mountAll();

  /* ---------- reveal choreography ---------- */
  function words(el,base,stagger,dur,y){
    var text=el.textContent.trim(),parts=text.split(/\s+/);
    el.setAttribute('aria-label',text);el.textContent='';
    parts.forEach(function(w,i){
      var s=document.createElement('span');s.className='w';s.setAttribute('aria-hidden','true');s.textContent=w;
      s.style.transform='translateY('+y+'px)';s.style.transitionDelay=(base+i*stagger)+'ms';s.style.transitionDuration=dur+'ms';
      el.appendChild(s);if(i<parts.length-1)el.appendChild(document.createTextNode(' '));
    });
  }
  words(document.getElementById('subline'),1150,22,600,14);
  requestAnimationFrame(function(){requestAnimationFrame(function(){
    Array.prototype.forEach.call(document.querySelectorAll('.w'),function(s){s.style.opacity='1';s.style.transform='none';});
    Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(n){n.classList.add('in');});
  });});

  /* ---------- emerald flow gradient background ---------- */

  /* ---------- data ---------- */
  var SUPPORT_EMAIL='';
  /* Prices shown on the site. Change them here; the same numbers are used everywhere on the page. */
  var PRICES={quarter:199,year:599,founding:99,verify:199,boostDay:19};
  var YEAR_SAVE=PRICES.quarter*4-PRICES.year;
  var REPLY={hours:'within a few hours',day:'within a day',days:'in 2 to 3 days'};
  function replyText(r){return REPLY[r]?'Usually replies '+REPLY[r]:'';}
  function planText(p){return p==='year'?inr(PRICES.year)+' for 12 months (saves '+inr(YEAR_SAVE)+' compared with four 3-month renewals)':p==='founding'?'Founding tutor: '+inr(PRICES.founding)+' one time, no renewals':inr(PRICES.quarter)+' for 3 months';}
  var spons={};
  function inr(n){return '\u20b9'+Number(n).toLocaleString('en-IN');}
  /* Free email alert to the Xhuma inbox: paste the access key web3forms.com emails you. Leave empty to switch the alert off. */
  var CFG=window.XHUMA||{};
  var WEB3FORMS_KEY=String(CFG.WEB3FORMS_KEY||'');
  /* Supabase project. The key below is the public "anon" key: it is meant to be in the page. All real protection is in the database rules. */
  var SUPABASE_URL=String(CFG.SUPABASE_URL||'');
  var SUPABASE_KEY=String(CFG.SUPABASE_KEY||'');
  var CONSOLE_URL='https://supabase.com/dashboard/project/myjosexuzbswrremdwxx/editor';
  var VISITOR_EMAIL=/^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
  var DAYS=[['mon','Mon','M'],['tue','Tue','T'],['wed','Wed','W'],['thu','Thu','T'],['fri','Fri','F'],['sat','Sat','S'],['sun','Sun','S']];
  var BANDS=[['m','Morning','6–12'],['a','Afternoon','12–5'],['e','Evening','5–10']];
  var CATS=['Academics','Music','Cooking & baking','Tech','Sports & fitness','Creative arts','Languages','Other'];
  var MODES=['In person','Online','Both'];
  var VALID={};
  DAYS.forEach(function(d){BANDS.forEach(function(b){VALID[d[0]+'-'+b[0]]=true;});});


  function str(v,n){return String(v==null?'':v).slice(0,n);}
  function clamp(v,a,b){return Math.min(b,Math.max(a,v));}
  var QUALS=['10th / 12th','Diploma','Bachelor\u2019s degree','Master\u2019s degree','Doctorate (PhD)','Professional certification','Self-taught / experience'];
  var photoData='';var EMAIL_RE=/^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
  function initials(n){var p=String(n||'').trim().split(/\s+/);return ((p[0]||'?')[0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase();}
  function avatar(photo,name,big){
    var a=el('div','avatar'+(big?' big':''));
    if(photo){var im=document.createElement('img');im.alt='Photo of '+(name||'tutor');im.src=photo;a.appendChild(im);}else{a.textContent=initials(name);a.setAttribute('role','img');a.setAttribute('aria-label','Initials of '+(name||'tutor'));}
    return a;
  }
  function norm(o,id,sample){
    o=o||{};
    return {id:id,sample:!!sample,skill:str(o.skill,80),name:str(o.name,60),
      cat:CATS.indexOf(o.cat)>-1?o.cat:'Other',bio:str(o.bio,240),
      rate:clamp(Number(o.rate)||0,0,100000),rateUnit:UNITS[o.rateUnit]?o.rateUnit:'hour',mode:MODES.indexOf(o.mode)>-1?o.mode:'In person',
      area:str(o.area,60),years:clamp(Number(o.years)||0,0,60),
      phone:String(o.phone||'').replace(/\D/g,'').slice(-10),fullTime:!!o.fullTime,reply:REPLY[o.reply]?o.reply:'',
      slots:(Array.isArray(o.slots)?o.slots:[]).filter(function(s){return VALID[s];}),
      created:Number(o.created)||0,
      photo:(typeof o.photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(o.photo)&&o.photo.length<90000)?o.photo:'',
      email:(typeof o.email==='string'&&EMAIL_RE.test(o.email.trim()))?o.email.trim().slice(0,120):'',qual:QUALS.indexOf(o.qual)>-1?o.qual:'',qinfo:str(o.qinfo,100),ratingAvg:clamp(Number(o.ratingAvg)||0,0,5),ratingCount:clamp(Number(o.ratingCount)||0,0,1000000),showContact:false,verified:o.verified===true&&Number(o.verifiedUntil)>Date.now(),boostFrom:Number(o.boostFrom)||0,boostUntil:Number(o.boostUntil)||0};
  }
  var me=null;
  var remote=[],sb=null,curUser=null,uid=null,listed=[],own=null,timers=[],generation=0,ownSig='',listSig='',started=false,pendingEmail='';
  var approved={},reviewRows=[],ownContact=null,rstat=Object.create(null),notifying=false;
  var UNITS={hour:'hour',session:'session',month:'month'};
  function priceText(rate,unit){return '\u20b9'+rate+' / '+(UNITS[unit]||'hour');}
  var f={q:'',loc:'',cat:'',mode:'',max:20000,unit:'',days:{},bands:{},full:false,ver:false,sort:'best'};
  var account={name:'',phone:'',email:''},picked={};
  var $=function(id){return document.getElementById(id);};
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
  function sel(o){return Object.keys(o).filter(function(k){return o[k];});}


  /* ---------- views ---------- */
  var VIEWS=['home','learn','teach','tutor','privacy','terms','account','404','desk'];
  function route(h){if(/^(access_token|error|error_description)=/.test(h))return 'home';if(/^tutor\/[A-Za-z0-9_-]+$/.test(h))return 'tutor';return !h?'home':(VIEWS.indexOf(h)>-1?h:'404');}var cur=null;
  function show(v){
    if(VIEWS.indexOf(v)<0)v='home';
    if(v==='tutor'&&!cur){
      var id=location.hash.slice(7);
      var found=remote.find(function(t){return t.id===id;});
      if(found){openTutor(found);return;}
      $('dt').textContent='Tutor profile unavailable.';
    }
    if(v==='desk'&&!me)v='home';
    if(v!=='tutor'&&revUnsub){revUnsub();revUnsub=null;}
    VIEWS.forEach(function(n){$('v-'+n).hidden=(n!==v);});
    $('v-about').hidden=(v!=='home');
    $('navLearn').setAttribute('aria-current',(v==='learn'||v==='tutor')?'page':'false');
    if(v==='desk'&&typeof renderDesk==='function')renderDesk();
    $('navAccount').setAttribute('aria-current',v==='account'?'page':'false');
    $('navTeach').setAttribute('aria-current',(v==='teach'||v==='desk')?'page':'false');
    try{
      if(v==='home'){if(location.hash)history.replaceState(null,'',location.pathname+location.search);}
      else{var path=v==='tutor'?(cur?'tutor/'+cur.id:location.hash.slice(1)):v;if(location.hash.slice(1)!==path)location.hash=path;}
    }catch(e){}
    window.scrollTo(0,0);
  }
  $('moreBtn').addEventListener('click',function(){$('v-about').scrollIntoView({behavior:'smooth',block:'start'});});
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-go]');if(t){var g=t.getAttribute('data-go');if(g==='teach'&&me)g='desk';show(g);}
  });
  window.addEventListener('hashchange',function(){var h=location.hash.slice(1);if(route(h)==='tutor'&&(!cur||h!=='tutor/'+cur.id))cur=null;show(route(h));});

  /* ---------- learn ---------- */
  ['All categories'].concat(CATS).forEach(function(c,i){var o=el('option',null,c);o.value=i?c:'';$('cat').appendChild(o);});
  CATS.forEach(function(c){$('fCat').appendChild(el('option',null,c));});
  function chips(box,items,state){
    items.forEach(function(it){
      var b=el('button','chip',it[1]);b.type='button';b.setAttribute('aria-pressed','false');
      b.addEventListener('click',function(){state[it[0]]=!state[it[0]];b.setAttribute('aria-pressed',String(!!state[it[0]]));render();});
      box.appendChild(b);
    });
  }
  chips($('dayChips'),DAYS,f.days);
  chips($('bandChips'),BANDS.map(function(b){return [b[0],b[1]];}),f.bands);
  $('q').addEventListener('input',function(e){f.q=e.target.value.trim().toLowerCase();render();});
  $('loc').addEventListener('input',function(e){f.loc=e.target.value.trim().toLowerCase();render();});
  $('cat').addEventListener('change',function(e){f.cat=e.target.value;render();});
  $('mode').addEventListener('change',function(e){f.mode=e.target.value;render();});
  $('sort').addEventListener('change',function(e){f.sort=e.target.value;render();});
  $('fullOnly').addEventListener('change',function(e){f.full=e.target.checked;render();});
  $('verOnly').addEventListener('change',function(e){f.ver=e.target.checked;render();});
  function rateLabel(){$('rateOut').textContent=!f.unit?'pick a price type first':(f.max>=20000?'any':'up to \u20b9'+f.max+' per '+f.unit);}
  $('unitF').addEventListener('change',function(e){f.unit=e.target.value;$('rate').disabled=!f.unit;rateLabel();render();});
  $('rate').addEventListener('input',function(e){f.max=Number(e.target.value);rateLabel();render();});

  function setFilters(open){$('filterPanel').hidden=!open;$('filterBtn').setAttribute('aria-expanded',String(open));}
  $('filterBtn').addEventListener('click',function(){setFilters($('filterPanel').hidden);});
  $('applyF').addEventListener('click',function(){setFilters(false);var l=$('count');if(l.scrollIntoView)l.scrollIntoView({behavior:'smooth',block:'start'});});
  $('clearF').addEventListener('click',function(){
    f.loc='';f.cat='';f.mode='';f.unit='';f.max=20000;f.full=false;f.ver=false;
    Object.keys(f.days).forEach(function(k){f.days[k]=false;});Object.keys(f.bands).forEach(function(k){f.bands[k]=false;});
    ['loc','cat','mode','unitF','findQual'].forEach(function(id){$(id).value='';});
    $('minYears').value='0';$('rate').value='20000';$('rate').disabled=true;$('fullOnly').checked=false;$('verOnly').checked=false;rateLabel();
    document.querySelectorAll('#dayChips .chip,#bandChips .chip').forEach(function(c){c.setAttribute('aria-pressed','false');});
    render();
  });
  QUALS.forEach(function(q){$('findQual').appendChild(el('option',null,q));});
  ['minYears','findQual'].forEach(function(id){$(id).addEventListener('input',render);});
  function match(t){
    if(f.cat&&t.cat!==f.cat)return false;
    if(t.years<Number($('minYears').value)||($('findQual').value&&t.qual!==$('findQual').value))return false;
    if(f.mode&&t.mode!=='Both'&&t.mode!==f.mode)return false;
    if(f.unit&&t.rateUnit!==f.unit)return false;
    if(f.unit&&t.rate>f.max)return false;
    if(f.q&&(t.skill+' '+t.cat+' '+t.name).toLowerCase().indexOf(f.q)<0)return false;
    if(f.loc&&t.mode!=='Online'&&t.area.toLowerCase().indexOf(f.loc)<0)return false;
    if(f.full&&!t.fullTime)return false;
    if(f.ver&&!t.verified)return false;
    var ds=sel(f.days),bs=sel(f.bands);
    if((ds.length||bs.length)&&!t.fullTime){
      var ok=t.slots.some(function(s){var p=s.split('-');return (!ds.length||ds.indexOf(p[0])>-1)&&(!bs.length||bs.indexOf(p[1])>-1);});
      if(!ok)return false;
    }
    return true;
  }
  function fmtPhone(p){return p.length===10?p.slice(0,5)+' '+p.slice(5):p;}

  function availability(t){
    var wrap=el('div');
    var days=el('div','days');days.setAttribute('role','img');
    var have={},bands={},dn=[];
    t.slots.forEach(function(s){var p=s.split('-');have[p[0]]=1;bands[p[1]]=1;});
    DAYS.forEach(function(d){var on=t.fullTime||have[d[0]];days.appendChild(el('span',on?'on':'',d[2]));if(on)dn.push(d[1]);});
    days.setAttribute('aria-label','Available '+(t.fullTime?'every day':(dn.join(', ')||'on no listed days')));
    wrap.appendChild(days);
    var tx=t.fullTime?'Full-time, any time':BANDS.filter(function(b){return bands[b[0]];}).map(function(b){return b[1].toLowerCase()+'s';}).join(', ');
    wrap.appendChild(el('div','times',tx?tx.charAt(0).toUpperCase()+tx.slice(1):'Ask the tutor'));
    return wrap;
  }

  function live(t){return !!approved[t.id];}
  function vis(t){return t.sample||t.id.indexOf('local-')===0||live(t)||t.id===uid;}
  function stars(n){var r=Math.round(n),s='',i;for(i=1;i<=5;i++)s+=i<=r?'★':'☆';return s;}
  function ratingLine(t){return t.ratingCount?stars(t.ratingAvg)+' '+t.ratingAvg.toFixed(1)+' ('+t.ratingCount+(t.ratingCount===1?' review':' reviews')+')':'No reviews yet';}
  function tsMs(x){return Number(x)||0;}
  function tsDay(x){return Number(x)?new Date(Number(x)).toLocaleDateString('en-IN',{day:'numeric',month:'short'}):'';}
  function tags(t){
    var c=el('span','cat');
    if(spons[t.id])c.appendChild(el('span','tag stag','Sponsored'));
    if(t.verified)c.appendChild(el('span','tag vtag','\u2713 Verified'));
    if(t.ratingCount>=3&&t.ratingAvg>=4.5)c.appendChild(el('span','tag','Top rated'));
    return c;
  }
  function softH(tag,text){var h=document.createElement(tag);h.textContent=text;Soft.mount(h);return h;}
  var hcache={};
  function rowHeading(t){
    var k=t.id+'|'+t.name,h=hcache[k];
    if(!h){h=softH('h3',t.name||'Tutor');hcache[k]=h;}
    return h;
  }
  function row(t){
    var r=el('article','row');r.tabIndex=0;r.setAttribute('role','button');
    r.setAttribute('aria-label',(t.name||'Tutor')+', '+t.skill+'. Open profile');
    r.appendChild(avatar(t.photo,t.name,false));
    var m=el('div','rt');
    m.appendChild(rowHeading(t));
    m.appendChild(el('div','sub2',t.skill||'Untitled'));
    if(t.ratingCount)m.appendChild(el('p','note',stars(t.ratingAvg)+' '+t.ratingAvg.toFixed(1)+' ('+t.ratingCount+')'));
    if(replyText(t.reply))m.appendChild(el('p','note rnote',replyText(t.reply)));
    var tg=tags(t);if(tg.children.length)m.appendChild(tg);
    r.appendChild(m);
    r.appendChild(el('span','go','›'));
    var open=function(){openTutor(t);};
    r.addEventListener('click',open);
    r.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
    return r;
  }
  function kv(k,v){var d=el('div');d.appendChild(el('div','k',k));var x=el('div','v');if(typeof v==='string')x.textContent=v;else x.appendChild(v);d.appendChild(x);return d;}
  function copyBtn(text){
    var cp=el('button','btn','Copy');cp.type='button';
    cp.addEventListener('click',function(){
      var done=function(m){cp.textContent=m;setTimeout(function(){cp.textContent='Copy';},1600);};
      try{navigator.clipboard.writeText(text).then(function(){done('Copied');},function(){done('Select to copy');});}catch(e){done('Select to copy');}
    });
    return cp;
  }
  var revUnsub=null;
  function ratingOf(id){var x=rstat[id];return x&&x.n?{ratingAvg:Math.round(x.avg*10)/10,ratingCount:x.n}:{ratingAvg:0,ratingCount:0};}
  var LSEP=new RegExp('['+String.fromCharCode(8232)+String.fromCharCode(8233)+']','g');
  function ct(v,n){return String(v==null?'':v).replace(/[\x00-\x1f\x7f]/g,' ').replace(LSEP,' ').replace(/\s+/g,' ').trim().slice(0,n);}
  function cleanContact(v){var x=ct(v,120);if(VISITOR_EMAIL.test(x))return x;var d=x.replace(/\D/g,'');d=d.length>=10?d.slice(-10):'';return /^[6-9][0-9]{9}$/.test(d)?d:'';}
  function openTutor(t){
    cur=t;var box=$('dt');box.replaceChildren();
    if(sb&&t.id!==uid&&/^[0-9a-f-]{36}$/i.test(t.id)){var vk='xv'+t.id,seen=false;try{seen=sessionStorage.getItem(vk)==='1';sessionStorage.setItem(vk,'1');}catch(e){}if(!seen){try{Promise.resolve(sb.rpc('record_view',{p_tutor:t.id})).catch(function(){});}catch(e2){}}}
    if(revUnsub){revUnsub();revUnsub=null;}
    var hd=el('div','dthead');hd.appendChild(avatar(t.photo,t.name,true));
    var hm=el('div');hm.style.minWidth='0';
    hm.appendChild(softH('h2',t.name||'Tutor'));
    hm.appendChild(el('div','sub2',t.skill||'Untitled'));
    hm.appendChild(el('div','note',ratingLine(t)));
    var tg=tags(t);if(tg.children.length)hm.appendChild(tg);
    hd.appendChild(hm);box.appendChild(hd);
    var sh=el('div','actions'),shb=el('button','btn','Share this profile');shb.type='button';
    shb.addEventListener('click',function(){var url=location.origin+'/#tutor/'+t.id;var done=function(m){shb.textContent=m;setTimeout(function(){shb.textContent='Share this profile';},1800);};
      if(navigator.share){navigator.share({title:(t.name||'Tutor')+' on Xhuma',url:url}).catch(function(){});}else{try{navigator.clipboard.writeText(url).then(function(){done('Link copied');},function(){done('Copy: '+url);});}catch(e){done('Copy: '+url);}}});
    sh.appendChild(shb);box.appendChild(sh);
    if(t.bio)box.appendChild(el('p','bio',t.bio));
    var g=el('div','dgrid');
    g.appendChild(kv('Category',t.cat));
    g.appendChild(kv('Price',priceText(t.rate,t.rateUnit)));
    g.appendChild(kv('Where',t.mode+(t.area&&t.area!=='Online'?' · '+t.area:'')));
    g.appendChild(kv('Experience',t.years?t.years+(t.years===1?' year':' years')+' teaching':'Not listed'));
    if(t.qual||t.qinfo)g.appendChild(kv('Qualification',[t.qual,t.qinfo].filter(Boolean).join(' · ')));
    g.appendChild(kv('Availability',availability(t)));
    if(replyText(t.reply))g.appendChild(kv('Reply time',replyText(t.reply).replace('Usually replies ','Usually ')+' (set by the tutor)'));
    box.appendChild(g);
    if(spons[t.id])box.appendChild(el('p','note','Sponsored: this tutor paid to be shown at the top of the list. It is a paid placement, not a recommendation or a check by Xhuma.'));
    var ca=el('div','actions');box.appendChild(ca);
    if(sb&&uid&&t.id===uid){
      sb.rpc('get_contact',{p_tutor:t.id}).then(function(r){
        var c=(r&&r.data&&r.data[0])||null;
        if(cur!==t||!c)return;
        var ph=/^[0-9]{10}$/.test(c.phone||'')?c.phone:'',em=VISITOR_EMAIL.test(c.email||'')?c.email:'';
        if(ph||em)g.appendChild(kv('Contact',[ph?fmtPhone(ph):'',em].filter(Boolean).join(' \u00b7 ')));
        if(ph){
          var w=el('a','btn sm','WhatsApp');w.href='https://wa.me/91'+ph;w.target='_blank';w.rel='noopener noreferrer';ca.appendChild(w);
          var cl=el('a','btn sm','Call');cl.href='tel:+91'+ph;ca.appendChild(cl);
        }
        if(em){var m=el('a','btn sm','Email');m.href='mailto:'+em;ca.appendChild(m);}
      }).catch(function(){});
    }
    if(t.verified)box.appendChild(el('p','note vnote','\u2713 Verified by Xhuma: ID and qualification checked by our team.'));
    box.appendChild(enquiryForm(t));
    var rb=el('div','revbox');box.appendChild(rb);
    box.appendChild(reviewForm(t));
    box.appendChild(reportForm(t));
    watchReviews(t,rb);
    show('tutor');
  }
  function fld(lbl,ctl){var d=el('div','field'),l=el('label',null,lbl);ctl.id='vf'+Math.random().toString(36).slice(2,9);l.htmlFor=ctl.id;d.appendChild(l);d.appendChild(ctl);return d;}
  function inp(type,max,ph){var i=document.createElement('input');i.type=type;i.maxLength=max;if(ph)i.placeholder=ph;return i;}
  function trap(){var h=inp('text',40);h.name='website';h.tabIndex=-1;h.autocomplete='off';h.setAttribute('aria-hidden','true');h.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;opacity:0';return h;}
  function friendly(err,fallback){return (err&&err.code==='P0001'&&err.message)?err.message:fallback;}
  async function sendVisitor(kind,t,fields,form,btn,status,okText){
    if(!sb){status.textContent='Sending is unavailable right now.';return;}
    if(fields.website){form.reset();status.textContent=okText;return;}
    var fn,args;
    if(kind==='enquiry'){
      var contact=cleanContact(fields.contact);
      if(!contact){status.textContent='Enter a 10-digit mobile number or an email address so the tutor can reach you.';return;}
      fn='submit_enquiry';args={p_tutor:t.id,p_name:ct(fields.name,60),p_contact:contact,p_message:ct(fields.message,500),p_subject:ct(fields.subject,80),p_preferred:ct(fields.preferred,80),p_trap:''};
    }else if(kind==='review'){
      fn='submit_review';args={p_tutor:t.id,p_rating:Number(fields.rating),p_name:ct(fields.name,60),p_text:ct(fields.text,300),p_trap:''};
    }else{
      if(ct(fields.message,500).length<3){status.textContent='Tell us what to review.';return;}
      fn='submit_report';args={p_tutor:t.id,p_message:ct(fields.message,500),p_trap:''};
    }
    btn.disabled=true;status.className='note';status.textContent='Sending\u2026';
    try{
      var r=await sb.rpc(fn,args);
      if(r.error){status.textContent=friendly(r.error,'Could not send. Please try again in a moment.');return;}
      form.reset();status.textContent=okText;
      if(kind==='enquiry'&&r.data&&sb.functions){try{Promise.resolve(sb.functions.invoke('notify-enquiry',{body:{id:r.data}})).catch(function(){});}catch(e2){}}
    }catch(e){status.textContent='Could not send. Please try again in a moment.';}
    finally{btn.disabled=false;}
  }
  function enquiryForm(t){
    var f=el('form','entry');f.noValidate=true;f.setAttribute('aria-label','Request a class');
    f.appendChild(el('span','sechead','Request a class'));
    f.appendChild(el('p','note','Tutor contact details are private. Send a request and the tutor will contact you directly.'));
    var nm=inp('text',60),ct=inp('text',120,'10-digit mobile or email'),sb=inp('text',80),pf=inp('text',80,'e.g. weekday evenings'),ms=document.createElement('textarea');
    ms.maxLength=500;ms.placeholder='What would you like to learn, and your level?';sb.defaultValue=t.skill;sb.value=t.skill;
    var g=el('div','grid');g.append(fld('Your name',nm),fld('Phone or email',ct),fld('Subject',sb),fld('Preferred days and time',pf));
    var b=el('button','btn solid','Send request');b.type='submit';var st=el('p','note');st.setAttribute('role','status');
    f.append(g,fld('Message',ms),trap(),b,st);
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(nm.value.trim().length<2){st.textContent='Enter your name.';return;}
      if(!ct.value.trim()){st.textContent='Enter a phone number or email so the tutor can reach you.';return;}
      if(ms.value.trim().length<3){st.textContent='Write a short message.';return;}
      sendVisitor('enquiry',t,{name:nm.value,contact:ct.value,subject:sb.value,preferred:pf.value,message:ms.value,website:f.elements.website.value},f,b,st,'Sent. The tutor has been told and will contact you using the details you gave.');
    });
    return f;
  }
  function reviewForm(t){
    var f=el('form','entry');f.noValidate=true;f.setAttribute('aria-label','Rate this tutor');
    f.appendChild(el('span','sechead','Rate this tutor'));
    var rt=document.createElement('select');[5,4,3,2,1].forEach(function(n){var o=el('option',null,stars(n)+'  '+n+(n===1?' star':' stars'));o.value=String(n);rt.appendChild(o);});
    var nm=inp('text',60),tx=document.createElement('textarea');tx.maxLength=300;tx.placeholder='Optional. How was your class?';
    var g=el('div','grid');g.append(fld('Rating',rt),fld('Your name',nm));
    var b=el('button','btn','Submit review');b.type='submit';var st=el('p','note');st.setAttribute('role','status');
    f.append(g,fld('Review',tx),trap(),b,st);
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(nm.value.trim().length<2){st.textContent='Enter your name.';return;}
      sendVisitor('review',t,{rating:Number(rt.value),name:nm.value,text:tx.value,website:f.elements.website.value},f,b,st,'Thank you. Your review will appear after a quick check.');
    });
    return f;
  }
  function reportForm(t){
    var f=el('form','entry');f.noValidate=true;f.setAttribute('aria-label','Report this profile');
    var tx=document.createElement('textarea');tx.maxLength=500;
    var b=el('button','btn','Report this profile');b.type='submit';var st=el('p','note');st.setAttribute('role','status');
    f.append(fld('Something wrong with this profile? Tell us what to review.',tx),trap(),b,st);
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(tx.value.trim().length<3){st.textContent='Tell us what to review.';return;}
      sendVisitor('report',t,{message:tx.value,website:f.elements.website.value},f,b,st,'Thank you. We will review it.');
    });
    return f;
  }
  function watchReviews(t,box){
    if(!sb)return;
    var stopped=false;
    async function paint(){
      var r=await sb.from('reviews').select('rating,name,text,created_at').eq('tutor_id',t.id).eq('approved',true).order('created_at',{ascending:false}).limit(100);
      if(stopped||r.error)return;
      box.replaceChildren(el('span','sechead','Reviews'));
      if(!r.data||!r.data.length){box.appendChild(el('p','note','No reviews yet.'));return;}
      r.data.forEach(function(x){
        var it=el('div','rev');it.appendChild(el('b',null,stars(Number(x.rating)||0)+'  '+str(x.name,60)));
        if(x.text)it.appendChild(el('p',null,str(x.text,300)));box.appendChild(it);
      });
    }
    paint().catch(function(){});
    var iv=setInterval(function(){if(!document.hidden)paint().catch(function(){});},30000);
    revUnsub=function(){stopped=true;clearInterval(iv);};
  }
  $('dBack').addEventListener('click',function(){show('learn');});


  function render(){
    var real=remote.sort(function(a,b){return b.created-a.created;});
    var list=real.filter(vis).filter(match);
    spons={};real.filter(function(t){return t.boostUntil>Date.now();}).sort(function(a,b){return a.boostFrom-b.boostFrom;}).slice(0,3).forEach(function(t){spons[t.id]=true;});
    if(f.sort==='best')list.sort(function(a,b){var sa=spons[a.id]?1:0,sc=spons[b.id]?1:0;if(sa!==sc)return sc-sa;if(sa&&sc)return a.boostFrom-b.boostFrom;return (b.verified?1:0)-(a.verified?1:0);});
    if(f.sort==='low')list.sort(function(a,b){var o={hour:0,session:1,month:2};return (o[a.rateUnit]-o[b.rateUnit])||(a.rate-b.rate);});
    if(f.sort==='exp')list.sort(function(a,b){return b.years-a.years;});
    if(f.sort==='rate')list.sort(function(a,b){return (b.ratingAvg*Math.min(b.ratingCount,5))-(a.ratingAvg*Math.min(a.ratingCount,5));});
    var sn=$('sponNote');if(sn){var anySp=list.some(function(t){return spons[t.id];});sn.hidden=!anySp;if(anySp)sn.textContent='Profiles marked Sponsored are paid placements shown first, at most 3 at a time. Sponsored is not a recommendation by Xhuma.';}
    var box=$('list');box.replaceChildren();
    list.forEach(function(t){box.appendChild(row(t));});
    $('count').textContent=list.length+(list.length===1?' tutor':' tutors');
    var n=(f.loc?1:0)+(f.cat?1:0)+(f.mode?1:0)+(f.unit?1:0)+((f.unit&&f.max<20000)?1:0)+(Number($('minYears').value)>0?1:0)+($('findQual').value?1:0)+Object.keys(f.days).filter(function(k){return f.days[k];}).length+Object.keys(f.bands).filter(function(k){return f.bands[k];}).length+(f.full?1:0)+(f.ver?1:0);
    $('fBadge').textContent=n;$('fBadge').hidden=!n;
    if(!list.length)box.appendChild(el('div','empty',real.some(vis)?'No tutors match these filters. Try adjusting your search.':'No tutor profiles are available yet.'));
  }

  /* ---------- teach ---------- */
  (function(){
    var p=$('pick');p.appendChild(el('span'));
    BANDS.forEach(function(b){p.appendChild(el('span','h',b[1]));});
    DAYS.forEach(function(d){
      p.appendChild(el('span','d',d[1]));
      BANDS.forEach(function(b){
        var id=d[0]+'-'+b[0];
        var btn=el('button');btn.type='button';btn.setAttribute('aria-pressed','false');
        btn.setAttribute('aria-label',d[1]+' '+b[1].toLowerCase()+', '+b[2]);btn.dataset.slot=id;
        btn.addEventListener('click',function(){picked[id]=!picked[id];btn.setAttribute('aria-pressed',String(!!picked[id]));});
        p.appendChild(btn);
      });
    });
  })();
  $('fFull').addEventListener('change',function(e){$('pick').classList.toggle('off',e.target.checked);});

  function setStep(n){
    $('s1').hidden=(n!==1);$('s2').hidden=(n!==2&&n!==3);$('s4').hidden=(n!==4);
    if(n!==3)closePay();
    Array.prototype.forEach.call($('steps').children,function(s){
      if(Number(s.dataset.s)===n)s.setAttribute('aria-current','step');else s.removeAttribute('aria-current');
    });
    $('steps').hidden=(n===1);$('tTitle').hidden=(n===4);$('tSub').hidden=(n!==1);
    if(n===3){showPay();openPay();}
  }
  function msg(id,text,err){var m=$(id);m.textContent=text;m.className='msg'+(err?' err':'');}

  var deleting=false;
  $('deleteAccount').onclick=function(){
    if(!curUser)return;
    $('deleteForm').reset();
    msg('deleteStatus','');
    $('deleteDialog').showModal();
  };
  $('cancelDelete').onclick=function(){$('deleteDialog').close();};
  $('deleteDialog').addEventListener('cancel',function(e){if(deleting)e.preventDefault();});
  $('deleteDialog').addEventListener('close',function(){$('deleteForm').reset();});
  $('deleteForm').addEventListener('submit',async function(e){
    e.preventDefault();
    var current=curUser;
    if(!current||deleting||!sb)return;
    deleting=true;
    $('confirmDelete').disabled=true;$('cancelDelete').disabled=true;$('signOut').disabled=true;
    var password=$('deletePassword').value;
    $('deletePassword').value='';
    var failure='Could not confirm your password. Check it and try again.';
    try{
      var re=await sb.auth.signInWithPassword({email:current.email,password:password});
      if(re.error)throw re.error;
      if(!curUser||curUser.uid!==current.uid)return;
      failure='Could not delete your account. Nothing was lost. Please try again.';
      var del=await sb.rpc('delete_my_account');
      if(del.error)throw del.error;
      $('deleteDialog').close();
      try{await sb.auth.signOut({scope:'local'});}catch(x){}
      msg('m1','Your account and all its data were deleted.');
    }catch(err){
      msg('deleteStatus',failure,true);
    }finally{
      deleting=false;
      $('confirmDelete').disabled=false;$('cancelDelete').disabled=false;$('signOut').disabled=false;
    }
  });
  var creating=false;
  function authMode(create){
    creating=create;
    $('authSubmit').textContent=create?'Create account':'Sign in';
    $('tabIn').setAttribute('aria-selected',create?'false':'true');
    $('tabUp').setAttribute('aria-selected',create?'true':'false');
    $('password').autocomplete=create?'new-password':'current-password';
    $('password').value='';
    msg('m1','');
  }
  $('tabIn').onclick=function(){authMode(false);};
  $('tabUp').onclick=function(){authMode(true);};
  $('googleBtn').onclick=function(){
    authAction(this,async function(){
      var r=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});
      if(r.error)throw r.error;
    },'Google sign-in is not available right now. Please use your email and password.');
  };
  function authError(e,fallback){
    var m=String((e&&e.message)||'').toLowerCase(),c=String((e&&e.code)||'').toLowerCase();
    if(m.indexOf('not confirmed')>-1||c==='email_not_confirmed')return 'Your email is not verified yet. Type the 6-digit code we emailed you, or tap Resend code.';
    if(c==='otp_expired'||m.indexOf('expired')>-1||m.indexOf('token')>-1)return 'That code is not right or has expired. Check it, or tap Resend code for a new one.';
    if(c.indexOf('rate_limit')>-1||m.indexOf('rate limit')>-1||(e&&e.status===429))return 'Too many attempts. Please wait a few minutes and try again.';
    if(c==='invalid_credentials'||m.indexOf('invalid login')>-1)return 'Email or password is not correct, or you have not created an account yet. New here? Tap "Create account" above.';
    if(c==='provider_disabled'||m.indexOf('not enabled')>-1||m.indexOf('unsupported provider')>-1)return 'Google sign-in is not switched on yet. Please use your email and password for now.';
    return fallback;
  }
  async function authAction(button,action,error){
    if(!sb||button.disabled)return;
    button.disabled=true;
    try{await action();}catch(e){msg('m1',authError(e,error),true);if(String((e&&e.message)||'').toLowerCase().indexOf('not confirmed')>-1)showOtp(pendingEmail||$('email').value.trim());}
    finally{button.disabled=false;}
  }
  $('s1').addEventListener('submit',function(e){
    e.preventDefault();
    if(!sb||curUser)return;
    if(!$('email').reportValidity()||!$('password').reportValidity())return;
    var email=$('email').value.trim(),password=$('password').value,create=creating;
    if(create&&password.length<12){msg('m1','Choose a password with at least 12 characters.',true);return;}
    $('password').value='';
    pendingEmail=email;
    authAction($('authSubmit'),async function(){
      if(create){
        var r=await sb.auth.signUp({email:email,password:password,options:{emailRedirectTo:location.origin+'/'}});
        if(r.error)throw r.error;
        if(r.data&&r.data.user&&Array.isArray(r.data.user.identities)&&r.data.user.identities.length===0){
          msg('m1','An account with this email may already exist. Try signing in, or reset your password.',true);return;
        }
        if(!r.data||!r.data.session){
          msg('m1','We emailed a 6-digit code to '+email+'. Type it below to finish. Check Spam if you cannot see it.');
          showOtp(email);
        }
      }else{
        var r2=await sb.auth.signInWithPassword({email:email,password:password});
        if(r2.error)throw r2.error;
      }
    },create?'Could not create the account. Please try again.':'Could not sign in. Check your email and password, or reset your password.');
  });
  $('resetPassword').onclick=function(){
    if(!$('email').reportValidity())return;
    authAction(this,async function(){
      var r=await sb.auth.resetPasswordForEmail($('email').value.trim(),{redirectTo:location.origin+'/'});
      if(r.error)throw r.error;
      msg('m1','If an account exists for that email, you will receive a password reset link. Open it in this same browser.');
    },'Could not request a reset. Please try again.');
  };
  function otpEmail(){return $('email').value.trim()||pendingEmail||(curUser&&curUser.email)||'';}
  function showOtp(em){
    if(em)pendingEmail=em;
    $('otpTo').textContent=otpEmail();$('verifyActions').hidden=false;$('otp').value='';
    try{$('otp').focus();}catch(e){}
  }
  $('otp').addEventListener('input',function(){
    this.value=this.value.replace(/\D/g,'').slice(0,6);
    if(this.value.length===6)$('otpGo').click();
  });
  $('otpGo').onclick=function(){
    var code=$('otp').value.replace(/\D/g,''),em=otpEmail();
    if(code.length!==6){msg('m1','Type the 6-digit code from the email.',true);return;}
    if(!em||!EMAIL_RE.test(em)){msg('m1','Type your email address above first.',true);return;}
    authAction(this,async function(){
      var r=await sb.auth.verifyOtp({email:em,token:code,type:'signup'});
      if(r.error)throw r.error;
      $('otp').value='';msg('m1','Verified. Signing you in\u2026');
    },'That code is not right or has expired. Check it, or tap Resend code for a new one.');
  };
  $('verifySend').onclick=function(){
    var em=otpEmail();
    if(!em||!EMAIL_RE.test(em)){msg('m1','Type your email address above first.',true);return;}
    authAction(this,async function(){
      var r=await sb.auth.resend({type:'signup',email:em,options:{emailRedirectTo:location.origin+'/'}});
      if(r.error)throw r.error;
      msg('m1','We sent a new code to '+em+'. Use the newest one.');
    },'Could not send a verification email. Please try again later.');
  };
  $('signOut').onclick=async function(){
    this.disabled=true;
    try{var r=await sb.auth.signOut();if(r&&r.error)throw r.error;}
    catch(e){$('sessionError').textContent='Could not sign out. Please try again.';}
    finally{this.disabled=false;}
  };
  /* Password reset link: the person lands here signed in on a recovery session and picks a new password. */
  var recDlg=$('recoverDialog');
  function openRecovery(){try{$('recoverForm').reset();msg('recoverStatus','');if(!recDlg.hasAttribute('open'))recDlg.showModal();}catch(e){}}
  $('cancelRecover').onclick=function(){recDlg.close();};
  $('recoverForm').addEventListener('submit',async function(e){
    e.preventDefault();
    var p=$('recoverPassword').value;
    if(p.length<12){msg('recoverStatus','Choose a password with at least 12 characters.',true);return;}
    var b=$('confirmRecover');b.disabled=true;
    try{
      var r=await sb.auth.updateUser({password:p});
      if(r.error)throw r.error;
      recDlg.close();msg('m1','Your password was changed.');
    }catch(err){msg('recoverStatus','Could not change the password. Request a new reset link and try again.',true);}
    finally{b.disabled=false;}
  });
  $('edit').addEventListener('click',function(){setStep(2);});

  function isPaid(){if(!(own&&own.exists))return false;var d=own.data();return !!(d.paid&&d.paidUntil>Date.now());}
  function isExpired(){if(!(own&&own.exists))return false;var d=own.data();return !!(d.paid&&d.paidUntil>0&&d.paidUntil<=Date.now());}
  function daysLeft(){var d=own&&own.exists?own.data():null;return d&&d.paidUntil?Math.ceil((d.paidUntil-Date.now())/864e5):0;}
  function dayText(ms){return ms?new Date(ms).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'';}
  function isPending(){return !!(own&&own.exists&&!own.data().paid&&own.data().requested===true);}
  function pubLabel(){$('pub').textContent=isPaid()?'Save changes':'Save and continue';}
  var progress=el('p','note');progress.setAttribute('role','status');$('s2').prepend(progress);
  function updateProgress(){
    var inputs=['fName','fPhone','fSkill','fQual','fQinfo','fArea','fBio','fRate'];
    var n=inputs.filter(function(id){return $(id).value.trim();}).length+Number($('fFull').checked||sel(picked).length>0);
    progress.textContent='Profile completion: '+Math.round(n/9*100)+'%';
  }
  $('s2').addEventListener('input',updateProgress);$('s2').addEventListener('click',updateProgress);
  $('s2').addEventListener('submit',async function(e){
    e.preventDefault();
    if(!uid||!sb)return;
    var id=uid,session=generation,btn=$('pub');if(btn.disabled)return;
    if(own&&own.data().status==='suspended'){msg('m2','This profile is suspended. Please contact support.',true);return;}
    var name=$('fName').value.trim(),phone=$('fPhone').value.trim(),email=$('fEmail').value.trim();
    if(!name){msg('m2','Enter your full name.',true);return;}
    if(!/^[6-9][0-9]{9}$/.test(phone)){msg('m2','A phone number is required. Enter a valid 10-digit mobile number (it starts with 6, 7, 8 or 9).',true);return;}
    if(email&&!EMAIL_RE.test(email)){msg('m2','Enter a valid contact email.',true);return;}
    account={name:name,phone:phone,email:email};
    var skill=$('fSkill').value.trim(),full=$('fFull').checked,slots=sel(picked),rate=Number($('fRate').value),years=Number($('fYears').value)||0;
    if(!skill){msg('m2','Add what you teach.',true);return;}
    if(!$('fQual').value){msg('m2','Choose your highest qualification.',true);return;}
    if($('fQinfo').value.trim().length<3){msg('m2','Add your degree or certificate and institution.',true);return;}
    if($('fRate').value===''||!(rate>=0&&rate<=20000)){msg('m2','Enter your price (0 to 20000) and choose per hour, per session or per month.',true);return;}
    if(!$('fArea').value.trim()||!$('fBio').value.trim()){msg('m2','Add your teaching area and a short description.',true);return;}
    if(!(years>=0&&years<=60)){msg('m2','Years of experience must be between 0 and 60.',true);return;}
    if(!full&&!slots.length){msg('m2','Pick your available times, or choose full-time.',true);return;}
    var doc={name:name,phone:phone,email:email,skill:skill,cat:$('fCat').value,mode:$('fMode').value,rate:rate,rate_unit:$('fUnit').value,ref:$('fRef').disabled?'':$('fRef').value.trim(),
      years:years,area:$('fArea').value.trim(),bio:$('fBio').value.trim(),
      qual:$('fQual').value,qinfo:$('fQinfo').value.trim(),
      full_time:full,slots:full?[]:slots,reply:$('fReply').value,photo:photoData||''};
    btn.disabled=true;
    try{
      var sv=await sb.rpc('save_profile',{p:doc});
      if(sv.error)throw sv.error;
      await pollOwn(session,true);
      if(session!==generation)return;
      if(isPaid()){
        msg('m2','Saved. Your public listing is updated.');
        show('desk');
      }else if(isPending()){
        msg('m2','');showStatus();
      }else{
        msg('m2','');setStep(3);window.scrollTo(0,0);
      }
    }catch(err){if(session===generation)msg('m2',friendly(err,'Could not save your profile. Check your details and try again.'),true);}
    finally{btn.disabled=false;}
  });

  (function(){var s=$('fQual');var o=document.createElement('option');o.value='';o.textContent='Select';s.appendChild(o);
    QUALS.forEach(function(q){var x=document.createElement('option');x.value=q;x.textContent=q;s.appendChild(x);});})();
  function setPhoto(d){photoData=d||'';var p=$('phPrev');p.replaceChildren();
    if(photoData){var im=document.createElement('img');im.alt='Preview of your profile picture';im.src=photoData;p.appendChild(im);}else p.textContent=initials(account.name);}
  $('fPhoto').addEventListener('change',function(){
    var file=this.files&&this.files[0];if(!file)return;
    if(!/^image\/(jpeg|png|webp)$/.test(file.type)){msg('m2','Choose a JPG, PNG or WebP image.',true);this.value='';return;}
    if(file.size>8*1024*1024){msg('m2','That image is over 8 MB. Choose a smaller one.',true);this.value='';return;}
    var url=URL.createObjectURL(file),img=new Image();
    img.onload=function(){
      try{
        var S=256,c=document.createElement('canvas');c.width=c.height=S;var x=c.getContext('2d');
        var m=Math.min(img.width,img.height),sx=(img.width-m)/2,sy=(img.height-m)/2;
        x.fillStyle='#fff';x.fillRect(0,0,S,S);x.drawImage(img,sx,sy,m,m,0,0,S,S);
        var d=c.toDataURL('image/jpeg',.82);
        if(d.length>=90000)d=c.toDataURL('image/jpeg',.6);
        setPhoto(d);msg('m2','');
      }catch(e){msg('m2','That image could not be read. Try another.',true);}
      URL.revokeObjectURL(url);
    };
    img.onerror=function(){URL.revokeObjectURL(url);msg('m2','That image could not be read. Try another.',true);};
    img.src=url;
  });
  function prefill(t){
    $('fName').value=t.name;$('fPhone').value=t.phone;account={name:t.name,phone:t.phone,email:t.email||''};$('fEmail').value=t.email||'';
    $('fSkill').value=t.skill;$('fCat').value=t.cat;$('fMode').value=t.mode;$('fRate').value=t.rate;$('fUnit').value=UNITS[t.rateUnit]?t.rateUnit:'hour';$('fRef').value=t.referredBy||'';$('fRef').disabled=!!t.referredBy;
    $('fYears').value=t.years||'';$('fArea').value=t.area;$('fBio').value=t.bio;
    $('fQual').value=t.qual||'';$('fQinfo').value=t.qinfo||'';setPhoto(t.photo||'');
    $('fReply').value=REPLY[t.reply]?t.reply:'day';$('fFull').checked=t.fullTime;$('pick').classList.toggle('off',t.fullTime);
    picked={};t.slots.forEach(function(s){picked[s]=true;});
    Array.prototype.forEach.call($('pick').querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String(!!picked[b.dataset.slot]));});
    Soft.set($('tTitle'),'Edit your profile');
    updateProgress();
  }

  /* ---------- go public: submit for approval; you take the fee by hand and approve in the Supabase dashboard ---------- */
  var claiming=false,payDlg=$('payDlg');
  function openPay(){try{if(!payDlg.hasAttribute('open')){if(payDlg.showModal)payDlg.showModal();else payDlg.setAttribute('open','');}}catch(e){}}
  function closePay(){try{if(payDlg.hasAttribute('open')){if(payDlg.close)payDlg.close();else payDlg.removeAttribute('open');}}catch(e){}}
  function showPay(){
    $('feeMain').textContent=inr(PRICES.quarter)+' for 3 months';
    $('feeNote').textContent='or '+inr(PRICES.year)+' for 12 months (saves '+inr(YEAR_SAVE)+' compared with four 3-month renewals). Founding offer: the first 25 tutors pay '+inr(PRICES.founding)+' once, with no renewals. We will confirm which applies to you.';
    var b=$('payBox');b.replaceChildren();
    var ul=el('ul','perk');
    ['Your profile goes online for everyone once it is approved','We contact you on the phone number or email you gave, and take the listing fee then','Learners send you a request through Xhuma and we email it to you straight away'].forEach(function(x){ul.appendChild(el('li',null,'\u2713  '+x));});
    b.appendChild(ul);
    b.appendChild(el('p','note','Approval can take some time. Xhuma cannot promise any enquiries or students.'));
    $('payGo').disabled=!sb||claiming;
  }
  function paintStatus(){
    if(isPaid()){
      $('s4T').textContent='You are live.';
      $('m4').textContent='Your profile was approved. It is online and learners can find you now.';
    }else{
      $('s4T').textContent='Approval in progress';
      $('m4').textContent='We have your profile and will contact you soon to complete registration. Once it is approved, your profile goes online automatically. You do not need to stay on this page.';
    }
  }
  function showStatus(){paintStatus();setStep(4);window.scrollTo(0,0);}
  async function claim(){
    if(claiming||!sb||!curUser)return;
    var session=generation;claiming=true;$('payGo').disabled=true;msg('m3','Submitting\u2026');
    try{
      var r=await sb.rpc('request_approval');
      if(r.error)throw r.error;
      await pollOwn(session,true);
      if(session!==generation)return;
      msg('m3','');showStatus();
    }catch(e){if(session===generation)msg('m3',friendly(e,'Could not submit. Please try again.'),true);}
    finally{claiming=false;if(session===generation)$('payGo').disabled=false;}
  }
  $('back2').addEventListener('click',function(){setStep(2);});
  $('s3').addEventListener('submit',function(e){e.preventDefault();claim();});
  payDlg.addEventListener('cancel',function(){setStep(2);});
  function goToPay(){if(!me)return;prefill(me);setStep(3);show('teach');}

  var enquiryRows=[];

  /* ---------- tutor dashboard ---------- */
  var desk={enq:[],cls:[],stu:[]},deskTab='enq',deskLoaded=false;
  var ESTAT=[['new','New'],['contacted','Contacted'],['trial','Trial booked'],['joined','Joined'],['closed','Closed']];
  var CSTAT=[['scheduled','Scheduled'],['done','Completed'],['cancelled','Cancelled']];
  function newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
  function ph10(v){return String(v||'').replace(/\D/g,'').slice(-10);}
  function pickIn(a,v,d){for(var i=0;i<a.length;i++)if(a[i][0]===v)return v;return d;}
  function normDesk(o){
    o=o||{};var A=function(x){return Array.isArray(x)?x.slice(0,200):[];};
    return {
      enq:A(o.enq).map(function(e){e=e||{};return {id:str(e.id,20),name:str(e.name,60),phone:ph10(e.phone),subject:str(e.subject,80),note:str(e.note,200),status:pickIn(ESTAT,e.status,'new'),at:Number(e.at)||0};}),
      cls:A(o.cls).map(function(c){c=c||{};return {id:str(c.id,20),student:str(c.student,60),date:/^\d{4}-\d{2}-\d{2}$/.test(c.date)?c.date:'',time:/^\d{2}:\d{2}$/.test(c.time)?c.time:'',dur:clamp(Number(c.dur)||60,15,480),mode:c.mode==='Online'?'Online':'In person',note:str(c.note,120),status:pickIn(CSTAT,c.status,'scheduled')};}),
      stu:A(o.stu).map(function(s){s=s||{};return {id:str(s.id,20),name:str(s.name,60),phone:ph10(s.phone),subject:str(s.subject,80),at:Number(s.at)||0};})
    };
  }
  function deskMsg(text,err){msg('mDk',text,err);}
  async function saveDesk(){
    if(!(sb&&uid)){deskMsg('Saving needs a signed-in account with access to this page.',true);return false;}
    try{
      var r=await sb.rpc('save_desk',{p:{enq:desk.enq,cls:desk.cls,stu:desk.stu,u:Date.now()}});
      if(r.error)throw r.error;
      deskMsg('');return true;
    }catch(e){deskMsg('Could not save. Check your connection and try again.',true);return false;}
  }
  function todayStr(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function fmtDay(s){if(!s)return 'No date';var d=new Date(s+'T00:00:00');return isNaN(d)?s:d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});}
  function fmtTime(s){if(!s)return '';var p=s.split(':'),h=Number(p[0]),m=p[1];return ((h%12)||12)+':'+m+(h<12?' am':' pm');}
  function statusText(){
    var d=own&&own.exists?own.data():null;
    if(!d)return ['Not started',false];
    if(d.status==='suspended')return ['Suspended',false];
    if(d.paid&&d.paidUntil>0&&d.paidUntil<=Date.now())return ['Renewal due',false];
    if(d.paid&&approved[uid])return ['Live',true];
    if(d.paid)return ['Going live',false];
    if(d.requested===true)return ['Approval in progress',false];
    return ['Payment pending',false];
  }
  function actBtn(text,fn,cls){var b=el('button','btn sm'+(cls?' '+cls:''),text);b.type='button';b.addEventListener('click',fn);return b;}
  function contactLinks(box,phone){
    if(phone.length!==10)return;
    var w=el('a','btn sm','WhatsApp');w.href='https://wa.me/91'+phone;w.target='_blank';w.rel='noopener noreferrer';box.appendChild(w);
    var c=el('a','btn sm','Call');c.href='tel:+91'+phone;box.appendChild(c);
  }
  function emptyNote(box,text){box.appendChild(el('p','note',text));}

  function renderVisitorEnquiries(){
    var host=$('webEnq');host.replaceChildren(el('span','sechead','Requests from learners ('+enquiryRows.length+')'));
    if(!enquiryRows.length){emptyNote(host,'Requests sent from your profile page appear here.');return;}
    enquiryRows.slice().sort(function(a,b){return tsMs(b.data().created)-tsMs(a.data().created);}).forEach(function(d){
      var e=d.data(),it=el('div','litem'),lt=el('div','lt');
      lt.appendChild(el('b',null,(e.name||'Learner')+(e.status==='handled'?' · handled':'')));
      lt.appendChild(el('span',null,[e.subject,e.preferred,tsDay(e.created)].filter(Boolean).join(' · ')));
      if(e.message)lt.appendChild(el('span',null,e.message));
      lt.appendChild(el('span',null,'Contact: '+(e.contact||'')));
      it.appendChild(lt);
      var la=el('div','la'),ph=/^[0-9]{10}$/.test(e.contact||'')?e.contact:'';
      contactLinks(la,ph);
      if(!ph&&EMAIL_RE.test(e.contact||'')){var m=el('a','btn sm','Email');m.href='mailto:'+e.contact;la.appendChild(m);}
      if(e.status!=='handled')la.appendChild(actBtn('Mark handled',function(){d.ref.update({status:'handled'}).catch(function(){deskMsg('Could not update.',true);});}));
      la.appendChild(actBtn('Make student',function(){
        if(desk.stu.length>=200)return;
        desk.stu.push({id:newId(),name:str(e.name,60),phone:ph,subject:str(e.subject,80),at:Date.now()});
        d.ref.update({status:'handled'}).catch(function(){});renderDesk();saveDesk();
      }));
      la.appendChild(actBtn('Delete',function(){d.ref.delete().catch(function(){deskMsg('Could not delete.',true);});}));
      it.appendChild(la);host.appendChild(it);
    });
  }
  function renderRev(){
    var box=$('revList');box.replaceChildren(el('span','sechead','Reviews ('+reviewRows.length+')'));
    if(me&&me.ratingCount)box.appendChild(el('p','note','Average '+me.ratingAvg.toFixed(1)+' out of 5'));
    if(!reviewRows.length){emptyNote(box,'Reviews from learners appear here after a quick check by Xhuma.');return;}
    reviewRows.slice().sort(function(a,b){return tsMs(b.data().created)-tsMs(a.data().created);}).forEach(function(d){
      var r=d.data(),it=el('div','rev');it.appendChild(el('b',null,stars(Number(r.rating)||0)+'  '+str(r.name,60)));
      if(r.text)it.appendChild(el('p',null,str(r.text,300)));box.appendChild(it);
    });
  }
  function renderDesk(){
    if(!me){return;}
    var st=statusText(me);
    $('dkView').hidden=!live(me);
    renderVisitorEnquiries();
    $('dkAv').replaceChildren(avatar(me.photo,me.name,true));
    Soft.set($('dkName'),me.name||'Your dashboard');
    var ps=$('dkStatus');ps.textContent=st[0];ps.className='pillst'+(st[1]?' ok':'');
    var bn=$('dkBanner');bn.replaceChildren();
    if(isExpired()){
      var be=el('div','banner');be.appendChild(el('span',null,'Your listing ended on '+dayText(own.data().paidUntil)+', so learners cannot see your profile. Renew to bring it back.'));
      be.appendChild(actBtn('Renew my listing',function(){show('desk');deskTab='acc';renderDesk();},'solid'));bn.appendChild(be);
    }else if(isPaid()&&own.data().plan!=='founding'&&daysLeft()<=7){
      var bw=el('div','banner');bw.appendChild(el('span',null,'Your listing ends in '+daysLeft()+(daysLeft()===1?' day':' days')+' ('+dayText(own.data().paidUntil)+'). Renew to stay visible.'));
      bw.appendChild(actBtn('Renew',function(){deskTab='acc';renderDesk();},'solid'));bn.appendChild(bw);
    }else if(!isPaid()&&(!own||own.data().status!=='suspended')){
      var b=el('div','banner');
      if(isPending()){
        b.appendChild(el('span',null,'Approval in progress. We will contact you soon. Your profile goes online automatically once approved.'));
      }else{
        b.appendChild(el('span',null,'Your profile is saved but not online yet. Submit it for approval to make it public.'));
        b.appendChild(actBtn('Submit for approval',goToPay,'solid'));
      }
      bn.appendChild(b);
    }else if(own&&own.data().status==='suspended'){
      var b2=el('div','banner');b2.appendChild(el('span',null,'This profile is suspended and not shown to learners. Contact support.'));bn.appendChild(b2);
    }
        var today=todayStr();
    var up=desk.cls.filter(function(c){return c.status==='scheduled'&&c.date&&c.date>=today;}).sort(function(a,b){return (a.date+a.time)<(b.date+b.time)?-1:1;});
    $('stEnq').textContent=desk.enq.length+enquiryRows.length;$('stLive').textContent=st[0];
    $('stCls').textContent=up.length;
    $('stStu').textContent=desk.stu.length;
    $('stNext').textContent=up.length?'Next class: '+(up[0].student||'Student')+', '+fmtDay(up[0].date)+(up[0].time?' at '+fmtTime(up[0].time):''):'No upcoming classes yet.';
    Array.prototype.forEach.call($('dkTabs').children,function(b){b.setAttribute('aria-selected',String(b.dataset.tab===deskTab));});
    ['enq','cls','stu','rev','acc'].forEach(function(k){$('tab-'+k).hidden=(k!==deskTab);});
    renderTips();renderEnq();renderCls();renderStu();renderRev();renderAcc();
    var dl=$('stuNames');dl.replaceChildren();desk.stu.forEach(function(s){var o=document.createElement('option');o.value=s.name;dl.appendChild(o);});
  }
  function renderTips(){
    var box=$('dkTips'),d=me;
    var items=[
      [!!d.photo,'Add a profile photo. Learners tend to trust a face.'],
      [d.bio.length>=80,'Write a fuller description: who you teach and what they will be able to do.'],
      [d.qinfo.length>=10&&!!d.qual,'Add your degree or certificate and institution.'],
      [d.fullTime||d.slots.length>=4,'Offer more available times so more learners can fit you in.'],
      [d.rate>0&&!!d.area,'Set a clear price and a teaching area.'],
      [d.ratingCount>0,'Ask a past student to leave a review on your profile.']
    ];
    var done=items.filter(function(x){return x[0];}).length,pct=Math.round(done/items.length*100);
    box.replaceChildren(el('span','sechead','Profile strength: '+pct+'%'));
    var m=el('div','meter'),i=document.createElement('i');i.style.width=pct+'%';m.appendChild(i);box.appendChild(m);
    var todo=items.filter(function(x){return !x[0];});
    if(todo.length){var ul=el('ul','tips');todo.forEach(function(x){ul.appendChild(el('li',null,x[1]));});box.appendChild(ul);}
    else box.appendChild(el('p','note','Your profile is complete.'));
    box.appendChild(el('p','note','A complete profile is easier to find and trust. It cannot guarantee enquiries.'));
    box.hidden=!isPaid();
  }
  function renderEnq(){
    var box=$('enqList');box.replaceChildren();
    box.appendChild(el('span','sechead','Enquiries ('+desk.enq.length+')'));
    if(!desk.enq.length){emptyNote(box,'No enquiries logged yet.');return;}
    desk.enq.slice().sort(function(a,b){return b.at-a.at;}).forEach(function(e){
      var it=el('div','litem'),lt=el('div','lt');
      lt.appendChild(el('b',null,e.name||'Unnamed'));
      lt.appendChild(el('span',null,[e.subject,e.phone.length===10?fmtPhone(e.phone):'',e.at?new Date(e.at).toLocaleDateString('en-IN',{day:'numeric',month:'short'}):''].filter(Boolean).join(' · ')));
      if(e.note)lt.appendChild(el('span',null,e.note));
      it.appendChild(lt);
      var la=el('div','la');
      var s=document.createElement('select');s.setAttribute('aria-label','Status of enquiry from '+(e.name||'learner'));
      ESTAT.forEach(function(o){var x=document.createElement('option');x.value=o[0];x.textContent=o[1];if(o[0]===e.status)x.selected=true;s.appendChild(x);});
      s.addEventListener('change',function(){e.status=s.value;renderDesk();saveDesk();});
      la.appendChild(s);contactLinks(la,e.phone);
      la.appendChild(actBtn('Make student',function(){
        if(desk.stu.length>=200)return;
        desk.stu.push({id:newId(),name:e.name,phone:e.phone,subject:e.subject,at:Date.now()});e.status='joined';renderDesk();saveDesk();
      }));
      la.appendChild(actBtn('Delete',function(){desk.enq=desk.enq.filter(function(x){return x!==e;});renderDesk();saveDesk();}));
      it.appendChild(la);box.appendChild(it);
    });
  }
  function renderCls(){
    var box=$('clsList');box.replaceChildren();
    box.appendChild(el('span','sechead','Schedule ('+desk.cls.length+')'));
    if(!desk.cls.length){emptyNote(box,'No classes scheduled yet.');return;}
    var today=todayStr();
    desk.cls.slice().sort(function(a,b){
      var ua=a.status==='scheduled'&&a.date>=today,ub=b.status==='scheduled'&&b.date>=today;
      if(ua!==ub)return ua?-1:1;
      return ua?((a.date+a.time)<(b.date+b.time)?-1:1):((a.date+a.time)<(b.date+b.time)?1:-1);
    }).forEach(function(c){
      var it=el('div','litem'),lt=el('div','lt');
      lt.appendChild(el('b',null,(c.student||'Student')+' · '+fmtDay(c.date)+(c.time?' at '+fmtTime(c.time):'')));
      lt.appendChild(el('span',null,c.dur+' min · '+c.mode+' · '+pickLabel(CSTAT,c.status)));
      if(c.note)lt.appendChild(el('span',null,c.note));
      it.appendChild(lt);
      var la=el('div','la');
      if(c.status==='scheduled'){
        la.appendChild(actBtn('Mark done',function(){c.status='done';renderDesk();saveDesk();}));
        la.appendChild(actBtn('Cancel',function(){c.status='cancelled';renderDesk();saveDesk();}));
      }
      la.appendChild(actBtn('Delete',function(){desk.cls=desk.cls.filter(function(x){return x!==c;});renderDesk();saveDesk();}));
      it.appendChild(la);box.appendChild(it);
    });
  }
  function pickLabel(a,v){for(var i=0;i<a.length;i++)if(a[i][0]===v)return a[i][1];return v;}
  function renderStu(){
    var box=$('stuList');box.replaceChildren();
    box.appendChild(el('span','sechead','Students ('+desk.stu.length+')'));
    if(!desk.stu.length){emptyNote(box,'No students yet. Add one here, or use "Make student" on an enquiry.');return;}
    desk.stu.slice().sort(function(a,b){return b.at-a.at;}).forEach(function(s){
      var n=desk.cls.filter(function(c){return c.student===s.name&&c.status==='done';}).length;
      var it=el('div','litem'),lt=el('div','lt');
      lt.appendChild(el('b',null,s.name||'Unnamed'));
      lt.appendChild(el('span',null,[s.subject,s.phone.length===10?fmtPhone(s.phone):'',n+(n===1?' class done':' classes done')].filter(Boolean).join(' · ')));
      it.appendChild(lt);
      var la=el('div','la');contactLinks(la,s.phone);
      la.appendChild(actBtn('Remove',function(){desk.stu=desk.stu.filter(function(x){return x!==s;});renderDesk();saveDesk();}));
      it.appendChild(la);box.appendChild(it);
    });
  }
  /* A short email alert to the Xhuma inbox for renewals and verification requests. */
  async function alertTeam(subject,note){
    if(!WEB3FORMS_KEY||!own||!own.exists)return false;
    var d=own.data(),c=ownContact||{};
    var body={access_key:WEB3FORMS_KEY,subject:'Xhuma: '+subject+' - '+ct(d.name,60),from_name:'Xhuma website',botcheck:'',name:ct(d.name,60),
      phone:/^[0-9]{10}$/.test(c.phone||'')?c.phone:'',plan:d.plan,listing_ends:d.paidUntil?new Date(d.paidUntil).toISOString().slice(0,10):'',next_step:note,tutor_id:uid,sign_in_email:curUser?curUser.email:'',open_this_page:CONSOLE_URL};
    var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort();},10000);
    try{
      var r=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:ctl.signal});
      var j=await r.json().catch(function(){return {};});
      return !!(r.ok&&j.success);
    }catch(e){return false;}finally{clearTimeout(tm);}
  }
  var payBusy=false;
  async function askTeam(fn,subject,note,doneText,out,args){
    if(payBusy||!sb)return;
    payBusy=true;out.className='note';out.textContent='Sending\u2026';
    try{
      var r=await sb.rpc(fn,args||{});
      if(r.error)throw r.error;
      await alertTeam(subject,note);
      await pollOwn(generation,true);
      out.textContent=doneText;
    }catch(e){out.className='note err';out.textContent=friendly(e,'Could not send. Please try again.');}
    finally{payBusy=false;}
  }
  function section(pb,title){pb.appendChild(el('span','sechead',title));}
  function renderPay(){
    var pb=$('accPay');pb.replaceChildren();
    section(pb,'Listing');
    var g=el('div','kvl'),paid=isPaid(),d=own&&own.exists?own.data():{},founding=d.plan==='founding';
    g.appendChild(kv('Plan',planText(d.plan)));
    var stat=paid?(founding?'Online':'Online until '+dayText(d.paidUntil)):(isExpired()?'Ended on '+dayText(d.paidUntil):(isPending()?'Approval in progress':'Not submitted yet'));
    g.appendChild(kv('Status',stat));
    pb.appendChild(g);
    var out=el('p','note');out.setAttribute('role','status');
    if(!paid&&!isPending()&&!isExpired()){var a=el('div','actions');a.appendChild(actBtn('Submit for approval',goToPay,'solid'));pb.appendChild(a);}
    if((paid||isExpired())&&!founding){
      var ra=el('div','actions'),renewMsg='Renewal requested. We will contact you to collect '+inr(PRICES.quarter)+' for 3 months or '+inr(PRICES.year)+' for 12 months (saves '+inr(YEAR_SAVE)+').';
      if(d.renewRequested){ra.appendChild(el('span','note',renewMsg));}
      else if(isExpired()||daysLeft()<=30){ra.appendChild(actBtn(isExpired()?'Renew my listing':'Renew early',function(){askTeam('request_renewal','renewal requested','Call or email this tutor and take the fee. Then in Supabase > tutors add 3 months (or 12) to paid_until, or run: select private.renew(tutor_id, 3);',renewMsg,out);},'solid'));}
      pb.appendChild(ra);
    }
    if(paid||isExpired()){
      section(pb,'Verified badge');
      var vg=el('div','kvl'),vOn=d.verified&&d.verifiedUntil>Date.now();
      vg.appendChild(kv('Status',vOn?'\u2713 Verified until '+dayText(d.verifiedUntil):(d.verifyRequested?'Requested. We will contact you.':'Not verified')));
      pb.appendChild(vg);
      if(!vOn&&!d.verifyRequested&&paid){
        pb.appendChild(el('p','note','Learners trust profiles with the \u2713 Verified badge, and can filter for them. Our team checks your ID and qualification. '+inr(PRICES.verify)+' per year. Never send ID documents through this site; we will tell you how when we call.'));
        var va=el('div','actions');
        va.appendChild(actBtn('Request verification',function(){askTeam('request_verification','verification requested','Call this tutor, check ID and qualification, take the verification fee, then run: select private.verify(tutor_id, 1); (or tick verified in Supabase > tutors).','Verification requested. We will contact you to check your ID and qualification.',out);},'solid'));
        pb.appendChild(va);
      }
      if(d.verified&&d.verifiedUntil&&d.verifiedUntil<=Date.now())pb.appendChild(el('p','note','Your verification ended. Request it again to get the badge back.'));
    }
    if(paid){
      section(pb,'Boost: show at the top');
      var bg=el('div','kvl'),bOn=d.boostUntil>Date.now();
      bg.appendChild(kv('Status',bOn?'Boosted until '+dayText(d.boostUntil):(d.boostRequestedDays?'Requested for '+d.boostRequestedDays+' days. We will contact you.':'Not boosted')));
      pb.appendChild(bg);
      if(!d.boostRequestedDays){
        pb.appendChild(el('p','note','A boosted profile is shown at the top of the list with a Sponsored label. '+inr(PRICES.boostDay)+' per day, for 3 to 30 days. At most 3 tutors are boosted at one time; if all 3 places are taken, yours starts when one ends. Right now '+Math.min(3,remote.filter(function(x){return x.boostUntil>Date.now();}).length)+' of 3 places are in use. Sponsored means a paid placement, so we never describe it as a recommendation.'));
        var ba=el('div','actions'),sel2=el('select');sel2.id='boostDays';sel2.setAttribute('aria-label','Number of days');
        [3,7,14,30].forEach(function(n){var o=el('option',null,n+' days: '+inr(n*PRICES.boostDay));o.value=String(n);sel2.appendChild(o);});
        ba.appendChild(sel2);
        ba.appendChild(actBtn('Request boost',function(){var n=Number(sel2.value)||3;askTeam('request_boost','boost requested ('+n+' days)','Collect '+inr(n*PRICES.boostDay)+' ('+n+' days at '+inr(PRICES.boostDay)+'), then run: select private.boost(tutor_id, '+n+');','Boost requested for '+n+' days ('+inr(n*PRICES.boostDay)+'). We will contact you to collect it.',out,{p_days:n});},'solid'));
        pb.appendChild(ba);
      }
    }
    if(uid){
      section(pb,'Refer a tutor');
      var code=uid.replace(/-/g,'').slice(0,6).toUpperCase();
      var rg=el('div','kvl');rg.appendChild(kv('Your referral code',code));pb.appendChild(rg);
      pb.appendChild(el('p','note','When a tutor joins using your code and is approved, you get 1 month free. They enter the code on their profile page.'));
      pb.appendChild(copyBtn(code));
    }
    if(paid||isExpired()){
      section(pb,'Your numbers');
      var sg=el('div','kvl');sg.appendChild(kv('Profile views',String(d.views||0)));sg.appendChild(kv('Requests received',String(enquiryRows.length)));pb.appendChild(sg);
    }
    pb.appendChild(out);
  }
  function renderAcc(){
    renderPay();
    var box=$('accProfile');box.replaceChildren();
    box.appendChild(el('span','sechead','Your profile'));
    var g=el('div','kvl');
    g.appendChild(kv('Teaching',me.skill||'Not set'));
    g.appendChild(kv('Category',me.cat));
    g.appendChild(kv('Price',priceText(me.rate,me.rateUnit)));
    g.appendChild(kv('Where',me.mode+(me.area&&me.area!=='Online'?' · '+me.area:'')));
    g.appendChild(kv('Experience',me.years?me.years+(me.years===1?' year':' years'):'Not listed'));
    g.appendChild(kv('Qualification',[me.qual,me.qinfo].filter(Boolean).join(' · ')||'Not set'));
    g.appendChild(kv('Availability',availability(me)));
    box.appendChild(g);
    if(me.bio)box.appendChild(el('p','bio',me.bio));
    var a=el('div','actions');
    a.appendChild(actBtn('Edit profile',function(){prefill(me);setStep(2);show('teach');},'solid'));
    a.appendChild(actBtn('View as learners see it',function(){openTutor(me);}));
    box.appendChild(a);
    if(!$('aName').dataset.f){$('aName').value=me.name;$('aPhone').value=me.phone;$('aEmail').value=me.email;$('aName').dataset.f='1';}
  }

  $('dkTabs').addEventListener('click',function(e){var b=e.target.closest('button[data-tab]');if(!b)return;deskTab=b.dataset.tab;renderDesk();});
  $('dkView').onclick=function(){var profile=remote.find(function(t){return t.id===uid;});if(profile)openTutor(profile);};
  $('fEnq').addEventListener('submit',function(e){
    e.preventDefault();
    var name=$('eName').value.trim(),phone=ph10($('ePhone').value);
    if(!name){deskMsg('Enter the learner’s name.',true);return;}
    if($('ePhone').value&&phone.length!==10){deskMsg('Phone must be 10 digits, or leave it empty.',true);return;}
    if(desk.enq.length>=200){deskMsg('You have 200 enquiries logged. Delete old ones first.',true);return;}
    desk.enq.push({id:newId(),name:name,phone:phone,subject:$('eSub').value.trim(),note:$('eNote').value.trim(),status:'new',at:Date.now()});
    this.reset();renderDesk();saveDesk();
  });
  $('fCls').addEventListener('submit',function(e){
    e.preventDefault();
    var stu=$('cStu').value.trim(),d=$('cDate').value;
    if(!stu){deskMsg('Enter the student’s name.',true);return;}
    if(!d){deskMsg('Pick a date.',true);return;}
    if(desk.cls.length>=200){deskMsg('You have 200 classes saved. Delete old ones first.',true);return;}
    desk.cls.push({id:newId(),student:stu,date:d,time:$('cTime').value,dur:Number($('cDur').value),mode:$('cMode').value,note:$('cNote').value.trim(),status:'scheduled'});
    this.reset();$('cDur').value='60';renderDesk();saveDesk();
  });
  $('fStu').addEventListener('submit',function(e){
    e.preventDefault();
    var name=$('sName').value.trim(),phone=ph10($('sPhone').value);
    if(!name){deskMsg('Enter the student’s name.',true);return;}
    if($('sPhone').value&&phone.length!==10){deskMsg('Phone must be 10 digits, or leave it empty.',true);return;}
    if(desk.stu.length>=200){deskMsg('You have 200 students saved.',true);return;}
    desk.stu.push({id:newId(),name:name,phone:phone,subject:$('sSub').value.trim(),at:Date.now()});
    this.reset();renderDesk();saveDesk();
  });
  $('fAcc').addEventListener('submit',async function(e){
    e.preventDefault();
    var name=$('aName').value.trim(),phone=ph10($('aPhone').value),email=$('aEmail').value.trim();
    if(!name){msg('mAcc','Enter your full name.',true);return;}
    if(!/^[6-9][0-9]{9}$/.test(phone)){msg('mAcc','Enter a valid 10-digit mobile number (it starts with 6, 7, 8 or 9).',true);return;}
    if(email&&!EMAIL_RE.test(email)){msg('mAcc','Enter a valid email ID.',true);return;}
    if(!(sb&&uid&&me)){msg('mAcc','Saving needs a signed-in account.',true);return;}
    try{
      var ra=await sb.rpc('save_account',{p_name:name,p_phone:phone,p_email:email});
      if(ra.error)throw ra.error;
      account={name:name,phone:phone,email:email};
      await pollOwn(generation,true);msg('mAcc','Saved.');
    }catch(err){msg('mAcc',friendly(err,'Could not save your details.'),true);}
  });
  $('dlData').onclick=function(){
    if(!uid||!me)return;
    var out={profile:Object.assign({},me),enquiries:desk.enq,classes:desk.cls,students:desk.stu,exported:new Date().toISOString()};
    var url=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));
    var a=el('a');a.href=url;a.download='xhuma-my-data.json';a.click();
    setTimeout(function(){URL.revokeObjectURL(url);},1000);
  };
  $('delAcc').onclick=function(){show('account');$('deleteAccount').focus();};
  function syncNav(){
    $('navTeach').hidden=!me;
    $('navGo').textContent=me?'My dashboard':'I want to teach';
    $('navGo').dataset.go=me?'desk':'teach';
  }

  if(SUPPORT_EMAIL){$('contactP').textContent='For payment or account problems, email '+SUPPORT_EMAIL+'.';}
  setStep(1);
  var h0=(location.hash||'').slice(1),initialHash=h0;
  show(['teach','desk','account'].indexOf(h0)>-1?'home':route(h0));
  render();

  function refreshListings(){
    var documents=new Map(listed.map(function(d){return [d.id,d];}));
    approved=Object.create(null);
    remote=Array.from(documents.values(),function(d){
      approved[d.id]=true;
      return norm(Object.assign({},d.data(),ratingOf(d.id)),d.id,false);
    });
    me=own?norm(Object.assign({},own.data(),ownContact||{},ratingOf(own.id)),own.id,false):null;
    syncNav();pubLabel();render();if(me&&!$('v-desk').hidden)renderDesk();
    if(location.hash.startsWith('#tutor/')){var profile=remote.find(function(t){return t.id===location.hash.slice(7);});if(profile){if(!cur||cur.id!==profile.id||JSON.stringify(cur)!==JSON.stringify(profile))openTutor(profile);}else{cur=null;$('dt').textContent='Tutor profile unavailable.';}}
  }

  /* Tell the Xhuma inbox about a newly submitted profile, once. Runs again on the next visit if it failed. */
  async function notifyTeam(){
    if(!WEB3FORMS_KEY||!own||!own.exists)return false;
    var d=own.data(),c=ownContact||{},em=VISITOR_EMAIL.test(c.email||'')?c.email:'';
    var body={access_key:WEB3FORMS_KEY,subject:'Xhuma: new tutor awaiting approval - '+ct(d.name,60),from_name:'Xhuma website',botcheck:'',
      name:ct(d.name,60),phone:/^[0-9]{10}$/.test(c.phone||'')?c.phone:'',teaches:ct(d.skill,80),category:ct(d.cat,40),mode:ct(d.mode,12),
      price:'Rs '+Number(d.rate||0)+' per '+(UNITS[d.rate_unit]||'hour'),experience_years:String(Number(d.years||0)),area:ct(d.area,60),qualification:ct(d.qual,40)+(d.qinfo?' / '+ct(d.qinfo,100):''),
      availability:d.fullTime?'Full-time, any time':(Array.isArray(d.slots)?d.slots.filter(function(x){return VALID[x];}).join(', '):''),about:ct(d.bio,240),
      contact_details:'Private. Learners reach this tutor through requests on Xhuma.',
      next_step:'Call or email this tutor and take the listing fee. Then open the Supabase page below, choose the table tutors, find the row whose id matches tutor_id, set plan (month, year or founding), then tick paid and save. paid_until fills in by itself and the profile goes online.',
      tutor_id:uid,sign_in_email:curUser?curUser.email:'',open_this_page:CONSOLE_URL};
    if(em)body.email=em;
    var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort();},10000);
    try{
      var r=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:ctl.signal});
      var j=await r.json().catch(function(){return {};});
      return !!(r.ok&&j.success);
    }catch(e){return false;}finally{clearTimeout(tm);}
  }
  var welcoming=false,welcomeTried={};
  /* Asks the server to email the tutor a confirmation. The server checks who is asking and sends only to their own verified address, once. */
  function maybeWelcome(){
    if(welcoming||!own||!own.exists||!uid||!sb||!sb.functions)return;
    var d=own.data();
    if(d.requested!==true||d.welcomed===true||welcomeTried[uid])return;
    var session=generation;welcoming=true;welcomeTried[uid]=true;
    Promise.resolve(sb.functions.invoke('welcome-email')).then(function(r){
      if(r&&!r.error&&session===generation)return pollOwn(session,true);
    }).catch(function(){}).then(function(){welcoming=false;});
  }
  function maybeNotify(){
    if(notifying||!own||!own.exists||!uid)return;
    var d=own.data();
    if(d.paid||d.requested!==true||d.notified===true||!WEB3FORMS_KEY)return;
    var id=uid,session=generation;notifying=true;
    notifyTeam().then(function(ok){
      if(ok&&session===generation)return sb.rpc('mark_notified').then(function(){return pollOwn(session,true);});
    }).catch(function(){});
  }
  var PUBLIC_COLS='id,name,skill,cat,mode,rate,rate_unit,years,area,bio,photo,qual,qinfo,full_time,slots,reply_time,paid,paid_until,verified,verified_until,boost_from,boost_until,created_at';
  function snapOf(o,id){return {exists:true,id:id,data:function(){return o;}};}
  function tutorFromRow(r){
    r=r||{};
    return {name:r.name,skill:r.skill,cat:r.cat,mode:r.mode,rate:r.rate,rateUnit:r.rate_unit,years:r.years,area:r.area,bio:r.bio,photo:r.photo,qual:r.qual,qinfo:r.qinfo,
      fullTime:r.full_time===true,reply:r.reply_time||'',slots:r.slots,requested:r.requested===true,notified:r.notified===true,welcomed:r.welcomed===true,paid:r.paid===true,
      plan:['quarter','year','founding'].indexOf(r.plan)>-1?r.plan:'quarter',boostFrom:r.boost_from?(Date.parse(r.boost_from)||0):0,boostUntil:r.boost_until?(Date.parse(r.boost_until)||0):0,boostRequestedDays:Number(r.boost_requested_days)||0,referredBy:r.referred_by||'',views:Number(r.views)||0,paidUntil:r.paid_until?(Date.parse(r.paid_until)||0):0,verified:r.verified===true,verifiedUntil:r.verified_until?(Date.parse(r.verified_until)||0):0,
      verifyRequested:r.verify_requested===true,renewRequested:r.renew_requested===true,
      created:r.created_at?(Date.parse(r.created_at)||0):0};
  }
  function enqRow(r){
    var o={name:r.name,contact:r.contact,message:r.message,subject:r.subject,preferred:r.preferred,status:r.status,created:Date.parse(r.created_at)||0};
    function done(x){if(x&&x.error)throw x.error;return pollOwn(generation,true);}
    return {id:r.id,data:function(){return o;},ref:{
      update:function(v){return Promise.resolve(sb.rpc('set_enquiry_status',{p_id:r.id,p_status:v.status})).then(done);},
      delete:function(){return Promise.resolve(sb.rpc('delete_enquiry',{p_id:r.id})).then(done);}}};
  }
  /* The public list of approved tutors. Refreshed every minute while the tab is open. */
  async function loadListed(){
    if(!sb)return;
    try{
      var a=await sb.from('tutors').select(PUBLIC_COLS).eq('paid',true).gt('paid_until',new Date().toISOString()).order('created_at',{ascending:false}).limit(500);
      if(a.error)throw a.error;
      var b=await sb.from('tutor_ratings').select('tutor_id,avg,cnt');
      var sig=JSON.stringify([a.data,b.data]);
      if(sig===listSig)return;
      listSig=sig;
      var m=Object.create(null);
      (b.data||[]).forEach(function(r){var n=Number(r.cnt);if(n>0)m[r.tutor_id]={avg:Number(r.avg)||0,n:n};});
      rstat=m;
      listed=(a.data||[]).map(function(r){return snapOf(tutorFromRow(r),r.id);});
      refreshListings();
    }catch(e){if(!listed.length)$('status').textContent='Tutor listings could not be loaded. Please try again.';}
  }
  async function fetchOwn(id,withDesk){
    var q=[
      sb.rpc('my_tutor').maybeSingle(),
      sb.from('contacts').select('phone,email').eq('tutor_id',id).maybeSingle(),
      sb.from('enquiries').select('id,name,contact,message,subject,preferred,status,created_at').eq('tutor_id',id).order('created_at',{ascending:false}).limit(300),
      sb.from('reviews').select('rating,name,text,created_at').eq('tutor_id',id).eq('approved',true).order('created_at',{ascending:false}).limit(200)];
    if(withDesk)q.push(sb.from('desk').select('data').eq('tutor_id',id).maybeSingle());
    var r=await Promise.all(q);
    r.forEach(function(x){if(x.error)throw x.error;});
    return r;
  }
  function applyOwn(r,id,withDesk){
    own=r[0].data?snapOf(tutorFromRow(r[0].data),id):null;
    ownContact=r[1].data||null;
    enquiryRows=(r[2].data||[]).map(enqRow);
    reviewRows=(r[3].data||[]).map(function(x){var o={rating:x.rating,name:x.name,text:x.text,created:Date.parse(x.created_at)||0};return {data:function(){return o;}};});
    if(withDesk){desk=normDesk(r[4].data?r[4].data.data:null);deskLoaded=true;}
    ownSig=JSON.stringify([r[0].data,r[1].data,r[2].data,r[3].data]);
  }
  /* Re-read this tutor's own rows. Runs every 15 seconds while signed in, and straight after any change. */
  async function pollOwn(session,force){
    var id=uid;
    if(!sb||!id||session!==generation)return;
    if(document.hidden&&!force)return;
    try{
      var r=await fetchOwn(id,false);
      if(session!==generation)return;
      var sig=JSON.stringify([r[0].data,r[1].data,r[2].data,r[3].data]);
      if(sig===ownSig&&!force)return;
      applyOwn(r,id,false);
      maybeNotify();maybeWelcome();
      if(payDlg.hasAttribute('open')){if(isPaid())showStatus();}else if(!$('s4').hidden)paintStatus();
      refreshListings();
    }catch(e){}
  }
  async function loadSession(current){
    var session=++generation;
    timers.forEach(function(t){clearInterval(t);});
    timers=[];
    uid=null;own=null;ownContact=null;notifying=false;enquiryRows=[];reviewRows=[];me=null;desk=normDesk(null);deskLoaded=false;ownSig='';
    claiming=false;closePay();
    ['s1','s2','s3'].forEach(function(id){$(id).reset();});
    ['m1','m2','m3','sessionError'].forEach(function(id){$(id).textContent='';});
    ['payBox'].forEach(function(id){$(id).replaceChildren();});
    prefill(norm({},'',false));
    $('s2').reset();
    account={name:'',phone:'',email:''};
    setPhoto('');
    Soft.set($('tTitle'),'Teach on Xhuma');
    authMode(false);
    setStep(1);
    $('session').hidden=!current;
    $('navAccount').hidden=!current;
    $('accountSignIn').hidden=!!current;
    if(!current&&location.hash==='#account')show('home');
    if(!current&&initialHash==='teach'){show('teach');initialHash='';}
    $('authFields').hidden=!!current;
    $('verifyActions').hidden=!current||current.emailVerified;if(current&&!current.emailVerified)$('otpTo').textContent=current.email;
    refreshListings();
    if(!current)return;
    if(!current.emailVerified){msg('m1','Verify your email to continue. Type the 6-digit code we emailed you.');showOtp(current.email);return;}
    var id=current.uid;
    try{
      var r=await fetchOwn(id,true);
      if(session!==generation)return;
      uid=id;
      applyOwn(r,id,true);
      if(own){prefill(norm(Object.assign({},own.data(),ownContact||{}),id,false));}
      setStep(2);
      updateProgress();refreshListings();maybeNotify();maybeWelcome();
      if(initialHash==='teach'){show(me?'desk':'teach');}
      initialHash='';
      timers.push(setInterval(function(){pollOwn(session,false);},15000));
    }catch(e){
      if(session===generation){uid=null;msg('m1','Could not open your tutor profile. Sign out and try again.',true);}
    }
  }

  /* Safety: refuse to start if the secret "service_role" key was pasted by mistake. */
  function keyIsSafe(k){
    if(!k||k.indexOf('PASTE_')===0)return false;
    if(k.indexOf('sb_secret_')===0)return false;
    try{var p=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(p&&p.role&&p.role!=='anon')return false;}catch(e){}
    return true;
  }
  if(window.supabase&&window.supabase.createClient&&keyIsSafe(SUPABASE_KEY)&&(location.protocol==='https:'||location.hostname==='localhost')){
    try{
      sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'xhuma-auth'}});
      loadListed();
      setInterval(function(){if(!document.hidden)loadListed();},60000);
      sb.auth.onAuthStateChange(function(event,session){
        /* Do the work outside this callback: the auth library must not be called from inside it. */
        setTimeout(function(){
          if(event==='TOKEN_REFRESHED')return;
          if(event==='PASSWORD_RECOVERY')openRecovery();
          var u=session&&session.user?session.user:null;
          var next=u?{uid:u.id,email:u.email||'',emailVerified:!!u.email_confirmed_at}:null;
          if(started&&((!next&&!curUser)||(next&&curUser&&next.uid===curUser.uid&&next.emailVerified===curUser.emailVerified)))return;
          curUser=next;started=true;
          $('authFields').disabled=false;
          loadSession(next);
        },0);
      });
    }catch(e){msg('m1','Tutor sign-in could not start.',true);}
  }else{
    msg('m1','Tutor sign-in is unavailable until the site is connected to Supabase (with the public anon key) and hosted over HTTPS.');
    $('status').textContent='Tutor listings are currently unavailable.';
  }
})();