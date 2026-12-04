/* Kafa Haritası · sayfa kafaharitasi.com içine gömüldüğünde köprü (4 Aralık 2026).
   Sayfanın görünümüne ve sayılarına dokunmaz. Yalnız gömülüyken çalışır:
   - il seçilince adres (#konya) üst sayfaya da yazılır; üst sayfadaki #kilis ilk açılışta buraya geçer;
   - "Paylaş" kafaharitasi.com adresini paylaşır;
   - dış bağlantılar yeni sekmede, kafaharitasi.com bağlantıları üst pencerede açılır. */
(function () {
  var gomulu;
  try { gomulu = window.self !== window.top; } catch (e) { gomulu = true; }
  if (!gomulu) return;
  var UST = /^https:\/\/(www\.)?kafaharitasi\.com$/;
  var can = document.querySelector('link[rel="canonical"]');
  if (can) window.KH_PAYLAS_TEMEL = can.href.split('#')[0];
  function gonder() { try { window.parent.postMessage({ kh: 'hash', h: location.hash }, '*'); } catch (e) { /* yok */ } }
  var rs = history.replaceState;
  history.replaceState = function () { var r = rs.apply(this, arguments); gonder(); return r; };
  window.addEventListener('hashchange', gonder);
  window.addEventListener('message', function (e) {
    if (!UST.test(e.origin)) return;
    var d = e.data;
    if (d && d.kh === 'hash' && typeof d.h === 'string' && /^(#[a-z0-9-]{1,40})?$/.test(d.h) && d.h !== location.hash) location.hash = d.h;
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target) return;
    var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
    if (u.origin === location.origin) return;
    if (UST.test(u.origin)) a.target = '_top';
    else { a.target = '_blank'; a.rel = 'noopener'; }
  }, true);
  try { window.parent.postMessage({ kh: 'hazir', h: location.hash }, '*'); } catch (e) { /* yok */ }
})();
