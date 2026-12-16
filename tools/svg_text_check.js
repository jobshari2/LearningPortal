/* In-browser lint for inline SVG figures: steps through every figure.anim and
   reports, for each step, text that overlaps other visible text, spills out
   of the box it starts in, or falls outside the SVG.

   Usage: open a page in a browser, paste this file into the console (or eval
   it), and read the returned list. An empty list means no problems found. */
(function () {
  var st = document.createElement('style');
  st.textContent = '.anim *{transition:none!important}';
  document.head.appendChild(st);
  var issues = [];
  var svgs = Array.prototype.slice.call(document.querySelectorAll('figure > svg, figure .anim-stage > svg'));
  function isOff(el, svg) {
    for (var n = el; n && n !== svg; n = n.parentNode) {
      if (n.classList && n.classList.contains('is-off')) return true;
    }
    return false;
  }
  function label(t) { return '"' + t.textContent.trim().slice(0, 34) + '"'; }
  svgs.forEach(function (svg, fi) {
    var fig = svg.closest('figure');
    var heading = (fig.querySelector('.anim-title, figcaption') || {}).textContent || '';
    var name = 'fig ' + (fi + 1) + ' (' + heading.trim().slice(0, 40) + ')';
    var steps = fig.classList.contains('anim') ? Array.prototype.slice.call(fig.querySelectorAll('.anim-dots button')) : [null];
    steps.forEach(function (btn, si) {
      if (btn) btn.click();
      var where = name + (btn ? ' step ' + (si + 1) : '');
      var sr = svg.getBoundingClientRect();
      var texts = Array.prototype.slice.call(svg.querySelectorAll('text')).filter(function (t) {
        return !isOff(t, svg) && t.textContent.trim();
      }).map(function (t) { return { t: t, r: t.getBoundingClientRect() }; });
      var boxes = Array.prototype.slice.call(svg.querySelectorAll('rect')).filter(function (b) {
        return !isOff(b, svg);
      }).map(function (b) { return b.getBoundingClientRect(); }).filter(function (r) { return r.width > 12 && r.height > 12; });
      texts.forEach(function (a, i) {
        var r = a.r;
        if (r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1) {
          issues.push(where + ': outside the SVG ' + label(a.t));
        }
        var px = r.left + 2, py = (r.top + r.bottom) / 2, best = null;
        boxes.forEach(function (b) {
          if (px >= b.left && px <= b.right && py >= b.top && py <= b.bottom && (!best || b.width * b.height < best.width * best.height)) best = b;
        });
        if (best && r.right > best.right + 1.5) issues.push(where + ': spills out of its box by ' + Math.round(r.right - best.right) + 'px ' + label(a.t));
        for (var j = i + 1; j < texts.length; j++) {
          var b2 = texts[j].r;
          var ix = Math.min(r.right, b2.right) - Math.max(r.left, b2.left);
          var iy = Math.min(r.bottom, b2.bottom) - Math.max(r.top, b2.top);
          if (ix > 2 && iy > 2) issues.push(where + ': overlap ' + label(a.t) + ' / ' + label(texts[j].t));
        }
      });
    });
    if (steps[0]) steps[0].click();
  });
  st.parentNode.removeChild(st);
  return issues.filter(function (x, i, arr) { return arr.indexOf(x) === i; });
})();
