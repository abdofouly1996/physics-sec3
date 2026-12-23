var STORE_KEY = 'mnhaj_demo_v1';
var DEFAULTS = {
  settings: { priceOne: null, priceAll: null, freeSeats: 5, vodafone: '', instapay: '', beneficiary: '' },
  requests: []
};
function db(){
  try { var d = JSON.parse(localStorage.getItem(STORE_KEY)); if (d && d.settings) return d; } catch(e){}
  var d = JSON.parse(JSON.stringify(DEFAULTS));
  try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch(e){}
  return d;
}
function save(d){ try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch(e){} }
function freeUsed(d){ return d.requests.filter(function(r){ return r.status === 'approved' && r.free; }).length; }
function freeLeft(d){ return Math.max(0, d.settings.freeSeats - freeUsed(d)); }
