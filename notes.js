/* Xhuma study notes: browse, buy, sell and download. Loaded after app.js, which exposes window.XH.
   Everything is built with textContent (never innerHTML). All rules are enforced again by the database. */
(function(){
  'use strict';
  var XH=window.XH,root=document.getElementById('v-notes');
  if(!XH||!root)return;
  var LEVELS=['School','Class 11-12','College','Competitive exams','Other'];
  var MAX_NOTES=10,MAX_BYTES=5*1024*1024,SITE='https://www.xhuma.in';
  var UPI_RE=/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z][a-zA-Z0-9]{1,31}$/,EMAIL_RE=/^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+([.][A-Za-z0-9-]+)*[.][A-Za-z]{2,}$/;
  var S={member:null,loaded:false,tab:'mine',edit:null,subjects:[],
    b:{q:'',subject:'',level:'',max:'',ver:false,sort:'new',items:[],total:0,busy:false,err:''}};
  var reqId=0,renderId=0;

  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
  function inr(n){return '\u20b9'+Number(n).toLocaleString('en-IN');}
  function priceLabel(n){return n===0?'Free':inr(n);}
  function sb(){return XH.sb();}
  function user(){var u=XH.user();return u&&u.emailVerified?u:null;}
  function btn(text,fn,cls){var b=el('button','btn'+(cls?' '+cls:''),text);b.type='button';if(fn)b.addEventListener('click',fn);return b;}
  function fld(label,input,hint){var d=el('div','field'),l=el('label',null,label);if(!input.id)input.id='nf'+Math.random().toString(36).slice(2,8);l.setAttribute('for',input.id);d.append(l,input);if(hint)d.appendChild(el('span','hint',hint));return d;}
  function input(type,attrs){var i=document.createElement(type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;Object.keys(attrs||{}).forEach(function(k){i.setAttribute(k,attrs[k]);});return i;}
  function select(opts,val){var s=document.createElement('select');opts.forEach(function(o){var x=el('option',null,Array.isArray(o)?o[1]:o);x.value=Array.isArray(o)?o[0]:o;s.appendChild(x);});if(val!=null)s.value=val;return s;}
  function status(cls){var m=el('div','msg'+(cls?' '+cls:''));m.setAttribute('role','status');m.setAttribute('aria-live','polite');return m;}
  function say(m,text,err){m.textContent=text||'';m.className='msg'+(err?' err':'');}
  function fail(e,fallback){if(e&&e.code==='P0001'&&e.message)return e.message;if(e&&e.message&&/^(Too many|You |Enter|Add |Give|Choose|Only |That |Note |Create |Order |This |The |Uploads|Price|Pages|Sign)/.test(e.message))return e.message;return fallback;}
  function copyBtn(text,label){var b=btn(label||'Copy',null,'sm');b.addEventListener('click',function(){
    function done(){b.textContent='Copied';setTimeout(function(){b.textContent=label||'Copy';},1500);}
    try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done,function(){});return;}}catch(e){}
    try{var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();done();}catch(e){}
  });return b;}
  function go(h){if(location.hash.slice(1)===h)render();else location.hash=h;}
  function day(s){var d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});}

  /* calls to the notes-api email/download function */
  async function fnCall(body){
    if(!sb()||!sb().functions)return {ok:false,msg:'Notes are unavailable right now.'};
    try{
      var r=await sb().functions.invoke('notes-api',{body:body});
      if(r.error){
        var m='';try{var j=await r.error.context.json();m=j&&j.error||'';}catch(x){}
        return {ok:false,msg:m||'Something went wrong. Please try again.'};
      }
      return {ok:true,data:r.data||{}};
    }catch(e){return {ok:false,msg:'Could not reach the server. Check your connection and try again.'};}
  }

  /* ---------- account / member ---------- */
  async function loadMember(){
    S.member=null;S.loaded=false;
    var u=user();if(!u||!sb()){S.loaded=true;return;}
    try{var r=await sb().rpc('my_member');if(r.error)throw r.error;S.member=(r.data&&r.data[0])||null;}catch(e){S.member=null;}
    S.loaded=true;
  }
  function syncTeachNotice(){
    var teach=document.getElementById('v-teach'),steps=document.getElementById('steps'),s2=document.getElementById('s2');
    if(!teach||!steps||!s2)return;
    var n=document.getElementById('sellerNotice'),isSeller=!!(S.member&&S.member.kind==='seller'&&user());
    if(!isSeller){if(n)n.remove();s2.inert=false;s2.style.opacity='';return;}
    if(!n){n=el('div','glass panel formbox');n.id='sellerNotice';steps.parentNode.insertBefore(n,steps);}
    n.replaceChildren();
    n.appendChild(el('h3',null,'You have a notes-seller account'));
    n.appendChild(el('p','note','Notes sellers cannot appear in the tutor list unless they upgrade. Upgrading is free and keeps all your notes and orders.'));
    var m=status(),a=el('div','actions');
    a.appendChild(btn('Upgrade to a tutor account (free)',async function(ev){
      var b=ev.currentTarget;b.disabled=true;say(m,'Upgrading\u2026');
      try{var r=await sb().rpc('upgrade_to_tutor');if(r.error)throw r.error;await loadMember();syncTeachNotice();}
      catch(e){say(m,fail(e,'Could not upgrade. Please try again.'),true);b.disabled=false;}
    },'solid'));
    n.append(a,m);s2.inert=true;s2.style.opacity='.45';
  }

  /* ---------- browse ---------- */
  var searchTimer=null;
  async function loadSubjects(){
    if(!sb()||S.subjects.length)return;
    try{var r=await sb().rpc('list_note_subjects');if(!r.error&&r.data){S.subjects=r.data.slice(0,12).map(function(x){return x.subject;});}}catch(e){}
  }
  async function loadNotes(append){
    var b=S.b;if(!sb()){b.err='Notes are unavailable until the site is connected.';paintResults();return;}
    var my=++reqId;b.busy=true;b.err='';paintResults();
    try{
      var r=await sb().rpc('list_notes',{p_q:b.q||null,p_subject:b.subject||null,p_level:b.level||null,p_max_price:b.max===''?null:Number(b.max),p_verified:!!b.ver,p_sort:b.sort,p_limit:24,p_offset:append?b.items.length:0});
      if(my!==reqId)return;
      if(r.error)throw r.error;
      var rows=r.data||[];b.items=append?b.items.concat(rows):rows;b.total=rows.length?Number(rows[0].total):0;
    }catch(e){if(my!==reqId)return;b.err='Notes could not be loaded. Please try again.';}
    b.busy=false;paintResults();
  }
  var resultsBox=null;
  function noteCard(n){
    var c=el('article','ncard');c.tabIndex=0;c.setAttribute('role','link');c.setAttribute('aria-label',n.title+', '+priceLabel(n.price));
    var top=el('div','ntop');top.appendChild(el('span','nprice'+(n.price===0?' free':''),priceLabel(n.price)));
    if(n.sales>0)top.appendChild(el('span','note',n.sales+(n.sales===1?' sale':' sales')));
    c.appendChild(top);
    c.appendChild(el('h3',null,n.title));
    c.appendChild(el('p','nmeta',[n.subject,n.level,n.language].join(' \u00b7 ')));
    if(n.description)c.appendChild(el('p','ndesc',n.description));
    var f=el('div','nfoot');f.appendChild(el('span','nsell',n.seller_name));
    if(n.seller_verified)f.appendChild(el('span','tag','\u2713 Verified'));
    if(n.seller_is_tutor)f.appendChild(el('span','tag soft','Tutor'));
    if(n.pages)f.appendChild(el('span','note',n.pages+' pages'));
    c.appendChild(f);
    function open(){go('note/'+n.id);}
    c.addEventListener('click',open);c.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
    return c;
  }
  function paintResults(){
    if(!resultsBox)return;var b=S.b;resultsBox.replaceChildren();
    if(b.err){resultsBox.appendChild(el('p','note err',b.err));return;}
    var head=el('div','rhead');head.appendChild(el('strong',null,b.busy&&!b.items.length?'Searching\u2026':b.total+(b.total===1?' note':' notes')));resultsBox.appendChild(head);
    if(!b.items.length&&!b.busy){resultsBox.appendChild(el('p','note','No notes match yet. Try fewer filters, or be the first to sell notes on this subject.'));}
    var g=el('div','ngrid');b.items.forEach(function(n){g.appendChild(noteCard(n));});resultsBox.appendChild(g);
    if(b.items.length<b.total){var m=btn(b.busy?'Loading\u2026':'Show more',function(){if(!b.busy)loadNotes(true);});m.disabled=b.busy;resultsBox.appendChild(el('div','actions')).appendChild(m);}
  }
  function resendForm(prefillCode){
    var d=el('details','resend'),sm=el('summary',null,'Already paid? Resend my download link');d.appendChild(sm);
    var f=el('form','formbox');f.noValidate=true;
    var code=input('text',{maxlength:'9',placeholder:'XH-A1B2C3',autocomplete:'off'}),em=input('email',{maxlength:'120',autocomplete:'email'});if(prefillCode)code.value=prefillCode;
    var m=status(),go2=el('button','btn solid','Send me a new link');go2.type='submit';
    f.append(fld('Order code',code,'You saw it when you ordered, and it is in your email.'),fld('Email you ordered with',em),go2,m);
    f.addEventListener('submit',async function(e){
      e.preventDefault();var c=code.value.trim().toUpperCase(),a=em.value.trim().toLowerCase();
      if(!/^XH-[0-9A-F]{6}$/.test(c)){say(m,'Enter your order code, like XH-A1B2C3.',true);return;}
      if(!EMAIL_RE.test(a)){say(m,'Enter the email you used for the order.',true);return;}
      go2.disabled=true;say(m,'Sending\u2026');
      var r=await fnCall({action:'resend',code:c,email:a});go2.disabled=false;
      say(m,r.ok?'If the code and email match a paid order, a new link is on its way. Check Spam too. (Up to 3 resends per order.)':r.msg,!r.ok);
    });
    d.appendChild(f);return d;
  }
  async function renderBrowse(){
    var my=renderId;root.replaceChildren();var b=S.b;
    var h=el('div','nhead');var t=el('div');t.appendChild(el('h2',null,'Study notes'));
    t.appendChild(el('p','sub','Notes written by students and tutors. You pay the seller directly by UPI and get a private download link by email. Xhuma takes no commission.'));
    h.appendChild(t);h.appendChild(btn('Sell your notes',function(){go('sell');},'solid'));root.appendChild(h);
    var bar=el('div','findbar'),sbx=el('div','searchbox'),q=input('search',{placeholder:'Subject, topic or title',autocomplete:'off','aria-label':'Search notes'});q.value=b.q;
    sbx.appendChild(q);bar.appendChild(sbx);root.appendChild(bar);
    q.addEventListener('input',function(){clearTimeout(searchTimer);searchTimer=setTimeout(function(){b.q=q.value.trim().slice(0,60);loadNotes(false);},300);});
    function chipRow(label,items,get,set){
      var w=el('div','nrow');w.appendChild(el('span','lab',label));var c=el('div','chips');
      items.forEach(function(it){var x=el('button','chip',it[1]);x.type='button';x.setAttribute('aria-pressed',String(get()===it[0]));
        x.addEventListener('click',function(){set(it[0]);Array.prototype.forEach.call(c.children,function(y,i){y.setAttribute('aria-pressed',String(items[i][0]===it[0]));});loadNotes(false);});c.appendChild(x);});
      w.appendChild(c);root.appendChild(w);
    }
    var subjectRow=el('div');root.appendChild(subjectRow);
    chipRow('Level',[['','Any level']].concat(LEVELS.map(function(l){return [l,l];})),function(){return b.level;},function(v){b.level=v;});
    chipRow('Price',[['','Any'],['0','Free'],['50','Up to \u20b950'],['100','Up to \u20b9100'],['200','Up to \u20b9200']],function(){return b.max;},function(v){b.max=v;});
    var opt=el('div','nrow');var vl=el('label','check'),vc=input('checkbox');vc.checked=b.ver;vl.append(vc,document.createTextNode(' Verified sellers only'));
    vc.addEventListener('change',function(){b.ver=vc.checked;loadNotes(false);});
    var so=select([['new','Newest'],['popular','Most bought'],['price_low','Price, low to high'],['price_high','Price, high to low']],b.sort);so.setAttribute('aria-label','Sort by');
    so.addEventListener('change',function(){b.sort=so.value;loadNotes(false);});opt.append(vl,so);root.appendChild(opt);
    resultsBox=el('div');root.appendChild(resultsBox);
    root.appendChild(resendForm(''));
    root.appendChild(el('p','note','Notes are uploaded by their sellers. If something looks wrong, open the note and press Report.'));
    paintResults();loadNotes(false);
    await loadSubjects();
    if(my!==renderId||!S.subjects.length)return;
    var w=el('div','nrow');w.appendChild(el('span','lab','Subject'));var c=el('div','chips');
    [['','All subjects']].concat(S.subjects.map(function(x){return [x,x];})).forEach(function(it){
      var x=el('button','chip',it[1]);x.type='button';x.setAttribute('aria-pressed',String(b.subject.toLowerCase()===it[0].toLowerCase()));
      x.addEventListener('click',function(){b.subject=it[0];Array.prototype.forEach.call(c.children,function(y){y.setAttribute('aria-pressed',String(y===x));});loadNotes(false);});c.appendChild(x);});
    w.appendChild(c);subjectRow.appendChild(w);
  }

  /* ---------- one note: details, buy, report ---------- */
  function upiLink(upi,name,amount,code){return 'upi://pay?pa='+encodeURIComponent(upi)+'&pn='+encodeURIComponent(name)+'&am='+encodeURIComponent(String(amount))+'&cu=INR&tn='+encodeURIComponent(code);}
  function paymentCard(n,res,email){
    var c=el('div','glass panel paybox');
    if(res.status==='paid'){
      c.appendChild(el('h3',null,res.existing?'You already have this note':'Your notes are on the way'));
      c.appendChild(el('p',null,res.existing?'This email already bought this note. Use the order code to get a fresh link.':'We emailed the download link to '+email+'. It can take a minute, and may be in Spam.'));
      c.appendChild(el('p','note','Order code: '+res.code));
      var m=status();
      if(res.existing){c.appendChild(btn('Email me a new link',async function(ev){var b=ev.currentTarget;b.disabled=true;say(m,'Sending\u2026');var r=await fnCall({action:'resend',code:res.code,email:email});b.disabled=false;say(m,r.ok?'Done. A new link is on its way.':r.msg,!r.ok);},'solid'));}
      c.appendChild(m);return c;
    }
    c.appendChild(el('h3',null,'Pay '+inr(res.amount)+' to '+res.seller_name));
    var ol=el('ol','nsteps');
    ['Open any UPI app and pay '+inr(res.amount)+' to the UPI ID below.','Write the order code in the payment note, so the seller can match your payment.','When the seller sees your payment and confirms it, we email your private download link to '+email+'.'].forEach(function(x){ol.appendChild(el('li',null,x));});
    c.appendChild(ol);
    var kv=el('div','kvl');
    [['Pay to (UPI ID)',res.upi_id],['Amount',inr(res.amount)],['Order code (put in the note)',res.code]].forEach(function(p){var d=el('div','kv2');d.appendChild(el('span','note',p[0]));var r=el('div','actions');r.appendChild(el('b',null,p[1]));if(p[0]!=='Amount')r.appendChild(copyBtn(p[1]));d.appendChild(r);kv.appendChild(d);});
    c.appendChild(kv);
    if(res.upi_id){var a=el('a','btn solid','Pay in my UPI app');a.href=upiLink(res.upi_id,res.seller_name,res.amount,res.code);a.rel='noopener';c.appendChild(el('div','actions')).appendChild(a);}
    c.appendChild(el('p','note','Xhuma does not handle this payment and cannot refund it. Pay only this amount to this UPI ID, and never share your UPI PIN. The seller usually confirms within a day. Keep your order code: you can ask for the link again with it.'));
    return c;
  }
  function buyPanel(n){
    var p=el('div','glass panel');p.appendChild(el('h3',null,n.price===0?'Get these notes free':'Buy these notes for '+inr(n.price)));
    p.appendChild(el('p','note',n.price===0?'Enter your name and email. We email you a private download link.':'You pay the seller directly by UPI. Enter your name and email first; we show the payment details next, and email your download link once the seller confirms.'));
    var f=el('form');f.noValidate=true;f.className='formbox';
    var nm=input('text',{maxlength:'60',autocomplete:'name'}),em=input('email',{maxlength:'120',autocomplete:'email'}),m=status();
    var go2=el('button','btn solid',n.price===0?'Email me the notes':'Continue to payment');go2.type='submit';
    f.append(fld('Your name',nm),fld('Your email (the link is sent here)',em,'The seller sees your name and email, only to match your payment.'),go2,m);
    f.addEventListener('submit',async function(e){
      e.preventDefault();var name=nm.value.trim(),mail=em.value.trim().toLowerCase();
      if(name.length<2){say(m,'Enter your name.',true);return;}
      if(!EMAIL_RE.test(mail)){say(m,'Enter a valid email ID.',true);return;}
      go2.disabled=true;say(m,'Please wait\u2026');
      try{
        var r=await sb().rpc('place_order',{p_note:n.id,p_name:name,p_email:mail});
        if(r.error)throw r.error;
        var res=r.data;
        var call=null;
        if(res.status==='placed'&&!res.existing)call=fnCall({action:'placed',order_id:res.order_id});
        else if(res.status==='paid'&&!res.existing)call=fnCall({action:'paid',order_id:res.order_id});
        var out=await call;
        var card=paymentCard(n,res,mail);
        if(out&&!out.ok&&res.status==='paid')card.appendChild(el('p','note err','We could not email the link yet. Use "Resend my download link" on the Study notes page with code '+res.code+'.'));
        f.replaceWith(card);p.querySelector('h3').textContent=res.status==='paid'?'Order done':'Order placed';
        p.querySelector('p.note').remove();
      }catch(err){go2.disabled=false;say(m,fail(err,'Could not place the order. Please try again.'),true);}
    });
    p.appendChild(f);return p;
  }
  function reportBox(n){
    var w=el('div','reportbox'),b=btn('Report this note',null,'sm');w.appendChild(b);
    b.addEventListener('click',function(){
      b.remove();var f=el('form','formbox');f.noValidate=true;
      var t=input('textarea',{maxlength:'200',rows:'2',placeholder:'What is wrong? (optional)'}),m=status(),g=el('button','btn solid sm','Send report');g.type='submit';
      f.append(fld('Report this note',t,'Copied books, wrong content, misleading, or anything else that should not be on Xhuma.'),g,m);
      f.addEventListener('submit',async function(e){e.preventDefault();g.disabled=true;say(m,'Sending\u2026');
        try{var r=await sb().rpc('report_note',{p_note:n.id,p_message:t.value.trim().slice(0,200)});if(r.error)throw r.error;say(m,'Thank you. We will look into it. Several reports hide a note automatically.');}
        catch(err){g.disabled=false;say(m,fail(err,'Could not send the report. Please try again.'),true);}});
      w.appendChild(f);
    });
    return w;
  }
  async function renderNote(id){
    var my=renderId;root.replaceChildren();
    var back=btn('\u2190 All notes',function(){go('notes');});root.appendChild(el('div','actions')).appendChild(back);
    var box=el('div','glass panel formbox ndetail');box.appendChild(el('p','note','Loading\u2026'));root.appendChild(box);
    var n=null;
    try{var r=await sb().rpc('list_notes',{p_id:id,p_limit:1});if(r.error)throw r.error;n=r.data&&r.data[0];}catch(e){n=null;}
    if(my!==renderId)return;
    box.replaceChildren();
    if(!n){box.appendChild(el('h2',null,'Note not available'));box.appendChild(el('p','note','It may have been removed, unlisted or hidden after reports.'));return;}
    var tt=el('div','ntop');tt.appendChild(el('span','nprice big'+(n.price===0?' free':''),priceLabel(n.price)));box.appendChild(tt);
    box.appendChild(el('h2',null,n.title));
    box.appendChild(el('p','nmeta',[n.subject,n.level,n.language].join(' \u00b7 ')+(n.pages?' \u00b7 '+n.pages+' pages':'')+' \u00b7 PDF'));
    if(n.description)box.appendChild(el('p','bio',n.description));
    var s=el('div','nfoot'),who=n.seller_is_tutor?el('a','nsell link',n.seller_name):el('span','nsell',n.seller_name);
    if(n.seller_is_tutor)who.href='#tutor/'+n.seller_id;
    s.append(el('span','note','Sold by'),who);
    if(n.seller_verified)s.appendChild(el('span','tag','\u2713 Verified'));
    if(n.seller_is_tutor)s.appendChild(el('span','tag soft','Tutor'));
    if(n.sales>0)s.appendChild(el('span','note',n.sales+(n.sales===1?' buyer':' buyers')));
    box.appendChild(s);
    var u=user();
    if(u&&u.uid===n.seller_id){box.appendChild(el('p','note','This is your note. Share this page to sell it.'));var sa=el('div','actions');sa.append(copyBtn(SITE+'/#note/'+n.id,'Copy share link'),btn('Manage my notes',function(){go('sell');}));box.appendChild(sa);}
    else box.appendChild(buyPanel(n));
    var sh=el('div','actions');if(!(u&&u.uid===n.seller_id)){sh.appendChild(copyBtn(SITE+'/#note/'+n.id,'Copy share link'));}
    sh.appendChild(reportBox(n));box.appendChild(sh);
    root.appendChild(resendForm(''));
  }

  /* ---------- download page (from the emailed link) ---------- */
  function renderGet(token){
    root.replaceChildren();
    var box=el('div','glass panel formbox ndetail');box.appendChild(el('h2',null,'Your notes'));
    box.appendChild(el('p','note','Press the button to download your PDF. This link is private to you. It works for 30 days and up to 10 downloads.'));
    var m=status(),b=btn('Download my PDF',null,'solid');
    b.addEventListener('click',async function(){
      b.disabled=true;say(m,'Preparing your file\u2026');
      var r=await fnCall({action:'download',token:token});
      if(!r.ok||!r.data.url){b.disabled=false;say(m,r.msg||'This link could not be used.',true);return;}
      var a=document.createElement('a');a.href=r.data.url;a.rel='noopener';a.download='';document.body.appendChild(a);a.click();a.remove();
      m.className='msg';m.textContent='Your download should start now. If it did not, ';var l=el('a','link','tap here');l.href=r.data.url;l.rel='noopener';m.append(l,document.createTextNode('. The file link works for 2 minutes; press the button again for a new one.'));
      b.disabled=false;
    });
    box.append(el('div','actions'),m);box.children[2].appendChild(b);
    box.appendChild(el('p','note','Link not working or lost? Ask for a new one below.'));
    root.appendChild(box);root.appendChild(resendForm(''));
    var d=root.querySelector('details');if(d)d.open=true;
  }

  /* ---------- seller area ---------- */
  function needSignIn(){
    root.replaceChildren();var p=el('div','glass panel formbox');
    p.appendChild(el('h2',null,'Sell your notes'));
    p.appendChild(el('p',null,'Selling is free. Create an account, set your UPI ID and upload a PDF. You keep 100% of what buyers pay you, because they pay you directly.'));
    if(XH.user()&&!XH.user().emailVerified)p.appendChild(el('p','note','Please verify your email first. Open the sign-in page and type the 6-digit code we emailed you.'));
    var a=el('div','actions');a.appendChild(btn('Sign in or create an account',function(){XH.setIntent('sell');XH.show('teach');},'solid'));a.appendChild(btn('Back to notes',function(){go('notes');}));
    p.appendChild(a);root.appendChild(p);
  }
  function roleChooser(){
    root.replaceChildren();root.appendChild(el('h2',null,'Sell your notes'));
    root.appendChild(el('p','sub','Choose how you want to use Xhuma. Everything is free.'));
    var g=el('div','grid');
    var a=el('div','glass panel');a.appendChild(el('h3',null,'I only want to sell notes'));a.appendChild(el('p','note','A simple notes account. You will not appear in the tutor list. You can upgrade to a tutor any time, for free.'));
    var f=el('form');f.noValidate=true;f.className='formbox';
    var nm=input('text',{maxlength:'60',autocomplete:'name'}),up=input('text',{maxlength:'80',placeholder:'yourname@bank',autocomplete:'off'}),m=status(),go2=el('button','btn solid','Create my seller account');go2.type='submit';
    f.append(fld('Name shown on your notes',nm),fld('Your UPI ID (optional for now)',up,'Buyers of paid notes pay to this UPI ID. You can add it later.'),go2,m);
    f.addEventListener('submit',async function(e){
      e.preventDefault();var name=nm.value.trim(),upi=up.value.trim();
      if(name.length<2){say(m,'Enter your name.',true);return;}
      if(upi&&!UPI_RE.test(upi)){say(m,'That UPI ID does not look right. It looks like name@bank.',true);return;}
      go2.disabled=true;say(m,'Creating\u2026');
      try{var r=await sb().rpc('become_seller',{p_name:name,p_upi:upi||null});if(r.error)throw r.error;await loadMember();render();}
      catch(err){go2.disabled=false;say(m,fail(err,'Could not create your account. Please try again.'),true);}
    });
    a.appendChild(f);
    var b=el('div','glass panel');b.appendChild(el('h3',null,'I am a tutor'));b.appendChild(el('p','note','Create your free tutor profile first. Tutors can also sell notes, and the Tutor tag on your notes helps buyers trust you.'));
    b.appendChild(el('div','actions')).appendChild(btn('Set up my tutor profile',function(){XH.show('teach');},'solid'));
    g.append(a,b);root.appendChild(g);
  }
  function tabs(){
    var t=el('div','tabs');t.setAttribute('role','tablist');
    [['mine','My notes'],['add',S.edit?'Edit note':'Add a note'],['orders','Orders'],['acct','Account']].forEach(function(x){
      var b=el('button',null,x[1]);b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(S.tab===x[0]));
      b.addEventListener('click',function(){if(x[0]!=='add')S.edit=null;S.tab=x[0];renderSell();});t.appendChild(b);});
    return t;
  }
  async function renderSell(){
    var my=++renderId;
    var u=user();
    if(!u){needSignIn();return;}
    if(!S.loaded){root.replaceChildren(el('p','note','Loading\u2026'));await loadMember();if(my!==renderId)return;}
    if(!S.member){roleChooser();return;}
    root.replaceChildren();
    var h=el('div','nhead'),t=el('div');t.appendChild(el('h2',null,'Sell notes'));
    t.appendChild(el('p','sub','Signed in as '+S.member.display_name+(S.member.kind==='tutor'?' (tutor)':' (notes seller)')+'. Selling is free. Buyers pay you directly.'));
    h.appendChild(t);h.appendChild(btn('See the notes page',function(){go('notes');}));root.appendChild(h);
    root.appendChild(tabs());
    var body=el('div');root.appendChild(body);
    if(S.tab==='mine')await sellMine(body,my);
    else if(S.tab==='add')sellForm(body);
    else if(S.tab==='orders')await sellOrders(body,my);
    else sellAccount(body);
  }
  var STATUS_TXT={draft:'Upload unfinished',live:'Live',unlisted:'Unlisted (hidden by you)',hidden:'Hidden after reports'};
  async function sellMine(body,my){
    var m=status();body.appendChild(m);var box=el('div');body.appendChild(box);
    say(m,'Loading\u2026');var rows=[];
    try{var r=await sb().rpc('my_notes');if(r.error)throw r.error;rows=r.data||[];}catch(e){say(m,'Could not load your notes. Please try again.',true);return;}
    if(my!==renderId)return;say(m,'');
    var top=el('div','rhead');top.appendChild(el('strong',null,rows.length+' of '+MAX_NOTES+' notes used'));top.appendChild(btn('Add a note',function(){S.edit=null;S.tab='add';renderSell();},'solid'));box.appendChild(top);
    if(!rows.length)box.appendChild(el('p','note','You have no notes yet. Add your first one: a PDF up to 5 MB.'));
    rows.forEach(function(n){
      var c=el('div','glass panel nrowcard');
      var hd=el('div','ntop');hd.appendChild(el('b',null,n.title));hd.appendChild(el('span','nprice'+(n.price===0?' free':''),priceLabel(n.price)));c.appendChild(hd);
      c.appendChild(el('p','nmeta',[n.subject,n.level,n.language].join(' \u00b7 ')));
      var info=el('div','nfoot');info.appendChild(el('span','pillst'+(n.status==='live'?' ok':''),STATUS_TXT[n.status]||n.status));
      info.appendChild(el('span','note',n.sales+' sold \u00b7 '+Math.max(1,Math.round(n.size_bytes/1024))+' KB'));
      if(Number(n.open_reports)>0)info.appendChild(el('span','note err',n.open_reports+' report'+(Number(n.open_reports)===1?'':'s')));c.appendChild(info);
      if(n.status==='hidden')c.appendChild(el('p','note','This note was hidden because several people reported it. Write to us if you think it was a mistake.'));
      var a=el('div','actions'),mm=status();
      if(n.status==='live'||n.status==='unlisted'){
        a.appendChild(btn('Edit',function(){S.edit=n;S.tab='add';renderSell();},'sm'));
        a.appendChild(btn(n.status==='live'?'Unlist':'List again',async function(ev){var b=ev.currentTarget;b.disabled=true;
          try{var r=await sb().rpc('set_note_listed',{p_id:n.id,p_listed:n.status!=='live'});if(r.error)throw r.error;renderSell();}catch(e){b.disabled=false;say(mm,fail(e,'Could not change this note.'),true);}},'sm'));
        if(n.status==='live')a.appendChild(copyBtn(SITE+'/#note/'+n.id,'Copy share link'));
      }
      var del=btn('Delete',null,'sm danger');var armed=false;
      del.addEventListener('click',async function(){
        if(!armed){armed=true;del.textContent='Tap again to delete for good';setTimeout(function(){armed=false;del.textContent='Delete';},4000);return;}
        del.disabled=true;say(mm,'Deleting\u2026');
        try{
          var r=await sb().rpc('delete_note',{p_id:n.id});if(r.error)throw r.error;
          if(r.data){try{await sb().storage.from('notes').remove([r.data]);}catch(x){}}
          renderSell();
        }catch(e){del.disabled=false;say(mm,fail(e,'Could not delete this note.'),true);}
      });
      a.appendChild(del);c.append(a,mm);box.appendChild(c);
    });
  }
  function sellForm(body){
    var e=S.edit,isEdit=!!e;
    var f=el('form','glass panel formbox');f.noValidate=true;
    f.appendChild(el('h3',null,isEdit?'Edit note':'Add a note'));
    var title=input('text',{maxlength:'100',placeholder:'Organic chemistry: reactions made simple'}),subject=input('text',{maxlength:'60',placeholder:'Chemistry',list:'nsubj'}),dl=document.createElement('datalist');dl.id='nsubj';
    S.subjects.forEach(function(x){var o=document.createElement('option');o.value=x;dl.appendChild(o);});
    var level=select(LEVELS,'College'),lang=input('text',{maxlength:'30',value:'English'}),pages=input('number',{min:'1',max:'2000',inputmode:'numeric'}),price=input('number',{min:'0',max:'9999',step:'1',inputmode:'numeric',placeholder:'0 for free'});
    var desc=input('textarea',{maxlength:'600',rows:'4',placeholder:'What is covered, who it helps, how it is organised. No phone numbers, emails or links.'});
    var file=input('file',{accept:'application/pdf,.pdf'});
    if(isEdit){title.value=e.title;subject.value=e.subject;level.value=e.level;lang.value=e.language;pages.value=e.pages||'';price.value=e.price;desc.value=e.description;}
    var g=el('div','grid');g.append(fld('Title',title),fld('Subject',subject),fld('Level',level),fld('Language',lang),fld('Pages (optional)',pages),fld('Price in \u20b9 (0 = free, up to 9999)',price,'Set any price you like. Buyers pay you directly; Xhuma takes nothing.'));
    f.append(g,fld('Description',desc),dl);
    if(!isEdit)f.appendChild(fld('PDF file (up to 5 MB)',file,'Only PDF. If yours is bigger, compress it first. Upload only notes you made or have the right to sell.'));
    var m=status(),a=el('div','actions'),go2=el('button','btn solid',isEdit?'Save changes':'Publish note');go2.type='submit';a.appendChild(go2);
    if(isEdit)a.appendChild(btn('Cancel',function(){S.edit=null;S.tab='mine';renderSell();}));
    f.append(a,m);
    f.addEventListener('submit',async function(ev){
      ev.preventDefault();
      var tt=title.value.trim(),sj=subject.value.trim(),pr=price.value.trim(),pg=pages.value.trim();
      if(tt.length<3){say(m,'Give the note a title (at least 3 letters).',true);return;}
      if(sj.length<2){say(m,'Add the subject.',true);return;}
      if(lang.value.trim().length<2){say(m,'Add the language.',true);return;}
      if(pr===''||!/^\d{1,4}$/.test(pr)){say(m,'Enter a price from 0 to 9999 (whole rupees).',true);return;}
      if(pg!==''&&!(/^\d{1,4}$/.test(pg)&&Number(pg)>=1&&Number(pg)<=2000)){say(m,'Pages must be between 1 and 2000, or leave it empty.',true);return;}
      if(Number(pr)>0&&!S.member.upi_id){say(m,'Add your UPI ID in the Account tab first, so buyers know where to pay you.',true);return;}
      var args={p_title:tt,p_subject:sj,p_level:level.value,p_language:lang.value.trim(),p_description:desc.value.trim(),p_pages:pg===''?null:Number(pg),p_price:Number(pr)};
      go2.disabled=true;
      if(isEdit){
        say(m,'Saving\u2026');
        try{var r=await sb().rpc('update_note',Object.assign({p_id:e.id},args));if(r.error)throw r.error;S.edit=null;S.tab='mine';renderSell();}
        catch(err){go2.disabled=false;say(m,fail(err,'Could not save. Please try again.'),true);}
        return;
      }
      var fl=file.files&&file.files[0];
      if(!fl){go2.disabled=false;say(m,'Choose the PDF to upload.',true);return;}
      if(fl.size>MAX_BYTES){go2.disabled=false;say(m,'That PDF is bigger than 5 MB. Compress it and try again.',true);return;}
      if(fl.size<1000){go2.disabled=false;say(m,'That file looks empty.',true);return;}
      try{var head=new Uint8Array(await fl.slice(0,5).arrayBuffer());if(String.fromCharCode.apply(null,head)!=='%PDF-'){go2.disabled=false;say(m,'That file is not a PDF.',true);return;}}
      catch(x){go2.disabled=false;say(m,'That file could not be read.',true);return;}
      var made=null;
      try{
        say(m,'Step 1 of 3: preparing\u2026');
        var c=await sb().rpc('create_note',Object.assign({},args,{p_size:fl.size}));if(c.error)throw c.error;made=c.data;
        say(m,'Step 2 of 3: uploading your PDF\u2026');
        var up=await sb().storage.from('notes').upload(made.path,fl,{contentType:'application/pdf',upsert:false});if(up.error)throw up.error;
        say(m,'Step 3 of 3: publishing\u2026');
        var fin=await sb().rpc('finish_note',{p_id:made.id});if(fin.error)throw fin.error;
        S.tab='mine';renderSell();
      }catch(err){
        if(made){try{await sb().rpc('delete_note',{p_id:made.id});}catch(x){}try{await sb().storage.from('notes').remove([made.path]);}catch(x){}}
        go2.disabled=false;say(m,fail(err,'The upload did not finish. Nothing was published. Please try again.'),true);
      }
    });
    body.appendChild(f);
  }
  async function sellOrders(body,my){
    var m=status();body.appendChild(m);var box=el('div');body.appendChild(box);say(m,'Loading\u2026');
    var rows=[];try{var r=await sb().rpc('my_orders');if(r.error)throw r.error;rows=r.data||[];}catch(e){say(m,'Could not load your orders.',true);return;}
    if(my!==renderId)return;say(m,'');
    box.appendChild(el('p','note','When a buyer pays you by UPI, check the payment (the buyer writes the order code in the payment note) and press "Payment received". We then email them their link. Press it only after the money is in your account.'));
    if(!rows.length)box.appendChild(el('p','note','No orders yet. Share your note links to get your first one.'));
    rows.forEach(function(o){
      var c=el('div','glass panel nrowcard'),hd=el('div','ntop');hd.appendChild(el('b',null,o.note_title));hd.appendChild(el('span','nprice'+(o.amount===0?' free':''),priceLabel(o.amount)));c.appendChild(hd);
      c.appendChild(el('p','nmeta',o.buyer_name+' \u00b7 '+o.buyer_email));
      var info=el('div','nfoot');info.appendChild(el('span','pillst'+(o.status==='paid'?' ok':''),o.status==='placed'?'Waiting for payment':o.status==='paid'?'Paid':'Cancelled'));
      info.appendChild(el('span','note','Code '+o.code+' \u00b7 '+day(o.created_at)));c.appendChild(info);
      var a=el('div','actions'),mm=status();
      if(o.status==='placed'||o.status==='cancelled'){
        var ok=btn(o.status==='placed'?'Payment received':'Mark as paid',null,'sm solid'),armed=false;
        ok.addEventListener('click',async function(){
          if(!armed){armed=true;ok.textContent='Tap again: I received '+inr(o.amount);setTimeout(function(){armed=false;ok.textContent=o.status==='placed'?'Payment received':'Mark as paid';},5000);return;}
          ok.disabled=true;say(mm,'Confirming\u2026');
          try{var r=await sb().rpc('confirm_order',{p_id:o.id});if(r.error)throw r.error;var e2=await fnCall({action:'paid',order_id:o.id});
            say(mm,e2.ok?'Done. The buyer was emailed their link.':'Marked as paid, but the email did not go out. Press "Resend email to buyer".',!e2.ok);
            setTimeout(renderSell,1800);}
          catch(e){ok.disabled=false;say(mm,fail(e,'Could not confirm. Please try again.'),true);}
        });a.appendChild(ok);
        if(o.status==='placed')a.appendChild(btn('Cancel order',async function(ev){var b=ev.currentTarget;b.disabled=true;try{var r=await sb().rpc('cancel_order',{p_id:o.id});if(r.error)throw r.error;renderSell();}catch(e){b.disabled=false;say(mm,fail(e,'Could not cancel.'),true);}},'sm'));
      }
      if(o.status==='paid'&&o.note_id){
        a.appendChild(btn('Resend email to buyer',async function(ev){var b=ev.currentTarget;b.disabled=true;say(mm,'Sending\u2026');var r=await fnCall({action:'paid',order_id:o.id});b.disabled=false;
          say(mm,r.ok&&r.data.sent?'Sent.':(r.ok?'The link was already emailed. The buyer can ask for a new one with code '+o.code+'.':r.msg),!r.ok);},'sm'));
      }
      c.append(a,mm);box.appendChild(c);
    });
  }
  function sellAccount(body){
    var mb=S.member,isTutor=mb.kind==='tutor';
    var f=el('form','glass panel formbox');f.noValidate=true;f.appendChild(el('h3',null,'Your seller details'));
    var nm=input('text',{maxlength:'60',autocomplete:'name'}),up=input('text',{maxlength:'80',placeholder:'yourname@bank',autocomplete:'off'});nm.value=mb.display_name;up.value=mb.upi_id||'';
    if(isTutor){nm.disabled=true;}
    f.append(fld(isTutor?'Name (from your tutor profile)':'Name shown on your notes',nm),fld('Your UPI ID',up,'Shown to a buyer only after they place an order for one of your paid notes.'));
    var m=status(),go2=el('button','btn solid','Save');go2.type='submit';f.append(go2,m);
    f.addEventListener('submit',async function(e){
      e.preventDefault();var upi=up.value.trim();
      if(!isTutor&&nm.value.trim().length<2){say(m,'Enter your name.',true);return;}
      if(upi&&!UPI_RE.test(upi)){say(m,'That UPI ID does not look right. It looks like name@bank.',true);return;}
      go2.disabled=true;say(m,'Saving\u2026');
      try{var r=await sb().rpc('save_member',{p_name:nm.value.trim(),p_upi:upi||null});if(r.error)throw r.error;await loadMember();say(m,'Saved.');}
      catch(err){say(m,fail(err,'Could not save. Please try again.'),true);}
      go2.disabled=false;
    });
    body.appendChild(f);
    var v=el('div','glass panel formbox');v.appendChild(el('h3',null,'Verified badge'));
    var on=mb.verified&&mb.verified_until&&new Date(mb.verified_until)>new Date();
    if(isTutor){v.appendChild(el('p','note','Tutors manage the Verified badge in the tutor dashboard, under Account settings. The same badge shows next to your notes.'));v.appendChild(el('div','actions')).appendChild(btn('Open my dashboard',function(){XH.show('desk');}));}
    else if(on){v.appendChild(el('p',null,'\u2713 Verified until '+day(mb.verified_until)+'.'));}
    else if(mb.verify_requested){v.appendChild(el('p','note','Verification requested. We will contact you.'));}
    else{
      v.appendChild(el('p','note','A \u2713 Verified badge shows buyers that we checked who you are. It is the only paid item on Xhuma: \u20b9199 per year, paid directly to us. Never send ID documents through this site; we will tell you how when we contact you.'));
      var vm=status(),vb=btn('Request verification',null,'solid');
      vb.addEventListener('click',async function(){vb.disabled=true;say(vm,'Sending\u2026');
        try{var r=await sb().rpc('request_member_verification');if(r.error)throw r.error;
          var key=String((window.XHUMA||{}).WEB3FORMS_KEY||'');
          if(key){try{await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({access_key:key,subject:'Xhuma: notes seller asked for the Verified badge - '+mb.display_name.slice(0,60),from_name:'Xhuma website',botcheck:'',name:mb.display_name,sign_in_email:(XH.user()||{}).email||'',next_step:'Contact this seller, check ID, take the fee, then in Supabase > members tick verified (verified_until fills in by itself).'})});}catch(x){}}
          await loadMember();say(vm,'Requested. We will contact you.');}
        catch(e){vb.disabled=false;say(vm,fail(e,'Could not send. Please try again.'),true);}});
      v.append(el('div','actions'),vm);v.children[2].appendChild(vb);
    }
    body.appendChild(v);
    if(!isTutor){
      var t=el('div','glass panel formbox');t.appendChild(el('h3',null,'Become a tutor too'));
      t.appendChild(el('p','note','Want to appear in the tutor list and get learner requests? Upgrading is free. Your notes and orders stay as they are.'));
      var tm=status(),tb=btn('Upgrade to a tutor account (free)',null,'solid');
      tb.addEventListener('click',async function(){tb.disabled=true;say(tm,'Upgrading\u2026');try{var r=await sb().rpc('upgrade_to_tutor');if(r.error)throw r.error;await loadMember();XH.show('teach');}catch(e){tb.disabled=false;say(tm,fail(e,'Could not upgrade.'),true);}});
      t.append(el('div','actions'),tm);t.children[2].appendChild(tb);body.appendChild(t);
    }
  }

  /* ---------- router ---------- */
  function render(){
    renderId++;
    var h=location.hash.slice(1),m;
    if(h==='sell')renderSell();
    else if((m=/^note\/([A-Za-z0-9_-]+)$/.exec(h)))renderNote(m[1]);
    else if((m=/^get\/([0-9a-f]{64})$/.exec(h)))renderGet(m[1]);
    else if(/^get\//.test(h)){root.replaceChildren();var p=el('div','glass panel formbox');p.appendChild(el('h2',null,'This link is not valid'));p.appendChild(el('p','note','Open the link from your email again, or ask for a new one below.'));root.appendChild(p);root.appendChild(resendForm(''));}
    else renderBrowse();
  }
  window.addEventListener('xhuma:view',function(e){
    var v=e.detail&&e.detail.view;
    if(v==='notes')render();
    if(v==='teach')syncTeachNotice();
  });
  window.addEventListener('xhuma:session',async function(){
    S.member=null;S.loaded=false;S.edit=null;S.tab='mine';
    await loadMember();syncTeachNotice();
    if(!root.hidden&&/^(sell)$/.test(location.hash.slice(1)))render();
  });
  window.XN={
    beforeDelete:async function(){
      if(!sb())return;var r=await sb().rpc('my_note_paths');
      var paths=(r.data||[]).filter(function(p){return typeof p==='string';});
      for(var i=0;i<paths.length;i+=50){try{await sb().storage.from('notes').remove(paths.slice(i,i+50));}catch(e){}}
    }
  };
  if(!root.hidden)render();
})();
