(function(){
  var $ = function(id){ return document.getElementById(id); };
  function digits(v){ return String(v||'').replace(/[^0-9]/g, ''); }

  function api(payload){
    return fetch(window.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function(r){ return r.json(); });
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
  function bad(id, on){
    var f = $('f-' + id);
    if(f) f.classList.toggle('bad', !!on);
  }

  var S = {};
  function paint(res){
    S = (res && res.settings) ? res.settings : {};
    if(res && res.left !== undefined && S.freeSeats){
      $('freeLine').textContent = 'باقي ' + res.left + ' من ' + S.freeSeats + ' اشتراكات مجانية';
    }
    $('pOne').innerHTML = S.priceOne ? S.priceOne + ' <small>جنيه / شهر</small>' : '<small>السعر من الإعدادات</small>';
    $('pAll').innerHTML = S.priceAll ? S.priceAll + ' <small>جنيه / شهر</small>' : '<small>السعر من الإعدادات</small>';
    if(S.vodafone) $('vf').textContent = S.vodafone;
    if(S.instapay) $('ip').textContent = S.instapay;
    if(S.beneficiary) $('bn').textContent = S.beneficiary;
  }

  api({ action: 'freeSeats' }).then(paint).catch(function(){
    $('freeLine').textContent = 'مش قادرين نجيب بيانات الاشتراك دلوقتي';
  });

  var plans = document.querySelectorAll('.plan');
  Array.prototype.forEach.call(plans, function(p){
    p.addEventListener('click', function(){
      Array.prototype.forEach.call(plans, function(x){ x.classList.remove('sel'); });
      p.classList.add('sel');
      $('pl').value = p.getAttribute('data-plan');
    });
  });

  var form = $('reqForm'), btn = $('sendBtn');
  var errBox = document.createElement('div');
  errBox.className = 'dupe';
  errBox.id = 'reqErr';
  form.appendChild(errBox);

  function showErr(msg){ errBox.textContent = msg; errBox.classList.add('show'); }
  function hideErr(){ errBox.classList.remove('show'); }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    if(btn.disabled) return;
    hideErr();
    $('dupe').classList.remove('show');

    var nm = $('nm').value.trim();
    var ph = digits($('ph').value);
    var tx = digits($('tx').value);
    var okName = nm.replace(/\s/g,'').length >= 3;
    var okPhone = /^01[0-9]{9}$/.test(ph);
    var okTx = tx.length >= 6 && tx.length <= 20;
    bad('nm', !okName); bad('ph', !okPhone); bad('tx', !okTx);
    if(!okName || !okPhone || !okTx){
      var first = document.querySelector('.field.bad input');
      if(first) first.focus();
      return;
    }

    btn.disabled = true;
    btn.textContent = 'بيتبعت...';
    var plan = $('pl').value;

    api({ action: 'request', name: nm, phone: ph, tx: tx, plan: plan })
      .then(function(res){
        if(!res || !res.ok){
          var msg = (res && res.error) ? res.error : 'مش عارفين نسجّل الطلب دلوقتي.';
          if(msg.indexOf('مستخدم') >= 0) $('dupe').classList.add('show');
          else showErr(msg + ' جرّب تاني، ولو المشكلة فضلت كلّمنا على واتساب.');
          return;
        }
        var id = res.requestId;
        $('doneTxt').textContent = 'رقم طلبك #' + id + '. ' + (res.message || 'هنراجع التحويل ونفعّل حسابك في خلال ساعات.');
        var planTxt = plan === 'all' ? 'كل المواد' : 'مادة واحدة';
        var msg = 'طلب رقم #' + id + '\nالاسم: ' + nm + '\nالموبايل: ' + ph +
                  '\nرقم العملية: ' + tx + '\nالباقة: ' + planTxt +
                  '\nصورة التحويل في المرفقات.';
        var waBtn = $('waBtn'), waNote = $('waNote');
        if(S.vodafone){
          waBtn.href = waLink(S.vodafone, msg);
          waBtn.style.display = '';
          waNote.style.display = '';
        } else {
          waBtn.style.display = 'none';
          waNote.textContent = 'رقم الواتساب هيتحدد من الإعدادات.';
          waNote.style.display = '';
        }
        $('done').classList.add('show');
        form.reset();
        $('done').scrollIntoView({behavior:'smooth', block:'center'});
      })
      .catch(function(){
        showErr('مش قادرين نوصل للسيرفر. اتأكد من النت وجرّب تاني.');
      })
      .then(function(){
        btn.disabled = false;
        btn.textContent = 'ابعت الطلب';
      });
  });

  $('nm').addEventListener('input', hideErr);
  $('ph').addEventListener('input', hideErr);
  $('tx').addEventListener('input', hideErr);
})();
