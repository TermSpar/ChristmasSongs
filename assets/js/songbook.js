/*
 * Weihnachtslieder — builds the whole site from data/songs.json.
 *
 *   index.html            the cover (contents)
 *   index.html#<slug>     one song (melody)
 *   index.html#<slug>-harmony   the same song for women and men, when it has one
 *
 * To add a song, see README.md: nothing in this file needs to change.
 */
(function () {
  "use strict";

  var DATA_URL = "data/songs.json";
  var IMG = "assets/img/";
  var SCORES = "scores/";
  var PHONE = "(max-width: 600px)";

  var app = document.getElementById("app");
  var nav = document.getElementById("tabs");
  var book = null;

  /* ---------------------------------------------------------------- helpers */

  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // The blackletter font has no accented letters: set those in the text face.
  function fraktur(text) {
    return esc(text).replace(/([À-ÿ])/g, '<span class="acc">$1</span>');
  }

  // *word* → <i>word</i>, everything else escaped.
  function italics(text) {
    return esc(text).replace(/\*([^*]+)\*/g, "<i>$1</i>");
  }

  var STAR = (function () {
    var pts = [];
    for (var i = 0; i < 12; i++) {
      var r = i % 2 ? 3.4 : 8, a = Math.PI / 2 + i * Math.PI / 6;
      pts.push((i ? "L" : "M") + (r * Math.cos(a)).toFixed(2) + "," + (-r * Math.sin(a)).toFixed(2));
    }
    return '<svg class="star" viewBox="-10 -10 20 20" aria-hidden="true"><path d="' + pts.join(" ") + 'Z"/></svg>';
  })();

  var DIVIDER = '<div class="divider"><span></span>' + STAR + "<span></span></div>";

  function sheet(extraClass, inner) {
    return '<main class="sheet ' + extraClass + '"><div class="inner">' + inner + "</div></main>";
  }

  /* ---------------------------------------------------------------- tabs */

  function renderTabs(current) {
    var items = ['<li><a href="#"' + (current ? "" : ' aria-current="page"') + ">" + STAR +
                 '<span class="sr">Contents</span></a></li>'];
    book.songs.forEach(function (s) {
      items.push('<li><a href="#' + s.slug + '"' + (current === s.slug ? ' aria-current="page"' : "") + ">" +
                 fraktur(s.tab || s.title) + "</a></li>");
    });
    nav.innerHTML = "<ul>" + items.join("") + "</ul>";
    var active = nav.querySelector('[aria-current="page"]');
    if (active && active.scrollIntoView) active.scrollIntoView({ inline: "center", block: "nearest" });
  }

  /* ---------------------------------------------------------------- cover */

  function renderCover() {
    var toc = book.songs.map(function (s) {
      return '<li><a href="#' + s.slug + '">' + fraktur(s.title) + "</a></li>";
    }).join("");
    var listen = book.playlist ?
      '<p class="listen"><a href="' + esc(book.playlist.url) + '" target="_blank" rel="noopener">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/>' +
      '<path d="M6.5 9.2c3.8-1.1 7.9-.8 11.2 1M7.2 12.4c3.1-.9 6.4-.6 9.2.9M7.9 15.4c2.4-.6 4.9-.4 7 .7"/></svg>' +
      "Listen along: <em>" + esc(book.playlist.label) + "</em> on Spotify</a></p>" : "";
    var pdf = book.pdf ? '<p class="download"><a href="' + esc(book.pdf) + '" download>Download the full songbook (PDF)</a></p>' : "";

    app.innerHTML = sheet("cover",
      '<h1 class="title burgundy">' + fraktur(book.title) + "</h1>" + DIVIDER +
      '<figure class="cover-art"><img src="' + IMG + esc(book.cover.picture) + '" alt="' + esc(book.cover.alt) + '"></figure>' +
      '<ol class="toc">' + toc + "</ol>" + listen + pdf);
    document.title = book.title;
  }

  /* ---------------------------------------------------------------- songs */

  function scoreImage(dir, sc, alt) {
    var img = '<img src="' + dir + esc(sc.src) + '" alt="' + esc(alt) + '">';
    if (!sc.phone) return img;
    return '<picture><source media="' + PHONE + '" srcset="' + dir + esc(sc.phone) + '">' + img + "</picture>";
  }

  function scoreBlock(song, sc) {
    var dir = SCORES + song.slug + "/";
    var alt = "Score: " + (sc.alt || song.title);
    var label = sc.label ? '<p class="score-label">' + esc(sc.label) + "</p>" : "";

    if (sc.lines) {   // a chant cut into separate lines, e.g. line-01.svg … line-20.svg
      var imgs = [];
      for (var n = 1; n <= sc.lines; n++) {
        imgs.push('<img src="' + dir + esc(sc.src.replace("{n}", n < 10 ? "0" + n : n)) + '" alt="">');
      }
      return label + '<div class="score lines" role="img" aria-label="' + esc(alt) + '">' + imgs.join("") + "</div>";
    }
    if (sc.phoneStrips) {   // a picture score: on phones, show it cut into short pieces that stay readable
      var strips = [];
      for (var k = 1; k <= sc.phoneStrips.count; k++) {
        strips.push('<img src="' + dir + esc(sc.phoneStrips.src.replace("{n}", k < 10 ? "0" + k : k)) + '" alt="">');
      }
      return label +
        '<div class="score only-wide"><img src="' + dir + esc(sc.src) + '" alt="' + esc(alt) + '"></div>' +
        '<div class="score only-phone strips" role="img" aria-label="' + esc(alt) + '">' + strips.join("") + "</div>";
    }
    return label + '<div class="score">' + scoreImage(dir, sc, alt) + "</div>";
  }

  function versesBlock(v) {
    if (!v) return "";
    var items = v.lines.map(function (pair, i) {
      return '<li value="' + (v.start + i) + '">' + italics(pair[0]) + "<br>" + italics(pair[1]) + "</li>";
    }).join("");
    var after = v.after ? '<p class="after">' + italics(v.after) + "</p>" : "";
    return '<section class="verses"><ol>' + items + "</ol>" + after + "</section>";
  }

  function creditsBlock(c) {
    if (!c) return "";
    if (c.wordsAndMusic) return '<p class="credits">Words &amp; music: ' + esc(c.wordsAndMusic) + "</p>";
    var parts = [];
    if (c.words) parts.push("Words: " + esc(c.words));
    if (c.music) parts.push("Music: " + esc(c.music));
    return '<p class="credits">' + parts.join(" " + STAR + " ") + "</p>";
  }

  function pagerBlock(i) {
    var prev = book.songs[i - 1], next = book.songs[i + 1];
    return '<nav class="pager" aria-label="Previous and next song">' +
      (prev ? '<a class="prev" href="#' + prev.slug + '">&larr; ' + fraktur(prev.title) + "</a>" : "<span></span>") +
      '<a class="home" href="#" aria-label="Contents">' + STAR + "</a>" +
      (next ? '<a class="next" href="#' + next.slug + '">' + fraktur(next.title) + " &rarr;</a>" : "<span></span>") +
      "</nav>";
  }

  function versionTabs(s, harmony) {
    if (!s.harmony) return "";
    return '<nav class="versions" aria-label="Versions">' +
      '<a href="#' + s.slug + '"' + (harmony ? "" : ' aria-current="page"') + ">Melody</a>" +
      '<a href="#' + s.slug + '-harmony"' + (harmony ? ' aria-current="page"' : "") + ">" + esc(s.harmony.label) + "</a></nav>";
  }

  function droneBlock(s) {
    var d = s.harmony.drone;
    return '<aside class="drone"><img src="' + SCORES + s.slug + "/" + esc(d.src) + '" alt="Drone note: ' + esc(d.pitch) + '">' +
      "<p>" + esc(d.text) + "</p></aside>";
  }

  function renderSong(i, harmony) {
    var s = book.songs[i];
    var v = harmony ? s.harmony : s;
    var picture = s.picture ? '<img class="plate" src="' + IMG + esc(s.picture) + '" alt="">' : "";
    var head =
      '<header class="song-head' + (picture ? " with-picture" : "") + '">' + picture +
      '<div class="heading"><h1 class="title ' + esc(s.color || "burgundy") + '">' + fraktur(s.title) + "</h1>" +
      (s.subtitle ? '<p class="subtitle">' + esc(s.subtitle) + "</p>" : "") + DIVIDER + "</div></header>" +
      versionTabs(s, harmony);
    var body =
      (harmony && v.drone ? droneBlock(s) : "") +
      v.scores.map(function (sc) { return scoreBlock(s, sc); }).join("") +
      (harmony ? "" : versesBlock(s.verses)) +
      (v.note ? '<p class="note">' + esc(v.note) + "</p>" : "") +
      (harmony && (v.verses || s.verses) ? versesBlock(v.verses || s.verses) : "") +
      creditsBlock(s.credits) +
      (s.pdf ? '<p class="download"><a href="' + esc(s.pdf) + '" download>Download this song (PDF)</a></p>' : "");

    app.innerHTML = sheet(s.style || "", head + body) + pagerBlock(i);
    document.title = s.title + (harmony ? " (" + s.harmony.label + ")" : "") + " · " + book.title;
  }

  /* ---------------------------------------------------------------- routing */

  function route() {
    var slug = decodeURIComponent(location.hash.replace(/^#/, ""));
    var harmony = false;
    var i = book.songs.findIndex(function (s) { return s.slug === slug; });
    if (i < 0 && /-harmony$/.test(slug)) {
      slug = slug.replace(/-harmony$/, "");
      i = book.songs.findIndex(function (s) { return s.slug === slug && s.harmony; });
      harmony = i >= 0;
    }
    renderTabs(i < 0 ? null : slug);
    if (i < 0) renderCover(); else renderSong(i, harmony);
    window.scrollTo(0, 0);
  }

  fetch(DATA_URL)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) { book = data; window.addEventListener("hashchange", route); route(); })
    .catch(function () {
      app.innerHTML = sheet("", '<p class="loading">The songbook could not be loaded.</p>');
    });
})();
