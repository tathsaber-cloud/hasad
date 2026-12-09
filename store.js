/* حصاد — التعامل مع مخزن الإعلانات (Cloudflare Worker أو أي خدمة بنفس المسارات) */
window.Hasad = (function(){
  var base = (window.HASAD_STORE || '').replace(/\/+$/, '');
  function getJSON(url){
    return fetch(url + (url.indexOf('?')>-1?'&':'?') + 't=' + Date.now())
      .then(function(r){ return r.json(); });
  }
  return {
    has: function(){ return !!base; },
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
