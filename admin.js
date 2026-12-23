(function(){
  var $ = function(id){ return document.getElementById(id); };
  var PW_KEY = 'mnhaj_admin_pw';
  var pw = '';
  try { pw = sessionStorage.getItem(PW_KEY) || ''; } catch(e){ pw = ''; }

  function api(payload){
    payload.password = pw;
    return fetch(window.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function(r){ return r.json(); });
  }

  function keyWith(row, part){
    for(var k in row){
      if(k !== '_row' && k.indexOf(part) >= 0) return k;
    }
    return null;
  }
  function val(row, part){
    var k = keyWith(row, part);
    return k ? row[k] : '';
  }
  function waNumber(phone){
    var p = String(phone || '').replace(/[^0-9]/g, '');
    if(p.indexOf('00') === 0) p = p.slice(2);
    if(p.charAt(0) === '0') p = '20' + p.slice(1);
    return p;
  }
  function waLink(phone, text){
    return 'https://wa.me/' + waNumber(phone) + '?text=' + encodeURIComponent(text);
  }
  function fmtDate(v){
    if(!v) return '';
    try {
      var d = new Date(v);
      if(isNaN(d.getTime())) return String(v);
      return d.toISOString().slice(0,10);
    } catch(e){ return String(v); }
  }

  var DATA = { requests: [], members: [], settings: {}, left: 0 };

  function showGate(msg){
    $('gate').hidden = false;
    $('panel').hidden = true;
    if(msg) { $('gateErr').textContent = msg; $('gateErr').hidden = false; }
  }
  function showPanel(){
    $('gate').hidden = true;
    $('panel').hidden = false;
  }

  function render(){
    var s = DATA.settings || {};
    $('freeLine').textContent = 'باقي ' + DATA.left + ' من ' + (s.freeSeats || 5) + ' اشتراكات مجانية';

    var list = $('list');
    list.innerHTML = '';
    if(!DATA.requests.length){
      list.innerHTML = '<p class="note">مفيش طلبات لسه.</p>';
    }
    DATA.requests.slice().reverse().forEach(function(r){
      var id = val(r, 'الطلب');
      var name = val(r, 'الاسم');
      var phone = val(r, 'الموبايل');
      var tx = val(r, 'العملية');
      var plan = String(val(r, 'الباقة')) === 'all' ? 'كل المواد' : 'مادة واحدة';
      var status = String(val(r, 'الحالة') || '');
      var done = status.indexOf('مفعّل') >= 0;
      var rej = status.indexOf('مرفوض') >= 0;

      var el = document.createElement('div');
      el.className = 'req';
      el.innerHTML =
        '<div class="top"><span class="nm">' + (name || 'بدون اسم') + ' · ' + plan + '</span>' +
        '<span class="st ' + (done ? 'ok' : '') + '">' + (done ? 'مفعّل' : (rej ? 'مرفوض' : 'قيد المراجعة')) + '</span></div>' +
        '<div class="meta2">طلب <span>#' + id + '</span> · <span>' + (phone || '') + '</span><br>رقم العملية <span>' + (tx || '') + '</span> · ' + fmtDate(val(r, 'التاريخ')) + '</div>' +
        ((done || rej) ? '' :
          '<div class="acts">' +
          '<button class="btn primary sm" data-ok="' + id + '">موافق</button>' +
          '<button class="btn ghost sm" data-no="' + id + '">رفض</button>' +
          '<a class="btn ghost sm" target="_blank" rel="noopener" href="' + waLink(phone, 'أهلًا ' + name + '، بخصوص طلبك #' + id + ' على منهج الثانوي — لو التحويل اتبعت ابعتهولي هنا مع رقم العملية.') + '">واتساب</a>' +
          '</div>');
      list.appendChild(el);
    });

    Array.prototype.forEach.call(list.querySelectorAll('[data-ok]'), function(b){
      b.addEventListener('click', function(){
        b.disabled = true; b.textContent = '...';
        api({ action: 'admin_approve', id: b.getAttribute('data-ok') })
          .then(function(res){ if(!res.ok) alert(res.error || 'حصلت مشكلة'); return load(); })
          .catch(function(){ alert('مش قادرين نوصل للسيرفر'); b.disabled = false; b.textContent = 'موافق'; });
      });
    });
    Array.prototype.forEach.call(list.querySelectorAll('[data-no]'), function(b){
      b.addEventListener('click', function(){
        b.disabled = true; b.textContent = '...';
        api({ action: 'admin_reject', id: b.getAttribute('data-no') })
          .then(function(res){ if(!res.ok) alert(res.error || 'حصلت مشكلة'); return load(); })
          .catch(function(){ alert('مش قادرين نوصل للسيرفر'); b.disabled = false; b.textContent = 'رفض'; });
      });
    });

    $('pOne').value = s.priceOne || '';
    $('pAll').value = s.priceAll || '';
    $('vf').value = s.vodafone || '';
    $('ip').value = s.instapay || '';
    $('bn').value = s.beneficiary || '';
    $('fs').value = s.freeSeats || 5;
  }

  function load(){
    return api({ action: 'admin_list' }).then(function(res){
      if(!res || !res.ok){
        var msg = (res && res.error) ? res.error : 'مش عارفين نحمّل البيانات';
        if(msg.indexOf('السر') >= 0){ try { sessionStorage.removeItem(PW_KEY); } catch(e){} pw=''; showGate('كلمة السر غلط.'); return; }
        alert(msg);
        return;
      }
      DATA = { requests: res.requests || [], members: res.members || [], settings: res.settings || {}, left: res.left || 0 };
      showPanel();
      render();
    }).catch(function(){
      showGate('مش قادرين نوصل للسيرفر دلوقتي.');
    });
  }

  $('gateBtn').addEventListener('click', function(){
    pw = $('gatePw').value;
    if(!pw){ showGate('اكتب كلمة السر.'); return; }
    try { sessionStorage.setItem(PW_KEY, pw); } catch(e){}
    $('gateErr').hidden = true;
    load();
  });
  $('gatePw').addEventListener('keydown', function(e){ if(e.key === 'Enter') $('gateBtn').click(); });

  $('saveBtn').addEventListener('click', function(){
    var st = {
      priceOne: $('pOne').value.trim(),
      priceAll: $('pAll').value.trim(),
      vodafone: $('vf').value.trim(),
      instapay: $('ip').value.trim(),
      beneficiary: $('bn').value.trim(),
      freeSeats: $('fs').value.trim()
    };
    $('saveBtn').disabled = true;
    $('saveBtn').textContent = 'بيتحفظ...';
    api({ action: 'admin_saveSettings', settings: st })
      .then(function(res){
        if(!res.ok){ alert(res.error || 'مش عارفين نحفظ'); return; }
        DATA.settings = res.settings || DATA.settings;
        render();
        $('savedNote').hidden = false;
        setTimeout(function(){ $('savedNote').hidden = true; }, 2500);
      })
      .catch(function(){ alert('مش قادرين نوصل للسيرفر'); })
      .then(function(){ $('saveBtn').disabled = false; $('saveBtn').textContent = 'حفظ الإعدادات'; });
  });

  if(pw) load(); else showGate('');
})();
