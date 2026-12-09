/* حصاد — التعامل مع مخزن الإعلانات (Cloudflare Worker أو أي خدمة بنفس المسارات) */
window.Hasad = (function(){
  var base = (window.HASAD_STORE || '').replace(/\/+$/, '');
  function getJSON(url){
    return fetch(url + (url.indexOf('?')>-1?'&':'?') + 't=' + Date.now())
      .then(function(r){ return r.json(); });
  }
  /* ملكية الإعلان: بتتخزن على جهاز صاحبه بس (id + token) */
  var OWN = 'hasad_my_listings';
  function ownAll(){
    try { var a = JSON.parse(localStorage.getItem(OWN) || '[]'); return Array.isArray(a) ? a : []; }
    catch(e){ return []; }
  }
  function ownSave(a){ try { localStorage.setItem(OWN, JSON.stringify(a.slice(-60))); } catch(e){} }
  function ownGet(id){
    var a = ownAll();
    for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
  }
  return {
    has: function(){ return !!base; },
    own: {
      all: ownAll,
      get: ownGet,
      add: function(id, t){
        if (!id || !t) return;
        var a = ownAll().filter(function(x){ return x.id !== id; });
        a.push({ id: id, t: t });
        ownSave(a);
      },
      drop: function(id){ ownSave(ownAll().filter(function(x){ return x.id !== id; })); }
    },
    /* إدارة الإعلان بتوكن صاحبه */
    manageGet: function(id, t){
      if (!base) return Promise.resolve({ ok: false, error: 'no store' });
      return getJSON(base + '/api/manage?id=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(t))
        .then(function(d){ return d || {}; })
        .catch(function(){ return { ok: false, error: 'net' }; });
    },
    manageUpdate: function(id, t, fields){
      if (!base) return Promise.reject(new Error('no store'));
      var body = {};
      for (var k in fields) if (Object.prototype.hasOwnProperty.call(fields, k)) body[k] = fields[k];
      body.action = 'update';
      return fetch(base + '/api/manage?id=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(t),
        {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(body)})
        .then(function(r){ return r.json(); });
    },
    manageDelete: function(id, t){
      if (!base) return Promise.reject(new Error('no store'));
      return fetch(base + '/api/manage?id=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(t),
        {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({action:'delete'})})
        .then(function(r){ return r.json(); });
    },
    /* الإعلانات المنشورة اللي الموقع بيعرضها */
    published: function(){
      if(!base) return Promise.resolve([]);
      return getJSON(base).then(function(d){ return (d && d.listings) || []; }).catch(function(){ return []; });
    },
    /* إرسال إعلان جديد (بيتسجل «منتظر») */
    submit: function(item){
      if(!base) return Promise.reject(new Error('no store'));
      return fetch(base, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(item)})
        .then(function(r){ return r.json(); })
        .then(function(d){ if(!d || !d.ok) throw new Error('submit failed'); return d; });
    },
    /* إعلانات صاحب رقم معيّن (بحالتها) */
    mine: function(phone){
      if(!base) return Promise.resolve([]);
      return getJSON(base + '/api/mine?phone=' + encodeURIComponent(phone))
        .then(function(d){ return (d && d.listings) || []; })
        .catch(function(){ return []; });
    },
    /* الإدارة: كل الإعلانات */
    adminList: function(key){
      return getJSON(base + '/admin?k=' + encodeURIComponent(key))
        .then(function(d){ if(!d || !d.ok) throw new Error('forbidden'); return d.listings || []; });
    },
    /* الإدارة: موافقة / رفض / إرجاع للمنتظر */
    adminSet: function(key, id, action){
      return fetch(base + '/admin?k=' + encodeURIComponent(key), {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({id:id, action:action})})
        .then(function(r){ return r.json(); })
        .then(function(d){ if(!d || !d.ok) throw new Error('action failed'); return d; });
    }
  };
})();
