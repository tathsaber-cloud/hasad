/* حصاد — قراءة وكتابة الإعلانات من مستند JSON واحد */
window.Hasad = (function(){
  var url = window.HASAD_STORE || '';
  function norm(d){
    if(!d) return {listings:[]};
    if(Array.isArray(d)) return {listings:d};
    if(Array.isArray(d.listings)) return d;
    return {listings:[]};
  }
  function get(){
    if(!url) return Promise.resolve({listings:[]});
    return fetch(url + (url.indexOf('?')>-1?'&':'?') + 't=' + Date.now())
      .then(function(r){ return r.text(); })
      .then(function(t){ try { return norm(JSON.parse(t)); } catch(e){ return {listings:[]}; } });
  }
  function save(doc){
    if(!url) return Promise.reject(new Error('no store'));
    return fetch(url, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(norm(doc))})
      .then(function(r){ if(!r.ok) throw new Error('save failed'); return true; });
  }
  function published(){
    return get().then(function(d){
      return d.listings.filter(function(l){ return l && l.status === 'منشور'; });
    });
  }
  return {get:get, save:save, published:published, has:function(){return !!url;}};
})();
