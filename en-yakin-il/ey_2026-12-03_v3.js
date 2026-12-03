/* Kafa Haritası · Türkiye'nin Sınırlarını Sıfırdan Çizdik · ilçe haritası (3 Aralık 2026)
   Dış istek yok: bütün dosyalar bu klasörden. Sayılar veri dosyasından aynen. */
(function () {
  'use strict';
  var V = window.KH_EY, M = V.meta;
  var gomulu = document.documentElement.classList.contains('gomulu');
  var $ = function (id) { return document.getElementById(id); };
  var IL = {}; V.iller.forEach(function (x) { IL[x.plaka] = x; });
  var IC = V.ilceler;

  /* ---------- yardımcılar ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sade(s) {
    return String(s || '').toLocaleLowerCase('tr').replace(/i̇/g, 'i').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o')
      .replace(/ş/g, 's').replace(/ü/g, 'u').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
  }
  function slug(s) { return sade(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function sayi(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function virgul(x, n) { return x.toFixed(n).replace('.', ','); }
  function buyuk(s) { return String(s).toLocaleUpperCase('tr'); }
  function boya(k) { Array.prototype.forEach.call(k.querySelectorAll('[data-renk]'), function (e) { e.style.background = e.getAttribute('data-renk'); }); }
  function ll(p) { return [p[1], p[0]]; } // [boylam, enlem] -> [enlem, boylam]
  var OK = '<svg class="k-ok" viewBox="0 0 34 14" aria-hidden="true"><path d="M1 7h26" stroke="#E0A515" stroke-width="3"/><path d="M24 1.5 33 7l-9 5.5z" fill="#E0A515"/></svg>';
  var KUS = '<svg viewBox="0 0 64 12" aria-hidden="true"><path d="M7 6h50" stroke="#E0A515" stroke-width="3"/><path d="M1 6l8-5v10zM63 6l-8-5v10z" fill="#E0A515"/></svg>';
  var YOL = '<svg viewBox="0 0 64 12" aria-hidden="true"><path d="M8 6h48" stroke="#171717" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M1 6l8-5v10zM63 6l-8-5v10z" fill="#171717"/></svg>';
  var CARPI = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" stroke="#171717" stroke-width="2" stroke-linecap="round"/></svg>';

  /* ---------- sabit metinler ---------- */
  $('sabit').textContent = M.sabit_satir;
  $('atif').innerHTML = esc(M.atif).replace('© OpenStreetMap katkıcıları (ODbL)', '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap katkıcıları</a> (ODbL)') + ' · Komşu ülkeler: Natural Earth';
  var T = M.turkiye;
  $('tr-kutu').innerHTML = '<p class="ad">Türkiye</p><p class="alt">Yeni haritada il değiştiren</p><p class="say">' +
    '<span>toprak <b>%' + Math.round(T.toprak_yuzde) + '</b> (' + sayi(T.toprak_km2) + ' km²)</span>' +
    '<span>yaklaşık <b>' + virgul(T.nufus_il_degistiren_adnks.il_degistiren / 1e6, 1) + ' milyon</b> kişi</span>' +
    '<span><b>' + sayi(T.koy_il_degistiren) + '</b> köy</span></p>';

  /* ---------- harita ---------- */
  var tr = L.latLngBounds([35.75, 25.6], [42.15, 44.85]);
  var harita = L.map('harita', {
    preferCanvas: true, attributionControl: false, zoomSnap: 0.25, zoomDelta: 0.5, maxZoom: 12,
    maxBounds: L.latLngBounds([33.6, 23.0], [44.3, 47.5]), maxBoundsViscosity: 1, wheelPxPerZoomLevel: 90, zoomControl: false
  });
  L.control.zoom({ position: 'topright', zoomInTitle: 'Yakınlaştır', zoomOutTitle: 'Uzaklaştır' }).addTo(harita);
  function turkiyeyeSigdir() { harita.fitBounds(tr, { padding: [4, 4], animate: false }); }
  harita.setMinZoom(Math.min(4.5, harita.getBoundsZoom(tr, false, L.point(8, 8)) - 0.25));
  turkiyeyeSigdir();
  // Seçim çizgisi ayrı katmanda; tıklamaları alttaki il ve ilçelere geçirir (canvas tıklamayı yutmasın)
  var secimPane = harita.createPane('secim'); secimPane.style.zIndex = 640; secimPane.style.pointerEvents = 'none';

  var merkezIsaret = {}, gizliMerkez = null, merkezKatman, bugunKatman, ilceVeri = null, ilceKatman = null, seciliIl = null, seciliIlce = null, secimKatman = L.layerGroup().addTo(harita);
  var popup = L.popup({ className: 'ey-kart', closeButton: false, autoPan: true, autoPanPadding: [16, 16], maxWidth: 340, minWidth: 250, offset: [0, -4] });

  function getir(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  Promise.all([getir('komsu_2026-12-03.json'), getir('il_yeni_2026-12-03.json'), getir('il_bugun_2026-12-03.json')]).then(function (s) {
    // Natural Earth parçası Bölüm 10 çerçevesiyle kırpılı; çerçevenin dışındaki komşu karalar kaba elle çizilmiş düz dolgu
    var KARA = { interactive: false, stroke: false, fillColor: '#E6DCC4', fillOpacity: 1 };
    L.polygon([[41.5, 41.55], [42.15, 41.65], [42.6, 41.45], [43.0, 41.0], [43.6, 39.7], [44.1, 38.9], [44.7, 37.8], [47, 37.5], [47, 52], [41.5, 52]], KARA).addTo(harita);
    L.polygon([[46.5, 41.2], [41.75, 41.2], [41.75, 46.5], [36.2, 46.5], [36.2, 52], [46.5, 52]], KARA).addTo(harita);
    L.polygon([[36.25, 35.95], [35.9, 35.88], [35.4, 35.92], [34.9, 35.88], [34.6, 35.98], [34.2, 35.65], [33.9, 35.5], [33.3, 35.2], [33.0, 35.1], [29, 34.9], [29, 52], [36.25, 52]], KARA).addTo(harita);
    L.polygon([[35.1, 32.27], [35.4, 32.95], [35.36, 33.6], [35.69, 34.6], [35.06, 34.0], [34.98, 34.05], [34.85, 33.6], [34.57, 33.02], [34.75, 32.4]], KARA).addTo(harita);
    L.polygon([[41.98, 28.03], [42.5, 27.5], [43.2, 27.95], [44.2, 28.65], [45.2, 29.7], [46.5, 30.7], [47, 30.7], [47, 18], [36.3, 18], [36.4, 22.4], [37.0, 22.6], [37.9, 23.9], [38.4, 23.6], [39.5, 22.95], [40.55, 23.0], [40.95, 24.4], [40.85, 25.95]], KARA).addTo(harita);
    L.geoJSON(s[0], { interactive: false, style: { fillColor: '#E6DCC4', fillOpacity: 1, stroke: false } }).addTo(harita);
    var yeni = topojson.feature(s[1], s[1].objects.yeni);
    L.geoJSON(yeni, { interactive: false, style: function (f) { return { fillColor: f.properties.renk, fillOpacity: 1, color: f.properties.renk, weight: 0.6, opacity: 1 }; } }).addTo(harita);
    var bugun = topojson.feature(s[2], s[2].objects.bugun);
    bugunKatman = L.geoJSON(bugun, {
      style: { fill: true, fillOpacity: 0, color: '#171717', weight: 1.5, opacity: 1, lineJoin: 'round' },
      onEachFeature: function (f, l) {
        l.on('click', function (e) {
          L.DomEvent.stopPropagation(e);
          // Türkiye görünümündeyken ile yaklaşır; zaten yakınken (bir il açıkken) haritayı oynatmadan tıklanan ilçeyi açar
          if (seciliIl === null || harita.getZoom() < YAKIN) { ilSec(f.properties.plaka, true); return; }
          var pl = f.properties.plaka, ll0 = e.latlng;
          ilSec(pl, false).then(function () { var id = noktadakiIlce(ll0); if (id) ilceSec(id, false, ll0); });
        });
        if (!('ontouchstart' in window)) {
          l.bindTooltip(f.properties.ad, { sticky: true, className: 'ipucu-ad', direction: 'top', offset: [0, -8] });
          l.on('mouseover', function () { if (seciliIl !== f.properties.plaka) l.setStyle({ fillColor: '#171717', fillOpacity: 0.07 }); });
          l.on('mouseout', function () { l.setStyle({ fillOpacity: 0 }); });
        }
      }
    }).addTo(harita);
    // İl merkezleri (yeni haritanın 81 merkezi): yakınken nokta ve ad görünür
    merkezKatman = L.layerGroup();
    V.iller.forEach(function (x) {
      merkezIsaret[x.plaka] = L.circleMarker(ll(x.merkez), { radius: 3.5, weight: 1.5, color: '#FBF6EA', fillColor: '#171717', fillOpacity: 1, interactive: false })
        .bindTooltip(x.ad, { permanent: true, direction: 'right', offset: [5, 0], className: 'merkez-ad' }).addTo(merkezKatman);
    });
    function merkezGoster() { var z = harita.getZoom(); if (z >= YAKIN) { if (!harita.hasLayer(merkezKatman)) merkezKatman.addTo(harita); } else if (harita.hasLayer(merkezKatman)) harita.removeLayer(merkezKatman); }
    harita.on('zoomend', merkezGoster); merkezGoster();
    $('yukleniyor').hidden = true;
    adrestenAc();
  }).catch(function () { $('yukleniyor').textContent = 'Harita yüklenemedi. Sayfayı yenileyin.'; });

  function ilceYukle() {
    if (ilceVeri) return Promise.resolve(ilceVeri);
    return getir('ilce_2026-12-03.json').then(function (t) { ilceVeri = t; return t; });
  }
  // Adı olmayan ya da merkezi bulunamayan küçük parçalar (adacıklar) tıklanmaz; il dolgusunda görünür
  function secilebilir(id) { var x = IC[id]; return !!(x && x.a && (x.m || x.al >= 100)); }

  var YAKIN = 7;
  // Tıklanan noktanın düştüğü ilçe (seçili ilin ilçe katmanında)
  function icinde(pt, halka) {
    var x = pt.lng, y = pt.lat, ic = false;
    for (var i = 0, j = halka.length - 1; i < halka.length; j = i++) {
      var xi = halka[i][0], yi = halka[i][1], xj = halka[j][0], yj = halka[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ic = !ic;
    }
    return ic;
  }
  function noktadakiIlce(pt) {
    var bulunan = null;
    if (ilceKatman) ilceKatman.eachLayer(function (l) {
      if (bulunan || !l.getBounds().contains(pt)) return;
      var g = l.feature.geometry, P = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      P.forEach(function (p) { if (!bulunan && icinde(pt, p[0]) && !p.slice(1).some(function (h) { return icinde(pt, h); })) bulunan = l.feature.properties.id; });
    });
    return bulunan;
  }

  /* ---------- il seçimi ---------- */
  function ilSec(plaka, yaklas) {
    var il = IL[plaka]; if (!il) return Promise.resolve();
    if (seciliIl !== plaka) {
      seciliIl = plaka;
      if (ilceKatman) { harita.removeLayer(ilceKatman); ilceKatman = null; }
      bugunKatman.eachLayer(function (l) { l.setStyle({ weight: l.feature.properties.plaka === plaka ? 2.6 : 1.5 }); });
      ilBilgi(il);
    }
    $('geri').hidden = false;
    if (yaklas) {
      bugunKatman.eachLayer(function (l) { if (l.feature.properties.plaka === plaka) harita.fitBounds(l.getBounds(), { padding: [18, 18], maxZoom: 10 }); });
    }
    return ilceYukle().then(function (t) {
      if (ilceKatman || seciliIl !== plaka) return;
      var obj = t.objects[String(plaka)]; if (!obj) return;
      ilceKatman = L.geoJSON(topojson.feature(t, obj), {
        style: { fill: true, fillColor: '#E0A515', fillOpacity: 0, color: '#171717', weight: 0.8, opacity: 0.6 },
        filter: function (f) { return secilebilir(f.properties.id); },
        onEachFeature: function (f, l) {
          l.on('click', function (e) { L.DomEvent.stopPropagation(e); ilceSec(f.properties.id, false, e.latlng); });
          if (!('ontouchstart' in window)) {
            l.bindTooltip(IC[f.properties.id].a, { sticky: true, className: 'ipucu-ad', direction: 'top', offset: [0, -8] });
            l.on('mouseover', function () { if (seciliIlce !== f.properties.id) l.setStyle({ fillOpacity: 0.28 }); });
            l.on('mouseout', function () { if (seciliIlce !== f.properties.id) l.setStyle({ fillOpacity: 0 }); });
          }
        }
      }).addTo(harita);
    });
  }

  function ilBilgi(il) {
    var k = $('il-bilgi');
    var net = il.alan_net_yuzde === 0 ? 'değişmiyor' : '%' + virgul(Math.abs(il.alan_net_yuzde), 1) + (il.alan_net_yuzde > 0 ? ' büyüyor' : ' küçülüyor');
    k.innerHTML = '<h2><i class="kare" data-renk="' + il.renk + '"></i>' + esc(il.ad) + '</h2>' +
      '<div class="ib"><span>Alan · bugün → yeni</span><b>' + sayi(il.alan_bugun_km2) + ' → ' + sayi(il.alan_yeni_km2) + ' km²</b><i>' + net + '</i></div>' +
      '<div class="ib"><span>Nüfus · bugün → yeni</span><b>' + sayi(il.nufus_bugun) + ' → ' + sayi(il.nufus_yeni) + '</b></div>' +
      '<div class="ib"><span>Köy · bugün → yeni</span><b>' + sayi(il.koy_bugun) + ' → ' + sayi(il.koy_yeni) + '</b></div>' +
      '<div class="ib"><span>İlçe merkezi</span><b>' + il.ilce_merkezi_kaybedilen + ' gider · ' + il.ilce_merkezi_kazanilan + ' gelir</b></div>' +
      '<p class="ipucu">Haritada ilçenize dokunun.</p>';
    boya(k); k.hidden = false;
  }

  /* ---------- ilçe seçimi ---------- */
  function ilceSec(id, arama, tik) {
    var x = IC[id]; if (!x) return;
    var go = seciliIl === x.b && ilceKatman ? Promise.resolve() : ilSec(x.b, false);
    go.then(function () {
      seciliIlce = id;
      secimKatman.clearLayers();
      var katman = null;
      if (ilceKatman) ilceKatman.eachLayer(function (l) {
        var bu = l.feature.properties.id === id;
        l.setStyle({ fillOpacity: bu ? 0.82 : 0, weight: bu ? 2 : 0.8, opacity: bu ? 1 : 0.6 });
        if (bu) { katman = l; l.bringToFront(); }
      });
      var yeni = IL[x.y];
      if (gizliMerkez && gizliMerkez.getTooltip()) gizliMerkez.getTooltip().setOpacity(1);
      gizliMerkez = merkezIsaret[x.y]; if (gizliMerkez && gizliMerkez.getTooltip()) gizliMerkez.getTooltip().setOpacity(0);
      var bas = x.m ? ll(x.m) : (katman ? katman.getBounds().getCenter() : (tik || harita.getCenter()));
      var hedef = ll(yeni.merkez);
      if (x.m) {
        L.polyline([bas, hedef], { pane: 'secim', color: '#FBF6EA', weight: 8.5, opacity: 0.95, lineCap: 'round', interactive: false }).addTo(secimKatman);
        L.polyline([bas, hedef], { pane: 'secim', color: '#E0A515', weight: 5, opacity: 1, lineCap: 'round', interactive: false }).addTo(secimKatman);
        L.polyline([bas, hedef], { pane: 'secim', color: '#171717', weight: 1.4, dashArray: '5 5', opacity: 0.9, interactive: false }).addTo(secimKatman);
        L.circleMarker(bas, { pane: 'secim', radius: 5.5, weight: 2, color: '#FBF6EA', fillColor: '#171717', fillOpacity: 1, interactive: false }).addTo(secimKatman);
      }
      L.circleMarker(hedef, { pane: 'secim', radius: 6.5, weight: 2, color: '#FBF6EA', fillColor: '#171717', fillOpacity: 1, interactive: false })
        .bindTooltip(buyuk(yeni.ad), { permanent: true, direction: 'right', offset: [8, 0], className: 'il-ad-etiket' }).addTo(secimKatman);
      var b = L.latLngBounds([bas, hedef]); if (katman) b.extend(katman.getBounds());
      // Tıklamada harita oynatılmaz; yalnız aramada ve bağlantıda ilçeye gidilir
      if (arama) harita.fitBounds(b, { paddingTopLeft: [30, 230], paddingBottomRight: [30, 30], maxZoom: 10, animate: false });
      popup.setLatLng(bas).setContent(kart(id)).openOn(harita);
      try { history.replaceState(null, '', '?ilce=' + ilceSlug(id)); } catch (e) { /* yok */ }
    });
  }

  function kart(id) {
    var x = IC[id], bu = IL[x.b], ye = IL[x.y];
    var h = '<div class="kart-ic"><div class="kart-ust"><div><p class="k-etiket">İlçe</p><p class="k-ad">' + esc(x.a) + '</p></div>' +
      '<button type="button" class="kapat" aria-label="Kartı kapat">' + CARPI + '</button></div><div class="k-cizgi"></div>' +
      '<div class="k-iller"><div><p class="bas">Bugün</p><p class="k-il"><i class="kare" data-renk="' + bu.renk + '"></i>' + esc(bu.ad) + '</p></div>' + OK +
      '<div><p class="bas">Yeni harita</p><p class="k-il yeni"><i class="kare" data-renk="' + ye.renk + '"></i>' + esc(ye.ad) + '</p></div></div>';
    if (x.bl && x.p.length > 1) h += '<p class="k-pay">Toprakları: ' + x.p.map(function (q) { return '<b>' + esc(IL[q[0]].ad) + '</b> %' + Math.round(q[1]); }).join(' · ') + '</p>';
    if (x.m && x.k != null) {
      h += '<div class="k-olcu"><div class="olcu">' + KUS + '<b>~' + x.k + ' km</b><span>kuş uçuşu</span></div>';
      if (x.yk != null || x.d != null) h += '<div class="olcu">' + YOL + '<b>' + (x.yk != null ? '~' + x.yk + ' km' : '~' + x.d + ' dk') + '</b><span>yolla' + (x.yk != null && x.d != null ? ' · ~' + x.d + ' dk' : '') + '</span></div>';
      h += '</div>';
    }
    if (x.y === x.b) h += '<p class="k-not">Yeni haritada da ' + esc(ye.ad) + '’a bağlı.</p>';
    if (x.o === 'en_buyuk_parca') h += '<p class="k-not">İlçe merkezi haritada bulunamadı; yeni il, ilçenin en büyük parçasına göre.</p>';
    return h + '</div>';
  }
  // Uzun ilçe adı (ör. Mustafakemalpaşa) kartın kapatma düğmesini dışarı itmesin: en uzun sözcük sığana kadar yazıyı küçült
  function adSigdir(p) {
    var k = p.getElement().querySelector('.k-ad'); if (!k) return;
    k.style.removeProperty('font-size');
    for (var i = 0; i < 3 && k.scrollWidth > k.clientWidth + 0.5; i++) {
      var fs = parseFloat(getComputedStyle(k).fontSize);
      k.style.setProperty('font-size', Math.max(14, Math.floor(fs * k.clientWidth / k.scrollWidth * 10) / 10 - 0.2) + 'px');
    }
    // update() içeriği yeniden yazar (renkler ve yazı boyu silinir); yalnız yerleşimi ve konumu yenile
    if (p._updateLayout) { p._updateLayout(); p._updatePosition(); if (p._adjustPan) p._adjustPan(); }
  }
  harita.on('popupopen', function (e) {
    boya(e.popup.getElement()); adSigdir(e.popup);
    var k = e.popup.getElement().querySelector('.kapat');
    if (k) k.addEventListener('click', function () { harita.closePopup(); });
  });
  harita.on('popupclose', function () {
    secimKatman.clearLayers(); seciliIlce = null;
    if (gizliMerkez && gizliMerkez.getTooltip()) gizliMerkez.getTooltip().setOpacity(1); gizliMerkez = null;
    if (ilceKatman) ilceKatman.eachLayer(function (l) { l.setStyle({ fillOpacity: 0, weight: 0.8, opacity: 0.6 }); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') harita.closePopup(); });

  $('geri').addEventListener('click', function () {
    harita.closePopup(); seciliIl = null;
    if (ilceKatman) { harita.removeLayer(ilceKatman); ilceKatman = null; }
    if (bugunKatman) bugunKatman.eachLayer(function (l) { l.setStyle({ weight: 1.5 }); });
    $('il-bilgi').hidden = true; $('geri').hidden = true; turkiyeyeSigdir();
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* yok */ }
  });

  /* ---------- arama ---------- */
  var adlar = {}; Object.keys(IC).forEach(function (id) { var x = IC[id]; if (secilebilir(id)) { var s = slug(x.a); (adlar[s] = adlar[s] || []).push(+id); } });
  function ilceSlug(id) { var x = IC[id], s = slug(x.a); return adlar[s].length > 1 ? s + '-' + slug(IL[x.b].ad) : s; }
  var liste = Object.keys(IC).filter(secilebilir).map(function (id) {
    var x = IC[id]; return { id: +id, ad: x.a, il: IL[x.b].ad, n: sade(x.a).replace(/[^a-z0-9]/g, '') };
  }).sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); });
  var ara = $('ara'), sonuc = $('ara-sonuc'), secIdx = -1, bulunan = [];
  function aramaGoster() {
    var q = sade(ara.value).replace(/[^a-z0-9]/g, '');
    if (!q) { sonuc.hidden = true; ara.setAttribute('aria-expanded', 'false'); return; }
    var bas = [], ic = [];
    liste.forEach(function (r) { var i = r.n.indexOf(q); if (i === 0) bas.push(r); else if (i > 0) ic.push(r); });
    bulunan = bas.concat(ic).slice(0, 8); secIdx = bulunan.length ? 0 : -1;
    sonuc.innerHTML = bulunan.length ? bulunan.map(function (r, i) {
      return '<li role="option" id="s' + i + '" data-id="' + r.id + '" aria-selected="' + (i === secIdx) + '"><b>' + esc(r.ad) + '</b><span>' + esc(r.il) + '</span></li>';
    }).join('') : '<li class="yok">Bulunamadı</li>';
    sonuc.hidden = false; ara.setAttribute('aria-expanded', 'true');
  }
  function aramaSec(id) { sonuc.hidden = true; ara.setAttribute('aria-expanded', 'false'); ara.value = IC[id].a; ara.blur(); ilceSec(id, true); }
  ara.addEventListener('input', aramaGoster);
  ara.addEventListener('focus', function () { if (ara.value) aramaGoster(); });
  ara.addEventListener('keydown', function (e) {
    if (sonuc.hidden || !bulunan.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); secIdx = (secIdx + (e.key === 'ArrowDown' ? 1 : -1) + bulunan.length) % bulunan.length;
      Array.prototype.forEach.call(sonuc.children, function (li, i) { li.setAttribute('aria-selected', String(i === secIdx)); });
    } else if (e.key === 'Enter') { e.preventDefault(); if (secIdx >= 0) aramaSec(bulunan[secIdx].id); }
    else if (e.key === 'Escape') { sonuc.hidden = true; }
  });
  sonuc.addEventListener('mousedown', function (e) { var li = e.target.closest('li[data-id]'); if (li) { e.preventDefault(); aramaSec(+li.getAttribute('data-id')); } });
  document.addEventListener('click', function (e) { if (!e.target.closest('.ara-kutu')) sonuc.hidden = true; });

  /* ---------- bağlantılar: ?ilce=evren, ?ilce=ortakoy-aksaray, ?il=ankara ---------- */
  function adrestenAc() {
    var q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.replace(/^#/, ''));
    var ilce = slug(q.get('ilce') || h.get('ilce') || ''), il = slug(q.get('il') || h.get('il') || '');
    var ilPl = null; V.iller.forEach(function (x) { if (slug(x.ad) === il) ilPl = x.plaka; });
    if (ilce) {
      var ad = adlar[ilce], id = null;
      if (ad) id = ad.length === 1 || !ilPl ? ad.filter(function (i) { return !ilPl || IC[i].b === ilPl; })[0] || ad[0] : ad.filter(function (i) { return IC[i].b === ilPl; })[0];
      else Object.keys(adlar).forEach(function (s) { adlar[s].forEach(function (i) { if (ilceSlug(i) === ilce) id = i; }); });
      if (id) { ilceSec(id, true); return; }
    }
    if (ilPl) ilSec(ilPl, true);
  }
  window.addEventListener('resize', function () { harita.invalidateSize(); });
})();
