(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = 'IntersectionObserver' in window;

  /* ---- scroll reveal ---- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  reveals.forEach(function(el,i){ el.dataset.i = (i % 6); });
  function show(el){ el.classList.add('in'); }
  if (reduce || !canObserve) {
    reveals.forEach(show);
  } else {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting) {
          e.target.style.transitionDelay = (parseInt(e.target.dataset.i||0,10) * 55) + 'ms';
          show(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function(el){ io.observe(el); });
  }

  /* ---- stat count-up ---- */
  function fmt(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function countUp(el){
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduce || window.__noAnim) { el.textContent = fmt(target) + suffix; return; }
    var start = null, dur = 850;
    function step(t){
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = '0' + suffix;
    requestAnimationFrame(step);
  }
  var nums = [].slice.call(document.querySelectorAll('[data-count]'));
  if (canObserve && !reduce) {
    var io2 = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting) { countUp(e.target); io2.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    nums.forEach(function(el){ io2.observe(el); });
  } else {
    nums.forEach(function(el){ el.textContent = fmt(parseFloat(el.getAttribute('data-count'))||0) + (el.getAttribute('data-suffix')||''); });
  }

  /* ---- governorate filter ---- */
  var list = document.querySelector('.list');
  var bar  = document.querySelector('.filters');
  if (list && bar) {
    var cards = [].slice.call(list.querySelectorAll('.card'));
    var chips = [].slice.call(bar.querySelectorAll('.chip'));
    var sub   = document.getElementById('list-count');
    var empty = document.getElementById('empty');
    chips.forEach(function(chip){
      chip.addEventListener('click', function(){
        if (chip.classList.contains('on')) return;
        chips.forEach(function(c){ c.classList.remove('on'); });
        chip.classList.add('on');
        var gov = chip.getAttribute('data-gov');
        list.classList.add('filtering');
        setTimeout(function(){
          var n = 0;
          cards.forEach(function(c){
            var ok = (!gov || gov === 'all' || c.getAttribute('data-gov') === gov);
            c.style.display = ok ? '' : 'none';
            if (ok) { c.classList.add('in'); n++; }
          });
          if (sub) sub.textContent = n + ' إعلان · مرتبين بالأحدث';
          if (empty) empty.style.display = n ? 'none' : 'block';
          list.classList.remove('filtering');
        }, reduce ? 0 : 165);
      });
    });
  }
})();

/* ---- real filtering: governorate chips + price sort on category pages ---- */
(function(){
  var chips=[].slice.call(document.querySelectorAll('.chip'));
  var cards=[].slice.call(document.querySelectorAll('a.card'));
  if(!chips.length||!cards.length) return;
  var bar=chips[0].parentElement;
  var empty=document.createElement('div');
  empty.className='empty'; empty.style.display='none';
  empty.textContent='مفيش إعلانات في المحافظة دي دلوقتي — جرّب «كل المحافظات».';
  bar.parentNode.insertBefore(empty, bar.nextSibling);

  var order=cards.slice();
  var gov='';
  var priceOf=function(c){
    var m=(c.textContent||'').match(/([\d,]{3,})\s*جنيه/);
    return m?parseInt(m[1].replace(/,/g,''),10):null;
  };
  function apply(){
    var sort=sel?sel.value:'';
    var list=order.filter(function(c){ return !gov || (c.textContent||'').indexOf(gov)>-1; });
    if(sort==='low'||sort==='high'){
      list=list.slice().sort(function(a,b){
        var x=priceOf(a), y=priceOf(b);
        if(x===null&&y===null) return 0;
        if(x===null) return 1; if(y===null) return -1;
        return sort==='low'? x-y : y-x;
      });
    }
    var host=cards[0].parentElement;
    list.forEach(function(c){ host.appendChild(c); });
    cards.forEach(function(c){ c.style.display=list.indexOf(c)>-1?'':'none'; });
    empty.style.display=list.length?'none':'block';
  }
  chips.forEach(function(ch){
    ch.addEventListener('click',function(){
      chips.forEach(function(o){ o.classList.remove('on'); });
      ch.classList.add('on');
      var t=ch.textContent.trim();
      gov=/^كل/.test(t)?'':t;
      apply();
    });
  });
  var sel=document.createElement('select');
  sel.className='sortsel';
  sel.innerHTML='<option value="">الأحدث</option><option value="low">الأرخص أولاً</option><option value="high">الأغلى أولاً</option>';
  sel.addEventListener('change',apply);
  var wrap=document.createElement('div');
  wrap.className='sortwrap';
  wrap.appendChild(sel);
  bar.parentNode.insertBefore(wrap, empty);
  apply();
})();

/* show the section's empty state when there are no published listings */
(function(){
  var e=document.getElementById('empty');
  if(e && !document.querySelector('a.card')) e.style.display='block';
})();

/* ---- render published listings ---- */
(function(){
  function esc(v){ return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function card(l){
    var title = l.details || l.type || 'إعلان';
    var badge = l.type ? '<span class="badge">'+esc(l.type)+'</span>' : '';
    var price = (l.price && Number(l.price)>0) ? '<div class="price-row"><span class="price">'+Number(l.price).toLocaleString('en-US')+' <small>جنيه</small></span></div>' : '';
    var own = (window.Hasad && window.Hasad.own) ? window.Hasad.own.get(l.id) : null;
    var bar = own ? ownerBar(l.id, own.t) : '';
    return '<div class="cardwrap" data-id="'+esc(l.id)+'">'
      + '<a class="card" href="listing.html?id='+encodeURIComponent(l.id)+'"><div class="card-top"><h3>'+esc(title)+'</h3>'+badge+'</div>'
      + '<div class="where"><span>'+esc(l.gov||'')+(l.name?(' — '+esc(l.name)):'')+'</span></div>'+price
      + '<div class="foot"><span class="go">شوف التفاصيل ←</span></div></a>'
      + bar + '</div>';
  }
  function ownerBar(id, t){
    var m = 'manage.html?id=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(t);
    return '<div class="ownerbar">'
      + '<a class="obtn" href="'+m+'">تعديل إعلانك</a>'
      + '<button class="obtn del" type="button" data-own-del="'+esc(id)+'">حذف إعلانك</button></div>';
  }
  window.hasadCard = card;

  document.addEventListener('click', function(ev){
    var b = ev.target.closest ? ev.target.closest('[data-own-del]') : null;
    if (!b) return;
    ev.preventDefault();
    var id = b.getAttribute('data-own-del');
    var own = window.Hasad.own.get(id);
    if (!own) return;
    if (!window.confirm('تحذف الإعلان نهائيًا؟ مش هينفع ترجّعه.')) return;
    b.disabled = true;
    window.Hasad.manageDelete(id, own.t).then(function(d){
      if (d && d.ok) {
        window.Hasad.own.drop(id);
        var w = document.querySelector('.cardwrap[data-id="'+id+'"]');
        if (w) w.remove();
      } else { b.disabled = false; alert('مقدرناش نحذف الإعلان دلوقتي، جرّب تاني.'); }
    }).catch(function(){ b.disabled = false; alert('مقدرناش نحذف الإعلان دلوقتي، جرّب تاني.'); });
  });

  var sec = document.body.getAttribute('data-section');
  var host = document.getElementById('live-list');
  if (sec && host) {
    var MAP = {
      traders:['تجار المحاصيل'],
      tractors:['جرارات ومعدات'],
      pesticides:['أسمدة ومبيدات','شركات المبيدات','شركة مبيدات'],
      shops:['محلات ومستلزمات','محل مستلزمات','بذور وشتلات'],
      ri:['أنظمة الري'],
      engineers:['مهندسين زراعيين','مهندس زراعي']
    };
    var okTypes = MAP[sec] || [];
    window.Hasad.published().then(function(all){
      var arr = all.filter(function(l){
        return String(l.s||'')===sec || okTypes.indexOf(String(l.type||'').trim())>-1;
      });
      if (!arr.length) return;
      host.innerHTML = arr.map(card).join('');
      var e = document.getElementById('empty');
      if (e) e.style.display = 'none';
    });
  }

  var home = document.getElementById('live-index');
  if (home) {
    window.Hasad.published().then(function(all){
      if (!all.length) return;
      home.innerHTML = all.slice(0,4).map(card).join('');
      var e = document.getElementById('empty-home');
      if (e) e.style.display = 'none';
    });
  }
})();
