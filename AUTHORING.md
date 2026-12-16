# Authoring guide

How pages in the Field Guide are written. The guide is organised into
**tracks** (Kubernetes, Security, APIs, System Design, Databases, and any you add later). Each track has a
folder of numbered modules, a track home page at the site root and optional
reference pages. The course map, the single source of truth for navigation,
is the `TRACKS` list at the top of `assets/js/site.js`.

| Track | Track home | Modules | Course map in site.js | Reference pages |
| --- | --- | --- | --- | --- |
| Kubernetes | `kubernetes.html` | `modules/NN-id.html` | `STAGES`, `MODULES` | `commands.html`, `cncf/*.html` |
| Security | `security.html` | `security/NN-id.html` | `SEC_STAGES`, `SEC_MODULES` | `security/toolkit.html` |
| APIs | `apis.html` | `apis/NN-id.html` | `API_STAGES`, `API_MODULES` | none yet |
| System Design | `system-design.html` | `system-design/NN-id.html` | `SD_STAGES`, `SD_MODULES` | none yet |
| Databases | `databases.html` | `databases/NN-id.html` | `DB_STAGES`, `DB_MODULES` | `databases/catalog.html` |

`modules/06-pods.html` is the reference implementation for a module: copy its
structure. Security modules follow the same rules plus the extras in
[Security track](#security-track) below.

## Page boilerplate

Every module lives at `FOLDER/NN-id.html`, where `NN-id` matches the entry in
the track's module list in `assets/js/site.js`. Copy the `<head>` from
`06-pods.html` exactly, then change only `<title>` (use `Module title | Track | Field Guide`)
and the meta description. Pages outside the Kubernetes track add
`data-track="ID"` to `<body>`.

```html
<body data-root=".." data-page="module" data-module="ID">
<main id="content">
<article class="doc">
  <header class="plate">
    <p class="plate-num">NN</p>
    <h1>Module title</h1>
    <p class="plate-lede">One or two sentences: what the reader will be able to do.</p>
  </header>
  <p class="lede">Why this topic matters, in two or three sentences.</p>
  ... sections ...
</article>
</main>
<script src="../assets/js/search-index.js"></script>
<script src="../assets/js/site.js"></script>
</body>
```

`site.js` adds the top bar, sidebar, table of contents, plate metadata, copy
buttons, the "mark as done" button and previous/next links. Do not write any
of those by hand.

## Building blocks

| Need | Markup |
| --- | --- |
| Section | `<h2 id="kebab-id">Sentence case title</h2>` (every h2 and h3 needs a unique `id`) |
| Commands to type | `<pre class="shell"><code>...</code></pre>`. Lines starting with `#` are comments and are left out when copying, except inside a heredoc body (`<<'EOF'` … `EOF`), which is copied verbatim. One command per line, or use a trailing `\` to continue. |
| Sample output | `<pre class="output"><code>...</code></pre>` (never mix output into a shell block) |
| YAML manifest | `<pre class="yaml" data-file="name.yaml"><code>...</code></pre>` |
| Other code (Dockerfile, JSON, Go) | `<pre class="code" data-lang="Dockerfile"><code>...</code></pre>` |
| ASCII diagram | `<pre class="diagram">...</pre>`, optionally inside `<figure>` with a `<figcaption>` |
| Note / tip / warning / danger | `<div class="callout">`, `class="callout tip"`, `class="callout warn"`, `class="callout danger"`, starting with `<strong>Short title</strong>` then `<p>` |
| Definitions | `<dl class="terms"><dt>Term</dt><dd>Meaning</dd></dl>` |
| Side-by-side comparison | `<div class="grid-2"><div class="panel"><h4>Title</h4><p>...</p></div>...</div>` |
| Ordinary table | `<table><thead>...</thead><tbody>...</tbody></table>` |
| Hands-on lab | `<section class="lab"><h2 id="lab">Lab: ...</h2><p class="lab-goal">Goal: ...</p><ol class="steps"><li>...</li></ol></section>` |
| Command summary | `<table class="cmds">` with columns Command and What it does; the first cell holds one `<code>` with one command (click-to-copy) |
| Quiz | `<details class="quiz"><summary>Question?</summary><p>Answer.</p></details>` |
| Takeaways | `<ul class="takeaways"><li>...</li></ul>` |
| Link to another module | `<a href="09-services.html">Services</a>` (same folder) |

Escape `<`, `>` and `&` inside `<pre>` as `&lt;`, `&gt;` and `&amp;`.

## Figures and animations

Every module needs at least **two inline SVG figures**, and at least **one of
them must be an animated step-by-step walkthrough** (`figure.anim`). Prefer SVG
over ASCII for every key concept; keep `pre.diagram` for small text sketches
only. `modules/06-pods.html` has three worked examples: copy them.

SVGs are written inline (never as external files) so they follow the light and
dark theme. Use only the shared classes below for colour, never hard-coded
fills or strokes, and never `<style>` blocks inside an SVG.

### Static figure

```html
<figure class="fig framed">
<svg viewBox="0 0 720 300" role="img" aria-labelledby="ID-title ID-desc">
  <title id="ID-title">Short title</title>
  <desc id="ID-desc">One or two sentences describing the picture for screen readers.</desc>
  ...shapes...
</svg>
<figcaption>What the reader should notice.</figcaption>
</figure>
```

### Animated walkthrough (stepper)

```html
<figure class="anim" [data-autoplay] [data-interval="2800"]>
<figcaption class="anim-title">Title shown above the picture</figcaption>
<svg viewBox="0 0 720 260" role="img" aria-labelledby="ID-title">
  <title id="ID-title">...</title>
  <g data-show="2-">...</g>                 visible from step 2 on
  <g data-hl="3">...</g>                    highlighted (yellow glow) in step 3
  <g data-pos="1:0,0;3:180,0">...</g>       slides to x+180 at step 3 (animated)
  <rect class="k-box" data-cls="1:k-ghost;4:k-pod"/>   colour/state change per step
  <text data-text="1:Pending;4:Running">Pending</text>  text change per step
</svg>
<ol class="anim-steps">
  <li>Caption for step 1 (may contain code and links)</li>
  <li>Caption for step 2</li>
</ol>
</figure>
```

Ranges for `data-show` / `data-hl`: `3` (only 3), `2-4`, `3-` (3 onwards),
`-2` (up to 2), `1,4` (list). `data-pos`, `data-cls` and `data-text` take
`step:value` pairs separated by `;` and hold their value until the next
keyframe. A `data-cls` value may hold several classes (`5:k-line-bad k-dash`),
and it can share an element with `data-show` and `data-hl`. Values must
not contain `;`: the parser splits on it, so the text is silently cut short
(write "and" or a comma instead). HTML entities such as `&gt;` are fine: the
browser decodes them before the script reads the value. Colons after the step number are fine. The reader controls the steps with Back / Play / Next. Use
`data-autoplay` only on a module's first, most important walkthrough.

### SVG vocabulary

| Class | Use for |
| --- | --- |
| `k-node` | Worker node / machine outline |
| `k-cp` | Control plane component (API server, scheduler, controllers) |
| `k-box` | Neutral box (users, generic components, phases) |
| `k-ctr` | Container inside a Pod |
| `k-pod` / `k-pod-new` / `k-pod-bad` | Pod: healthy (green) / new version (blue) / failing (red) |
| `k-svc` | Service, Ingress, Gateway, load balancer (yellow) |
| `k-store` | etcd, volumes, disks, registries |
| `k-ghost` | Dashed placeholder (not yet created / deleted) |
| `k-panel` | Background panel |
| `k-line`, `k-line-helm`, `k-line-ok`, `k-line-bad` | Connectors (grey, blue, green, red) |
| `k-line-secret`, `#k-arrow-secret` | Purple connector and arrowhead for secrets and private keys (`k-arrowhead-secret` alone is a solid purple fill) |
| `k-dash` | Dashed connector; `k-flow` animated "marching" dashes for live traffic. Both only add a dash pattern, so pair them with a stroke class (`k-line k-dash`): on their own the line is invisible |
| `k-dot`, `k-dot-helm`, `k-dot-bad` | Small circles, e.g. packets moved with `<animateMotion>`. They are plain fills, so they also work on any shape as a solid colour (paint blobs, pixels) |
| `k-pulse`, `k-spin` | Gentle looping emphasis |
| Arrowheads | `marker-end="url(#k-arrow)"`, `#k-arrow-helm`, `#k-arrow-ok`, `#k-arrow-bad` (defined once per page by site.js) |
| `k-t` (13px), `k-t-sm` (11px), `k-t-lg` (18px heading) | Text; add `k-t-b` bold, `k-t-mono` monospace, `k-t-c` centred, `k-t-e` right-aligned, `k-t-ok` / `k-t-bad` / `k-t-helm` colour |

Layout rules: use a `viewBox` 720 units wide (height as needed, usually
220 to 340); keep 10+ units of padding inside boxes; centre labels with
`k-t-c` at the box's centre x and baseline about 5 units below the centre y;
keep labels short enough to fit their box (at 13px roughly 7 units per
character); never let text overlap lines or other text. Loops such as
`<animateMotion>` and `k-flow` are fine for showing live traffic, but use at
most one or two looping elements per figure.

## Required sections, in this order at the end of each module

1. `<section class="lab">` with a hands-on exercise that works on a local cluster.
2. `<h2 id="commands">Command summary</h2>` followed by `table.cmds`.
3. `<h2 id="check-yourself">Check yourself</h2>` with at least four `details.quiz`.
4. `<h2 id="takeaways">Key takeaways</h2>` with `ul.takeaways`.

## Writing style

- Explain the why before the how. Each concept: what it is, why it exists, how it works, a manifest, the commands, the gotchas.
- Sentence case for headings. Plain, direct language. Second person ("you").
- Use realistic names (`web`, `api`, `shop` namespace) and pinned image tags (`nginx:1.27`, `busybox:1.36`), never `latest`.
- Every `pre.shell` block should be runnable as-is on a practice cluster, with comments that say what each command does.
- Accuracy over breadth: when a feature depends on the Kubernetes version, say which version.

## Checks

```bash
python3 tools/check_pages.py modules/NN-id.html   # lint one page (structure, ids, figures, links)
python3 tools/build_search_index.py               # rebuild the search index after changes
```

`tools/svg_text_check.js` checks figures in a browser: open a page, paste the
file into the developer console, and it steps through every animation and lists
text that overlaps other text, spills out of its box or leaves the SVG. An
empty list means the figures are clean.

## CNCF section pages (`cncf/*.html`)

Each CNCF category page covers a set of projects listed in `CNCF_PAGES` in
`assets/js/site.js` (name, anchor id, maturity). Boilerplate is the same as a
module page, except:

```html
<body data-root=".." data-page="cncf" data-cncf="PAGE-ID">
<main id="content">
<article class="doc">
  <header class="plate">
    <p class="plate-num">OBS</p>   <!-- 2-4 letter stencil code for the category -->
    <h1>Observability, cost and chaos engineering</h1>
    <p class="plate-lede">...</p>
  </header>
  <p class="lede">...</p>
  <h2 id="how-they-fit">How these projects fit together</h2>
  ...an animated figure.anim showing where each project plugs into a cluster...
  ...one <section class="project"> per project, in the order of CNCF_PAGES...
  <h2 id="commands">Command summary</h2>  table.cmds (recommended)
  <h2 id="takeaways">Key takeaways</h2>   ul.takeaways (recommended)
</article>
</main>
```

Every project uses exactly this skeleton (the h2 id must equal the anchor id in
`CNCF_PAGES`; prefix every h3 id with the project id so ids stay unique):

```html
<section class="project">
  <h2 id="prometheus">Prometheus</h2>
  <p class="proj-meta"><span class="badge graduated">Graduated</span><span>Monitoring</span>
    <a href="https://prometheus.io">prometheus.io</a><a href="https://github.com/prometheus/prometheus">Source</a></p>
  <p>What it is, the problem it solves, and why teams reach for it.</p>
  <h3 id="prometheus-how">How it works with Kubernetes</h3>
  <!-- components, CRDs it adds, where it runs (DaemonSet? operator?), a static SVG figure for major projects -->
  <h3 id="prometheus-install">Install it on Kubernetes</h3>
  <!-- pre.shell: Helm / manifests / CLI, plus a verify command -->
  <h3 id="prometheus-integrate">Integrate it with your workloads</h3>
  <!-- pre.yaml / pre.code snippets: the CRDs, annotations, config or client code an app team writes -->
  <div class="mini-project">
    <h3 id="prometheus-project">Mini project: ...</h3>
    <p class="lab-goal">Goal: ... Runs on a local kind cluster in about N minutes.</p>
    <ol class="steps"><li>...</li></ol>
  </div>
  <h3 id="prometheus-when">When to use it, and alternatives</h3>
</section>
```

Badges: `badge graduated`, `badge incubating`, `badge sandbox`. Each page needs
at least two inline SVGs including one `figure.anim`. Check with
`python3 tools/check_pages.py cncf/PAGE-ID.html`.


## Security track

Security modules live in `security/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="security" data-module="ID">
```

Everything in the module rules above applies (plate, lede, sections, lab,
command summary, four or more quizzes, takeaways, two or more SVG figures, at
least one `figure.anim`). The plate is drawn as a vault door automatically.
Differences and extras:

- **General, not platform-specific.** Teach the idea so it applies to any
  stack. Labs run on a laptop with `openssl`, `curl`, `jq`, `ssh`, Python 3 or
  Docker. When Kubernetes has a matching feature, link to it at the end of the
  relevant section (`../modules/18-rbac.html`, `../cncf/supply-chain.html#cert-manager`)
  rather than teaching it again.
- **Easy to learn.** Start every concept with an everyday analogy (a sealed
  envelope, a wax seal, a passport, a hotel key card), then the real mechanism,
  then the commands. Define every acronym the first time it appears. Prefer
  short paragraphs, `dl.terms` for vocabulary and comparison tables for
  "which one do I use" questions.
- **Pictures first.** Aim for three or four figures per module, at least two
  of them animated walkthroughs. Use the icon set below so figures read as
  pictures, not box diagrams.
- **Try it.** Embed the interactive playgrounds listed below where they fit.
- **Ethics.** Attack examples are for understanding defences. Labs attack only
  local, deliberately vulnerable targets, and the page says so.
- **Accuracy.** Name current versions and defaults (TLS 1.3, OpenSSL 3,
  OpenSSH 9, OAuth 2.1 drafts, NIST SP 800-63B, OWASP Top 10 2021 and its 2025
  update where relevant). Never recommend deprecated algorithms except to say
  why they are deprecated.

### Icons for figures

`site.js` defines a set of 24-unit line icons once per page. Place one with
`<use>`, size it with `width`/`height` (32 to 44 is typical) and colour it with
an `i-*` class. Icons have an opaque background, so they sit cleanly on lines.

```html
<use href="#i-key" x="40" y="60" width="36" height="36" class="i-secret"/>
```

| Icon id | Picture | Icon id | Picture |
| --- | --- | --- | --- |
| `i-user` | person | `i-attacker` | masked person (use with `i-bad`) |
| `i-browser` | browser window | `i-phone` | phone (authenticator app) |
| `i-server` | server | `i-db` | database |
| `i-cloud` | cloud | `i-globe` | the internet |
| `i-key` | key | `i-lock` / `i-unlock` | closed / open padlock |
| `i-cert` | certificate with seal | `i-signature` | signature with pen |
| `i-shield` | shield with tick | `i-wall` | firewall |
| `i-token` | ID badge / access token | `i-ticket` | ticket (Kerberos, sessions) |
| `i-doc` | document / message | `i-mail` | envelope |
| `i-hash` | hash / digest | `i-eye` | eavesdropper, monitoring |
| `i-check` / `i-cross` | pass / fail | `i-clock` | expiry, time |
| `i-bug` | vulnerability | `i-terminal` | shell |
| `i-gear` | service, config | `i-package` | software package, image |
| `i-code` | source code, SDK, `</>` | `i-chart` | metrics, analytics |
| `i-plug` | API, integration | `i-bolt` | event, webhook |
| `i-gateway` | API gateway | `i-queue` | queue, topic, message broker |

Colour classes: `i-ink` (default), `i-ok` (green: trusted, valid), `i-bad`
(red: attacker, invalid), `i-helm` (blue: neutral actor), `i-warn` (yellow),
`i-secret` (purple: private keys, secrets), `i-mute` (grey). Icons accept
`data-show`, `data-hl`, `data-pos` and `data-cls` like any other element, so
a lock can turn from `i-bad` to `i-ok` with `data-cls="1:i-bad;3:i-ok"`.

Extra shape classes for security figures: `s-good` (green), `s-bad` (red),
`s-trust` (blue), `s-warn` (yellow), `s-secret` (purple) for boxes;
`s-cipher` for scrambled ciphertext text; `k-t-secret` for purple text.
Convention: **public keys and anything safe to share are green, private keys
and secrets are purple, attackers and failures are red, certificates and
trusted authorities are blue.**

A small worked example (a signed message being verified):

```html
<figure class="anim">
<figcaption class="anim-title">Verifying a signature</figcaption>
<svg viewBox="0 0 720 220" role="img" aria-labelledby="sig-title">
  <title id="sig-title">Alice signs a message and Bob verifies it with her public key</title>
  <use href="#i-user" x="30" y="60" width="44" height="44" class="i-helm"/>
  <text class="k-t k-t-b k-t-c" x="52" y="124">Alice</text>
  <use href="#i-key" x="90" y="70" width="30" height="30" class="i-secret" data-hl="1"/>
  <g data-pos="1:0,0;2:420,0">
    <use href="#i-doc" x="150" y="58" width="44" height="44"/>
    <use href="#i-signature" x="178" y="84" width="24" height="24" class="i-secret" data-show="1-"/>
  </g>
  <use href="#i-check" x="640" y="66" width="36" height="36" class="i-ok" data-show="3"/>
</svg>
<ol class="anim-steps"><li>...</li><li>...</li><li>...</li></ol>
</figure>
```

### Interactive playgrounds

`assets/js/playgrounds.js` turns `<div class="play" data-play="NAME"></div>`
into a small, self-contained interactive widget that runs entirely in the
browser (nothing is sent anywhere). Put a sentence before it saying what to
try. Optional `data-*` attributes set the starting values.

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `encode` | Base64, Base64url, hex and URL encoding, both directions; shows that encoding is not encryption | `data-value` | 02 |
| `hash` | SHA-1/256/384/512 of any text, side by side with a one-character change to show the avalanche effect | `data-value` | 02 |
| `hmac` | HMAC-SHA256 of a message with a shared secret; edit the received copy to see verification fail | `data-message`, `data-secret` | 02, 11 |
| `aes` | AES-256-GCM encrypt and decrypt with a passphrase (PBKDF2); fresh IV each time, tamper detection | `data-value` | 02, 12 |
| `dh` | Diffie-Hellman with small numbers you choose; both sides reach the same secret | `data-p`, `data-g` | 02, 08 |
| `rsa` | Toy RSA: pick two primes, get keys, encrypt, decrypt, sign and verify | `data-p`, `data-q` | 02 |
| `password` | Strength in bits of entropy and time to crack online, against a fast hash and against bcrypt | `data-value` | 03 |
| `totp` | A live authenticator code with the HMAC and truncation steps visible, ticking every 30 seconds | `data-secret` (base32) | 03 |
| `jwt` | Decode a JWT, check its claims and expiry, verify or re-sign it with an HS256 secret | `data-token` | 05, 11 |
| `cert` | A sample X.509 certificate; click any field for an explanation | none | 07, 08 |
| `sqli` | A login form that builds SQL by string concatenation; toggle parameterised queries to fix it | none | 10 |
| `xss` | A comment box rendered with and without output encoding (simulated, nothing executes) | `data-value` | 10 |

### Toolkit page

`security/toolkit.html` uses the same markup as `commands.html`
(`div.filter-bar` with `#cmd-filter`, `section.cat`, `div.scenario`,
`p.related`) with `<body data-root=".." data-page="reference" data-track="security">`.

## APIs track

APIs modules live in `apis/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="apis" data-module="ID">
```

Everything in the module rules and the Security track extras above applies:
plate, lede, sections, lab, command summary, four or more quizzes, takeaways,
three or four figures with at least two `figure.anim` walkthroughs, the icon
set, an everyday analogy before each mechanism, and acronyms defined on first
use. The plate is drawn as a network patch panel automatically.

- **Teach the idea, then show it on real tools.** Modules 01 to 08 and 10 stay
  vendor-neutral; module 09 compares platforms. When the Security track already
  teaches something in depth (OAuth flows, JWT internals, HMAC, the OWASP API
  Top 10), summarise it in a paragraph and link to it
  (`../security/05-oauth-oidc-jwt.html#jwt`) rather than teaching it again.
  Link to the Kubernetes track for gateways in a cluster
  (`../modules/10-ingress-gateway.html`, `../cncf/networking.html#envoy`).
- **One running example.** Every module uses the same fictional shop: an
  orders API at `https://api.shop.example/v1` with customers `alice` and `bob`,
  orders such as `ord_42`, and a partner integration called `acme-logistics`.
- **Labs run on a laptop** with `curl`, `jq`, Python 3.10 or later (standard
  library only, unless a pinned `pip install` is given), Docker, and `kind` for
  the Kubernetes lab. Use these local ports so labs can run side by side: sample
  API `8080`, Kong proxy `8000` and admin API `8001`, Keycloak `8180`, OPA
  `8181`, Prism mock server `4010`. Pin images: `kong:3.9`,
  `quay.io/keycloak/keycloak:26.0`, `openpolicyagent/opa:1.0.0`.
- **Playgrounds** that fit: `jwt` (06, 07), `hmac` (06), `encode` (01).
- **Comments in `pre.shell` go on their own line.** The copy button drops
  whole-line comments, but zsh (the macOS default) passes a trailing
  `# comment` to the command as arguments.
- **Keycloak tokens.** Keycloak 26 access tokens carry `typ: "JWT"` in the
  header and a `typ: "Bearer"` claim, not RFC 9068's `at+jwt`, so labs check
  the claim instead.
- **Accuracy.** Cite current specifications by number: RFC 9110 (HTTP
  semantics), RFC 9111 (caching), RFC 9457 (problem details), RFC 9745
  (`Deprecation` header) and RFC 8594 (`Sunset`), OpenAPI 3.1 and 3.2,
  AsyncAPI 3.0, RFC 6749 and RFC 9700 (OAuth 2.0 and its security best current
  practice; OAuth 2.1 is still a draft), RFC 7636 (PKCE), RFC 9068 (JWT access
  tokens), RFC 8725 (JWT best practices), RFC 8705 (mTLS), RFC 9449 (DPoP),
  RFC 9421 (HTTP message signatures), W3C Trace Context, and the OWASP API
  Security Top 10 2023. Say "draft" for IETF drafts such as the `RateLimit`
  and `Idempotency-Key` headers.

## Adding a new track

1. Add `XXX_STAGES` and `XXX_MODULES` arrays and a `TRACKS` entry in
   `assets/js/site.js` (id, title, home page, folder, icon, colour, a bright
   colour for the hub map, tagline, description, shelves).
2. Add the stage colours as CSS custom properties in `styles.css`.
3. Create the track home page at the root (copy `security.html`, change
   `data-track`, the hero and the overview animation) and the module folder.
4. Register the folder in `TRACK_DIRS` / `TRACK_IDS` in `tools/check_pages.py`
   and in `tools/build_search_index.py`.
5. The hub page, sidebar, search, pager and progress pick the track up
   automatically.

## System Design track

System Design modules live in `system-design/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="system-design" data-module="ID">
```

Everything in the module rules, the Security track extras and the APIs track
extras applies: plate, lede, sections, lab, command summary, four or more
quizzes, takeaways, the icon set, an everyday analogy before each mechanism,
and acronyms defined on first use. The plate is drawn as a blueprint
automatically. On top of that:

- **Pictures carry the module.** Aim for four to six figures per module, at
  least two of them `figure.anim` walkthroughs. Every pattern that has moving
  parts (a cache miss, a failover, a saga, a Raft election, a consistent-hash
  rebalance) gets a stepper. Use `animateMotion` dots (`k-dot`) for live
  traffic, at most one or two loops per figure.
- **Same order for every concept:** analogy, what it is, why it exists, how it
  works (figure), the trade-offs (a table or `grid-2` panels), when to use it,
  and the common mistakes. Every module ends its teaching sections with a
  "Trade-offs at a glance" table before the lab.
- **Teach the idea, then show it on real tools.** Stay vendor-neutral, then
  name the real systems that implement each idea (PostgreSQL, Redis, Kafka,
  Cassandra, DynamoDB, etcd, nginx, HAProxy, Envoy, CloudFront). Link to the
  other tracks instead of teaching their topics again: Kubernetes for
  orchestration (`../modules/16-autoscaling.html`), Security for TLS and
  OAuth (`../security/08-tls-https.html`), APIs for REST design, retries and
  gateways (`../apis/05-reliability-performance.html`).
- **Link between modules by file** (`06-caching.html`). Link to an anchor in
  another module (`06-caching.html#cache-aside`) only when that anchor exists.
- **One running example.** The shop from the APIs track, now seen as a whole
  system: `www.shop.example` (web), `api.shop.example` (API), customers
  `alice` and `bob`, orders such as `ord_42`. Shared numbers, so estimates
  agree across modules:

  | Quantity | Value |
  | --- | --- |
  | Daily active users (DAU) | 10 million |
  | API requests per user per day | 100 (20 page views, about 5 calls each) |
  | Requests per day | 1 billion, so about 11,600 per second on average |
  | Peak multiplier | 3 times the average, so about 35,000 requests per second |
  | Read to write ratio | 100 to 1 |
  | Products in the catalog | 2 million, 10 images each, 500 KB per image (about 10 TB) |
  | Orders | 500,000 a day; about 2 KB per order row (about 1 GB a day) |
  | Flash sale | 10,000 units of one product, 2 million shoppers in the first minute |

- **Labs run on a laptop** with Docker, Python 3.10 or later (standard library
  first; pinned `pip install` in a virtual environment when a client library is
  needed), `curl` and `jq`. The `sqlite3` command-line shell (3.33 or later
  for `-json`) is fine for labs that need a database without Docker. Put every
  container on one Docker network, `docker network create sdlab`, and clean up at the end of each lab. Pin
  images: `nginx:1.27`, `haproxy:3.0`, `redis:7.4`, `postgres:17`,
  `quay.io/coreos/etcd:v3.5.17`, `docker.redpanda.com/redpandadata/redpanda:v24.2.7`,
  `rabbitmq:4.0-management`, `ghcr.io/shopify/toxiproxy:2.11.0`,
  `prom/prometheus:v3.0.1`, and `python:3.13-slim` for standard-library Python
  services that other containers must reach by name. Local ports, so labs can run side by side: sample
  app instances `8081` to `8083`, load balancer `8080` (HAProxy stats `8404`), Redis `6379`,
  PostgreSQL `5432` (replica `5433`), etcd `2379`, Kafka API `19092`,
  RabbitMQ `5672` and `15672`, Toxiproxy `8474`, Prometheus `9090`.
- **Command summary tables** list the commands the lab used (`docker run`,
  `redis-cli`, `psql`, `etcdctl`, `rpk`, `curl`), one runnable command per row.
- **Accuracy.** Name versions and defaults where they matter (PostgreSQL 17,
  Redis 7.4, Kafka 3.x semantics as implemented by Redpanda 24, Raft as in
  etcd 3.5). Use current numbers for "latency numbers every engineer should
  know" and say they are orders of magnitude.

### Topic ownership

Each topic is taught in full in one module; the others summarise it in a
sentence and link there.

| Module | Owns |
| --- | --- |
| 01 What is system design? | functional and non-functional requirements, the design process, trade-off thinking, design docs and ADRs, interview framework |
| 02 Estimation | latency numbers, powers of two, QPS, storage, bandwidth, cache sizing, server counts, availability nines maths, Little's law |
| 03 Scalability and availability | vertical and horizontal scaling, stateless services and sessions, latency and throughput, SPOFs, redundancy, failover, the scaling journey |
| 04 DNS, CDNs and proxies | DNS resolution and records, TTLs, GeoDNS, anycast, CDNs (push, pull, invalidation, origin shield, edge compute), forward and reverse proxies |
| 05 Load balancing | L4 and L7, algorithms, health checks, affinity, draining, LB high availability, global server load balancing, client-side balancing |
| 06 Caching | cache layers, cache-aside, read-through, write-through, write-back, write-around, refresh-ahead, eviction, invalidation, stampede, penetration, avalanche, hot keys |
| 07 Databases | relational vs NoSQL families, ACID and BASE, B-tree vs LSM, indexes, normalisation, object storage, search and time-series stores, choosing |
| 08 Replication and sharding | leader-follower, multi-leader, leaderless, quorums, replication lag, sharding strategies, consistent hashing, rebalancing, hot partitions |
| 09 Consistency and consensus | CAP, PACELC, consistency models, isolation levels, 2PC, Raft, leader election, fencing, distributed locks, clocks |
| 10 Messaging and streaming | queues, pub/sub, logs, Kafka model, delivery semantics, ordering, back-pressure, DLQs, stream processing basics |
| 11 Architecture styles | monolith to microservices to serverless, bounded contexts, service discovery, API gateway and BFF, service mesh, strangler fig, cells |
| 12 Distributed data patterns | database per service, dual writes, sagas, transactional outbox, CDC, CQRS, event sourcing, idempotent consumers |
| 13 Resilience | timeouts, retries, circuit breaker, bulkhead, rate limiting algorithms, load shedding, graceful degradation, RPO/RTO and DR strategies, chaos engineering |
| 14 Observability and operations | metrics, logs, traces, golden signals, SLIs, SLOs, error budgets, deployment strategies, migrations, autoscaling, capacity planning, cost, security review |
| 15 Techniques for scale | ID generation, Bloom filters, HyperLogLog, count-min sketch, geohash and quadtrees, inverted indexes, top-K, Merkle trees |
| 16 Classic design problems | URL shortener, rate limiter, news feed, chat, notifications, autocomplete, video streaming, ride hailing, web crawler |
| 17 Capstone | the shop's flash sale designed and traced end to end |

### Playgrounds for this track

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `capacity` | Back-of-the-envelope calculator: requests per second, peak, reads and writes, storage, bandwidth, cache memory and server count | `data-dau`, `data-reqs`, `data-ratio`, `data-size`, `data-peak`, `data-years`, `data-replicas`, `data-perserver` | 02, 17 |
| `nines` | Availability to downtime per year, month and day, and the availability of components in series and in parallel | `data-value` (percent) | 02, 03 |
| `hashring` | Consistent hashing ring: add or remove a node and count the keys that move, compared with `hash mod N` | `data-nodes`, `data-vnodes`, `data-keys` | 05, 08 |
| `quorum` | N, W and R for a leaderless store: whether reads see the latest write and how many failures reads and writes survive | `data-n`, `data-w`, `data-r` | 08, 09 |
| `ratelimit` | Token bucket, leaky bucket, fixed window and sliding window limiters on the same traffic | `data-algo`, `data-capacity`, `data-rate` | 13, 16 |

## Databases track

Databases modules live in `databases/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="databases" data-module="ID">
```

Everything in the module rules, the Security track extras, the APIs track
extras and the System Design extras applies: plate, lede, sections, lab,
command summary, five or more quizzes, takeaways, the icon set, an everyday
analogy before each mechanism, acronyms defined on first use, four to six
figures per module with at least two `figure.anim` walkthroughs, and a
"Trade-offs at a glance" (or "At a glance") table before the lab. The plate
is drawn as a spinning drive platter automatically.

- **Families first, then products.** Each module teaches a family of
  databases (what the data model is, how the engine works, what it is good
  and bad at), then the real products in that family, old and new, then the
  scenarios each product fits. Every module has a comparison table of its
  products with the columns *Product*, *Model / engine*, *Licence*,
  *Delivery* (self-hosted, managed, serverless, embedded) and *Best for*, and
  a "Best fit" `div.grid-2` or table that maps scenarios to products.
- **Name the new platforms.** Supabase, Neon, PlanetScale, Turso, Cloudflare
  D1, Convex, Firebase, Appwrite, PocketBase, Upstash, MotherDuck, Aurora
  DSQL, Valkey, DuckDB and the vector databases belong next to the classics,
  with what makes each one different. Module 08 owns the serverless, edge and
  backend-as-a-service platforms and module 09 owns AI and vectors; other
  modules mention them in a sentence and link there.
- **Say when it is the right choice for APIs and AI.** Where a family has a
  clear role in an API backend (system of record, cache, idempotency keys,
  rate limits, instant REST or GraphQL APIs) or an AI application
  (embeddings, retrieval, agent memory, feature stores, LLM observability),
  say so in a short "For APIs" / "For AI apps" callout and link to module 10
  (`10-choosing-a-database.html#for-apis`, `10-choosing-a-database.html#for-ai-apps`).
- **Link instead of repeating.** The System Design track already teaches
  ACID, storage engines, indexes, replication, sharding, CAP and consensus.
  Summarise in a sentence and link: `../system-design/07-databases.html#acid`,
  `#storage-engines`, `#indexes`, `#data-modelling`,
  `../system-design/08-replication-sharding.html`,
  `../system-design/09-consistency-consensus.html`,
  `../system-design/06-caching.html`, `../system-design/12-distributed-data-patterns.html`.
  Kubernetes operators for databases are in `../cncf/storage.html`
  (`#cloudnativepg`, `#vitess`, `#tikv`, `#etcd`). Database security
  (encryption at rest, secrets) is in `../security/12-secrets-management.html`.
- **Accuracy and dates.** Write as of late 2026 and date every fact that
  changes: versions ("PostgreSQL 18, released in September 2025"), licence
  changes ("Redis moved to dual RSALv2/SSPLv1 in March 2024 and added AGPLv3
  with Redis 8 in 2025"), acquisitions and shutdowns ("Fauna shut down in May
  2025"). If you are not sure of a number, version or date, describe the fact
  without it rather than guess. Never invent benchmarks: give orders of
  magnitude and say they are orders of magnitude. Pricing changes often:
  describe the pricing model, never a price.
- **Late-2026 facts, checked against primary sources.** Use them the same
  way everywhere:
  - PostgreSQL 19 was released on 19 November 2026 and is the newest major
    version. Labs stay on `postgres:17` until the images settle.
  - Supabase announced on 2 October 2026 that it is acquiring Turso. Turso
    stays open source.
  - Azure AI Search was renamed Foundry IQ in November 2026. Write "Foundry
    IQ (formerly Azure AI Search)"; endpoints and SDKs still say "search".
  - Gel Data (formerly EdgeDB) shut down in December 2025 and its team joined
    Vercel. Gel Cloud closed on 31 January 2026; the code stays Apache 2.0.
- **One running example.** The shop from the other tracks, seen through its
  data: customers `alice` and `bob`, orders such as `ord_42`, a product
  catalog of 2 million products, carts and sessions, product search, reviews,
  "customers also bought" recommendations, metrics from the warehouse
  robots, an analytics dashboard, a mobile app that works offline, and an AI
  shopping assistant that answers questions from product descriptions and
  reviews.
- **Labs run on a laptop** with Docker, Python 3.10 or later (standard
  library first; a pinned `pip install` in a virtual environment when a
  client library is needed), `curl`, `jq` and the `sqlite3` shell. Put every
  container on one network, `docker network create dblab`, give containers
  short names (`pg`, `redis`, `mongo`), and remove them at the end of the lab.
  Use these pinned images, which are known to exist: `postgres:17`,
  `pgvector/pgvector:pg17`, `mysql:8.4`, `redis:7.4`, `valkey/valkey:8.1`,
  `mongo:8.0`, `cassandra:5.0`, `neo4j:5.26-community`,
  `clickhouse/clickhouse-server:24.8`, `qdrant/qdrant:v1.13.0`,
  `getmeili/meilisearch:v1.12`, `cockroachdb/cockroach:v24.3.0`,
  `postgrest/postgrest:v12.2.3`, `timescale/timescaledb:2.17.2-pg17`,
  `influxdb:3-core`, `questdb/questdb:8.2.1`, `amazon/dynamodb-local:2.5.3`,
  `opensearchproject/opensearch:2.18.0`. Python packages (all have wheels for Python 3.9 to 3.14): `duckdb==1.4.5`,
  `psycopg[binary]==3.2.13`, `redis==5.2.1`, `pymongo==4.15.5`. Local ports,
  so labs can run side by side: PostgreSQL `5432` (a second one `5433`),
  MySQL `3306`, Redis or Valkey `6379`, MongoDB `27017`, Cassandra `9042`,
  Neo4j `7474` and `7687`, ClickHouse `8123`, Qdrant `6333`, Meilisearch
  `7700`, OpenSearch `9200`, PostgREST `3000`, CockroachDB `26257` and UI
  `8080`, TimescaleDB `5434`, DynamoDB Local `8000`.
- **Command summary tables** list the commands the lab used (`docker run`,
  `psql`, `redis-cli`, `mongosh`, `cqlsh`, `cypher-shell`,
  `clickhouse-client`, `curl`), one runnable command per row.

### Topic ownership

| Module | Owns |
| --- | --- |
| 01 The database landscape | what a database does, every data model at a glance, OLTP, OLAP and HTAP, query languages (SQL, document queries, Cypher and GQL, PromQL), delivery models, the 2026 landscape map, licence changes and vendor risk |
| 02 Relational databases | PostgreSQL and its extensions, MySQL and MariaDB, SQL Server, Oracle, Db2, SQLite, MVCC, managed relational services (RDS, Aurora, Cloud SQL, AlloyDB, Azure SQL), connection pooling, scaling one relational database |
| 03 Distributed SQL | Spanner, CockroachDB, YugabyteDB, TiDB, Aurora DSQL, Vitess and PlanetScale's sharding, Citus, ranges and Raft groups, distributed transactions, multi-region and geo-partitioning |
| 04 Key-value and in-memory | Redis data structures, persistence and clustering, Valkey and the licence story, Dragonfly, Memcached, Garnet, DynamoDB (keys, capacity, single-table design, streams, global tables), embedded KV (RocksDB, LMDB), etcd and FoundationDB, KV patterns for APIs |
| 05 Document and wide-column | MongoDB and compatible engines (DocumentDB, FerretDB), Couchbase, Firestore as a data model, Cosmos DB, CouchDB, embedding vs referencing, Cassandra, ScyllaDB, Bigtable, HBase, query-first partition design |
| 06 Graph, time-series and search | property graphs, Cypher and GQL, Neo4j, Memgraph, Neptune, ArangoDB, Apache AGE; time-series engines (InfluxDB 3, TimescaleDB, QuestDB, Prometheus storage); inverted indexes, BM25, Elasticsearch, OpenSearch, Solr, Meilisearch, Typesense, Algolia, ParadeDB |
| 07 Analytics and OLAP | column stores, warehouses (Snowflake, BigQuery, Redshift, Fabric, Databricks), lakehouses and open table formats (Iceberg, Delta, Hudi, DuckLake), real-time OLAP (ClickHouse, Pinot, Druid, StarRocks), DuckDB and MotherDuck, HTAP, change data capture into analytics |
| 08 Serverless, edge and BaaS | serverless databases (scale to zero, branching, HTTP drivers), Supabase, Firebase, Neon, PlanetScale, Turso and libSQL, Cloudflare D1, Convex, InstantDB, Appwrite, PocketBase, Nhost, Hasura, Xata, Prisma Postgres, Upstash, instant REST and GraphQL APIs, row level security, local-first sync engines |
| 09 Databases for AI | embeddings, similarity metrics, exact and approximate nearest neighbour search, HNSW, IVF, DiskANN, quantisation, filtered and hybrid search, RAG pipelines, pgvector and the vector databases, agent memory, GraphRAG, feature stores, semantic caching, safe database access for AI agents (MCP servers, read-only roles) |
| 10 Choosing a database | the decision method, scenario-by-scenario recommendations (APIs, AI apps, SaaS, e-commerce, fintech, gaming, social, IoT, analytics, mobile, edge, search, geospatial, regulated industries, prototypes), polyglot persistence for the shop, anti-patterns, migrations and exit strategy, the operations checklist |

### Playgrounds for this track

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `dbpick` | Database chooser: pick the data shape, workload, consistency, scale and hosting style (or a scenario preset such as "REST API backend" or "AI chatbot with RAG") and get ranked recommendations with the reason for each | `data-preset` (`api`, `rag`, `leaderboard`, `iot`, `catalog`, `mobile`, `analytics`, `saas`, `ledger`, `social`) | track home, 10 |
| `vectors` | Vector search in two dimensions: click to place a query, compare cosine and Euclidean distance, exact search against a graph-based approximate search (HNSW-style), and pre-filtering against post-filtering | `data-k`, `data-metric` (`cosine`, `l2`) | 09 |
