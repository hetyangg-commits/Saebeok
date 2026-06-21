/* ================================================================
   JS/album.js  ·  앨범 탐색 페이지 전용
   ================================================================
   담당:
   · URL ?album=N 으로 앨범 선택 → renderPage()
   · 히어로 배너 / 트랙 리스트 / 관련 앨범 / 아티스트 카드 렌더
   · 탭 전환 (인기곡 / 관련 앨범 / 아티스트)
   · 트랙·앨범 클릭 → playlist.html / album.html 이동
   ================================================================ */

var currentAlbumIdx = 0;

window.addEventListener('DOMContentLoaded', function () {
  var params = new URLSearchParams(window.location.search);
  currentAlbumIdx = parseInt(params.get('album') || '0');
  renderPage(currentAlbumIdx);

  window.addEventListener('scroll', function () {
    var hdr = document.getElementById('apHeader');
    if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 60);
  });
});


/* ── 페이지 전체 렌더  ── */
function renderPage(idx) {
  var d = ALBUM_DATA[idx]; if (!d) return;

  /* 히어로 배너 */
  document.getElementById('apHeroBg').style.backgroundImage  = 'url(' + d.cover + ')';
  document.getElementById('apHeroCover').src                 = d.cover;
  document.getElementById('apHeroTitle').textContent         = d.title;
  document.getElementById('apHeroMeta').textContent          = d.artist + ' · ' + d.year;
  document.title = d.title + ' — 새벽서랍';

  /* 장르 태그 */
  var tagsEl = document.getElementById('apHeroTags');
  if (tagsEl) tagsEl.innerHTML = d.tags.map(function (t) {
    return '<span class="ap-hero-tag">' + t + '</span>';
  }).join('');

  /* 트랙 리스트  (10곡 전체, tidx → ALL_COVERS[tidx]로 커버 조회) */
  var tl = document.getElementById('apTrackList');
  if (tl) tl.innerHTML = d.tracks.map(function (tr, i) {
    return '<div class="ap-track' + (i === 0 ? ' on' : '') + '" onclick="apSelectTrack(' + i + ',' + tr.tidx + ')">'
      + '<div class="ap-track-num">'    + (i + 1)                + '</div>'
      + '<div class="ap-track-thumb"><img src="' + (ALL_COVERS[tr.tidx] || d.cover) + '" alt="' + tr.t + '"></div>'
      + '<div class="ap-track-info">'
      +   '<div class="ap-track-title">'  + tr.t                 + '</div>'
      +   '<div class="ap-track-artist">' + (tr.artist||d.artist) + '</div>'
      + '</div>'
      + '<div class="ap-track-dur">'   + tr.dur                  + '</div>'
      + '<button class="ap-track-play" onclick="event.stopPropagation();apSelectTrack(' + i + ',' + tr.tidx + ')">▶</button>'
    + '</div>';
  }).join('');

  /* 관련 앨범 */
  var ag = document.getElementById('apAlbumGrid');
  if (ag) ag.innerHTML = d.relAlbums.map(function (ri) {
    var rd = ALBUM_DATA[ri];
    return '<div class="ap-album-card" onclick="goAlbum(' + ri + ')">'
      + '<div class="ap-album-cover"><img src="' + rd.cover + '" alt="' + rd.title + '"></div>'
      + '<div class="ap-album-name">' + rd.title  + '</div>'
      + '<div class="ap-album-year">' + rd.artist + ' · ' + rd.year + '</div>'
    + '</div>';
  }).join('');

  /* 아티스트 정보 */
  var ac = document.getElementById('apArtistCard');
  if (ac) ac.innerHTML =
    '<div class="ap-artist-avatar"><img src="' + d.cover + '" alt="' + d.artist + '"></div>'
    + '<div><div class="ap-artist-name">' + d.artist + '</div>'
    + '<div class="ap-artist-genre">J-Pop · 일본</div>'
    + '<div class="ap-artist-desc">'   + d.artistDesc + '</div>'
    + '<div class="ap-artist-stats">'
    +   '<div class="ap-artist-stat"><div class="sn">' + d.plays     + '</div><div class="sl">재생수</div></div>'
    +   '<div class="ap-artist-stat"><div class="sn">' + d.followers + '</div><div class="sl">팔로워</div></div>'
    +   '<div class="ap-artist-stat"><div class="sn">' + d.albums    + '</div><div class="sl">앨범</div></div>'
    + '</div></div>';

  apTab(document.querySelector('.ap-tab'), 'tab-tracks');
}


/* ── 트랙 선택 → 0.26초 후 playlist.html 이동 ── */
function apSelectTrack(listIdx, playerIdx) {
  document.querySelectorAll('.ap-track').forEach(function (el, i) { el.classList.toggle('on', i === listIdx); });
  setTimeout(function () { window.location.href = 'playlist.html?track=' + playerIdx; }, 260);
}

/* ── 전체 재생 → 첫 번째 트랙 ── */
function goPlaylistAll() {
  window.location.href = 'playlist.html?track=' + ALBUM_DATA[currentAlbumIdx].tracks[0].tidx;
}

/* ── 관련 앨범 클릭 → album.html?album=N ── */
function goAlbum(idx) { window.location.href = 'album.html?album=' + idx; }

/* ── 탭 전환 ── */
function apTab(el, targetId) {
  document.querySelectorAll('.ap-tab').forEach(function (t) { t.classList.remove('on'); });
  if (el) el.classList.add('on');
  ['tab-tracks','tab-albums','tab-artist'].forEach(function (id) {
    var s = document.getElementById(id);
    if (s) s.style.display = id === targetId ? 'block' : 'none';
  });
}
