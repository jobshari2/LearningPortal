# Authoring guide

How pages in the Field Guide are written. The guide is organised into
**tracks** (Kubernetes, Security, APIs, System Design, Databases, Platform Engineering, Cloud, and any you add later). Each track has a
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
| Platform Engineering | `platform-engineering.html` | `platform-engineering/NN-id.html` | `PE_STAGES`, `PE_MODULES` | `platform-engineering/toolbox.html` |
| Software Architecture | `architecture.html` | `architecture/NN-id.html` | `ARCH_STAGES`, `ARCH_MODULES` | none (module 19 has the tool catalog) |
| Cloud | `cloud.html` | `cloud/NN-id.html` | `CL_STAGES`, `CL_MODULES` | `cloud/services.html`, `cloud/security-checklist.html` |
| Artificial Intelligence | `ai.html` | `ai/NN-id.html` | `AI_STAGES`, `AI_MODULES` | `ai/models.html` |
| Engineering Leadership | `leadership.html` | `leadership/NN-id.html` | `LD_STAGES`, `LD_MODULES` | none |
| Software Lifecycle | `lifecycle.html` | `lifecycle/NN-id.html` | `LC_STAGES`, `LC_MODULES` | none |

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
| `i-team` | a team (three people) | `i-road` | golden path, paved road |
| `i-rocket` | deploy, release | `i-coin` | cost, budget, FinOps |
| `i-book` | documentation | `i-gauge` | maturity, a metric, a score |
| `i-template` | software template, form | `i-layers` | platform layers, a stack |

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

## Platform Engineering track

Platform Engineering modules live in `platform-engineering/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="platform-engineering" data-module="ID">
```

Everything in the module rules, the Security track extras, the APIs track
extras and the System Design extras applies: plate, lede, sections, lab,
command summary, **five or more** quizzes, takeaways, the icon set (including
the platform icons `i-team`, `i-road`, `i-rocket`, `i-coin`, `i-book`,
`i-gauge`, `i-template`, `i-layers`), an everyday analogy before each
mechanism, acronyms defined on first use, **four to six figures** per module
with **at least two `figure.anim` walkthroughs**, and an "At a glance" table
before the lab. The plate is drawn as a paved road with a golden lane line and
a signpost automatically. On top of that:

- **People and practice, not only tools.** Platform engineering is as much
  about product thinking, teams and ways of working as about Kubernetes. Each
  module explains the idea, why it exists, how it works (figures), how real
  organisations do it (several ways of working, with when each fits), the
  anti-patterns, and the tools. Name real tools and products, old and new,
  after the idea is clear.
- **A maturity lens in every module.** Modules 03 to 11, 14 and 15 include a
  short "Maturity lens" table (`<h2 id="maturity-lens">`) showing what that
  capability looks like at each CNCF level: Provisional, Operational, Scalable,
  Optimizing. Module 13 owns the models in full; the others link to it
  (`13-maturity-models.html`).
- **"Ways of working" boxes.** When there is more than one credible way to do
  something (portal-first or API-first, centralised or federated, build or
  buy, mandate or pull), show the options side by side in a `div.grid-2` or a
  comparison table with when each fits, rather than presenting one as the only
  way.
- **Link instead of repeating.** The other tracks already teach the tools in
  depth. Summarise in a sentence or two and link:
  Kubernetes track for RBAC, Pod security, observability, Helm and Kustomize,
  operators and GitOps (`../modules/18-rbac.html`, `../modules/19-pod-security.html`,
  `../modules/20-observability.html`, `../modules/23-helm-kustomize.html`,
  `../modules/24-extending.html`, `../modules/25-production-gitops.html`);
  CNCF pages for project deep dives (`../cncf/platform.html#backstage`,
  `#crossplane`, `#kubevela`, `#openfeature`; `../cncf/delivery.html#argo`,
  `#flux`, `#tekton`, `#helm`; `../cncf/security-policy.html#kyverno`, `#opa`;
  `../cncf/supply-chain.html`; `../cncf/observability.html#opentelemetry`,
  `#prometheus`, `#opencost`; `../cncf/multicluster-edge.html`;
  `../cncf/ai-ml.html#kserve`); Security track for supply chain and secrets
  (`../security/15-cloud-supply-chain.html`, `../security/12-secrets-management.html`);
  System Design for SLOs, error budgets and deployment strategies
  (`../system-design/14-observability-operations.html#slos`, `#error-budgets`,
  `#deployments`, `#feature-flags`, `#cost`) and architecture styles
  (`../system-design/11-architecture-styles.html`); APIs for API portals and
  gateways (`../apis/08-api-gateways.html`). Link to an anchor only after
  checking with `grep` that the id exists.
- **Link between modules by file** (`07-golden-paths.html`), and to an anchor
  in another module only when that anchor exists.

### Topic ownership

Each topic is taught in full in one module; the others summarise it in a
sentence and link there.

| Module | Owns |
| --- | --- |
| 01 What is platform engineering? | the definition, cognitive load and the "you build it, you run it" problem, the internal developer platform (IDP) and portal distinction, golden paths at a glance, the platform team, a short history (Netflix paved road, Spotify golden paths, Team Topologies, CNCF white paper, Gartner), myths, signs you need a platform and when you do not, glossary |
| 02 DevOps, SRE, cloud and platform engineering | DevOps culture and CALMS, the DevOps topologies, SRE principles (toil, error budgets in one paragraph, linking to System Design), what the cloud changed (shared responsibility, service sprawl, cloud bills), PaaS history (Heroku, Cloud Foundry, OpenShift) and why PaaS hit limits, shift left versus shift down, role comparison (DevOps engineer, SRE, platform engineer, cloud engineer), how the four fit together |
| 03 Platform as a product | developers as customers, personas, the platform product manager, discovery and user research, journey maps, jobs to be done, the thinnest viable platform (TVP), the platform roadmap, prioritisation, adoption without mandates, internal marketing and onboarding, documentation as product, support model, deprecation and sunsetting, the platform charter |
| 04 Teams, roles and ways of working | Team Topologies in full (four team types, three interaction modes, cognitive load, Conway's law, platform grouping from the 2nd edition), platform team shapes (single team, platform of platforms, federated, hub and spoke, cloud centre of excellence), sizing and ratios, roles and career paths, funding models, operating rhythms (planning, office hours, champions, guilds, RFCs and ADRs), InnerSource contributions, ticket-driven versus self-service versus collaboration, the anti-patterns (rebranded ops team, ivory tower, build it and they will come, golden cage, too many platforms) |
| 05 Internal developer platform architecture | the planes (developer control plane, integration and delivery, resource, observability, security), the CNCF platform capabilities and attributes, interfaces (portal, CLI, API, IaC, GitOps, chat), platform APIs and abstractions, portal-first versus API-first versus orchestrator-first, build versus buy versus assemble, reference stacks (BACK stack, CNOE, Humanitec reference architectures), Kubernetes-centric versus cloud-managed versus PaaS-based platforms |
| 06 Developer portals and Backstage | software catalogs and the entity model, ownership, scorecards and production readiness, software templates (scaffolder) at a glance, TechDocs, search, plugins, Backstage architecture and the new frontend and backend systems, running Backstage in production, commercial and managed portals (Port, Cortex, OpsLevel, Atlassian Compass, Roadie, Spotify Portal, Red Hat Developer Hub, Harness IDP), choosing a portal |
| 07 Golden paths and self-service | golden paths and paved roads in depth, designing a golden path, templates and scaffolding, keeping generated services up to date, workload specifications (Score, OAM and KubeVela, Radius), platform orchestrators (Humanitec, Kratix), self-service environments and ephemeral environments, day-2 operations as self-service, escape hatches and the golden cage |
| 08 Infrastructure as code and control planes | IaC tools (Terraform, OpenTofu, Pulumi, CDK, Bicep, CloudFormation), modules and registries, state and drift, the HashiCorp licence change and OpenTofu, Kubernetes as a universal control plane, Crossplane v2 in depth (XRDs, compositions, functions, providers), landing zones and account vending, cluster fleets (Cluster API, managed fleets), multi-tenancy (namespaces, vCluster, Capsule) |
| 09 Delivery, GitOps and environments | CI as a platform service (reusable workflows, pipeline templates, build caches), GitOps (Argo CD, Flux), environment modelling and promotion (Kargo), progressive delivery (Argo Rollouts, Flagger), preview environments, feature flags (OpenFeature), release management, deployment metrics at the source |
| 10 Security, governance and cost guardrails | guardrails versus gates, secure by default, policy as code (Kyverno, OPA Gatekeeper, cloud policies), supply chain (SLSA, Sigstore, SBOMs) at platform level, secrets and workload identity, compliance as code and audit evidence, multi-tenant isolation, FinOps (cost allocation, tags and labels, showback and chargeback, OpenCost, FOCUS), budgets and quotas |
| 11 Operating the platform | the platform as a production system, SLOs for platform capabilities, observability as a platform service (OpenTelemetry), on-call and incident management for platform teams, change management, upgrades and versioning of platform APIs, support tiers and office hours, communication (changelogs, status pages), toil budgets, platform sprawl and consolidation |
| 12 Measuring platform success | why measure, DORA's five delivery metrics, SPACE, the DevEx framework, DX Core 4, platform-specific metrics (adoption, time to first deploy, golden path coverage, self-service rate, ticket volume), surveys and NPS, combining system and survey data, the business case and ROI, Goodhart's law and metric anti-patterns |
| 13 Platform engineering maturity models | the CNCF Platform Engineering Maturity Model in full, Microsoft's Platform Engineering Capability Model, other journeys, running an assessment, scoring and visualising it, roadmaps level by level, common mistakes with maturity models |
| 14 Platform engineering on AWS, Azure and Google Cloud | landing zones (Control Tower, Azure landing zones, Google Cloud foundations), each cloud's self-service building blocks (AWS Service Catalog, Harmonix on AWS, Proton's end of support; Azure Deployment Environments, Microsoft Dev Box, Azure Developer CLI, Azure Verified Modules, Radius; Google Cloud Workstations, Cloud Deploy, GKE fleets), managed Kubernetes and serverless as foundations, cloud-native versus cloud-agnostic platforms, multi-cloud and hybrid strategies, sovereignty |
| 15 Platform engineering and AI | platforms for AI workloads (GPU scheduling, model serving, LLM gateways, evaluation, prompt and model registries), golden paths for AI apps, AI for platforms (assistants in the portal, natural-language self-service, MCP servers exposing platform capabilities, AI agents as platform users), the DORA AI capabilities model, guardrails for agents (identity, least privilege, approvals, audit) |
| 16 Capstone | the shop's platform built end to end on kind, and a 12-month adoption roadmap |

### Facts to use the same way everywhere (as of December 2026)

Write as of December 2026 and date every fact that changes. If you are not
sure of a number, version or date, describe the fact without it rather than
guess. Never invent survey numbers; say "illustrative" for the shop's numbers.

- **Gartner** predicted that by 2026, 80% of large software engineering
  organisations would have platform teams, up from 45% in 2022.
- **Team Topologies** by Matthew Skelton and Manuel Pais (2019). The second
  edition came out on 23 September 2025; it keeps the four team types and
  three interaction modes, adds case studies, and reframes "platform team" as
  a **platform grouping** (one or more teams under a shared mission).
- **CNCF Platforms White Paper** (TAG App Delivery, Platforms Working Group,
  2023): defines a platform as an integrated collection of capabilities
  presented according to the needs of its users, lists thirteen capabilities
  (web portals; APIs and CLIs for provisioning; golden path templates and
  docs; build and test automation; delivery and verification automation;
  development environments; application observability; infrastructure
  services; data services; messaging and event services; identity and secret
  management; security services; artifact storage) and the attributes of a
  good platform (platform as a product, user experience, documentation and
  onboarding, self-service, reduced cognitive load for users, optional and
  composable, secure by default).
- **CNCF Platform Engineering Maturity Model** (2023): five aspects, each
  scored on four levels, Provisional, Operational, Scalable, Optimizing.
  Investment: voluntary or temporary, dedicated team, as product, enabled
  ecosystem. Adoption: erratic, extrinsic push, intrinsic pull, participatory.
  Interfaces: custom processes, standard tooling, self-service solutions,
  integrated services. Operations: by request, centrally tracked, centrally
  enabled, managed services. Measurement: ad hoc, consistent collection,
  insights, quantitative and qualitative. The paper says reaching
  Optimizing everywhere is not the goal.
- **Microsoft Platform Engineering Capability Model** (Microsoft Learn): six
  capabilities (investment; adoption; governance; provisioning and
  management; interfaces; measurement and feedback) on **five** levels:
  Initial, Repeatable, Defined, Managed, Optimized. Each capability names its
  stages (Microsoft Learn, updated August 2026). Investment: voluntary, ad hoc
  contributions, operationalized with a dedicated team, scalable as a product,
  optimized with an enabled ecosystem. Adoption: informal, mandated,
  advertised, value-driven, participatory. Governance: independent,
  documented, standardized, integrated, predictive. Provisioning and
  management: manual, coordinated, paved, automated, adaptive. Interfaces:
  custom processes, local standards, standard tooling, self-service
  solutions, integrated services. Measurement and feedback: ad hoc,
  structured processes, consistent, insights, proactive. The `maturity`
  playground uses these names.
- **DORA** now uses **five** software delivery metrics in two groups.
  Throughput: change lead time, deployment frequency, failed deployment
  recovery time. Instability: change fail rate, deployment rework rate (added
  in 2024). The 2025 report ("State of AI-assisted Software Development",
  September 2025, about 5,000 respondents) replaced performance tiers with
  seven team profiles, found that 90% of organisations have adopted at least
  one internal platform, found that AI amplifies a team's existing strengths
  and weaknesses, and introduced the DORA AI Capabilities Model (seven
  capabilities, one of which is a quality internal platform).
- **SPACE** (2021): satisfaction and well-being, performance, activity,
  communication and collaboration, efficiency and flow. **DevEx framework**
  (2023): feedback loops, cognitive load, flow state. **DX Core 4** (DX,
  December 2024): speed, effectiveness, quality, impact.
- **Backstage** was created at Spotify, open-sourced in March 2020, accepted
  into the CNCF in September 2020 and moved to Incubating in March 2022; it is
  still Incubating in December 2026. New apps use the new frontend system
  since v1.49 (March 2026).
- **Crossplane** is a CNCF graduated project; Crossplane v2 (2025) added
  namespaced composite resources and made composition functions the way to
  compose. Labs pin Helm chart `crossplane-stable/crossplane` 2.5.0.
- **Terraform and OpenTofu:** HashiCorp moved Terraform to the Business Source
  License (BSL 1.1) in August 2023; the community fork OpenTofu followed under
  the Linux Foundation and later joined the CNCF. IBM completed its
  acquisition of HashiCorp in February 2025.
- **AWS Proton** reached end of support on 7 October 2026 (new customers were
  stopped on 7 October 2025). AWS points users to CloudFormation Git sync,
  Harmonix on AWS (a Backstage-based portal) or CodePipeline and CodeBuild;
  deployed stacks keep running.
- **Certifications:** the CNCF launched the Certified Cloud Native Platform
  Engineering Associate (CNPA, multiple choice) in 2025 and the hands-on
  Certified Cloud Native Platform Engineer (CNPE) on 11 November 2025.
- **History anchors:** "you build it, you run it" (Werner Vogels, Amazon,
  2006); DevOps (2009, Patrick Debois and the first DevOpsDays; Allspaw and
  Hammond's "10+ deploys per day" talk); Google's SRE book (2016); Netflix's
  "paved road" and Spotify's "golden path" (Spotify described its golden
  paths publicly in 2020).

### The running example: the shop's engineering organisation

The same shop as the other tracks (`www.shop.example`, `api.shop.example`,
customers `alice` and `bob`, orders such as `ord_42`), now seen from the
inside. All numbers are illustrative; say so once per module.

- **2024, before the platform.** About 160 engineers in 20 stream-aligned
  teams (`checkout`, `catalog`, `search`, `payments`, `mobile`, `warehouse`,
  `recommendations` and others). Every team runs its own pipelines and
  Terraform; there are six CI systems and three ways to deploy. A new service
  takes about three weeks and eleven tickets to reach production. A survey
  says developers lose roughly a third of their week to infrastructure work,
  and on-call is painful.
- **The platform team.** A platform grouping of about ten people in two
  teams: **Developer Experience** (portal, golden paths, docs, CLI) and
  **Runtime and Infrastructure** (Kubernetes, cloud accounts, GitOps,
  observability), led by a platform product manager, **Dana**. An SRE
  enabling team of three and the AppSec team work alongside it.
- **The platform is called Runway.** Portal at `https://runway.shop.example`
  (Backstage), a CLI called `runway`, golden paths for an HTTP service, a
  worker, a PostgreSQL database and (in module 15) an AI inference service.
  Underneath: managed Kubernetes clusters per environment (`dev`, `staging`,
  `prod-eu`, `prod-us`), Argo CD, Crossplane, Kyverno, OpenTelemetry and
  OpenCost on one main public cloud, plus a second cloud inherited from an
  acquisition.
- **People in examples:** `dev-sam` (catalog team) and `dev-kim` (checkout
  team) are developers, Dana is the platform PM. Use they/them for everyone.
- **The service the labs create** is `reviews-api`, owned by the `catalog`
  team, in namespace `team-catalog`.

### Labs

- **Labs run on a laptop** with Docker (or Rancher Desktop or Podman with the
  Docker CLI), `kind`, `kubectl`, Helm 3, `git`, `curl`, `jq` and Python 3.10
  or later (standard library first; a pinned `pip install` in a virtual
  environment when a library is needed). Labs that do not need a cluster
  (surveys, metrics, maturity scoring, templates) say so in the lab goal.
  Never require a cloud account; when a step needs one, mark it optional and
  say that it costs money.
- **One cluster name:** `kind create cluster --name platform` (the capstone
  uses `--name runway`). Team namespaces are `team-catalog`, `team-checkout`
  and so on; platform components keep their usual namespaces (`argocd`,
  `kyverno`, `crossplane-system`). Every lab ends with a clean-up step.
- **Pinned versions** (already used elsewhere in the guide): Argo CD
  `https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.6/manifests/install.yaml`,
  Argo Rollouts `v1.11.0` (`https://github.com/argoproj/argo-rollouts/releases/download/v1.11.0/install.yaml`),
  Helm charts `crossplane-stable/crossplane` 2.5.0, `kyverno/kyverno` 3.10.0,
  `gatekeeper/gatekeeper` 3.24.0, `opencost/opencost` 2.5.36,
  `prometheus-community/kube-prometheus-stack` 96.2.1,
  `external-secrets/external-secrets` 2.15.0,
  `open-telemetry/opentelemetry-operator` 0.131.0, `projectcapsule/capsule`
  0.15.2, `headlamp/headlamp` 0.46.0, `podinfo/podinfo` 6.9.0; images
  `ghcr.io/stefanprodan/podinfo:6.7.0`, `nginx:1.27`, `busybox:1.36`,
  `python:3.13-slim`, `gitea/gitea:1.27.3-rootless`. Kyverno chart 3.10.0 installs
  Kyverno 1.20, which no longer runs the legacy `kyverno.io/v1`
  `ClusterPolicy` and `Policy` kinds (and blocks creating them): write
  policies with the CEL-based kinds in `policies.kyverno.io`
  (`ValidatingPolicy`, `MutatingPolicy`, `GeneratingPolicy`,
  `ImageValidatingPolicy`, `DeletingPolicy`). If you need another
  version, check that it exists (the registry or the project's releases page)
  before you write it.
- **A Git server inside the cluster** for GitOps labs (modules 09 and 16): a
  single-replica Gitea Deployment and Service in namespace `gitea`, image
  `gitea/gitea:1.27.3-rootless`, with `GITEA__security__INSTALL_LOCK=true`
  and `GITEA__database__DB_TYPE=sqlite3`. The laptop reaches it with
  `kubectl -n gitea port-forward svc/gitea 3000:3000`; Argo CD reaches it at
  `http://gitea.gitea.svc.cluster.local:3000/platform/<repo>.git`. Create the
  `platform` user with `gitea admin user create` through `kubectl exec`. For
  readers who prefer it, forking a repository on GitHub is the alternative.
- **Comments in `pre.shell` go on their own line** (zsh passes a trailing
  `# comment` to the command).
- **Command summary tables** list the commands the lab used, one runnable
  command per row.

### Playground for this track

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `maturity` | Platform maturity self-assessment: pick the statement that best describes your organisation for each of the five CNCF aspects (or the six Microsoft capabilities), see a level per aspect as bars, the overall shape, and the next two or three moves for the weakest aspects | `data-model` (`cncf` default, `microsoft`), `data-preset` (`startup`, `scaleup`, `enterprise`) | track home, 13, 16 |

### Reference page

`platform-engineering/toolbox.html` is a filterable catalog of platform tools
by capability (portals, orchestrators, IaC, control planes, CI, GitOps and
promotion, progressive delivery, policy, secrets, supply chain, observability,
cost, environments, metrics and surveys, AI), with licence, delivery model and
what each is best for. It uses the same markup as `databases/catalog.html`
(`table.catalog`, the filter bar and chips) with
`<body data-root=".." data-page="reference" data-track="platform-engineering" style="--stage-color: var(--stage-reference)">`.

## Cloud track

Cloud modules live in `cloud/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="cloud" data-module="ID">
```

Everything in the module rules, the Security track extras, the APIs track
extras and the System Design extras applies: plate, lede, sections, lab,
command summary, **five or more** quizzes, takeaways, the icon set, an everyday
analogy before each mechanism, acronyms defined on first use, **four to six
figures** per module with **at least two `figure.anim` walkthroughs**, and an
"At a glance" table before the lab. The plate is drawn as an open sky with a
cloud over three region beacons automatically. On top of that:

- **Three clouds, always in the same order: AWS, Azure, Google Cloud.** Every
  comparison table uses the columns *Capability* (or *Practice*), *AWS*,
  *Azure*, *Google Cloud*, and optionally *Notes*. Write the provider names
  exactly so: "AWS", "Microsoft Azure" on first use then "Azure", "Google
  Cloud" (never "GCP" in prose; "GCP" is fine in an SVG label when space is
  short). Use each provider's current official service name (see the rosetta
  below) and say "formerly ..." once for anything renamed since 2024.
- **Concept first, then the three clouds.** Explain the vendor-neutral idea
  (what a virtual network is, why a NAT gateway exists), then show how each
  cloud implements it, then the differences that bite (scope, defaults,
  limits, pricing model). Differences are the most valuable part: Google
  Cloud VPCs are global while AWS VPCs and Azure VNets are regional; AWS
  subnets live in one availability zone while Azure and Google Cloud subnets
  span zones; Azure NSGs and AWS security groups are stateful while AWS network
  ACLs are stateless; and so on.
- **Pictures carry the module.** Aim for four to six figures, at least two of
  them `figure.anim` walkthroughs. Use the **"same architecture, three clouds"
  stepper**: one diagram whose labels change per step with `data-text`, step 1
  vendor-neutral names, step 2 AWS names, step 3 Azure names, step 4 Google
  Cloud names, with the step caption pointing out what differs. Trace requests
  with `animateMotion` dots (`k-dot`). Never use provider logos or brand
  colours in figures; write the provider name as text. Use the cloud icons
  below so figures read as pictures.
- **Security best practices in every service module.** Modules 03 to 07 and
  09 each have `<h2 id="security-best-practices">Security best practices</h2>`
  covering the resources that module teaches: a short paragraph on the threats,
  then a table with the columns *Practice*, *AWS*, *Azure*, *Google Cloud*
  naming the setting, policy or service that enforces each practice (for
  example "Block public access" → S3 Block Public Access, account level /
  `allowBlobPublicAccess=false` and Azure Policy / Organization Policy
  `storage.publicAccessPrevention`), and a link to the matching section of
  `security-checklist.html`. Module 02 owns the principles (shared
  responsibility for security, least privilege, no long-lived keys, MFA and
  phishing-resistant sign-in, guardrail policies, encryption and key
  management, logging and detection, posture management, benchmarks such as
  the CIS Foundations Benchmarks, AWS Foundational Security Best Practices,
  the Microsoft cloud security benchmark and Google Cloud's security
  foundations blueprint); the other modules apply them and link to
  `02-identity-security-governance.html#security-principles`.
- **Link instead of repeating.** Other tracks already teach the ideas in
  depth. Summarise in a sentence and link: System Design for DNS, CDNs and
  proxies (`../system-design/04-dns-cdn-proxies.html#cdn`, `#dns`,
  `#anycast`, `#cdn-security`), load balancing (`../system-design/05-load-balancing.html#l4-l7`,
  `#gslb`, `#health-checks`), caching, messaging, architecture styles,
  distributed data patterns and resilience (`../system-design/06-caching.html`,
  `10-messaging-streaming.html`, `11-architecture-styles.html`,
  `12-distributed-data-patterns.html`, `13-resilience-patterns.html`);
  Databases for engines (`../databases/02-relational-databases.html`,
  `../databases/10-choosing-a-database.html`); Security for IAM theory, OAuth,
  TLS, secrets and supply chain (`../security/04-authorization.html`,
  `../security/12-secrets-management.html`, `../security/13-network-security.html`,
  `../security/15-cloud-supply-chain.html`); APIs for gateways and API
  management (`../apis/08-api-gateways.html`, `../apis/09-apim-platforms.html`);
  Platform Engineering for landing zones and the cloud hierarchies
  (`../platform-engineering/14-cloud-platforms.html#landing-zones`,
  `#hierarchy`) and IaC (`../platform-engineering/08-infrastructure-control-planes.html`);
  Kubernetes for the cluster itself (`../modules/03-cluster-setup.html`,
  `../modules/10-ingress-gateway.html`, `../modules/11-network-policies.html`,
  `../modules/16-autoscaling.html`). Link to an anchor only after checking with
  `grep` that the id exists.
- **Link to the reference pages.** Each service module links to its category
  in `services.html` (ids below) and to its section of `security-checklist.html`.
- **Accuracy and dates.** Write as of December 2026 and date every fact that
  changes (renames, retirements, launches). If you are not sure of a name,
  number, limit or date, describe the fact without it rather than guess.
  Pricing changes often: describe the pricing model (per hour, per request,
  per GB-month, commitment discounts), never a price. Never invent SLA
  percentages; say "check the current SLA" unless you are certain.

### Cloud icons for figures

On top of the icons in the Security track table, `site.js` defines these:

| Icon id | Picture | Icon id | Picture |
| --- | --- | --- | --- |
| `i-vm` | virtual machine (monitor with a dashed inner box) | `i-container` | container |
| `i-function` | serverless function (lambda) | `i-k8s` | Kubernetes cluster (wheel) |
| `i-bucket` | object storage bucket | `i-disk` | block disk / volume |
| `i-cdn` | CDN / edge network (hub with edge nodes) | `i-router` | router, NAT gateway, transit gateway |
| `i-datacenter` | region, availability zone, data centre | `i-lb` | load balancer |

Also useful: `i-wall` (firewall), `i-shield` (WAF, DDoS protection),
`i-gateway` (API gateway, application gateway), `i-globe` (internet, DNS),
`i-queue`, `i-bolt` (events), `i-db`, `i-key` (KMS), `i-lock`, `i-token`
(identity, roles), `i-eye` (monitoring, audit), `i-chart`, `i-coin` (cost),
`i-pin` (a region on a map), `i-sparkle` and `i-robot` (AI).

### Topic ownership

| Module | Owns |
| --- | --- |
| 01 Cloud fundamentals and the big three | what the cloud is (NIST's five characteristics), IaaS, PaaS, SaaS, FaaS and CaaS, public, private, hybrid and multi-cloud, shared responsibility by service model, regions, availability zones, edge locations and sovereign regions on each cloud, the resource hierarchy of each (AWS Organizations, OUs and accounts; Entra tenant, management groups, subscriptions and resource groups; organization, folders and projects), tags and labels, control plane and data plane, how you talk to a cloud (console, CLI, SDK, REST API, IaC), quotas and limits, pricing models (on-demand, Savings Plans and Reserved Instances, Azure reservations and savings plan, committed use and sustained use discounts, spot), the free tiers, SLAs and composite availability, the naming rosetta at a glance |
| 02 Identity, security and governance | the security principles for the whole track, AWS IAM (users, roles, policies, policy evaluation, permission boundaries, SCPs and RCPs, IAM Identity Center), Microsoft Entra ID and Azure RBAC (role assignments at scope, managed identities, PIM, Conditional Access), Google Cloud IAM (principals, roles, allow and deny policies, service accounts, Workload Identity Federation), workload identity from Kubernetes and CI, guardrails (SCPs, Azure Policy, Organization Policy), keys and secrets (KMS, Key Vault, Cloud KMS, secret managers), audit logging, posture and threat detection, data perimeters (VPC Service Controls), landing zones in brief, compliance programmes |
| 03 Compute | VMs, images, instance families and sizing, Arm processors, spot, scale sets and autoscaling, containers without servers (ECS and Fargate, ECS Express Mode, Azure Container Apps, Container Instances, Cloud Run), managed Kubernetes (EKS with Auto Mode, AKS with Automatic, GKE Autopilot and Standard), functions (Lambda, Azure Functions, Cloud Run functions), application platforms (Elastic Beanstalk, App Service, App Engine), batch and HPC, GPUs and AI accelerators, VMware and hybrid compute, choosing compute |
| 04 Networking and content delivery | VPCs and VNets, CIDR planning, subnets and zones, route tables, internet and NAT gateways, security groups, NSGs and VPC firewall rules, managed firewalls (AWS Network Firewall, Azure Firewall, Cloud NGFW), peering, hub and spoke and transit (Transit Gateway, Cloud WAN, Virtual WAN, Network Connectivity Center), private endpoints (PrivateLink, Private Link, Private Service Connect), VPN and dedicated links, DNS and private DNS, load balancers by layer and scope, application gateways, CDNs, WAF and DDoS protection, bastions and zero-trust access, flow logs and network troubleshooting |
| 05 Storage and databases | object storage and its classes, lifecycle, versioning, object lock and replication; block and file storage; managed relational databases, cloud-native relational (Aurora, Azure SQL Hyperscale, AlloyDB, Spanner, Aurora DSQL), NoSQL (DynamoDB, Cosmos DB, Firestore, Bigtable), in-memory (ElastiCache, Azure Managed Redis, Memorystore), warehouses at a glance, backup, point-in-time restore and cross-region copies, choosing a store (link to the Databases track for engines) |
| 06 Integration, analytics and AI | queues, pub/sub, event buses and streams (SQS, SNS, EventBridge, Kinesis, MSK; Service Bus, Event Grid, Event Hubs; Pub/Sub, Eventarc, Managed Kafka), workflows and schedulers, API management (link to the APIs track), data pipelines, lakes, lakehouses and warehouses (Glue, EMR, Athena, Redshift; Data Factory, Fabric, Databricks; Dataflow, Dataproc, BigQuery), BI, AI platforms (Amazon Bedrock and AgentCore, Microsoft Foundry, Gemini Enterprise Agent Platform), ML platforms, prebuilt AI services, AI accelerators at a glance |
| 07 Operations, DevOps and cost | monitoring, logs, traces and managed Prometheus and Grafana, alerting, native IaC (CloudFormation and CDK, Bicep and deployment stacks, Infrastructure Manager) next to Terraform and OpenTofu, CI/CD services, fleet and patch management, backup and disaster recovery services, cost management, budgets, tagging and FinOps (FOCUS), the Well-Architected frameworks of all three clouds, reviews and advisors |
| 08 Cloud design patterns | the major patterns with the service that implements each on each cloud: availability and scaling (multi-AZ, auto scaling, stateless compute, queue-based load levelling, competing consumers, priority queue, throttling), data (cache-aside, CQRS, event sourcing, materialized view, sharding, valet key, claim check, static content hosting), resilience (retry, circuit breaker, bulkhead, health endpoint monitoring, compensating transaction, saga, leader election), gateways and edges (gateway routing, offloading and aggregation, backends for frontends, sidecar, ambassador), security (federated identity, gatekeeper, valet key, quarantine), deployment and scale-out (deployment stamps, cells, geode, blue-green and canary), modernisation (strangler fig, anti-corruption layer), event-driven and serverless patterns, the anti-patterns |
| 09 Reference architectures end to end | complete architectures traced request by request on all three clouds: the three-tier web app on Kubernetes (DNS, CDN, WAF, global and regional load balancers, application gateway, ingress, Kubernetes, cache, database, private endpoints, egress firewall), hub and spoke with central inspection, a serverless web app and API, event-driven microservices, a data lakehouse pipeline, a RAG AI application, multi-region active-active and active-passive, hybrid connectivity to a data centre, with security controls marked at every hop |
| 10 Migration, multi-cloud and the capstone | choosing a cloud (criteria, not brand loyalty), cloud adoption frameworks (AWS CAF, Microsoft CAF, Google Cloud Adoption Framework), the migration strategies (the 7 Rs and each provider's names), discovery and migration tools (AWS Application Migration Service and DMS, Azure Migrate, Google Migration Center), multi-cloud and hybrid patterns and their costs, egress and exit planning, then the capstone: the shop designed, secured, priced and operated on AWS, Azure and Google Cloud |
| 11 Network architectures in depth, on Azure (stage `cl-deep`) | network architecture as a discipline: requirements (segmentation, inspection, hybrid reach, scale, address space), IP address management and non-overlapping plans, the topologies (single VNet, multiple isolated VNets, full mesh, hub and spoke, Virtual WAN, multi-hub and multi-region, landing-zone networking), each built on Azure in detail: VNets, subnets and delegation, NSGs and ASGs, user-defined routes and effective routes, VNet peering and gateway transit, Azure Firewall (tiers, policies, forced tunnelling, DNS proxy), network virtual appliances, Azure Virtual Network Manager (connectivity and security admin configurations, IPAM), Virtual WAN with secured hubs and routing intent, perimeter designs (Front Door, Application Gateway with WAF, Azure Firewall in parallel or in sequence), Private Link and private endpoints at scale with central private DNS zones and the DNS Private Resolver, hybrid with ExpressRoute and VPN Gateway (redundancy, BGP, Global Reach, FastPath), egress control, AKS networking (Azure CNI Overlay, Cilium, private clusters, egress through the firewall), App Service and Container Apps integration, Bastion and zero-trust access, multi-region and DR networking, Network Watcher troubleshooting; every design then mapped to AWS and Google Cloud in one table. Module 04 owns the cross-cloud basics; 11 goes deep on Azure and on the architectures |
| 12 Infrastructure provisioning and IaC tools (stage `cl-deep`) | the ways to provision (portal and ClickOps, CLI and SDK scripts, native IaC, multi-cloud IaC, configuration management, image building, control planes and GitOps, developer CLIs such as `azd`, AWS SAM and `gcloud`), a catalogue table of tools with language, state model, clouds and licence (CloudFormation, AWS CDK, AWS SAM, Bicep, ARM templates, deployment stacks, Azure Developer CLI, Infrastructure Manager, the retired Deployment Manager, Terraform and HCP Terraform, OpenTofu, Pulumi, CDK for Terraform's deprecation status, Crossplane, Ansible, cloud-init, Packer, EC2 and Azure VM Image Builder, Terragrunt, Atlantis and TACOS such as Spacelift, env0 and Scalr), the same small stack written in Bicep, Terraform or OpenTofu, CloudFormation, CDK and Pulumi side by side, state and deployments compared (Terraform state backends on S3, Blob Storage and Cloud Storage with locking, CloudFormation stacks and change sets, ARM deployments, what-if and deployment stacks), pipelines with OIDC to each cloud, testing (`tofu test`, Terratest, what-if, change sets), policy as code before apply (Checkov, Trivy, OPA and Conftest, Sentinel, cfn-guard, PSRule for Azure), drift, Azure Verified Modules and other registries, secrets in IaC, importing existing resources (`terraform import` blocks, `aztfexport`, CloudFormation import, `gcloud ... export`), and choosing a tool. Module 07 gives a one-section overview and links here; platform-engineering/08 owns IaC as a platform service, the licence history and Crossplane in depth, so 12 links there instead of repeating it |

### Reference pages

- `cloud/services.html` ("Cloud services compared") is the master comparison:
  every service category, one row per capability, columns *Capability*,
  *AWS*, *Azure*, *Google Cloud*, each cell holding the service name and a
  one-line description. Category section ids, for links from modules:
  `#compute`, `#containers`, `#serverless`, `#networking`, `#edge-delivery`,
  `#hybrid`, `#storage`, `#databases`, `#integration`, `#analytics`,
  `#ai-ml`, `#identity`, `#security`, `#management`, `#monitoring`,
  `#devops`, `#cost`, `#migration`, `#iot`, `#end-user`.
- `cloud/security-checklist.html` ("Cloud security checklist") lists the
  security best practices resource by resource, with the control that
  enforces each on each cloud. Section ids: `#principles`, `#accounts-identity`,
  `#compute`, `#containers-kubernetes`, `#serverless`, `#network`, `#edge`,
  `#storage`, `#databases`, `#integration`, `#data-ai`, `#logging-detection`,
  `#devops`, `#backup-dr`, `#governance`.
- Both use `<body data-root=".." data-page="reference" data-track="cloud" style="--stage-color: var(--stage-reference)">`,
  the filter bar markup of `databases/catalog.html`, and `table.svc` with
  `th.p-aws`, `th.p-az`, `th.p-gcp` column classes.

### The service rosetta (names to use everywhere, December 2026)

| Capability | AWS | Azure | Google Cloud |
| --- | --- | --- | --- |
| Resource container | account in AWS Organizations, OUs | subscription and resource group, management groups, Entra tenant | project, folders, organization |
| Virtual machines | Amazon EC2 | Azure Virtual Machines | Compute Engine |
| VM autoscaling | EC2 Auto Scaling groups | Virtual Machine Scale Sets | managed instance groups (MIGs) |
| Arm CPUs | AWS Graviton | Azure Cobalt | Google Axion |
| Serverless containers | Amazon ECS on AWS Fargate, Amazon ECS Express Mode | Azure Container Apps, Azure Container Instances | Cloud Run |
| Managed Kubernetes | Amazon EKS (EKS Auto Mode) | Azure Kubernetes Service, AKS (AKS Automatic) | Google Kubernetes Engine, GKE (Autopilot, Standard) |
| Container registry | Amazon ECR | Azure Container Registry | Artifact Registry |
| Functions | AWS Lambda | Azure Functions (Flex Consumption plan) | Cloud Run functions (formerly Cloud Functions) |
| Web app platform | AWS Elastic Beanstalk | Azure App Service | App Engine (Cloud Run is the usual choice now) |
| Batch | AWS Batch | Azure Batch | Batch |
| Hybrid and edge | AWS Outposts | Azure Arc, Azure Local | Google Distributed Cloud |
| VMware | Amazon Elastic VMware Service | Azure VMware Solution | Google Cloud VMware Engine |
| Virtual network | Amazon VPC (regional) | Azure Virtual Network, VNet (regional) | VPC network (global, regional subnets) |
| Instance firewall | security groups (stateful), network ACLs (stateless) | network security groups (NSGs), application security groups | VPC firewall rules, network firewall policies |
| Managed firewall | AWS Network Firewall | Azure Firewall | Cloud Next Generation Firewall (Cloud NGFW) |
| NAT | NAT gateway | Azure NAT Gateway | Cloud NAT |
| Transit / hub | AWS Transit Gateway, AWS Cloud WAN | Azure Virtual WAN, hub VNet | Network Connectivity Center |
| Private access to services | AWS PrivateLink (interface endpoints), gateway endpoints | Azure Private Link (private endpoints), service endpoints | Private Service Connect, Private Google Access |
| VPN | AWS Site-to-Site VPN, AWS Client VPN | Azure VPN Gateway | Cloud VPN (HA VPN) |
| Dedicated link | AWS Direct Connect | Azure ExpressRoute | Cloud Interconnect |
| DNS | Amazon Route 53 | Azure DNS, Azure Traffic Manager | Cloud DNS |
| Layer 4 load balancer | Network Load Balancer | Azure Load Balancer | passthrough and proxy Network Load Balancers |
| Layer 7 regional | Application Load Balancer | Azure Application Gateway, Application Gateway for Containers | regional Application Load Balancer |
| Global edge, layer 7 | Amazon CloudFront (AWS Global Accelerator for layer 4) | Azure Front Door (Standard, Premium) | global external Application Load Balancer with Cloud CDN, Media CDN |
| WAF | AWS WAF | Azure Web Application Firewall | Google Cloud Armor |
| DDoS | AWS Shield (Standard, Advanced) | Azure DDoS Protection | Google Cloud Armor (Standard, Enterprise) |
| Admin access | Systems Manager Session Manager, EC2 Instance Connect Endpoint | Azure Bastion | Identity-Aware Proxy (IAP) TCP forwarding |
| Object storage | Amazon S3 | Azure Blob Storage | Cloud Storage |
| Block storage | Amazon EBS | Azure Managed Disks | Persistent Disk, Hyperdisk |
| File storage | Amazon EFS, Amazon FSx | Azure Files, Azure NetApp Files | Filestore, Google Cloud NetApp Volumes |
| Managed relational | Amazon RDS | Azure SQL Database, Azure Database for PostgreSQL, Azure Database for MySQL | Cloud SQL |
| Cloud-native relational | Amazon Aurora, Aurora DSQL | Azure SQL Database Hyperscale | AlloyDB for PostgreSQL, Spanner |
| Key-value and document | Amazon DynamoDB | Azure Cosmos DB | Firestore, Bigtable |
| In-memory | Amazon ElastiCache (Valkey, Redis OSS, Memcached), Amazon MemoryDB | Azure Managed Redis | Memorystore |
| Warehouse | Amazon Redshift | Microsoft Fabric (Azure Synapse Analytics for existing estates) | BigQuery |
| Queue | Amazon SQS | Azure Service Bus queues, Azure Queue Storage | Pub/Sub, Cloud Tasks |
| Pub/sub and events | Amazon SNS, Amazon EventBridge | Service Bus topics, Azure Event Grid | Pub/Sub, Eventarc |
| Streaming | Amazon Kinesis Data Streams, Amazon MSK | Azure Event Hubs | Pub/Sub, Managed Service for Apache Kafka |
| Workflow | AWS Step Functions | Azure Logic Apps, Durable Functions | Workflows |
| API management | Amazon API Gateway | Azure API Management | Apigee, API Gateway |
| ETL and Spark | AWS Glue, Amazon EMR | Azure Data Factory, Azure Databricks, Fabric | Dataflow, Dataproc |
| BI | Amazon Quick (formerly QuickSight) | Power BI | Looker |
| Generative AI platform | Amazon Bedrock, Amazon Bedrock AgentCore | Microsoft Foundry (formerly Azure AI Foundry) | Gemini Enterprise Agent Platform (formerly Vertex AI) |
| ML platform | Amazon SageMaker AI | Azure Machine Learning | Gemini Enterprise Agent Platform |
| Search | Amazon OpenSearch Service | Foundry IQ (formerly Azure AI Search) | Agent Search (formerly Vertex AI Search) |
| Cloud permissions | AWS IAM | Azure RBAC with Microsoft Entra ID | Cloud IAM |
| Workforce sign-in | AWS IAM Identity Center | Microsoft Entra ID | Cloud Identity, Workforce Identity Federation |
| Customer sign-in | Amazon Cognito | Microsoft Entra External ID | Identity Platform |
| Workload identity | IAM roles, EKS Pod Identity | managed identities, workload identity federation | service accounts, Workload Identity Federation |
| Guardrails | SCPs and RCPs in AWS Organizations | Azure Policy | Organization Policy Service |
| Keys | AWS KMS, AWS CloudHSM | Azure Key Vault, Managed HSM | Cloud KMS, Cloud HSM |
| Secrets | AWS Secrets Manager | Azure Key Vault | Secret Manager |
| Certificates | AWS Certificate Manager | Key Vault certificates | Certificate Manager |
| Posture and threats | AWS Security Hub, Amazon GuardDuty, Amazon Inspector | Microsoft Defender for Cloud | Security Command Center |
| SIEM | Amazon Security Lake with partner tools | Microsoft Sentinel | Google Security Operations |
| Audit log | AWS CloudTrail | Azure activity log, Entra audit logs | Cloud Audit Logs |
| Data perimeter | VPC endpoint policies, RCPs | Private Link with Azure Policy | VPC Service Controls |
| Native IaC | AWS CloudFormation, AWS CDK | Bicep, ARM templates, deployment stacks | Infrastructure Manager (Terraform) |
| Monitoring | Amazon CloudWatch, AWS X-Ray | Azure Monitor, Application Insights, Log Analytics | Cloud Monitoring, Cloud Logging, Cloud Trace |
| CI/CD | AWS CodePipeline, CodeBuild, CodeDeploy | Azure Pipelines, GitHub Actions | Cloud Build, Cloud Deploy |
| Backup and DR | AWS Backup, AWS Elastic Disaster Recovery | Azure Backup, Azure Site Recovery | Backup and DR Service |
| Cost | AWS Cost Explorer, AWS Budgets, Cost and Usage Reports | Microsoft Cost Management | Cloud Billing reports, budgets, billing export to BigQuery |
| Advisor | AWS Trusted Advisor, AWS Compute Optimizer | Azure Advisor | Active Assist |
| Landing zone | AWS Control Tower | Azure landing zones | Google Cloud setup, enterprise foundations blueprint |
| Migration | AWS Transform MGN (formerly AWS Application Migration Service), AWS DMS | Azure Migrate, Azure Database Migration Service | Migration Center, Migrate to Virtual Machines, Database Migration Service |

### Facts to use the same way everywhere (as of December 2026)

- **AWS App Runner** stopped accepting new customers on 30 April 2026;
  existing services keep running without new features. AWS recommends
  **Amazon ECS Express Mode** (announced 21 November 2025: one command
  creates a Fargate service, an HTTPS Application Load Balancer, autoscaling
  and alarms; no scale to zero). AWS Copilot CLI support ended on 12 June
  2026, AWS App Mesh reached end of support on 30 September 2026 (use ECS
  Service Connect or Amazon VPC Lattice) and AWS Proton on 7 October 2026.
- **AWS service availability update, 30 June 2026:** Amazon Kendra, Amazon Q
  Business and Bedrock Agents Classic closed to new customers on 30 July 2026;
  AWS points to Bedrock Knowledge Bases, Amazon Quick and Amazon Bedrock
  AgentCore. Amazon Pinpoint ended on 30 October 2026.
- **AWS Transform MGN** is the name of AWS Application Migration Service since
  8 June 2026 (same APIs and replication engine). AWS Migration Hub and
  Application Discovery Service closed to new customers on 7 November 2025;
  AWS points new migrations to AWS Transform.
- **Provisioning tools:** Google Cloud Deployment Manager lost support on
  1 April 2026 and is turned down after 30 June 2027 (use Infrastructure
  Manager, which runs Terraform). CDK for Terraform was deprecated and archived
  on 10 December 2025. Azure Blueprints retires on 31 January 2027 (use
  template specs and deployment stacks). IBM completed its acquisition of
  HashiCorp on 27 February 2025.
- **AWS CodeCommit** returned to general availability and reopened to new
  customers on 24 November 2025, after closing to them in July 2024.
- **Amazon QuickSight** became Amazon Quick Suite on 9 October 2025 and is
  now branded **Amazon Quick**; the dashboards part is "Quick Sight".
- **Microsoft Foundry:** Azure AI Foundry was renamed Microsoft Foundry at
  Ignite on 18 November 2025; the Azure AI services brand became **Foundry
  Tools**; the agent runtime is **Foundry Agent Service**. Azure AI Search
  was renamed **Foundry IQ** in November 2026 (endpoints and SDKs still say
  "search"). Azure Active Directory has been Microsoft Entra ID since 2023.
- **Azure Cache for Redis** is retiring: the Enterprise and Enterprise Flash
  tiers on 31 March 2027, the Basic, Standard and Premium tiers on 30
  September 2028. New work uses **Azure Managed Redis**.
- **Azure Front Door (classic)** retires on 31 March 2027 and **Azure CDN
  Standard from Microsoft (classic)** on 30 September 2027; use Azure Front
  Door Standard or Premium. Azure CDN from Edgio was retired in January 2025.
  The Open Service Mesh add-on for AKS retires on 30 September 2027.
- **Gemini Enterprise Agent Platform:** Google renamed Vertex AI to Gemini
  Enterprise Agent Platform at Cloud Next on 22 April 2026 (the API is still
  `aiplatform.googleapis.com`; Vertex AI Search became Agent Search). Do not
  confuse it with **Gemini Enterprise**, the employee app (formerly
  Agentspace). Google's documentation now files these pages under "Gemini
  platform".
- **Cloud Run functions** is the name of Cloud Functions since August 2024.
  Container Registry is shut down; use Artifact Registry. Google Cloud IoT
  Core was retired in August 2023, so Google Cloud has no first-party IoT hub.
- **Google completed its acquisition of Wiz** on 11 March 2026; Wiz keeps
  its brand and still secures AWS, Azure and other clouds.
- **Well-Architected frameworks:** AWS has six pillars (operational
  excellence, security, reliability, performance efficiency, cost
  optimization, sustainability). Azure has five (reliability, security, cost
  optimization, operational excellence, performance efficiency). Google Cloud
  has six (operational excellence; security, privacy and compliance;
  reliability; cost optimization; performance optimization; sustainability),
  plus perspectives such as AI and ML.

### The running example: the shop on three clouds

The same shop as the other tracks (`www.shop.example`, `api.shop.example`,
customers `alice` and `bob`, orders such as `ord_42`), now deployed to a
public cloud. Its parts: a web front end (static assets plus server-side
rendering), the orders `api` and a `worker` on Kubernetes, PostgreSQL as the
system of record, Redis as a cache, object storage for 10 TB of product
images, a queue and event bus for order events, a warehouse for analytics,
and an AI shopping assistant that answers from product descriptions and
reviews (RAG). Use these names so modules agree:

| Item | AWS | Azure | Google Cloud |
| --- | --- | --- | --- |
| Primary region | `eu-west-1` (Ireland) | `westeurope` (Netherlands) | `europe-west1` (Belgium) |
| Secondary region | `us-east-1` | `eastus` | `us-east1` |
| Production container | account `shop-prod` | subscription `shop-prod`, resource group `rg-shop-prod-weu` | project `shop-prod` |
| Shared network | account `shop-network` | subscription `shop-connectivity` | host project `shop-net-host` (Shared VPC) |
| Security and logs | accounts `shop-security`, `shop-log-archive` | subscription `shop-management` | project `shop-security` |

Address plan: hub `10.0.0.0/16`, production EU `10.20.0.0/16`, production US
`10.30.0.0/16`, staging `10.40.0.0/16`, the old data centre `172.16.0.0/16`.
Inside production EU: public or edge subnets from `10.20.0.0/22`, application
subnets from `10.20.16.0/20`, data subnets from `10.20.32.0/22`. Tags or
labels on every resource: `app=shop`, `team=<owner>`, `env=prod`,
`cost-center=cc-1042`, `data-class=<public|internal|confidential>`. People in
examples are the shop's cloud team; use they/them for everyone.

### Labs

- **No cloud account required.** Labs run on a laptop with Docker, Python 3.10
  or later (standard library first), `curl`, `jq`, OpenTofu 1.8 or later with
  mocked providers (tested with 1.13.11; `brew install opentofu`), and `kind`
  and `kubectl` where a cluster helps. Good lab shapes: plan an address space
  with Python's `ipaddress`; evaluate IAM-style policies with a small Python
  evaluator; drive cloud APIs against local emulators; test IaC guardrails
  with `tofu test` and `mock_provider`; build a local edge stack (cache, WAF,
  gateway, app) with Docker; compute composite availability and costs. Any
  step that needs a real account is marked **optional**, says it costs money,
  and ends with the clean-up command.
- **Pinned images and tools** (checked to exist in December 2026):
  `motoserver/moto:5.2.7` (AWS API mock, port `5000`), `amazon/aws-cli:2.43.7`
  (with `--endpoint-url http://moto:5000` and dummy credentials),
  `amazon/dynamodb-local:2.5.3` (port `8000`),
  `mcr.microsoft.com/azure-storage/azurite:3.38.0` (Blob `10000`, Queue `10001`,
  Table `10002`), `mcr.microsoft.com/azure-cli:2.89.1`,
  `fsouza/fake-gcs-server:1.56.1` (port `4443`),
  `gcr.io/google.com/cloudsdktool/google-cloud-cli:596.0.0-emulators`
  (Pub/Sub emulator `8085`, Firestore emulator `8086`), `nginx:1.27`,
  `haproxy:3.0`, `envoyproxy/envoy:v1.40.2`,
  `owasp/modsecurity-crs:4.25.2-nginx-lts` (WAF), `python:3.13-slim`.
  Put containers on one network, `docker network create cloudlab`, and remove
  them at the end. Edge stack ports: CDN cache `8080`, WAF `8081`, gateway
  `8082`, app instances `9001` to `9003`.
- **Comments in `pre.shell` go on their own line** (zsh passes a trailing
  `# comment` to the command).
- **Command summary tables** list the commands the lab used, then the
  equivalent real-cloud commands side by side where they help (`aws`, `az`,
  `gcloud`), one runnable command per row.

## Software Architecture track

Software Architecture modules live in `architecture/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="architecture" data-module="ID">
```

Everything in the module rules, the Security track extras, the APIs track
extras and the System Design extras applies: plate, lede, sections, lab,
command summary, **five or more** quizzes, takeaways, the icon set, an
everyday analogy before each mechanism, acronyms defined on first use, **four
to six figures** per module with **at least two `figure.anim`
walkthroughs**, and an "At a glance" table (`<h2 id="at-a-glance">`) before
the lab. The plate is drawn as a drafting table with a classical facade
automatically. On top of that:

- **Beginner to advanced inside every module.** The first sections assume
  nothing beyond the modules before it: start with the everyday analogy and
  the simplest working example. Build up to real-world detail, and finish the
  teaching part with a `<h2 id="going-deeper">Going deeper</h2>` section
  (advanced variations, research, edge cases, what experienced architects
  argue about) just before "At a glance". The track as a whole runs from
  "what is architecture?" to TOGAF.
- **Same order for every architecture style or pattern:** analogy, what it is,
  how it works (a figure; an animation when it has moving parts), **an
  example** (code in a `pre.code`, a folder layout in a `pre.diagram`, or
  both, on the shop), **real systems that use it** (named products and
  companies, dated), when to use it and when not to, the trade-offs (a small
  table rating it low, medium or high on the quality attributes it affects;
  write your own ratings, do not copy another book's star charts), and the
  common mistakes. Every style named in a module gets at least one concrete
  example; that is the point of the track.
- **Code examples.** Python 3.11 or later (standard library, type hints,
  `dataclasses`, `typing.Protocol`) is the main language because the labs run
  it. Where a style is best known in another ecosystem, add a short snippet
  in that language with `pre.code data-lang="Java"` (or `TypeScript`, `C#`,
  `Go`, `Kotlin`) and name the framework (Spring Boot, ASP.NET Core, NestJS,
  React, SwiftUI, Jetpack Compose). Keep snippets short and correct; never
  invent APIs.
- **Link instead of repeating.** Other tracks already teach the
  infrastructure side of several topics. This track owns the *structure and
  decisions*; summarise their side in a sentence and link (check with `grep`
  that an anchor exists before linking to it):
  System Design for scaling, service discovery, gateways, meshes and cells
  (`../system-design/11-architecture-styles.html`, anchors such as
  `#service-mesh`, `#gateway-bff`, `#cells`, `#strangler-fig`), data patterns
  (`../system-design/12-distributed-data-patterns.html`), messaging
  (`../system-design/10-messaging-streaming.html`), resilience
  (`../system-design/13-resilience-patterns.html`) and SLOs and deployments
  (`../system-design/14-observability-operations.html`); APIs for REST,
  OpenAPI and gateways (`../apis/03-rest-design.html`,
  `../apis/02-api-styles.html`, `../apis/08-api-gateways.html`); Databases
  for engines (`../databases/10-choosing-a-database.html`,
  `../databases/07-analytics-olap.html`, `../databases/09-vector-ai-databases.html`);
  Platform Engineering for Team Topologies and golden paths
  (`../platform-engineering/04-teams-ways-of-working.html`,
  `../platform-engineering/07-golden-paths.html`,
  `../platform-engineering/15-ai-platform-engineering.html`); Cloud for
  per-cloud services, cloud design patterns, reference architectures, the
  well-architected frameworks in detail and migration
  (`../cloud/07-operations-devops-cost.html`, `../cloud/08-cloud-design-patterns.html`,
  `../cloud/09-reference-architectures.html`, `../cloud/10-migration-multicloud-capstone.html`);
  Security for threat modelling and supply chain (`../security/01-security-fundamentals.html`,
  `../security/15-cloud-supply-chain.html`); Kubernetes for sidecars and
  operators (`../modules/06-pods.html`, `../modules/24-extending.html`).
  Link between modules of this track by file (`05-hexagonal-clean-onion.html`)
  and never to an anchor in another module of this track unless you have
  checked that it exists.
- **Accuracy and dates.** Write as of December 2026. Date every fact that
  changes (standards editions, versions, renames, acquisitions). If you are
  not sure of a number, version or date, describe the fact without it rather
  than guess. Paraphrase standards and books instead of quoting long
  passages; short, well-known one-line quotations with attribution are fine.

### Topic ownership

Each topic is taught in full in one module; the others summarise it in a
sentence and link there.

| Module | Owns |
| --- | --- |
| 01 What is software architecture? | definitions (Bass, Clements and Kazman; Fowler's "the important stuff"; Booch's cost of change; ISO/IEC/IEEE 42010:2022 paraphrased), architecture versus design, structures (module, component-and-connector, allocation), the kinds of architect (software, solution, enterprise, technical, data, cloud, security, AI) and what each does, stakeholders and concerns, architecturally significant requirements, constraints, the "laws" (everything is a trade-off, why over how), Conway's law and the inverse Conway manoeuvre, essential and accidental complexity, technical debt in one paragraph, a timeline of the field, a map of every style in the track |
| 02 Design principles and patterns | modularity, information hiding, abstraction, separation of concerns, coupling and cohesion (kinds of each), connascence, SOLID with before-and-after code, DRY, KISS, YAGNI, Law of Demeter, composition over inheritance, tell don't ask, component (package) principles (REP, CCP, CRP, ADP, SDP, SAP) and the main sequence, GRASP in one table, the Gang of Four patterns by family with an example each for the most used ones (Strategy, Observer, Adapter, Facade, Decorator, Factory Method, Builder, Command, Template Method, Composite, Proxy), enterprise application patterns (Repository, Unit of Work, Service Layer, DTO), anti-patterns (big ball of mud, god class, anaemic domain model, golden hammer, lava flow, spaghetti and lasagne code) |
| 03 Quality attributes and trade-offs | functional versus non-functional requirements, ISO/IEC 25010:2023 product quality model (nine characteristics), architecture characteristics (operational, structural, cross-cutting), quality attribute scenarios (source, stimulus, artifact, environment, response, response measure), the utility tree, tactics for availability, performance, security, modifiability, testability, deployability, usability and energy efficiency, trade-off pairs, measuring characteristics, fitness functions at a glance (module 17 owns them) |
| 04 Monoliths, layers and tiers | layers versus tiers, client-server, two-tier, three-tier and n-tier, layered architecture (closed and open layers, the sinkhole anti-pattern), the monolith (single deployment unit) and its kinds, the modular monolith (module boundaries, public APIs, enforcing them with Packwerk-style tools and import rules), peer-to-peer at a glance (module 07 owns it), real examples (Shopify, Basecamp, Stack Overflow, GitLab), when to stay a monolith |
| 05 Hexagonal, onion and clean architecture | ports and adapters (driving and driven, primary and secondary), onion architecture, clean architecture (entities, use cases, interface adapters, frameworks and drivers, the dependency rule), how the three relate, vertical slice architecture, functional core and imperative shell, testing with in-memory adapters, framework examples (Spring Boot, ASP.NET Core, NestJS), the costs (indirection, mapping) |
| 06 User interface architecture | MVC (Smalltalk origins and the web variant: Rails, Django's MTV, Spring MVC, ASP.NET MVC), MVP, MVVM (WPF, Angular, Android ViewModel, SwiftUI), MVI and unidirectional data flow, Flux, Redux and state management, component architecture, rendering architectures (MPA, SPA, SSR, SSG, ISR, islands, React Server Components, resumability), mobile and cross-platform architecture, backends for frontends, micro-frontends (composition at build time, server, edge and runtime; Module Federation), design systems as architecture |
| 07 Pipelines, plug-ins and other classic styles | pipes and filters (Unix pipelines, compilers, ETL, media processing), microkernel and plug-in architecture (VS Code, Eclipse, browsers, IDEs, operating system microkernels, rules engines), blackboard, interpreter and rule-based systems, broker (CORBA, message brokers), primary-replica (master-slave) as a style, peer-to-peer (BitTorrent, blockchains, CRDT-based local-first apps), shared-repository and shared-data styles, process control, the catalogue of Shaw and Garlan's styles |
| 08 SOA, microservices and serverless | SOA, web services and the enterprise service bus, service-based architecture, microservices (characteristics, sizing, granularity disintegrators and integrators), serverless and functions as a service, nano-services and the distributed monolith, data ownership per service in one paragraph (module 13 and System Design 12 own it), real journeys (Amazon, Netflix, Uber's DOMA, Segment's return, Prime Video's monitoring service, Shopify), choosing between them |
| 09 Event-driven, reactive and space-based | events, commands and queries, broker and mediator topologies, Fowler's four meanings (event notification, event-carried state transfer, event sourcing, CQRS) at the architecture level, choreography versus orchestration, the Reactive Manifesto, the actor model (Erlang/OTP, Akka and Apache Pekko, Orleans), stream processing architecture (Kafka Streams, Flink), space-based architecture (processing units, data grids, tuple spaces), event schemas and AsyncAPI, CloudEvents |
| 10 Integration architecture and EIP | integration styles (file transfer, shared database, remote procedure invocation, messaging), the enterprise integration patterns by family (channels, routing, transformation, endpoints, system management) with an example each for the common ones, the ESB, iPaaS (MuleSoft, Boomi, Azure Logic Apps, Workato), API-led connectivity, integration frameworks (Apache Camel, Spring Integration), workflow and orchestration engines (Temporal, Camunda, AWS Step Functions), anti-corruption layers, B2B and EDI, the event mesh |
| 11 Cloud-native architecture | what cloud-native means (CNCF definition), the twelve-factor app (2011, open-sourced for revision in 2024), container design patterns (sidecar, ambassador, adapter, init containers, native sidecars), serverless-first and event-driven cloud designs, multi-tenant SaaS (silo, pool, bridge), cell-based architecture, multi-region active-passive and active-active, edge computing, the well-architected frameworks (AWS six pillars, Azure five pillars, Google Cloud) at the architecture level, linking to the Cloud track for services |
| 12 Domain-driven design | domains and subdomains (core, supporting, generic), ubiquitous language, bounded contexts, context mapping patterns (partnership, shared kernel, customer-supplier, conformist, anti-corruption layer, open host service, published language, separate ways, big ball of mud), tactical patterns (entities, value objects, aggregates and their rules, domain events, repositories, domain services, factories, modules), Event Storming (big picture, process, design level), Domain Storytelling, the Bounded Context Canvas, DDD with microservices and modular monoliths |
| 13 Data architecture | the data architect's job, shared database versus database per service, polyglot persistence, CQRS and event sourcing as architecture choices (System Design 12 owns the mechanics), operational versus analytical data, the data warehouse (Inmon and Kimball, star schemas), the data lake, the lakehouse and open table formats, the medallion layout, Lambda and Kappa architectures, data mesh (four principles), data fabric, data contracts, master and reference data, data governance and lineage |
| 14 Architecture for AI-powered systems | where models sit in an application, the LLM gateway, prompt and context assembly, retrieval-augmented generation as an architecture (ingestion, indexing, retrieval, generation), tool use and function calling, the Model Context Protocol, agent architectures (workflows versus agents; prompt chaining, routing, parallelisation, orchestrator-workers, evaluator-optimiser; multi-agent systems, A2A), memory, guardrails and the OWASP Top 10 for LLM applications, evaluation and observability, cost and latency design, classic ML system architecture (feature store, training pipeline, model registry, online and batch serving, monitoring), hidden technical debt in ML systems. Model internals (transformers, diffusion) are out of scope |
| 15 Documenting architecture | why and for whom, ISO/IEC/IEEE 42010 views, viewpoints and concerns, the 4+1 view model, the C4 model (context, containers, components, code, plus landscape, dynamic and deployment diagrams, notation rules), arc42 (all twelve sections), UML (the seven diagrams worth knowing, with examples), SysML in one paragraph, ArchiMate at a glance (module 19 owns it), diagrams as code (Structurizr DSL, PlantUML and C4-PlantUML, Mermaid, D2), docs as code, keeping diagrams current, common diagram mistakes |
| 16 Decisions, evaluation and governance | architecture decisions and their kinds, architecture decision records (Nygard's format, MADR, Y-statements), decision logs and tooling (adr-tools, Log4brains), RFCs and design documents, trade-off analysis (weighted decision matrices, Pugh matrices, the cost of delay), architecture evaluation (ATAM step by step, CBAM, SAAM, lightweight reviews, ISO/IEC/IEEE 42030 in one sentence), risk storming, architecture katas, architecture review boards versus the advice process, architecture principles, governance that scales (guardrails, golden paths, linting) |
| 17 Evolutionary architecture and modernisation | evolutionary architecture, fitness functions (atomic and holistic, triggered and continual, static and dynamic) and architecture tests (ArchUnit, NetArchTest, import-linter, dependency-cruiser, Packwerk, jQAssistant), technical debt (Cunningham, the debt quadrant, managing a debt register), architecture erosion and drift, modernisation patterns (strangler fig, branch by abstraction, parallel run, expand and contract, change data capture as a bridge, anti-corruption layer), the 7 Rs of cloud migration at the architecture level, socio-technical architecture (Conway in practice, Team Topologies, cognitive load), residuality theory and Wardley mapping at a glance |
| 18 Enterprise architecture and TOGAF | what enterprise architecture is and the four domains (business, data, application, technology), the TOGAF Standard 10th Edition and its structure, the Architecture Development Method phase by phase (inputs, steps, outputs), requirements management, architecture principles, stakeholder management, gap analysis, building blocks (ABBs and SBBs), the Enterprise Continuum, the Architecture Repository, the content framework and metamodel, the architecture capability and governance (Architecture Board, contracts, compliance reviews), levels (strategic, segment, capability), iteration cycles, TOGAF with agile, certifications, criticism and how teams use TOGAF lightly; the shop's acquisition of a marketplace as the worked example |
| 19 Zachman, ArchiMate and other frameworks and tools | the Zachman Framework (rows and columns, what it is and is not), ArchiMate 3.2 (layers, aspects, relationships, viewpoints, with an example), FEAF, DoDAF, NAF and UAF, Gartner's approach, the TIME model and pace layering, business capability maps and value streams, application portfolio management, industry reference models (BIAN, TM Forum ODA, ACORD, HL7 FHIR, ISA-95), SAFe architecture roles and the architectural runway, the EA tool market (SAP LeanIX, Ardoq, Bizzdesign, MEGA HOPEX, Sparx Enterprise Architect, Avolution ABACUS, Orbus, ServiceNow, Archi) and the modelling and diagramming tools (Structurizr, IcePanel, PlantUML, Mermaid, D2, draw.io, Lucidchart, Miro, Visual Paradigm), with a catalog table under `<h2 id="tool-catalog">` |
| 20 Capstone | the shop's architecture end to end: drivers and scenarios, a utility tree, the style decisions (modular monolith core, extracted services, events), a context map, C4 diagrams as code, ADRs, fitness functions, an AI assistant, an ATAM-style review, and a TOGAF-lite roadmap for the marketplace acquisition |

### Facts to use the same way everywhere (as of December 2026)

- **Definitions.** Bass, Clements and Kazman, *Software Architecture in
  Practice* (4th edition, 2021): the set of structures needed to reason about
  a system, made of software elements, the relations among them and the
  properties of both. Martin Fowler (2003, after Ralph Johnson): architecture
  is "the important stuff, whatever that is". Grady Booch: the significant
  design decisions, where significant is measured by cost of change.
  ISO/IEC/IEEE 42010:2022 (replacing the 2011 edition) describes architecture
  as the fundamental concepts or properties of an entity in its environment
  and the principles governing its realisation and evolution (paraphrase it).
  Mark Richards and Neal Ford, *Fundamentals of Software Architecture* (2020;
  second edition 2025): "Everything in software architecture is a trade-off"
  and "Why is more important than how".
- **History anchors.** Conway's law (Melvin Conway, 1968); Dijkstra's layered
  THE system (1968); Parnas on information hiding (1972); MVC (Trygve
  Reenskaug, Xerox PARC, 1978 to 1979); Perry and Wolf (1992); the Gang of
  Four *Design Patterns* (1994); Kruchten's 4+1 view model (1995); Shaw and
  Garlan's *Software Architecture* (1996); POSA volume 1 (1996); Fowler's
  *Patterns of Enterprise Application Architecture* (2002); Hohpe and Woolf's
  *Enterprise Integration Patterns* (2003, 65 patterns); Evans's
  *Domain-Driven Design* (2003); hexagonal architecture (Alistair Cockburn,
  2005); MVVM (John Gossman, Microsoft, 2005); onion architecture (Jeffrey
  Palermo, 2008); the twelve-factor app (Heroku, 2011); Nygard's architecture
  decision records (November 2011); clean architecture (Robert C. Martin, blog
  2012, book 2017); Event Storming (Alberto Brandolini, 2013); microservices
  (James Lewis and Martin Fowler, March 2014); the Reactive Manifesto 2.0
  (2014); Flux (Facebook, 2014) and Redux (2015); AWS Lambda (November 2014);
  *Building Evolutionary Architectures* (Ford, Parsons and Kua, 2017; second
  edition with Pramod Sadalage, 2022); data mesh (Zhamak Dehghani, 2019,
  book 2022); Team Topologies (2019; second edition September 2025).
- **Standards.** ISO/IEC/IEEE 42010:2022 (architecture description),
  42020:2019 (architecture processes), 42030:2019 (architecture evaluation).
  ISO/IEC 25010:2023 product quality model has nine characteristics:
  functional suitability, performance efficiency, compatibility, interaction
  capability (formerly usability), reliability, security, maintainability,
  flexibility (formerly portability) and safety (new). UML 2.5.1 (2017)
  defines 14 diagram types.
- **TOGAF.** Published by The Open Group. TOGAF 9 (2009), 9.1 (2011), 9.2
  (2018), and the **TOGAF Standard, 10th Edition (April 2022)**, which split
  the standard into the TOGAF Fundamental Content and the TOGAF Series
  Guides. The Architecture Development Method (ADM) has a Preliminary Phase,
  Phases A to H (A Architecture Vision, B Business Architecture, C
  Information Systems Architectures for data and applications, D Technology
  Architecture, E Opportunities and Solutions, F Migration Planning, G
  Implementation Governance, H Architecture Change Management) and
  Requirements Management at the centre. Certifications are TOGAF Enterprise
  Architecture Foundation and TOGAF Enterprise Architecture Practitioner
  (plus TOGAF Business Architecture Foundation). Do not state exam formats,
  prices or which document a given section lives in.
- **Other EA frameworks.** Zachman Framework (John Zachman, IBM Systems
  Journal 1987; version 3.0, 2011; six interrogative columns What, How,
  Where, Who, When, Why; six perspective rows Executive, Business
  Management, Architect, Engineer, Technician, Enterprise). ArchiMate (The
  Open Group; 3.0 in 2016, 3.1 in 2019, 3.2 in 2022). FEAF v2 (US federal,
  2013). DoDAF 2.02. NAF v4 (NATO, 2018), which absorbed MODAF. Archi is the
  free open-source ArchiMate tool. **SAP acquired LeanIX in 2023**; call it
  SAP LeanIX. Do not state other vendor ownership changes.
- **Cloud.** AWS Well-Architected has six pillars (operational excellence,
  security, reliability, performance efficiency, cost optimization,
  sustainability, the last added in December 2021). Azure Well-Architected
  Framework has five (reliability, security, cost optimization, operational
  excellence, performance efficiency). Google Cloud calls its framework the
  Google Cloud Well-Architected Framework (formerly the Architecture
  Framework). Heroku open-sourced the twelve-factor manifesto for community
  revision in November 2024. Kubernetes native sidecar containers became
  stable in 1.33 (April 2025).
- **Real-world journeys** (use them as examples, with the year): Shopify's
  modular monolith (2019) and Packwerk (open-sourced 2020); Segment's "Goodbye
  Microservices" (2018); Amazon Prime Video's video-quality monitoring moved
  from distributed serverless components to a single process and cut that
  service's cost by about 90% (2023); Uber's Domain-Oriented Microservice
  Architecture (DOMA, 2020); Netflix's move to AWS microservices (2008 to
  2016); AWS's cell-based architecture guidance (2023) and Slack's cellular
  architecture (2023).
- **AI.** Retrieval-augmented generation (Lewis et al., 2020); ReAct (2022);
  Anthropic's "Building effective agents" (December 2024) names the workflow
  patterns prompt chaining, routing, parallelisation, orchestrator-workers and
  evaluator-optimiser; the Model Context Protocol (Anthropic, November 2024;
  donated to the Agentic AI Foundation under the Linux Foundation in December
  2025); Google's Agent2Agent protocol (April 2025, moved to the Linux
  Foundation in June 2025); OWASP Top 10 for LLM Applications (2025 edition);
  "Hidden Technical Debt in Machine Learning Systems" (Sculley et al., 2015).
- **Tools** (verified December 2026): Structurizr consolidated its CLI, Lite
  and on-premises editions into one image, `structurizr/structurizr`
  ("Structurizr vNext"); Structurizr Lite no longer receives updates.
  ArchUnit 1.4.1, import-linter 2.18 (Python 3.11 or later),
  dependency-cruiser 18.9.1 (Node 22 or later), adr-tools 3.0.0, Log4brains
  1.1.0, Mermaid CLI 12, PlantUML 1.2026.10, D2 0.10.

### The running example: the shop's architecture

The same shop as the other tracks (`www.shop.example`, `api.shop.example`,
customers `alice` and `bob`, orders such as `ord_42`, the logistics partner
`acme-logistics`), now seen through its architecture. Its history is the
spine of the track; all dates and numbers are illustrative, say so once per
module.

- **2015, a monolith.** One web application (`shop-web`, Python) with server
  rendered pages, one PostgreSQL database, three tiers. Five developers.
- **2019, a modular monolith.** About 80 engineers. Deploys collide and
  modules reach into each other's tables, so the code is split into enforced
  modules: `catalog`, `search`, `cart`, `checkout`, `payments`, `inventory`,
  `shipping`, `customers`, `reviews`.
- **2021, the first services.** `payments` (to shrink the PCI compliance
  scope) and `search` (different scaling) are extracted; a mobile app arrives
  with a backend for frontend; order events flow through Kafka.
- **2023, events and data.** Checkout becomes an event-driven saga; a
  lakehouse feeds analytics; about 160 engineers in 20 teams by 2024.
- **2025, AI.** An AI shopping assistant answers questions from product
  descriptions and reviews (retrieval-augmented generation) and checks order
  status through tools exposed with MCP.
- **2026, the acquisition.** The shop buys `bazaar`, a smaller marketplace
  company with its own stack, which turns many questions into enterprise
  architecture questions (modules 18 to 20).
- **People:** `Ines`, the shop's chief architect (enterprise architecture);
  `Omar`, a solution architect for checkout; developers `dev-sam` (catalog)
  and `dev-kim` (checkout). Use they/them for everyone.
- **Code vocabulary:** `Order`, `OrderLine`, `Money`, `Product`, `Cart`,
  `place_order`, `PaymentGateway`, `OrderRepository`, `InventoryService`,
  events `OrderPlaced`, `PaymentCaptured`, `OrderShipped`.

### Labs

- **Labs run on a laptop** with Python 3.11 or later (standard library first;
  a pinned `pip install` inside a virtual environment when a tool is needed),
  `git`, `curl`, `jq`, `sqlite3` and Docker (or Rancher Desktop or Podman
  with the Docker CLI). Node 22 or later is optional (dependency-cruiser,
  Mermaid CLI through `npx`). No lab needs a cloud account or a GUI tool;
  when a step uses one (Archi, a SaaS EA tool), mark it optional.
- **One folder per lab:** `mkdir -p ~/arch-labs/NN && cd ~/arch-labs/NN`
  (NN is the module number), and a clean-up step at the end that removes the
  folder and any containers. Write files with heredocs
  (`cat > checkout.py <<'EOF'` … `EOF`).
- **Test every lab.** Run the Python code of the lab yourself before
  publishing it (`/opt/homebrew/bin/python3` is Python 3.14 on the authoring
  machine) and paste real output into `pre.output`. Container steps cannot be
  run while authoring; use only the commands below for them.
- **Pinned images and commands** (checked to exist):
  - Structurizr (C4, diagrams as code), view in a browser:
    `docker run -it --rm -p 8080:8080 -v "$PWD":/usr/local/structurizr structurizr/structurizr:2026.10.26 local`
    then open http://localhost:8080; it reads `workspace.dsl` from the
    folder. Export: `docker run --rm -v "$PWD":/usr/local/structurizr structurizr/structurizr:2026.10.26 export -workspace /usr/local/structurizr/workspace.dsl -format mermaid -output /usr/local/structurizr/diagrams`
    (formats include `plantuml`, `plantuml/c4plantuml`, `mermaid`, `json`;
    `validate -workspace …` checks a workspace).
  - PlantUML: `docker run --rm -i plantuml/plantuml:1.2026.10 -tsvg -pipe < seq.puml > seq.svg`
  - Mermaid CLI: `docker run --rm -u "$(id -u):$(id -g)" -v "$PWD":/data minlag/mermaid-cli:12.0.1 -i flow.mmd -o flow.svg`
  - Messaging: `redis:7.4`, `rabbitmq:4.0-management`,
    `docker.redpanda.com/redpandadata/redpanda:v24.2.7`; databases:
    `postgres:17`; plain Python services: `python:3.13-slim`.
  - Python packages: `import-linter==2.18`. Java (optional snippets only):
    `com.tngtech.archunit:archunit-junit5:1.4.1`. Node (optional):
    `npx dependency-cruiser@18.9.1`. macOS: `brew install adr-tools`.
  - Local ports, so labs can run side by side: sample services `8081` to
    `8083`, Structurizr `8080`, RabbitMQ `5672` and `15672`, Redis `6379`,
    Kafka API `19092`, PostgreSQL `5432`.
- **Comments in `pre.shell` go on their own line** (zsh passes a trailing
  `# comment` to the command as arguments).
- **Command summary tables** list the commands the lab used, one runnable
  command per row (`python3 …`, `docker run …`, `lint-imports`, `adr new …`,
  `sqlite3 …`).

### Architecture icons for figures

On top of the icons in the Security and Cloud tables, `site.js` defines:

| Icon id | Picture | Icon id | Picture |
| --- | --- | --- | --- |
| `i-hexagon` | hexagon with an inner core (ports and adapters, a bounded context) | `i-puzzle` | puzzle piece (plug-in, module) |
| `i-scale` | balance scales (trade-off) | `i-building` | office buildings (enterprise, business unit) |
| `i-column` | classical column (principle, architecture) | `i-decision` | diamond with a question mark (decision, ADR) |

Also useful: `i-layers` (layers, a stack), `i-gear` (service), `i-package`
(deployable unit), `i-queue` and `i-bolt` (events), `i-db`, `i-gateway`,
`i-browser` and `i-phone` (clients), `i-team` (teams, Conway), `i-book`
(documentation), `i-doc` (a decision record), `i-gauge` (a quality
attribute, a fitness function), `i-sparkle` and `i-robot` (AI), `i-plug`
(an API, a port), `i-branch` (evolution, versions).

### Playground for this track

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `archpick` | Architecture style chooser: answer questions about team size, domain complexity, scale, change rate, consistency, budget and operations maturity (or pick a scenario preset) and get ranked architecture styles with the reason for each and the trade-offs to watch | `data-preset` (`startup`, `scaleup`, `enterprise`, `realtime`, `data`, `ai`) | track home, 01, 20 |

## Artificial Intelligence track

AI modules live in `ai/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="ai" data-module="ID">
```

Everything in the module rules, the Security track extras, the APIs track
extras, the System Design extras and the Databases extras applies: plate,
lede, sections, lab, command summary, **five or more** quizzes, takeaways, the
icon set (including the AI icons below), an everyday analogy before each
mechanism, acronyms defined on first use, **four to six figures** per module
with **at least two `figure.anim` walkthroughs**, and an "At a glance" table
before the lab. The plate is drawn automatically as a neural field with a
small network, and a spark of activation crosses it. On top of that:

- **Pictures carry the module.** Every architecture and every mechanism with
  moving parts gets a stepper: a convolution kernel sliding over pixels, an
  LSTM's gates opening, attention weights forming, a KV cache filling, a
  mixture-of-experts router sending tokens to experts, noise removed step by
  step, a RAG query flowing through retrieval, an agent loop calling tools.
  Draw tensors as small grids of cells, tokens as rounded chips with their
  text, layers as stacked boxes, probabilities as horizontal bars, and data
  flowing through a network as `animateMotion` dots (`k-dot`), at most one or
  two loops per figure.
- **The same order for every architecture or technique:** an everyday
  analogy, the problem it solves, how it works (figure first, then the maths
  in plain words with at most a few short formulas in `<code>`), a minimal
  code sketch (`pre.code data-lang="Python"`, NumPy or PyTorch, under 40
  lines), what it is good and bad at, which real models use it, and common
  misconceptions.
- **Maths without fear.** Say what every formula means in words before you
  show it. Give tensor shapes (`[batch, tokens, d_model]`) and small worked
  numbers (a three-word sentence, four-dimensional embeddings). Never assume
  more calculus than "the slope tells you which way is downhill".
- **Name models with their architecture.** Whenever a real model appears in
  a comparison, give its developer, whether it is open or proprietary, its
  architecture in a phrase (dense decoder-only transformer; sparse mixture of
  experts with N experts; hybrid Mamba-transformer; latent diffusion
  transformer trained with flow matching; Conformer encoder with an RNN-T
  decoder), its size where published (total and active parameters), context
  window, licence and release month. For proprietary models say "not
  published" for anything the vendor has not disclosed, and never repeat
  rumoured parameter counts.
- **Open and proprietary side by side.** Model comparison tables use the
  columns *Model*, *Developer*, *Open or proprietary* (with the licence),
  *Architecture*, *Size and context*, *Released* and *Best for*. Say **open
  weights** when the weights can be downloaded, and **open source** only for
  models that meet the OSI Open Source AI Definition 1.0 (weights, code and
  enough information about the data), such as AI2's OLMo.
- **Link instead of repeating.** Other tracks already teach these; summarise
  in a sentence or two and link: vector embeddings, nearest-neighbour indexes
  (HNSW, IVF, DiskANN), filtering, hybrid search internals, vector databases
  and agent memory stores (`../databases/09-vector-ai-databases.html` with
  `#embeddings`, `#nearest-neighbour`, `#filtering`, `#hybrid-search`, `#rag`,
  `#landscape`, `#beyond-vectors`, `#agents-safely`); GPUs on Kubernetes,
  model serving platforms, LLM gateways, evaluation platforms and MCP servers
  for platforms (`../platform-engineering/15-ai-platform-engineering.html`
  with `#gpus`, `#model-serving`, `#llm-gateways`,
  `#evaluation-observability`, `#mcp`, `#agent-guardrails`); KServe and
  Kubeflow (`../cncf/ai-ml.html#kserve`, `#kubeflow`); JSON-RPC and MCP on the
  wire (`../apis/02-api-styles.html#json-rpc-mcp`) and AI gateways
  (`../apis/08-api-gateways.html#ai-gateways`); where AI sits in an
  application's architecture (`../architecture/14-ai-system-architecture.html`);
  the managed AI platforms of each cloud (`../cloud/06-integration-data-ai.html`);
  caching, rate limiting and resilience (`../system-design/06-caching.html`,
  `../system-design/13-resilience.html`). Link to an anchor only after
  checking with `grep` that the id exists.
- **Link between modules by file** (`05-transformers.html`), and to an anchor
  in another module only when that anchor exists.
- **Accuracy and dates.** Write as of December 2026 and date every fact that
  changes (model releases, versions, licences, laws, prices). Nothing in the
  guide moves faster than AI: say so once per module and point readers to
  the vendor's model card. Use the facts below the same way everywhere. If
  you are not sure of a number, version or date, describe the fact without
  it rather than guess. Never invent benchmark scores; describe what a
  benchmark measures, and if you cite a score give its source and date.
  Never quote prices; describe the pricing model (per million input and
  output tokens, cached input, batch discounts, per second of audio, per
  image).
- **Responsible framing.** Teach the risks (hallucination, bias, prompt
  injection, deepfakes and voice cloning, copyright and data provenance)
  next to the capabilities, without hype or doom. Labs that clone a voice or
  generate images of people use the reader's own voice or synthetic data
  only, and the page says so.

### AI icons for figures

On top of the shared icon set, `site.js` defines `i-brain` (a brain),
`i-neuron` (a small neural network), `i-mic` (microphone, speech input),
`i-speaker` (speaker, speech output), `i-wave` (audio waveform), `i-image`
(a picture), `i-video` (a video camera), `i-chat` (a chat bubble), `i-target`
(a goal, a loss or an objective), `i-dice` (sampling, probability) and
`i-label` (a label or tag). Existing icons that fit AI figures: `i-chip`
(GPU, accelerator), `i-vector` (embeddings), `i-sparkle` (generated output),
`i-robot` (an agent), `i-graph` (a knowledge graph), `i-search`, `i-eye`
(vision), `i-doc`, `i-db`, `i-plug` (a tool or API), `i-shield`
(guardrails), `i-gauge` (an eval score), `i-chart`, `i-code`, `i-user`.

### The running example: the shop's AI

The same shop as the other tracks (`www.shop.example`, `api.shop.example`,
customers `alice` and `bob`, orders such as `ord_42`, a catalog of about 2
million products with descriptions, photos and reviews). Its AI features
are the examples throughout the track; all numbers are illustrative, so say
so once per module.

- The **shop assistant**, a chat assistant in the website and mobile app at
  `assistant.shop.example` that answers product questions from descriptions
  and reviews (RAG) and checks or changes orders through tools (an agent).
- **Semantic search** and **"customers also bought" recommendations**.
- **Review summaries** and **review moderation**.
- **Visual search** ("find products like this photo") and **product image
  generation** for listings.
- **Voice ordering** in the mobile app.
- **Fraud detection** on payments (gradient-boosted trees, not an LLM).
- **Demand forecasting** for the warehouse (time-series models).
- **Support ticket triage** (text classification).

People in examples: `dev-sam` (catalog team) and `dev-kim` (checkout team)
build these features; `alice` and `bob` use them. Use they/them for
everyone.

### Labs

- **Labs run on a laptop, CPU only, with no API keys.** Python 3.12 or 3.13
  in a virtual environment (Python 3.10 reached end of life in October 2026,
  and current NumPy and scikit-learn need 3.12 or later), pinned
  `pip install` lines, and Ollama for local models. A step that uses a hosted model API is marked optional, says it
  costs money and reads its key from an environment variable; no lab needs
  it.
- **One folder per module:** `mkdir -p ~/ai-lab/NN && cd ~/ai-lab/NN`, then
  `python3 -m venv .venv` and `source .venv/bin/activate`. Each lab ends with
  a clean-up step.
- **Write files with a heredoc inside `pre.shell`** (`cat > train.py <<'EOF'`
  … `EOF`) so the copy button gives a runnable command, then run them. Labs
  create their own small datasets the same way (a dozen products, twenty
  reviews), so nothing has to be downloaded except packages and models.
  Training runs finish in under two minutes on a laptop CPU.
- **Local ports**, so labs can run side by side: Ollama `11434`, the lab's own
  Python services `8000` to `8009` (`8000` is the shop assistant API), MCP
  servers over stdio or HTTP on `8010`, Qdrant `6333`, PostgreSQL with
  pgvector `5432`, Langfuse `3000`. The capstone's cluster is
  `kind create cluster --name ai`.
- **Comments in `pre.shell` go on their own line** (zsh passes a trailing
  `# comment` to the command).
- **Command summary tables** list the commands the lab used, one runnable
  command per row.
- Pinned tools, models and packages are listed under "Facts" below; if you
  need another version, check that it exists first.

### Topic ownership

Each topic is taught in full in one module; the others summarise it in a
sentence and link there.

| Module | Owns |
| --- | --- |
| 01 What is artificial intelligence? | definitions (AI, machine learning, deep learning, generative AI, foundation models, AGI as a debated term), a history from Turing (1950) and Dartmouth (1956) through the AI winters, expert systems, ImageNet and AlexNet (2012), the transformer (2017), ChatGPT (2022) and reasoning models (2024 onwards), symbolic versus statistical AI, kinds of learning at a glance, kinds of model at a glance (discriminative and generative; text, vision, audio, multimodal), the model lifecycle (data, train, evaluate, deploy, monitor), what a model really is (a function with parameters), training versus inference, open versus proprietary at a glance, the glossary |
| 02 Machine learning fundamentals | supervised, unsupervised, self-supervised, semi-supervised and reinforcement learning; features, labels and datasets; train, validation and test splits; loss functions; gradient descent in one dimension; overfitting, underfitting, bias and variance; regularisation; cross-validation; linear and logistic regression, k-nearest neighbours, decision trees, random forests, gradient boosting (XGBoost, LightGBM, CatBoost), support vector machines, naive Bayes, k-means, DBSCAN, PCA; metrics (accuracy, precision, recall, F1, ROC AUC, MSE, MAE); class imbalance; data leakage; when classic ML beats deep learning (tabular data) |
| 03 Neural networks and deep learning | the artificial neuron and the perceptron, activation functions (sigmoid, tanh, ReLU, GELU, SiLU/SwiGLU at a glance), layers and multilayer perceptrons, the universal approximation idea, the forward pass, backpropagation and the chain rule in words, optimisers (SGD, momentum, Adam, AdamW), learning-rate schedules and warm-up, batch, layer and RMS normalisation, dropout and weight decay, initialisation, vanishing and exploding gradients, residual connections at a glance, embeddings, tensors and their shapes, mixed precision at a glance, why GPUs made deep learning possible, frameworks (PyTorch, JAX, TensorFlow and Keras) |
| 04 Convolutional and recurrent networks | convolution, kernels, stride, padding, channels, pooling, receptive fields, LeNet, AlexNet, VGG, GoogLeNet/Inception, ResNet and skip connections, MobileNet and EfficientNet, ConvNeXt, U-Net at a glance; recurrent networks, backpropagation through time, LSTM and GRU gates, bidirectional RNNs, sequence-to-sequence encoder-decoders, Bahdanau and Luong attention, why recurrence limits parallelism, 1-D convolutions and WaveNet at a glance, where CNNs and RNNs are still used in 2026 |
| 05 Transformers, layer by layer | tokenisation in use (BPE, WordPiece, SentencePiece; owned in depth by 08), token embeddings, positional encodings (sinusoidal, learned, RoPE, ALiBi), scaled dot-product self-attention with queries, keys and values, causal masking, multi-head attention, the feed-forward block, residual connections, LayerNorm and RMSNorm, pre-norm and post-norm, the output head, softmax and next-token prediction, encoder-only (BERT), decoder-only (GPT) and encoder-decoder (T5, BART), the "Attention Is All You Need" paper (2017), parameter counting, the vision transformer at a glance |
| 06 Modern LLM architectures | multi-query, grouped-query and multi-head latent attention, sliding-window and sparse attention, FlashAttention, long context (RoPE scaling, YaRN, context extension), SwiGLU, mixture of experts (routers, top-k, shared experts, load balancing, expert parallelism at a glance, dense versus sparse trade-offs), state space models (S4, Mamba, Mamba-2), linear attention and RWKV, hybrid models (Jamba, Granite 4, Nemotron-H, Qwen3-Next), diffusion language models at a glance, multi-token prediction, the anatomy of current open models (Llama, Qwen, DeepSeek, gpt-oss, Gemma, Mistral) compared layer by layer |
| 07 Generative architectures | generative versus discriminative models, autoencoders and the latent space, variational autoencoders, GANs (generator, discriminator, mode collapse, StyleGAN), normalising flows at a glance, diffusion models (forward noising, reverse denoising, DDPM, DDIM, noise schedules, classifier-free guidance), latent diffusion and the VAE, U-Net denoisers, diffusion transformers (DiT, MMDiT), flow matching and rectified flow, consistency models and few-step distillation, autoregressive image generation with visual tokens, conditioning (text encoders, ControlNet, image prompts), video and audio diffusion at a glance |
| 08 How large language models are trained | data collection, filtering, deduplication and mixtures, tokeniser training in depth, pretraining objectives, scaling laws (Kaplan, Chinchilla) and compute budgets, distributed training (data, tensor, pipeline, sequence and expert parallelism; ZeRO and FSDP), mixed precision (BF16, FP8) and training stability, checkpoints, mid-training and annealing, synthetic data; post-training: supervised fine-tuning and instruction tuning, RLHF with reward models and PPO, DPO and its relatives, RLAIF and Constitutional AI, GRPO, reinforcement learning with verifiable rewards, reasoning models and test-time compute, chain-of-thought training, distillation into smaller models, model cards and training costs in orders of magnitude |
| 09 Fine-tuning and adapting models | the decision between prompting, RAG and fine-tuning, kinds of fine-tuning (full, continued pretraining, instruction, preference), parameter-efficient fine-tuning (LoRA, QLoRA, DoRA, adapters, prompt and prefix tuning), preparing datasets and chat templates, hyperparameters, catastrophic forgetting, evaluation of a fine-tune, preference tuning in practice (DPO, ORPO, KTO), distillation in practice, model merging, serving many LoRA adapters, tools (Hugging Face Transformers, PEFT and TRL, Unsloth, Axolotl, torchtune, MLX) and managed fine-tuning services |
| 10 Inference, optimisation and serving | the generation loop, prefill and decode, sampling (greedy, temperature, top-k, top-p, min-p, repetition penalties, beam search), structured and constrained decoding, the KV cache and its memory maths, paged attention, continuous batching, prefix caching, speculative decoding (draft models, Medusa, EAGLE), quantisation (INT8, INT4, FP8, FP4; GPTQ, AWQ, GGUF, bitsandbytes), pruning at a glance, latency metrics (time to first token, inter-token latency, throughput), serving engines (vLLM, SGLang, TensorRT-LLM, llama.cpp, Ollama, MLX, NVIDIA Dynamo, llm-d), disaggregated prefill and decode, accelerators (NVIDIA, AMD, Google TPU, AWS Trainium, Groq, Cerebras, Apple silicon), memory sizing, cost per token |
| 11 Language models, proprietary and open | every major text model family with its architecture, sizes, context, licence and strengths: OpenAI, Anthropic, Google, xAI, Amazon, Microsoft, Cohere and Mistral's hosted models; Meta Llama, DeepSeek, Qwen, Mistral, Gemma, Phi, gpt-oss, Kimi, GLM, MiniMax, Granite, Nemotron, OLMo; reasoning models and thinking budgets; small language models and on-device models; code models; embedding models and rerankers; multilingual models; licences and acceptable-use policies; open weights versus open source; how to choose a model (quality, cost, latency, context, privacy, licence) |
| 12 Vision models | how images become tensors and patches, classification backbones (ResNet, ViT, ConvNeXt, EfficientNet), object detection (two-stage, one-stage, YOLO family, DETR family), segmentation (semantic, instance, panoptic; U-Net, Mask R-CNN, SAM), self-supervised encoders (DINOv2, DINOv3), CLIP and SigLIP and zero-shot classification, vision-language models (how a vision encoder is joined to an LLM; open and proprietary VLMs), OCR and document AI, image generation and editing models (Stable Diffusion, FLUX, Imagen, GPT image, Midjourney and others), video generation models, 3D (NeRF, Gaussian splatting) and world models, visual search with image embeddings |
| 13 Speech, voice and audio models | sound as waveforms and spectrograms, mel spectrograms, audio tokens and neural codecs; speech recognition (CTC, RNN-T, attention encoder-decoders, Conformer; Whisper and its successors; streaming ASR; diarisation and voice activity detection); text-to-speech (concatenative to neural, Tacotron and WaveNet, VITS, codec language models, flow and diffusion TTS; voice cloning and its ethics); speech-to-speech and real-time voice models; voice agent pipelines (cascaded versus native, turn-taking, latency budgets, telephony); music and sound-effect generation; audio understanding; the open and proprietary model landscape for each |
| 14 Multimodal and other model types | early and late fusion, native multimodal and any-to-any models, embeddings that share a space (CLIP, ImageBind), time-series foundation models and classic forecasting (ARIMA, gradient boosting) for comparison, tabular foundation models (TabPFN) versus gradient boosting, recommender systems (collaborative filtering, matrix factorisation, two-tower retrieval, ranking models, generative recommenders), graph neural networks, scientific models (AlphaFold and protein design, weather models such as GraphCast and GenCast), robotics and vision-language-action models, world models, reinforcement learning agents (AlphaGo, AlphaZero, MuZero) |
| 15 Prompt and context engineering | anatomy of a prompt, roles and system prompts, instructions, delimiters and XML tags, zero-shot and few-shot, chain of thought and when reasoning models make it unnecessary, prompt chaining at a glance, structured output (JSON mode, JSON Schema, grammars), function and tool calling mechanics, context windows and their limits ("lost in the middle", context rot), prompt caching, context engineering (what goes into the window, compaction, memory files, sub-agents), prompt templates and versioning, prompt injection at a glance (owned by 18), multimodal prompts |
| 16 Retrieval-augmented generation | why models need retrieval, the indexing and query pipelines, document parsing, chunking strategies (fixed, recursive, semantic, structure-aware, late chunking), embeddings in use, retrieval (dense, sparse BM25, hybrid with reciprocal rank fusion), reranking with cross-encoders, metadata filtering, query transformation (rewriting, multi-query, HyDE, step-back, decomposition), contextual retrieval, parent-document and small-to-big retrieval, citations and grounding, GraphRAG, agentic RAG, corrective and self-reflective RAG (CRAG, Self-RAG), multimodal RAG, long context versus RAG, caching, RAG evaluation (context precision and recall, faithfulness, answer relevance; RAGAS), frameworks (LlamaIndex, LangChain, Haystack), failure modes |
| 17 AI agents, tools and MCP | what an agent is, workflows versus agents, the building-block patterns (prompt chaining, routing, parallelisation, orchestrator-workers, evaluator-optimiser), the agent loop and ReAct, tool design, planning and reflection, memory (short-term, long-term, episodic), multi-agent systems (supervisor, hierarchical, swarm, handoffs), the Model Context Protocol in depth (hosts, clients, servers, tools, resources, prompts, transports, authorisation), Agent2Agent, computer-use and browser agents, coding agents, deep-research agents, agent frameworks and SDKs, human in the loop, agent security (least privilege, sandboxes, approvals, the lethal trifecta), cost and reliability |
| 18 Evaluation, safety and governance | benchmarks and their limits (contamination, saturation), leaderboards and arenas, evals for your own application (golden datasets, unit-test style evals, regression suites), LLM-as-judge and its biases, human evaluation, online evaluation and A/B tests, hallucination and grounding, prompt injection (direct and indirect), jailbreaks, data leakage, the OWASP Top 10 for LLM applications and for agentic applications, guardrails (input and output filters, Llama Guard and similar classifiers), red teaming, observability and tracing (OpenTelemetry GenAI conventions, Langfuse and others), bias and fairness, alignment and interpretability at a glance, privacy and copyright, watermarking and content provenance (C2PA, SynthID), regulation and standards (EU AI Act, NIST AI RMF, ISO/IEC 42001) |
| 19 AI architectures in the real world | how leading AI systems are put together, each as a reference architecture traced end to end: a chat assistant at scale, enterprise search and knowledge assistants, a customer-support agent, coding assistants and agents, a voice agent, recommendation and ranking at scale, fraud detection in real time, intelligent document processing, visual search, content moderation, AI gateways with model routing, cascades and fallbacks, semantic caching, compound AI systems, the MLOps and LLMOps lifecycle (feature stores, registries, CI for prompts and models, monitoring for drift), build versus buy, cost and latency engineering |
| 20 Capstone | the shop assistant designed, built with a local model, evaluated, guarded and deployed to Kubernetes, then a plan for running it in production |

### Playgrounds for this track

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `gradient` | Gradient descent on a one-dimensional loss curve: pick the learning rate and starting point, step or play, and watch it converge, crawl or overshoot and diverge | `data-lr` (default 0.1), `data-start` (default −2), `data-curve` (`bowl`, `valleys`) | 02, 03 |
| `neuralnet` | A tiny neural network trained live in the browser on two-dimensional toy data (two blobs, XOR, circles, spiral): choose hidden units, activation and learning rate, and watch the decision boundary and loss change | `data-dataset` (`blobs`, `xor` default, `circles`, `spiral`), `data-hidden` (2–8), `data-activation` (`tanh`, `relu`), `data-lr` | 03 |
| `convolution` | A 3×3 kernel sliding over a small pixel image: choose blur, sharpen, edge or a custom kernel, step through positions and see each output value computed | `data-kernel` (`identity`, `blur` default, `gaussian`, `sharpen`, `edge`, `sobel`, `custom`) | 04 |
| `tokenizer` | A toy byte-pair encoding tokenizer: type text, step through the merges, see tokens and IDs, and compare character, word and BPE token counts | `data-value`, `data-merges` (merges shown at the start, default 30) | 05, 08 |
| `attention` | Scaled dot-product attention on a short sentence with small toy embeddings: click a token to see its query against every key, the softmax weights and the weighted sum, with causal masking on or off | `data-value` (up to 10 words), `data-causal="on"` | 05 |
| `diffusion` | Forward noising and reverse denoising of a small image: drag the timestep, watch noise added and removed, and compare schedules | none; optional `data-image` (`smiley`, `shoe`), `data-t` (default 250) | 07 |
| `sampling` | A next-token probability distribution with temperature, top-k, top-p and min-p controls, and a button that samples tokens so you can see the variety change | `data-temperature` (default 1) | 10, 15 |
| `vram` | Memory calculator for serving a model: parameters, precision, layers, KV heads, context length and batch size give the weight and KV-cache memory and which GPUs it fits | `data-preset` (`llama-1b`, `llama-8b` default, `llama-70b`, `llama-405b`, `mixtral`, `qwen-30b`, `qwen-235b`), `data-weights` (bytes per weight: 2, 1, 0.5), `data-context`, `data-sequences` | 10, 19 |
| `chunking` | Paste a document, pick a chunking strategy, size and overlap, see the chunks highlighted, then run a query to see which chunks keyword and hybrid retrieval would return | none; optional `data-strategy` (`chars`, `words`, `recursive`, `heading`), `data-query` | 16 |

### Reference page

`ai/models.html` is a filterable catalog of more than 300 models, proprietary
and open, by type (language, reasoning, code, small and on-device, embedding,
reranker, vision understanding, vision-language, detection and segmentation,
image generation, video generation, 3D and world, speech recognition,
text-to-speech, speech-to-speech, music and audio, multimodal, time series,
tabular, recommender, science, robotics), with developer, open or
proprietary with licence, architecture, size and context, release date and
best for. It uses the same markup as `databases/catalog.html`
(`table.catalog`, the filter bar and chips) with
`<body data-root=".." data-page="reference" data-track="ai" style="--stage-color: var(--stage-reference)">`.

### Facts to use the same way everywhere (as of December 2026)

Checked against PyPI, GitHub releases, vendor documentation and the
standards bodies on 17 December 2026. Date every fact that changes, and if a
fact you need is not here and you cannot confirm it, describe it without the
number or date.

**Lab tooling (pin exactly these):**

- **Ollama** v0.40.23 (14 December 2026). Install on macOS with
  `brew install ollama` or on macOS and Linux with
  `curl -fsSL https://ollama.com/install.sh | sh`; start it with
  `ollama serve`. API on `http://localhost:11434`: `/api/generate`,
  `/api/chat`, `/api/embed`, and the OpenAI-compatible
  `/v1/chat/completions`. Structured output: the `format` field takes
  `"json"` or a full JSON Schema. Tool calling: a `tools` array on
  `/api/chat`. Hybrid thinking models (`qwen3:0.6b`, `qwen3:1.7b`, `qwen3:8b`,
  `qwen3:14b`) accept `"think": false`; `qwen3:4b` is the always-thinking
  2507 build, so a lab that needs a 4B Qwen without thinking uses
  `qwen3:4b-instruct`. Tags ending
  in `:cloud` run in Ollama's cloud and need an account: labs use local tags
  only.
- **Ollama models for labs** (download size): chat `llama3.2:3b` (2.0 GB,
  tool calling, 128K context) as the default, `llama3.2:1b` (1.3 GB) or
  `gemma3:1b` (806 MB) for the smallest machines, `qwen3:1.7b` (1.4 GB, hybrid
  thinking that can be switched off) for reasoning experiments,
  `qwen3:4b-instruct` (2.5 GB, no thinking) for better tool use, `qwen3:4b`
  (2.5 GB, always thinks), `granite4:350m-h`
  (366 MB, a hybrid Mamba-transformer) to show a hybrid running locally;
  embeddings `nomic-embed-text` (274 MB, 768 dimensions) as the default,
  `embeddinggemma` (622 MB) and `qwen3-embedding:0.6b` (639 MB); vision
  `qwen3-vl:2b-instruct` (1.9 GB; plain `qwen3-vl:2b` is the thinking variant)
  or `moondream` (1.7 GB); `gpt-oss:20b` (14 GB) only
  as an optional step for machines with 16 GB or more.
- **Python packages** (all have wheels for Python 3.12 and 3.13 on macOS
  arm64 and Linux x86_64): `numpy==2.5.5`, `scikit-learn==1.10.0`,
  `torch==2.15.0` (on Linux add
  `--index-url https://download.pytorch.org/whl/cpu` for the small CPU
  build; Mac wheels need macOS 14 or later), `transformers==5.27.1`,
  `sentence-transformers==6.3.0`, `tiktoken==0.14.0`, `datasets==5.2.0`,
  `peft==0.22.0`, `trl==1.20.0`, `accelerate==1.16.0`, `ollama==0.6.5`
  (the Python client), `openai==3.72.0`, `mcp==2.3.0` (the official Python
  SDK; 2.0.0 came out on 28 July 2026 with the new specification; in 2.x
  `mcp.server.fastmcp` is gone: servers use `from mcp.server import
  MCPServer`, clients the new `Client` class, and tools raise `ToolError`
  for errors the model should see),
  `qdrant-client==1.20.1`, `faiss-cpu==1.16.1`, `rank-bm25==0.2.2`,
  `ragas==0.4.4`, `langgraph==1.3.4`, `pydantic==2.14.4`,
  `faster-whisper==1.2.1` (with `av==18.1.1`: PyAV 19 breaks it), `pillow==13.0.0`, `matplotlib==3.11.2`,
  `ultralytics==8.4.244` (AGPL-3.0: say so when you use it).
  `transformers` 5 changed some APIs from 4.x: write code for 5.
- **Serving engines:** vLLM 0.35.0 (8 December 2026, Linux), SGLang 1.0.0
  (December 2026), llama.cpp (rolling builds, plus semver releases since
  2026; v1.2.0 on 16 December 2026), TensorRT-LLM 1.3.0 (November 2026),
  NVIDIA Dynamo 1.7, llm-d 1.1.0 (1.0 in October 2026), MLX 0.32 on Apple
  silicon. Hugging Face **TGI is archived** (maintenance mode from late
  2025, last release v3.3.7 in December 2025); its README recommends vLLM,
  SGLang, llama.cpp or MLX.

**Frameworks and protocols:**

- **LangChain and LangGraph 1.0** reached general availability in October
  2025 (agents are built with `create_agent`). **LlamaIndex** is still on
  0.14. **CrewAI** 1.0 came out in October 2025. **Microsoft Agent
  Framework** 1.0 (.NET and Python) reached general availability in April
  2026 and succeeds AutoGen and Semantic Kernel, which are in maintenance
  mode. **OpenAI Agents SDK** launched in March 2025; AgentKit (October 2025)
  shut down its Agent Builder and hosted Evals on 30 November 2026 (ChatKit
  remains). **Google Agent Development Kit (ADK)** 1.0 came out in May 2025
  and 2.0, a graph-based workflow runtime, in May 2026. The **Claude Agent
  SDK** is the renamed Claude Code SDK (September 2025). AWS **Strands
  Agents** 1.0 (July 2025) and **Amazon Bedrock AgentCore** (generally
  available October 2025). **Pydantic AI** v2 (June 2026). **smolagents**
  from Hugging Face.
- **Model Context Protocol (MCP)** specification revisions: 2024-11-05,
  2025-03-26, 2025-06-18, 2025-11-25 and the current **2026-07-28**, the
  biggest change so far: the protocol core is stateless (no initialize
  handshake, no `Mcp-Session-Id`), multi-round-trip requests and a formal
  extensions framework were added, Tasks and MCP Apps became extensions, and
  roots, sampling and logging were deprecated. Specifications now follow a
  six-month cycle. MCP was donated to the **Agentic AI Foundation** under
  the Linux Foundation, formed on 9 December 2025 with MCP (Anthropic),
  goose (Block) and AGENTS.md (OpenAI) as founding projects. **MCP Apps**
  (interactive UI from MCP servers, building on OpenAI's Apps SDK of October
  2025) has a stable extension specification dated 2026-01-26.
- **Agent2Agent (A2A)** was announced by Google in April 2025, moved to the
  Linux Foundation in June 2025 and reached v1.0 in early 2026.
  **AGENTS.md** is an open format for instructions to coding agents.

**Safety, security and governance:**

- **EU AI Act:** in force 1 August 2024; prohibitions from 2 February 2025;
  general-purpose AI (GPAI) model obligations from 2 August 2025 (GPAI Code
  of Practice published 10 July 2025); Commission enforcement powers over
  GPAI from 2 August 2026; Article 50 transparency duties from 2 August
  2026. The **Digital Omnibus on AI** was adopted as Regulation (EU)
  2026/1744 (in force 27 July 2026): Annex III high-risk obligations now
  apply from **2 December 2027** and Annex I (products) from **2 August
  2028**; generative systems already on the market had until 2 December 2026
  to add machine-readable marking of AI-generated content.
- **NIST AI Risk Management Framework 1.0** (January 2023) and its
  Generative AI Profile, NIST AI 600-1 (July 2024). **ISO/IEC 42001:2023**
  is the certifiable AI management-system standard.
- **OWASP Top 10 for LLM Applications 2025:** LLM01 Prompt Injection, LLM02
  Sensitive Information Disclosure, LLM03 Supply Chain, LLM04 Data and Model
  Poisoning, LLM05 Improper Output Handling, LLM06 Excessive Agency, LLM07
  System Prompt Leakage, LLM08 Vector and Embedding Weaknesses, LLM09
  Misinformation, LLM10 Unbounded Consumption. OWASP announced a 2026 update
  in September 2026 (Excessive Agency moves up to third, a new "Hidden
  Context Exposure" entry); teach the 2025 list item by item and mention
  the 2026 update without listing its full order.
- **OWASP Top 10 for Agentic Applications** (December 2025): ASI01 Agent
  Goal Hijack, ASI02 Tool Misuse and Exploitation, ASI03 Identity and
  Privilege Abuse, ASI04 Agentic Supply Chain Vulnerabilities, ASI05
  Unexpected Code Execution, ASI06 Memory and Context Poisoning, ASI07
  Insecure Inter-Agent Communication, ASI08 Cascading Failures, ASI09
  Human-Agent Trust Exploitation, ASI10 Rogue Agents.
- **United States:** Executive Order 14179 (January 2025) revoked EO 14110;
  America's AI Action Plan (July 2025); no federal law pre-empting state AI
  laws as of December 2026.

**Benchmarks** (describe what they measure; cite a score only with its
source and date):

- Saturated or nearly so: MMLU and MMLU-Pro (multiple-choice knowledge),
  GPQA Diamond (198 "Google-proof" graduate science questions), AIME (30
  competition maths problems a year), SWE-bench Verified (500 real GitHub
  issues; OpenAI stopped reporting it in February 2026 as saturated and
  contaminated), OSWorld (computer use on a real desktop).
- Still discriminating: Humanity's Last Exam (about 2,500 expert questions,
  January 2025), ARC-AGI-2 (novel grid puzzles, March 2025) and **ARC-AGI-3**
  (interactive games with no instructions, launched 25 March 2026, where
  frontier models scored under 1% at launch), FrontierMath (research-level
  maths, Epoch AI), SWE-bench Pro (harder multi-file tasks, Scale AI,
  September 2025), Terminal-Bench (agent tasks in a terminal), τ²-bench
  (tool-using agents with a simulated user), GDPval (expert-graded work
  across 44 occupations, OpenAI, September 2025).
- **Arena** (formerly LMArena, renamed January 2026): crowdsourced pairwise
  votes turned into Elo-style rankings. **METR's time horizon:** the length
  of task (in human working time) an agent completes half the time; it has
  doubled roughly every seven months over the long run, faster recently.

**Hardware** (memory per accelerator): NVIDIA H100 80 GB, H200 141 GB, B200
192 GB, B300 (Blackwell Ultra, shipping from late 2025) 288 GB, Vera Rubin
288 GB HBM4 (production racks from the second half of 2026); AMD Instinct
MI355X 288 GB (June 2025) and MI450-class 432 GB HBM4 (from the second half
of 2026); Google TPU v7 Ironwood 192 GB (generally available November 2025);
AWS Trainium2 96 GB and Trainium3 144 GB (generally available December
2025); Microsoft Maia 200 (January 2026, internal use). Apple silicon Macs
run local models well because CPU and GPU share up to 128 GB or more of
unified memory.

**Model landscape** (checked on vendor pages and model cards in December
2026; anything only reported by third parties is said as "reported" or left
out; never name a model you cannot find on its maker's own site, because
fake model pages such as "Llama 5" or "Phi-5" are common):

- *Anthropic Claude:* Fable 5.2 (9 November 2026, the top tier, with Mythos
  5.2 as the same model with fewer safeguards for verified organisations),
  Opus 5.5 (22 September 2026), Sonnet 5.5 (28 September 2026), Haiku 5.5
  (7 October 2026); all 5.x models have a 1M-token context and adaptive
  thinking with an `effort` setting.
- *OpenAI:* GPT-5 (7 August 2025) merged reasoning into the main line; GPT-6
  family: GPT-6 Luna (22 September 2026, cheapest), GPT-6.1 Terra (26
  October 2026, fast), GPT-6.2 Sol (17 November 2026, everyday and agentic),
  GPT-6.3 Astra (11 December 2026, flagship, takes audio and video input);
  1.05M-token context. o1 (2024) and o3 (April 2025) were the first
  reasoning models. Retired in the API (OpenAI's deprecations page): o1,
  o3-mini, o4-mini, gpt-4.1-nano and gpt-image-1 on 23 October 2026; o3,
  o3-pro, GPT-5, GPT-5 mini and nano on 11 December 2026; GPT-4o and
  GPT-4.1 scheduled for 14 January 2027; dall-e-2 and dall-e-3 on 12 May
  2026; the Assistants API on 26 August 2026; the Evals API on 30 November
  2026; self-serve fine-tuning on 15 December 2026. Open weights: gpt-oss-120b (117B total, 5.1B active)
  and gpt-oss-20b (21B, 3.6B active), MoE, Apache 2.0, 5 August 2025.
- *Google Gemini:* Gemini 3 Pro (18 November 2025), Gemini 3.5 Flash (19 May
  2026), Gemini 4 family named after elements (Carbon for reasoning, Neon,
  Hydrogen for fast and cheap; November 2026). Open weights: Gemma 4 (2
  April 2026; E2B, E4B, 26B-A4B MoE, 31B dense; Apache 2.0, the first Gemma
  under Apache).
- *Others, proprietary:* xAI Grok 4.7 (21 September 2026); Amazon Nova 2
  (December 2025); Microsoft MAI-Thinking-1 (MoE, preview August 2026);
  Meta's closed Muse Spark (8 April 2026) after Meta moved from Llama to
  Muse.
- *Open weights:* Llama 4 Scout and Maverick (5 April 2025, MoE, 17B active,
  Llama 4 Community licence); DeepSeek V3 (December 2024, 671B/37B, MLA and
  DeepSeekMoE), DeepSeek-R1 (20 January 2025, reasoning trained with GRPO),
  V3.2 (DeepSeek Sparse Attention), **DeepSeek V4-Pro** (1.6T/49B) and
  V4-Flash (284B/13B) (24 April 2026, 1M context, MIT); Qwen3 (29 April 2025,
  dense 0.6B–32B and MoE 30B-A3B, 235B-A22B, Apache 2.0), Qwen3-Next (Gated
  DeltaNet plus gated attention, 3:1), **Qwen3.5** (February 2026, MoE up to
  397B-A17B and dense 0.8B–27B, natively multimodal); Mistral Small 4 (March
  2026, Apache 2.0) and Mistral Large 4 (October 2026, 1T/49B, custom
  open-weight licence); Kimi K2 (2025, 1T/32B) and Kimi K3 (July 2026,
  2.8T/104B, custom licence); GLM-4.5 (MIT) and GLM-5.3; MiniMax-M1 (lightning
  attention) and M3; Cohere Command A+ (May 2026, 218B/25B MoE, Apache 2.0);
  IBM Granite 4.0 (October 2025, Mamba-2 and attention hybrid, Apache 2.0);
  NVIDIA Nemotron 3 (Mamba-2, MoE and attention hybrid); Microsoft Phi-4
  (14B, MIT); Ai2 Olmo 3 (November 2025, fully open: data, code and
  checkpoints); Amazon Ergo (1 December 2026, 1.1T/55B, custom licence).
- *Diffusion language models:* Inception Mercury (February 2025) and Mercury
  2 (February 2026); Gemini Diffusion (May 2025, experimental); LLaDA (Ant
  Group); DiffusionGemma (June 2026, open).
- *Embeddings:* OpenAI text-embedding-3 (January 2024, up to 3072
  dimensions, Matryoshka), Gemini Embedding, Cohere Embed v4 and Embed 5,
  Voyage 4 (January 2026), Qwen3-Embedding and Qwen3-Reranker (June 2025,
  Apache 2.0), EmbeddingGemma (308M, September 2025), BGE-M3,
  nomic-embed-text (768 dimensions).
- *Vision:* CLIP (2021) and SigLIP 2 (2025) for image-text embeddings; DINOv3
  (August 2025) self-supervised features; SAM 3 (19 November 2025, promptable
  segmentation with text concepts); YOLO26 (January 2026, AGPL or enterprise
  licence) and RF-DETR (Apache 2.0) for detection; vision-language models
  Qwen3-VL (September 2025), InternVL3.5, Molmo 2, SmolVLM2; document OCR
  models olmOCR 2, DeepSeek-OCR, PaddleOCR-VL, granite-docling.
- *Image and video generation:* Stable Diffusion 3.5 (MMDiT with rectified
  flow), FLUX.2 (November 2025, 32B rectified-flow transformer) and FLUX 3
  (July 2026), Qwen-Image (20B MMDiT, Apache 2.0), gpt-image-1 (April 2025)
  and gpt-image-2 (April 2026), Google's Nano Banana line (Gemini image
  models; Imagen retired in their favour), Veo 3 and 3.1, Wan 2.1 and 2.2
  (open, Apache 2.0, DiT with flow matching; 2.2 adds mixture of experts),
  HunyuanVideo 1.5, LTX-2, Kling, Runway Gen-4.5. OpenAI's Sora 2 (30
  September 2025) was discontinued (app closed April 2026, API removed
  September 2026).
- *Speech and audio:* Whisper large-v3 and large-v3-turbo (MIT), NVIDIA
  Parakeet TDT v3, Voxtral (Mistral, Apache 2.0); speech-to-speech
  gpt-realtime (28 August 2025) and Gemini Live; text to speech Kokoro-82M
  (Apache 2.0), ElevenLabs Eleven v3; music Suno and Udio (label settlements
  late 2025), Lyria 3; omni models Qwen3-Omni (Thinker–Talker MoE).
- *Other types:* time series TimesFM 2.5, Chronos-2 and Chronos-3 (Amazon,
  6 December 2026, 25M to 1.5B parameters; Python package
  `chronos-forecasting==3.0.0`, Apache 2.0), Moirai 2.0; tabular
  TabPFN v2 and 2.5; recommendation HSTU (generative recommenders); science
  AlphaFold 3 (code and weights for academic use; code Apache 2.0 from June
  2026), Boltz-2, AlphaGenome, weather GraphCast, GenCast and WeatherNext 2,
  Aurora; robotics vision-language-action models π0 and π0.5, Gemini
  Robotics 1.5, NVIDIA GR00T N1.x; world models Genie 3, Cosmos, V-JEPA 2.
- *Open weights versus open source:* OSAID 1.0 (28 October 2024) needs data
  information, code and weights under OSI-approved terms. Most "open" models
  (Qwen, DeepSeek, gpt-oss, Gemma 4) are open weights only; custom licences
  (Llama, Muse, Kimi, Mistral Large 4, Ergo) add usage limits; Ai2's OLMo
  passed OSI's validation and Olmo 3 is widely described as fully open.

## Engineering Leadership track

Engineering Leadership modules live in `leadership/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="leadership" data-module="ID">
```

The track is for engineering managers, senior managers and directors, and
for a **Head of Platform Engineering**: Agile, Scrum, Kanban and SAFe,
estimation and forecasting, capacity and prioritisation, OKRs and metrics,
strategy and roadmaps, budgets and business cases, people, stakeholders and
the operating rhythm. Everything in the module rules, the Security track
extras, the APIs track extras and the System Design extras applies: plate,
lede, sections, lab, command summary, **five or more** quizzes, takeaways,
the icon set, an everyday analogy before each mechanism, acronyms defined on
first use, **four to six figures** per module with **at least two
`figure.anim` walkthroughs** (the first with `data-autoplay`), and an "At a
glance" table (`<h2 id="at-a-glance">`) before the lab. The plate is drawn
as a planning wall (quarter columns, swimlanes, a timeline with a walking
milestone and a small roadmap) automatically. On top of that:

- **Ideas, then practice, then judgement.** For every framework or practice:
  the everyday analogy, what it is and where it came from (dated), how it
  works (a figure; an animation when it has moving parts or a sequence), a
  worked example on the shop, when it fits and when it does not, and the
  anti-patterns. Leadership has few right answers: when there are several
  credible ways (Scrum or Kanban, dated or now/next/later roadmaps, central
  or federated budgets, mandate or pull), show them side by side in a
  `div.grid-2` or a comparison table with when each fits.
- **Templates the reader can copy.** Every module gives at least one
  copy-ready template in `<pre class="code" data-lang="Markdown">` (a sprint
  goal, a roadmap one-pager, an OKR set, a budget request, a business case
  outline, a one-to-one agenda, a RAID log, a strategy document) or a table
  the reader can reuse. Fill it in for the shop first, then give the blank.
- **A platform lens in every module.** Every module has a section
  `<h2 id="platform-lens">For platform teams</h2>` (modules 17 and 18 are
  entirely about platform teams and may skip it) on how the topic changes
  for a platform engineering team and its leader: interrupts and
  keep-the-lights-on work, internal customers, migrations, adoption,
  service levels, central funding.
- **Charts drawn by hand in SVG.** Burndown and burnup charts, cumulative
  flow diagrams, Monte Carlo histograms, roadmap timelines, Gantt bars,
  budget bars and risk matrices are drawn inline with the shared classes,
  never as images. Compute the coordinates; label axes; keep the rules in
  [Figures and animations](#figures-and-animations).
- **Status colours in figures** mean the same thing everywhere: `k-pod`
  (green) done or on track; `k-pod-new` (blue) in progress or "now";
  `k-svc` (yellow) a milestone, a decision or at risk; `k-pod-bad` (red)
  blocked, late or over budget; `k-ghost` (dashed) later, planned or not yet
  committed; `k-box` neutral; `k-node` a grouping (a team, a train);
  `k-panel` a background or a caption panel. Use the icons, including the
  leadership icons `i-calendar` (sprints, quarters, dates), `i-compass`
  (strategy, direction), `i-megaphone` (communication, announcements) and
  `i-ladder` (career ladders, levels), and `i-team`, `i-user`, `i-road`
  (roadmaps), `i-flag` (milestones), `i-target` (goals, OKRs), `i-coin`
  (money), `i-chart`, `i-gauge`, `i-decision`, `i-scale` (trade-offs),
  `i-doc`, `i-clock`, `i-check`, `i-cross`, `i-sync` (iterations), `i-rocket`
  (releases), `i-search` (discovery), `i-puzzle` (dependencies).
- **Link instead of repeating.** The Platform Engineering track already
  teaches platform as a product, Team Topologies, FinOps, platform
  operations, metrics and maturity. This track owns the *leadership and
  management* side; summarise the platform side in a sentence and link
  (check with `grep` that an anchor exists before linking to it):
  `../platform-engineering/03-platform-as-a-product.html` (`#roadmaps`,
  `#prioritisation`, `#tvp`, `#vision-charter`, `#adoption`, `#deprecation`,
  `#support`), `../platform-engineering/04-teams-ways-of-working.html`
  (`#team-topologies`, `#cognitive-load`, `#team-shapes`, `#roles`,
  `#funding`, `#ways-of-working`, `#innersource`),
  `../platform-engineering/10-security-governance-finops.html#finops`,
  `../platform-engineering/11-platform-operations.html` (`#platform-slos`,
  `#on-call-incidents`, `#change-management`, `#upgrades-lifecycle`,
  `#support-model`, `#communication`, `#toil`),
  `../platform-engineering/12-measuring-platforms.html` (`#dora`, `#space`,
  `#devex`, `#dx-core-4`, `#platform-metrics`, `#business-case`,
  `#goodhart`), `../platform-engineering/13-maturity-models.html`
  (`#cncf-model`, `#microsoft-model`, `#running-an-assessment`, `#roadmaps`),
  `../platform-engineering/16-capstone-platform.html` (`#first-year`,
  `#roadmap`, `#team-setup`, `#budget`, `#risks`, `#charter`, `#pitch`);
  System Design for SLOs, error budgets and capacity planning
  (`../system-design/14-observability-operations.html#slos`,
  `#capacity-planning`, `#cost`) and estimation of load
  (`../system-design/02-estimation.html`). The Software Architecture,
  Cloud and AI tracks are being written: link to their module files
  (`../architecture/16-decisions-evaluation.html` for ADRs and RFCs,
  `../architecture/17-evolutionary-architecture.html` for technical debt
  and modernisation, `../cloud/07-operations-devops-cost.html` for cloud cost
  operations, `../ai/18-evaluation-safety.html` for AI governance) but not to
  anchors inside them. Link between modules of this track by file
  (`06-estimation-forecasting.html`) and to an anchor in another module of
  this track only when you have checked that it exists.
- **Accuracy and dates.** Write as of December 2026. Date every fact that
  changes (framework versions, guide editions, books, acquisitions). If you
  are not sure of a number, version or date, describe the fact without it
  rather than guess. Paraphrase guides and books instead of quoting long
  passages; short, well-known one-line quotations with attribution are fine.
  Accounting, tax and employment law differ by country and change: explain
  the idea, say which rules it comes from, and tell the reader to check with
  their finance or HR partner. Never invent survey statistics; the shop's
  numbers are illustrative, and each module says so once.
- **No vendor favouritism.** Name tools (Jira, Azure Boards, Linear,
  GitHub Projects, Jira Product Discovery, Aha!, Productboard, Jira Align,
  Planview and others) after the idea is clear, as examples, with what each
  is good for. Spreadsheets and a document are legitimate tools.

### Topic ownership

Each topic is taught in full in one module; the others summarise it in a
sentence and link there.

| Module | Owns |
| --- | --- |
| 01 The engineering leader's job | the ladder of roles (tech lead, engineering manager, senior EM, director, Head of Platform Engineering, VP of Engineering, CTO) and what each does and is measured on, maker to multiplier, the manager and individual-contributor tracks (staff and principal engineers, Larson's archetypes at a glance), the five areas of the job (people, delivery, technical direction, strategy and money, stakeholders and operations), how the balance shifts with level, management versus leadership, leadership styles (situational leadership, servant leadership) at a glance, the first 90 days (listen, learn, quick wins, plan), common failure modes of new managers, a map of the track, glossary |
| 02 Agile and Lean foundations | plan-driven development and the waterfall (Royce 1970 and what he actually said), iterative and incremental delivery, the Agile Manifesto (2001) with its four values and twelve principles, Lean (Toyota Production System, Poppendiecks' seven principles and seven wastes of software), flow, batch size, queues and Little's law at a glance (module 04 owns flow metrics), the iron triangle versus the agile triangle, Cynefin (clear, complicated, complex, chaotic, confusion) and when agile fits, the frameworks at a glance (Scrum, Kanban, XP, Shape Up, SAFe, LeSS) with a timeline, agile in regulated and fixed-price settings, cargo-cult and "dark" agile, agile coaches and transformations |
| 03 Scrum in practice | the Scrum Guide (2020 edition) in full: empiricism and the three pillars, the five values, the three accountabilities (Product Owner, Scrum Master, Developers), the five events with time boxes, the three artifacts and their commitments (Product Goal, Sprint Goal, Definition of Done), backlog refinement, user stories, INVEST, acceptance criteria, story splitting, definition of ready (not in the guide), velocity (and why it is not a productivity metric), burndown and burnup charts, sprint length, the sprint calendar, Scrum for platform teams (interrupts, on-call, buffers, a rotating "shield"), Scrum anti-patterns, certifications (Scrum.org PSM and PSPO, Scrum Alliance CSM and CSPO) |
| 04 Kanban, flow and other team methods | the Kanban method (David J. Anderson, 2010) and the Kanban Guide (2020), visualising work, board design, WIP limits, pull, classes of service, explicit policies, service level expectations, flow metrics (WIP, throughput, cycle time, work item age) with Little's law in full, cumulative flow diagrams, aging charts, blocker clustering, Kanban cadences (replenishment, delivery planning, service delivery review), Extreme Programming (Beck, 1999) values and practices, Shape Up (Basecamp, 2019: appetite, shaping, betting table, six-week cycles, cool-down, hill charts), Scrumban, choosing a method per team type (stream-aligned, platform, enabling, operations) |
| 05 Scaling agile: SAFe, LeSS and the alternatives | why scaling is hard (coordination, dependencies, integration), SAFe in depth: history, SAFe 6.0 (March 2023), the four configurations (Essential, Large Solution, Portfolio, Full), the ten Lean-Agile principles, the Agile Release Train and its roles (Release Train Engineer, Product Management, System Architect, Business Owners), the Planning Interval (renamed from Program Increment in 6.0) and the Innovation and Planning iteration, PI Planning step by step over two days (agenda, team breakouts, draft plan review, management review, program board, ROAM, confidence vote), PI objectives and business value, Inspect and Adapt, the backlog hierarchy (epics, capabilities, features, stories), WSJF in full, Lean portfolio management, Lean budgets and guardrails, participatory budgeting, the architectural runway, shared services and the system team (where platform teams sit), solution trains; then LeSS and LeSS Huge, Nexus, Scrum@Scale, Disciplined Agile, the Spotify model (and Spotify's own caveats), Flight Levels, Team Topologies as a scaling alternative; criticism of SAFe; choosing |
| 06 Estimation and forecasting | why estimate and when not to, estimates versus targets versus commitments (McConnell), accuracy versus precision, the cone of uncertainty, the planning fallacy, Hofstadter's, Parkinson's and Brooks's laws, absolute versus relative estimation, story points and their misuse, planning poker, T-shirt sizing, affinity estimation, ideal days, three-point and PERT estimates, reference class forecasting, estimating large initiatives and migrations (decomposition, spikes, ranges), #NoEstimates and counting items, probabilistic forecasting with Monte Carlo from throughput ("when will it be done?" and "how much by this date?"), confidence levels and how to communicate them, re-forecasting, estimating platform work (unknowns, migrations, upgrades) |
| 07 Planning, capacity and prioritisation | the planning calendar (annual, quarterly, sprint), capacity planning for a team (people, days, holidays, on-call, focus factor), capacity allocation (roadmap, keeping the lights on, technical debt, interrupts, innovation; 70/20/10), managing technical debt as a portfolio, dependency mapping and management, intake and demand management, prioritisation frameworks in full (MoSCoW, value versus effort, RICE, ICE, Kano, cost of delay and CD3, WSJF at a glance linking to 05, opportunity scoring, the Eisenhower matrix) and their failure modes, stack ranking, saying no and the "not doing" list, quarterly planning step by step, plan reviews |
| 08 Goals, OKRs and engineering metrics | outputs, outcomes and impact, the North Star metric and input metrics, KPIs versus OKRs, OKRs in full (Grove at Intel, Doerr at Google, committed and aspirational, writing objectives and key results, scoring 0.0 to 1.0, cadence, check-ins, alignment instead of cascades), V2MOM in one paragraph, platform OKR examples, engineering metrics for leaders (DORA, SPACE, DevEx and DX Core 4 summarised, linking to Platform Engineering 12), team health checks, dashboards and reviews, Goodhart's law in practice and metric anti-patterns, measuring managers |
| 09 Engineering strategy and vision | vision, mission, strategy, plan and tactics (and how they differ), Rumelt's kernel (diagnosis, guiding policy, coherent actions) and bad strategy, writing an engineering strategy document (Larson's approach: diagnosis, policies, actions), technology vision and principles, Wardley maps (value chain, evolution: genesis, custom-built, product, commodity; doctrine; using maps for build or buy), technology radars (Thoughtworks quadrants and rings, building your own), build, buy or partner, narratives (Amazon six-pagers, PR/FAQ working backwards), strategy reviews, getting a strategy adopted, refreshing it, strategy for a platform organisation |
| 10 Roadmaps: types, anatomy and tools | what a roadmap is and is not (not a backlog, a release plan, a Gantt chart or a promise), the strategy to roadmap to backlog hierarchy, audiences and views (executives, engineering, internal customers, partners), the roadmap types in full (timeline and Gantt, now/next/later, outcome-based, theme-based, OKR-based, technology and architecture roadmaps, capability roadmaps, portfolio roadmaps, release plans, migration roadmaps), horizons (McKinsey's three horizons) and confidence levels, the anatomy of a good roadmap (vision, themes, outcomes, initiatives, time frames, status, dependencies, confidence, metrics, what we are not doing), visual formats (swimlanes, timelines, kanban-style columns, story maps), roadmap tools, roadmap governance (owners, review cadence, change log), communicating roadmaps and dates, the classic mistakes (feature factory, false precision, everything is a priority, roadmap as contract) |
| 11 Building a platform engineering roadmap | a step-by-step method: (1) start from strategy and the charter, (2) discovery and baselines (developer surveys, DORA, support data, maturity assessment, inventory of technology lifecycle dates), (3) themes, (4) outcomes and measures, (5) candidate initiatives, (6) sizing with ranges, (7) sequencing (foundations first: identity, networking, landing zones, then paved roads, self-service, optimisation; enablers before features; dependency graph), (8) capacity and keeping the lights on, (9) fixed-date items (end-of-life dates, compliance deadlines, contract renewals), (10) migrations and deprecations on the roadmap, (11) now/next/later with confidence, (12) review with stakeholders and an RFC, (13) publish (portal, changelog, newsletter), (14) keep it alive (monthly refresh, quarterly re-plan, retrospective); maturity-model-driven roadmaps, technology lifecycle roadmaps (Kubernetes versions), multi-year platform roadmaps, best practices and anti-patterns, the shop's Runway 2027 roadmap built end to end |
| 12 Budgeting and financial planning | how the money works (fiscal years, the annual operating plan, quarterly re-forecasts), operating and capital expenditure (OpEx, CapEx), capitalising software development (the idea, US GAAP ASC 350-40 and IFRS IAS 38 in outline, time tracking, amortisation), cost centres and profit centres, the engineering budget lines (people, contractors, cloud, licences and SaaS, hardware, training, travel), fully loaded cost of an engineer, headcount planning (positions, start dates, ramp-up, attrition), incremental, zero-based and driver-based budgeting, forecasting and variance analysis, accruals in one paragraph, unit economics (cost per developer, per deployment, per order), cloud budgets and FinOps at a glance (linking to Platform Engineering 10), showback and chargeback from the budget owner's side, budget cuts and how to plan for them, presenting to finance, working with a finance business partner |
| 13 Business cases, ROI and vendors | the business case (problem, options including "do nothing", costs, benefits, risks, recommendation), ROI, NPV and discounting, IRR in one paragraph, payback period, total cost of ownership, sensitivity and ranges, benefits that are capacity rather than cash (linking to Platform Engineering 12), build, buy or open source from the money side, vendor selection (requirements, long list, short list, RFI and RFP, proofs of concept, scoring), contracts (subscription terms, SLAs, exit clauses, data protection, renewals), negotiation basics, cloud commitments (savings plans, reservations, committed use discounts, enterprise agreements) at a glance, licence and SaaS management, vendor relationship management, presenting a case to a CFO |
| 14 Hiring, growing and leading teams | team design and size (linking to Platform Engineering 04 for Team Topologies), span of control, hiring (role scorecards, job descriptions, sourcing, structured interviews and work samples, the loop, debriefs and bar raisers, bias), onboarding plans (30-60-90), one-to-ones (cadence, agenda, the manager's questions), feedback (SBI, radical candor), coaching versus mentoring, delegation (the seven levels of delegation), motivation, psychological safety (Edmondson; Google's Project Aristotle), team development (Tuckman), conflict, remote and hybrid teams, performance management (goals, reviews, calibration, underperformance and improvement plans), career ladders and promotions, managing managers, burnout and sustainable pace, diversity and inclusion in practice |
| 15 Stakeholders, communication and change | stakeholder maps (power and interest), RACI, DACI and RAPID, decision making (one-way and two-way doors, disagree and commit, the advice process), managing up, status reports and RAG ratings that mean something, writing for executives (bottom line up front, one-pagers, narratives), presentations to leadership, running effective meetings, negotiating priorities with product and business leaders, cross-team dependencies and escalation, saying no, managing expectations and bad news, internal communication and newsletters, leading change (Kotter's eight steps, ADKAR, the change curve), resistance |
| 16 Running the organisation: cadence, risk and governance | the operating rhythm (daily, weekly staff, monthly business review, quarterly business review and planning, annual plan) with a calendar, delivery and programme management (milestones, critical path, release trains outside SAFe, programme boards), RAID logs, risk registers and the likelihood-impact matrix, issue escalation, dependency management at scale, incident management and blameless postmortems from the leader's side (linking to Platform Engineering 11), change and release governance, compliance and audits at a glance (SOC 2, ISO/IEC 27001, PCI DSS) and the evidence engineering provides, policies and controls, vendor and access reviews, reporting to leadership, engineering health reviews, keeping governance lightweight |
| 17 Leading a platform engineering organisation | the Head of Platform Engineering's job (scope, reporting line, peers), the platform charter and mandate, funding models (central, chargeback, hybrid) from the leader's side, org design as the platform grows (one team to a platform grouping of several teams), the platform product operating model with a product manager, internal service levels and support, running migrations at scale (tracking, incentives, deadlines, help), executive sponsorship and the platform steering group, proving and reporting value (linking to Platform Engineering 12), vendors and cloud partnerships, platform portfolio management (what to build, keep, retire), AI in the engineering organisation (coding assistants, agents, governance), the first year as Head of Platform, common failure modes |
| 18 Capstone: the platform's 2027 plan | the shop's platform plan for 2027 built end to end: diagnosis from 2026 data, strategy, the Runway 2027 roadmap, OKRs for Q1, capacity and a Monte Carlo forecast for the biggest initiative, the 2027 budget and a business case for the new Data and AI Platform team, the hiring plan, the RAID log, the operating rhythm, the participation in the Commerce ART's PI Planning, and the leadership presentation; the lab builds the whole planning pack with Python |

### Facts to use the same way everywhere (as of December 2026)

- **Agile Manifesto:** written in February 2001 at Snowbird, Utah, by
  seventeen practitioners; four values and twelve principles.
- **Waterfall:** Winston Royce's 1970 paper described the sequential model
  as risky and recommended iteration and feedback; the name "waterfall" came
  later.
- **Scrum:** Ken Schwaber and Jeff Sutherland presented Scrum in 1995. Use
  the **2020 edition of the Scrum Guide**: Scrum Team of typically 10 or
  fewer people; accountabilities Product Owner, Scrum Master and Developers;
  events Sprint (one month or less), Sprint Planning (at most 8 hours for a
  one-month Sprint), Daily Scrum (15 minutes), Sprint Review (at most 4
  hours) and Sprint Retrospective (at most 3 hours), shorter for shorter
  Sprints; artifacts Product Backlog (commitment: Product Goal), Sprint
  Backlog (Sprint Goal) and Increment (Definition of Done). "Definition of
  ready", story points, velocity and burndown charts are common practices,
  not part of the guide.
- **Kanban:** David J. Anderson's book *Kanban* (2010) defined the Kanban
  method; Kanban University publishes the Kanban Method guide, and Daniel
  Vacanti and Yuval Yeret published *The Kanban Guide* (2020) with four flow
  metrics: WIP, throughput, work item age and cycle time. **Little's law**
  (John Little, 1961): average WIP = average throughput × average cycle
  time, for a stable system.
- **Extreme Programming:** Kent Beck, *Extreme Programming Explained*, 1999.
  **Shape Up:** Ryan Singer, Basecamp, 2019: six-week cycles, a two-week
  cool-down, appetites, shaping, the betting table, hill charts.
- **Lean software development:** Mary and Tom Poppendieck (2003); the seven
  wastes of software are partially done work, extra features, relearning,
  handoffs, task switching, delays and defects.
- **SAFe:** created by Dean Leffingwell (first published 2011), maintained by
  Scaled Agile, Inc. **SAFe 6.0** was released in March 2023 and renamed the
  Program Increment the **Planning Interval** (PI) and the program backlog
  the ART backlog; Scaled Agile updates the framework online between major
  versions, so tell readers to check the current version. Four
  configurations: Essential, Large Solution, Portfolio, Full. An Agile
  Release Train is typically 50 to 125 people in 5 to 12 teams; a PI is
  typically 8 to 12 weeks and ends with an Innovation and Planning (IP)
  iteration; PI Planning usually takes two days. **WSJF** = cost of delay ÷
  job duration (job size); SAFe's cost of delay = user-business value + time
  criticality + risk reduction and/or opportunity enablement, each scored on
  a relative Fibonacci-like scale. ROAM = resolved, owned, accepted,
  mitigated. WSJF comes from Don Reinertsen's *The Principles of Product
  Development Flow* (2009).
- **Other scaling frameworks:** LeSS (Craig Larman and Bas Vodde; LeSS for
  up to about eight teams, LeSS Huge beyond); Nexus (Ken Schwaber and
  Scrum.org, 2015, three to nine Scrum teams); Scrum@Scale (Jeff Sutherland);
  Disciplined Agile (Scott Ambler and Mark Lines, acquired by PMI in 2019);
  the "Spotify model" (Henrik Kniberg and Anders Ivarsson's 2012 paper on
  squads, tribes, chapters and guilds, which Spotify itself describes as a
  snapshot, not a framework); Flight Levels (Klaus Leopold).
- **Estimation:** Steve McConnell, *Software Estimation: Demystifying the
  Black Art* (2006): an estimate is a prediction, a target is a desired
  outcome, a commitment is a promise. The cone of uncertainty (Barry Boehm,
  1981; popularised by McConnell) spans roughly 0.25× to 4× at the initial
  concept. Planning poker was described by James Grenning (2002) and
  popularised by Mike Cohn's *Agile Estimating and Planning* (2005). PERT
  (US Navy, late 1950s): expected = (optimistic + 4 × most likely +
  pessimistic) ÷ 6, standard deviation ≈ (pessimistic − optimistic) ÷ 6.
  The planning fallacy: Daniel Kahneman and Amos Tversky (1979); reference
  class forecasting: Kahneman, Tversky and Bent Flyvbjerg. Hofstadter's law
  (1979), Parkinson's law (1955), Brooks's law (*The Mythical Man-Month*,
  1975). #NoEstimates: Woody Zuill and Vasco Duarte, from about 2012. Monte
  Carlo forecasting from throughput: Troy Magennis, and Daniel Vacanti's
  *When Will It Be Done?* (2020).
- **Prioritisation:** MoSCoW (Dai Clegg, 1994, later part of DSDM); RICE
  (Intercom: reach × impact × confidence ÷ effort); ICE (impact, confidence,
  ease); the Kano model (Noriaki Kano, 1984); cost of delay and CD3 (cost of
  delay divided by duration).
- **OKRs:** Andy Grove at Intel in the 1970s; John Doerr introduced them to
  Google in 1999 and wrote *Measure What Matters* (2018). Google scores key
  results from 0.0 to 1.0; for aspirational OKRs about 0.6 to 0.7 is a good
  result, committed OKRs are expected to reach 1.0. V2MOM: Marc Benioff,
  Salesforce. DORA, SPACE, DevEx and DX Core 4: use the facts in the
  Platform Engineering section above.
- **Strategy:** Richard Rumelt, *Good Strategy Bad Strategy* (2011): the
  kernel is a diagnosis, a guiding policy and coherent actions. Wardley maps:
  Simon Wardley, from about 2005; evolution stages genesis, custom-built,
  product (and rental), commodity (and utility). Thoughtworks Technology
  Radar: published since 2010, quadrants techniques, tools, platforms,
  languages and frameworks; rings adopt, trial, assess, hold. Amazon's
  six-page narratives and the PR/FAQ ("working backwards"). Three horizons:
  McKinsey, *The Alchemy of Growth* (1999).
- **Cynefin:** Dave Snowden (1999); domains clear (earlier "simple" and
  "obvious"), complicated, complex, chaotic, and confusion in the middle.
- **Money:** OpEx is spent and expensed in the year; CapEx creates an asset
  that is depreciated or amortised over its useful life. Software built for
  internal use can be capitalised under US GAAP (ASC 350-40) and IFRS
  (IAS 38) when the rules' criteria are met; the FASB amended ASC 350-40 in
  2025, replacing the old project-stage model with a threshold based on
  management's commitment and the probability of completing the software.
  Say that rules and dates differ by company and country and that the
  finance team decides. A fully loaded cost is salary plus benefits,
  employer taxes, equipment, software, office and overhead; rules of thumb
  put it at roughly 1.25 to 1.4 times salary, but use your finance team's
  number. NPV discounts each year's net cash flow by (1 + rate)^year.
- **People:** Amy Edmondson's research on team psychological safety (1999);
  Google's Project Aristotle (findings published 2015 to 2016) found
  psychological safety the most important of five team dynamics. Bruce
  Tuckman's stages (1965; adjourning added in 1977). Situational leadership:
  Paul Hersey and Ken Blanchard. SBI feedback: the Center for Creative
  Leadership. Kim Scott, *Radical Candor* (2017). The seven levels of
  delegation (tell, sell, consult, agree, advise, inquire, delegate):
  Jurgen Appelo, Management 3.0. Camille Fournier, *The Manager's Path*
  (2017); Will Larson, *An Elegant Puzzle* (2019), *Staff Engineer* (2021)
  and *The Engineering Executive's Primer* (2024).
- **Stakeholders and change:** the power-interest grid (Aubrey Mendelow,
  1991); RACI; DACI (driver, approver, contributors, informed); Bain's
  RAPID; John Kotter, *Leading Change* (1996), eight steps; ADKAR (Prosci,
  Jeff Hiatt). Amazon's one-way and two-way door decisions (Jeff Bezos's
  2015 shareholder letter).
- **Compliance:** SOC 2 (AICPA Trust Services Criteria; Type I at a point in
  time, Type II over a period), ISO/IEC 27001:2022, PCI DSS v4.0.1 (June
  2024; the requirements that were future-dated became mandatory on 31 March
  2025).

### The running example: the shop's platform organisation plans 2027

The same shop as the other tracks, and the same platform, **Runway**, from
the Platform Engineering track, two years on. It is December 2026 and the
platform organisation is planning 2027. All numbers are illustrative; say so
once per module. Money is in "the shop's currency" with no symbol
(`3.77 million`, `171,000`), as in the Platform Engineering track.

- **Engineering:** about 180 engineers in 22 stream-aligned teams
  (`checkout`, `payments`, `cart`, `catalog`, `search`, `mobile`, `web`,
  `warehouse`, `recommendations` and others), up from 160 in 20 teams in 2024.
- **The platform grouping, end of 2026 (17 people):** **Jordan**, Head of
  Platform Engineering since spring 2025, reporting to the CTO; **Dana**,
  platform product manager; the **Developer Experience** team (engineering
  manager **Riley** and five engineers: portal, golden paths, CLI, docs); the
  **Runtime and Infrastructure** team (engineering manager **Casey** and five
  engineers: clusters, GitOps, control planes, observability); the **SRE
  enabling** team (lead **Quinn** and two SREs). **Avery** is the finance
  business partner. Use they/them for everyone.
- **How they work:** Developer Experience runs Scrum with two-week sprints;
  Runtime and Infrastructure runs Kanban (upgrades, interrupts and on-call
  make a fixed sprint scope unrealistic); the SRE enabling team runs
  time-boxed engagements. The platform grouping plans quarterly with OKRs
  and publishes a now/next/later roadmap in the portal each month. Eight
  teams in the commerce area (checkout, payments, cart, pricing, promotions,
  web, mobile, search; about 70 people) run SAFe as the **Commerce ART**
  with a Release Train Engineer, **Morgan**, and 10-week Planning Intervals
  (four two-week iterations plus an IP iteration). The platform grouping
  joins Commerce PI Planning as a shared service; the rest of the company
  plans quarterly.
- **2026 numbers:** loaded cost about 95 an hour or **171,000 a year** per
  engineer (95 × 1,800 hours, matching Platform Engineering 12); the platform
  budget for 2026 is **3.77 million**: people 2.91 million, platform
  infrastructure 0.42 million, tools and licences 0.26 million, contractors
  0.12 million, training and enablement 0.06 million. The whole shop's cloud
  bill is about **7.2 million a year** and grew 18% in 2026. 15 of 22 teams
  use a golden path; median time from new service to production is under a
  day; a quarterly developer survey runs since 2025.
- **2027 plan (the capstone's answer; other modules may use parts):** a new
  **Data and AI Platform** team (an engineering manager from February, two
  engineers from April, two from July) and a technical writer from April,
  growing the grouping to 23 by year end. Budget **4.91 million**: people
  3.69 million (including a 3% pay rise from April), platform infrastructure
  0.51 million, GPU capacity for the AI platform pilot 0.24 million, tools
  and licences 0.30 million, contractors 0.08 million, training and
  enablement 0.09 million. Roadmap themes: **no tickets** (self-service
  secrets, access and preview environments), **reliability** (multi-region
  failover for checkout, platform SLOs), **security and compliance** (PCI
  DSS evidence for payments, signed images everywhere, SOC 2 Type II
  evidence automated), **cost** (showback for every team, then chargeback
  for usage teams control; hold cloud growth to 10%), **AI platform** (GPU
  pool, LLM gateway, an AI golden path) and **consolidation** (move the
  acquired marketplace's workloads off its own cloud accounts before its
  data centre contract ends on **30 September 2027**, the roadmap's main
  fixed date). Kubernetes minor upgrades are fixed-date items from the
  provider's support calendar.
- **Capacity rule of thumb at the shop:** each platform team plans about 60%
  roadmap, 25% keeping the lights on (upgrades, support, on-call) and 15%
  technical debt and improvements; interrupts are tracked to check the
  split.

### Labs

- **Labs run on a laptop** with Python 3.10 or later and the standard
  library only (`csv`, `json`, `statistics`, `random`, `datetime`,
  `dataclasses`), plus `column`, `cat` and a browser to open generated HTML
  or SVG. No cluster and no accounts. Say "Needs only Python" in the lab
  goal.
- **One folder per lab:** `~/lead-<topic>` (for example
  `~/lead-forecast`), created in the first step and deleted in the last.
  Create data files with heredocs (`cat > file.csv <<'EOF'`) and scripts
  with `cat > script.py <<'EOF'`; scripts must run as written with
  `python3 script.py` and print realistic output that the page shows in a
  `pre.output` block. Use a fixed random seed for Monte Carlo labs so the
  output matches.
- **Every lab produces an artefact a leader would use:** a forecast, a
  capacity plan, a roadmap (as Markdown and as an SVG or HTML timeline), an
  OKR scorecard, a budget with variance, a business case with NPV, a RAID
  log, a one-to-one tracker, a status report.
- To open a generated file, show `open roadmap.html` (macOS) with
  `xdg-open roadmap.html` (Linux) as a comment line above it.
- **Comments in `pre.shell` go on their own line** (zsh passes a trailing
  `# comment` to the command). At least four `pre.shell` blocks per module.

### Playgrounds for this track

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `forecast` | Monte Carlo "when will it be done?": paste weekly throughput history and the number of items left, see a histogram of finish weeks and the 50th, 85th and 95th percentile dates; a second mode answers "how many items by this date?" | `data-throughput` (comma-separated weekly counts), `data-items` | 06, 11, 18 |
| `teamcap` | Team capacity for a sprint or quarter: people, working days, holidays and leave, on-call, meetings and focus factor, then the split between roadmap, keeping the lights on, technical debt and interrupts | `data-people`, `data-weeks` | 03, 07 |
| `roi` | Business case calculator: one-off and yearly costs, yearly benefits, years and discount rate, with ROI, NPV, payback and a low, expected and high range | `data-preset` (`aiteam`, `portal`) | 13, 18 |
| `wsjf` | Prioritise a backlog with WSJF or RICE: edit the scores and watch the order change, with the cost of delay of each sequence | `data-mode` (`wsjf` default, `rice`) | 05, 07 |

## Software Lifecycle track

Software Lifecycle modules live in `lifecycle/NN-id.html` and use this body tag:

```html
<body data-root=".." data-page="module" data-track="lifecycle" data-module="ID">
```

The track teaches the **software development lifecycle (SDLC)** end to end:
every phase from the first idea to retirement (discovery and feasibility,
requirements, specifications, design, implementation, build and
integration, testing, release, operations and maintenance, evolution and
retirement), the lifecycle models that arrange those phases, and the
**gates** between them (phase gates such as Stage-Gate and go/no-go
reviews, and the automated quality gates in a pipeline), plus secure
development, compliance, traceability and lifecycle metrics. It is for
developers, testers, tech leads, product managers and engineering managers.

Everything in the module rules, the Security track extras, the APIs track
extras and the System Design extras applies: plate, lede, sections, lab,
command summary, **five or more** quizzes, takeaways, the icon set, an
everyday analogy before each mechanism, acronyms defined on first use,
**four to six figures** per module with **at least two `figure.anim`
walkthroughs** (the first with `data-autoplay`), and an "At a glance" table
(`<h2 id="at-a-glance">`) before the lab. The plate is drawn as a gated
track (a forest-green board with a lifecycle line along the bottom, gate
posts across it and a work item that stops at each gate, and a small
lifecycle loop on the right) automatically. On top of that:

- **The same spine in every phase module (03 to 13).** For the phase the
  module owns: the everyday analogy; why the phase exists and what goes
  wrong when it is skipped or done badly; its **inputs, activities and
  outputs** (the artefacts) in a table or figure; **who does it** (roles,
  with a small RACI table: responsible, accountable, consulted, informed);
  the techniques in detail, each with a worked example on click and
  collect; how the phase looks in a **plan-driven lifecycle versus an
  agile or DevOps lifecycle**, side by side in a `div.grid-2`; the **gate
  at the end of the phase** in `<h2 id="gate">` (what it decides, entry
  criteria, exit criteria as a checklist, evidence, who decides, the
  possible outcomes, and how it shrinks for small changes); anti-patterns;
  tools, named as examples after the idea is clear.
- **The lifecycle strip.** Every module shows where it sits with the
  track's lifecycle strip, a small static figure near the top (copy the
  markup below and change only which phase box is highlighted, with
  `k-pod-new` on the module's phase and `k-box` on the rest; cross-cutting
  modules 01, 02 and 14 to 17 highlight every phase they touch or none).
  Nine phases, seven gates: G0 sits before Discover, G1 after Discover, G2
  after Specify, G3 after Design, G4 after Test, G5 inside Operate and G6
  before Retire. The small diamonds are automated quality gates (QG)
  inside Build, Test and Release.

```html
<figure class="fig framed">
<svg viewBox="0 0 720 150" role="img" aria-labelledby="mNN-strip-title mNN-strip-desc">
  <title id="mNN-strip-title">Where this module sits in the lifecycle</title>
  <desc id="mNN-strip-desc">Nine lifecycle phases from Discover to Retire with gates G0 to G6 between them; the PHASE phase is highlighted.</desc>
  <text class="k-t-sm k-t-b" x="12" y="20">THE SOFTWARE LIFECYCLE AT THE SHOP</text>
  <rect class="k-box" x="12"  y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="45"  y="76">Discover</text>
  <rect class="k-box" x="90"  y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="123" y="76">Define</text>
  <rect class="k-box" x="168" y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="201" y="76">Specify</text>
  <rect class="k-box" x="246" y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="279" y="76">Design</text>
  <rect class="k-box" x="324" y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="357" y="76">Build</text>
  <rect class="k-box" x="402" y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="435" y="76">Test</text>
  <rect class="k-box" x="480" y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="513" y="76">Release</text>
  <rect class="k-box" x="558" y="52" width="66" height="40" rx="6"/><text class="k-t-sm k-t-c" x="591" y="76">Operate</text>
  <rect class="k-box" x="636" y="52" width="72" height="40" rx="6"/><text class="k-t-sm k-t-c" x="672" y="76">Retire</text>
  <g class="k-svc">
    <path d="M6 64l6 8-6 8-6-8z"/><path d="M84 64l6 8-6 8-6-8z"/><path d="M240 64l6 8-6 8-6-8z"/>
    <path d="M318 64l6 8-6 8-6-8z"/><path d="M474 64l6 8-6 8-6-8z"/><path d="M630 64l6 8-6 8-6-8z"/>
  </g>
  <text class="k-t-sm k-t-c" x="9"   y="112">G0</text><text class="k-t-sm k-t-c" x="84"  y="112">G1</text>
  <text class="k-t-sm k-t-c" x="240" y="112">G2</text><text class="k-t-sm k-t-c" x="318" y="112">G3</text>
  <text class="k-t-sm k-t-c" x="474" y="112">G4</text><text class="k-t-sm k-t-c" x="630" y="112">G6</text>
  <path class="k-svc" d="M591 96l5 6-5 6-5-6z"/><text class="k-t-sm k-t-c" x="591" y="124">G5</text>
  <g class="k-pod"><circle cx="345" cy="100" r="3"/><circle cx="369" cy="100" r="3"/><circle cx="423" cy="100" r="3"/><circle cx="447" cy="100" r="3"/><circle cx="513" cy="100" r="3"/></g>
  <text class="k-t-sm" x="324" y="140">dots: automated quality gates (QG)</text>
</svg>
<figcaption>One sentence on what this module covers and which gate closes it.</figcaption>
</figure>
```

  Replace `mNN` with `m` plus the module number (`m04-strip-title`) so ids
  stay unique, and `PHASE` in the description. Keep the coordinates; run
  `tools/svg_text_check.js` afterwards.
- **Templates the reader can copy.** Every module gives at least one
  copy-ready template in `<pre class="code" data-lang="Markdown">` (or
  `data-lang="Gherkin"`, `"YAML"`, `"Python"`): a problem statement, a
  feasibility summary, a requirement with attributes, an SRS outline, a
  user story with acceptance criteria, a design document, a pull request
  template, a test plan, a release checklist, a runbook, a deprecation
  notice, a gate checklist, a decommissioning checklist. Fill it in for
  click and collect first, then give the blank version.
- **Status colours in figures** mean the same thing everywhere: `k-pod`
  (green) passed, done or approved; `k-pod-new` (blue) the current phase or
  work in progress; `k-svc` (yellow) a gate, a decision point or a warning;
  `k-pod-bad` (red) failed, blocked or a defect; `k-ghost` (dashed) not yet
  started, planned or retired; `k-box` neutral; `k-node` a grouping (a
  team, an environment); `k-store` artefacts and repositories (a document
  store, an artifact registry). Gate outcomes are drawn as a yellow diamond
  (`k-svc`) that turns green (`k-pod`, go), red (`k-pod-bad`, kill or
  fail) or stays yellow (hold, recycle) with `data-cls`. Use the icons,
  including the lifecycle icons `i-gate` (a gate or checkpoint),
  `i-flask` (testing), `i-link` (traceability), `i-checklist` (criteria,
  requirements, a checklist), `i-wrench` (maintenance) and `i-archive`
  (retirement, archiving), and `i-doc` (a specification or document),
  `i-search` (discovery), `i-decision` (a gate decision), `i-code`,
  `i-branch`, `i-package` (a build artifact), `i-rocket` (a release),
  `i-bug` (a defect), `i-gauge` (a metric, an SLO), `i-shield` (security),
  `i-team`, `i-user`, `i-flag` (a milestone), `i-calendar`, `i-sync`
  (iterations), `i-check`, `i-cross`.
- **Animations that move work through the lifecycle.** The best figures in
  this track show a work item travelling: a requirement turning into a
  specification, a design, code, a build, tests and a release, stopping at
  gates that light up and decide. Use `data-pos` to move a token (a small
  `rect` or an `i-doc` icon) along the strip, and `data-cls` to turn gates
  green or red. At most one or two looping elements per figure.
- **Plan-driven and agile, fairly.** The track does not take sides. For
  every phase and gate, show the heavyweight version (documents, sign-offs,
  formal reviews) and the lightweight version (a one-page brief, a
  definition of ready, an automated check, a review in a pull request), and
  say when each fits: safety-critical, regulated, contractual and
  fixed-price work needs more ceremony; a product team shipping daily needs
  less, and moves its gates into automation.
- **Link instead of repeating.** Other tracks already teach parts of the
  lifecycle; summarise them in a sentence and link (check with `grep` that
  an anchor exists before linking to it):
  Engineering Leadership for waterfall history, Royce and the Agile
  Manifesto (`../leadership/02-agile-lean.html#waterfall`, `#royce`,
  `#agile-manifesto`, `#iterative-incremental`, `#cynefin`, `#regulated`),
  Scrum mechanics, user stories, INVEST and the definition of done
  (`../leadership/03-scrum.html#user-stories`, `#invest`,
  `#acceptance-criteria`, `#story-splitting`, `#definition-of-ready`,
  `#definition-of-done`), Kanban and flow metrics
  (`../leadership/04-kanban-flow.html`), estimation
  (`../leadership/06-estimation-forecasting.html`), prioritisation
  (`../leadership/07-capacity-prioritisation.html#moscow`, `#rice`,
  `#kano`, `#cost-of-delay`, `#tech-debt-portfolio`), business cases and
  ROI (`../leadership/13-business-cases-vendors.html#business-case-parts`,
  `#roi`, `#npv`, `#payback`, `#build-buy`), RAID logs and change
  governance (`../leadership/16-operating-cadence.html#raid`,
  `#change-governance`, `#compliance`); Software Architecture for quality
  attributes and ISO/IEC 25010 (`../architecture/03-quality-attributes.html#iso-25010`,
  `#scenarios`), documenting with C4, arc42 and UML
  (`../architecture/15-documenting-architecture.html#c4-model`, `#arc42`,
  `#uml-sequence`, `#docs-as-code`), ADRs and RFCs
  (`../architecture/16-decisions-evaluation.html#adrs`,
  `#rfcs-design-docs`, `#atam`, `#lightweight-reviews`), technical debt,
  fitness functions and modernisation
  (`../architecture/17-evolutionary-architecture.html#technical-debt`,
  `#debt-quadrant`, `#fitness-functions`, `#strangler-fig`,
  `#expand-contract`, `#seven-rs`); APIs for OpenAPI, contract testing,
  breaking changes and deprecation (`../apis/04-openapi-versioning.html#design-first`,
  `#contract-testing`, `#breaking-changes`, `#semver`, `#deprecation`,
  `#breaking-change-ci`); Platform Engineering for delivery pipelines,
  environments and promotion
  (`../platform-engineering/09-delivery-gitops-environments.html#ci-cd-split`,
  `#environments`, `#promotion`, `#progressive-delivery`,
  `#feature-flags`, `#release-management`), guardrails versus gates
  (`../platform-engineering/10-security-governance-finops.html#guardrails-vs-gates`),
  operations (`../platform-engineering/11-platform-operations.html#on-call-incidents`,
  `#change-management`) and DORA (`../platform-engineering/12-measuring-platforms.html#dora`);
  System Design for SLOs, error budgets, deployments, canary analysis and
  load testing (`../system-design/14-observability-operations.html#slos`,
  `#error-budgets`, `#postmortems`, `#deployments`, `#canary-analysis`,
  `#feature-flags`, `#schema-migrations`, `#load-testing`); Security for
  threat modelling and secure development
  (`../security/01-security-fundamentals.html#threat-modelling`,
  `#separation-of-duties`, `../security/10-web-security.html#owasp-top-10`,
  `#secure-development`) and the supply chain
  (`../security/15-cloud-supply-chain.html#sbom`, `#signing`, `#slsa`,
  `#scanning`, `#dependency-hygiene`); Kubernetes for rollouts
  (`../modules/07-deployments.html`) and GitOps
  (`../modules/25-production-gitops.html`). Link between modules of this
  track by file (`04-requirements-engineering.html`) and to an anchor in
  another module of this track only when you have checked that it exists.
- **Accuracy and dates.** Write as of December 2026. Date every fact that
  changes (standards editions, syllabus versions, tool versions,
  regulations). If you are not sure of a number, version or date, describe
  the fact without it rather than guess. Paraphrase standards and books
  instead of quoting them; ISO and IEEE standards are copyrighted, so
  describe their structure and ideas in your own words. Never invent survey
  statistics; the shop's numbers are illustrative, and each module says so
  once.
- **No vendor favouritism.** Name tools (Jira, Azure DevOps, GitHub,
  GitLab, Linear, Confluence, Jama Connect, Polarion, Codebeamer, IBM DOORS
  Next, SonarQube, Playwright, k6 and others) after the idea is clear, as
  examples, with what each is good for. A spreadsheet, a Markdown file in
  the repository and a checklist are legitimate tools.

### Topic ownership

Each topic is taught in full in one module; the others summarise it in a
sentence and link there.

| Module | Owns |
| --- | --- |
| 01 What is the software lifecycle? | what the SDLC is and why organisations define one, the phases at a glance with inputs and outputs, the lifecycle of a product versus the lifecycle of one change, the artefacts that flow between phases, the roles (product manager, business analyst, architect, developer, tester or quality engineer, security champion, release manager, SRE or operations, support, sponsor), SDLC versus PDLC (product development lifecycle), ALM (application lifecycle management), ITSM and project lifecycles, the standards landscape at a glance (ISO/IEC/IEEE 12207 and its four process groups, 15288, 29148, 29119, ISO/IEC 25010, CMMI), gates at a glance (the shop's G0 to G6 and the automated quality gates, taught in full in 14), the cost of finding problems late (with the caveat about the folklore numbers), the running example, a map of the track, glossary |
| 02 Lifecycle models | code-and-fix, waterfall (summarised, linking to Leadership 02 for Royce), the V-model and W-model, incremental and iterative development, prototyping (throwaway and evolutionary), the spiral model (Boehm) and risk-driven development, RAD, the Rational Unified Process (four phases and their milestones), agile lifecycles (Scrum and Kanban summarised, linking to Leadership 03 and 04), DevOps and the continuous lifecycle (the infinity loop: plan, code, build, test, release, deploy, operate, monitor), continuous delivery, hybrid models ("water-scrum-fall") and tailoring, choosing a model (a decision table by requirement stability, risk, regulation, team and contract), where gates sit in each model |
| 03 Discovery, feasibility and inception | where work comes from (intake: customer feedback, strategy, incidents, regulation, technical debt, sales), problem statements and the five whys at a glance, stakeholder identification (linking to Leadership 15 for maps), product discovery (continuous discovery and opportunity solution trees, dual-track agile, assumption mapping, experiments and prototypes), the Lean Canvas, vision and scope, the feasibility study (TELOS: technical, economic, legal, operational, schedule), build, buy or reuse (summary), rough sizing with ranges (linking to Leadership 06), the business case in outline (linking to Leadership 13 for ROI and NPV), inception risks, the inception deck and the epic one-pager, gates **G0 idea screen** and **G1 investment decision** in full |
| 04 Requirements engineering | what a requirement is, levels (business, stakeholder or user, system and software, transition), types (functional, quality attributes or non-functional, constraints, business rules, interface, data, compliance), the requirements engineering process (elicitation, analysis, specification, validation, management), elicitation techniques in full (interviews, workshops, observation and job shadowing, questionnaires, document and system analysis, focus groups, prototyping, apprenticing, data analysis), personas, use cases (actors, main success scenario, extensions) and user stories as requirement formats (linking to Leadership 03 for backlog mechanics), story mapping, requirement quality (necessary, appropriate, unambiguous, complete, singular, feasible, verifiable, correct, conforming) and weak words, **EARS** in full, measurable quality requirements (Planguage at a glance), prioritisation summarised, validation (reviews, walkthroughs, prototypes, writing acceptance tests early), requirements management (IDs, attributes, status, baselines, change requests, impact analysis, the change control board, volatility), trace links from requirements (the full matrix is in 16) |
| 05 Specifications | requirement versus specification, the documents (the product requirements document, the software requirements specification and its outline, IEEE 830 history and ISO/IEC/IEEE 29148, functional specification, interface specification and interface control documents, data dictionary, API specification with OpenAPI summarised, UI specification and wireframes), acceptance criteria formats, **behaviour-driven development and Gherkin** in full (features, scenarios, Given/When/Then, backgrounds, scenario outlines and examples, good and bad scenarios), specification by example and executable specifications, models as specifications (state machines, decision tables, sequence diagrams), formal methods at a glance (Z, Alloy, TLA+ and how Amazon used it), design by contract (preconditions, postconditions, invariants), spec-driven development with AI coding agents, the definition of ready, specification reviews, versioning and living documentation, gate **G2 requirements baseline** in full |
| 06 Design | where design sits (architecture versus design, linking to the Software Architecture track), high-level design and low-level design, the design document and RFC (structure, alternatives considered, review), design for X (testability, operability, security, privacy, accessibility, cost, performance), data design and schema changes, interface and API design summarised, UX design (wireframes, prototypes, usability testing), threat modelling with STRIDE at design time, architecture decision records summarised, spikes and prototypes, emergent design and "just enough design up front", design reviews and architecture review boards, gate **G3 design approval** in full |
| 07 Implementation | the developer inner loop, coding standards and style guides, version control and **branching strategies** in full (trunk-based development, GitHub flow, GitFlow, release branches, feature branches and their cost), commits and commit messages (Conventional Commits), **pull requests and code review** in full (what to look for, size, turnaround, CODEOWNERS, review checklists, comments that help), pair and mob programming, **test-driven development** in full (red, green, refactor), refactoring, static analysis and linters, pre-commit hooks, dependency management and lock files, feature flags for trunk-based development (summary), the story-level definition of done, secure coding at a glance (linking to 15), AI coding assistants and agents (review, provenance, policy), code documentation |
| 08 Build and continuous integration | build systems and build scripts, **continuous integration** in full (the practices), the CI pipeline and its stages, pipeline as code (GitHub Actions, GitLab CI/CD, Azure Pipelines, Jenkins, Tekton, Buildkite as examples), build once and promote, artifacts and artifact repositories, versioning (SemVer and CalVer), reproducible and hermetic builds, caching and build speed, SBOM generation, signing and provenance (summary, linking to Security 15), **configuring the automated quality gates in CI** (build, unit tests, coverage on new code, lint, SAST, dependency scanning, secret scanning, licences, container scanning; the theory is in 14), branch protection and required checks, merge queues, monorepo and polyrepo at a glance, CI health metrics (duration, queue time, flaky rate, red-build time) |
| 09 Testing fundamentals | why we test, **verification versus validation**, the seven testing principles, **test levels** in full (component or unit, integration, system, acceptance: user, operational, contractual and regulatory, alpha and beta), test types (functional, non-functional, white-box, change-related: confirmation and regression), static testing and reviews (informal, walkthrough, technical review, inspection), **test design techniques** in full (equivalence partitioning, boundary value analysis, decision tables, state transition testing, pairwise; statement and branch coverage; error guessing, exploratory testing and checklists), the test process (planning, monitoring and control, analysis, design, implementation, execution, completion), the test plan and test cases, test data and environments, entry and exit criteria, risk-based testing, **the defect lifecycle**, defect reports, severity versus priority |
| 10 Test automation and quality | test automation strategy, the test pyramid, the testing trophy and the honeycomb, the agile testing quadrants, test doubles (dummy, stub, spy, mock, fake), API and **contract testing**, UI and end-to-end testing, flaky tests, **performance testing** (load, stress, soak, spike, scalability) and tools, security testing in the test process (SAST, DAST, IAST, fuzzing, penetration tests), accessibility testing (WCAG 2.2), usability testing, mutation testing, property-based testing, shift-left and shift-right (testing in production, synthetic monitoring, canary analysis summarised), user acceptance testing and beta programmes, the **ISO/IEC 25010:2023** product quality model, quality metrics (coverage and its limits, defect density, escaped defects, defect removal efficiency), test reporting and the test exit report that feeds G4 |
| 11 Release and deployment | release versus deployment, release management, cadences (release trains, continuous delivery, continuous deployment), environments and promotion (development, test, staging, production) and parity, versioning, release notes and changelogs, **deployment strategies** compared (recreate, rolling, blue-green, canary, shadow and dark launches, A/B tests, feature flags), progressive delivery and automated canary analysis gates (summary, linking to System Design 14), database migrations in a release (expand and contract), **change management** (ITIL 4 change enablement: standard, normal and emergency changes; change advisory boards versus peer review and automation; what DORA's research found), the cutover plan, rollback versus roll-forward, hypercare, release communication, gate **G4 release readiness (go/no-go)** in full |
| 12 Operations and maintenance | the transition to operations (operational acceptance, runbooks, the production readiness review, on-call readiness, support handover), monitoring and SLOs summarised (linking to System Design 14), incident management summarised (linking to Platform Engineering 11), **problem management** and root cause analysis (five whys, fishbone diagrams, blameless postmortems summarised), support tiers and the service desk, ITIL 4 at a glance, **maintenance types** in full (corrective, adaptive, perfective, preventive), Lehman's laws of software evolution, technical debt summarised (linking to Architecture 17), dependency, patch and vulnerability updates with service levels, runtime and framework end-of-life tracking, bug triage and hotfixes, the feedback loop back to discovery, gate **G5 post-implementation review** in full (benefits realisation) |
| 13 Evolution and retirement | evolution versus maintenance, compatibility and versioning promises (SemVer, long-term support releases, API versioning summarised), modernisation options (the Rs summarised, linking to Architecture 17 and the Cloud track), application portfolio management (the TIME model: tolerate, invest, migrate, eliminate), signals that a system should be retired, **deprecation** in full (policy, notice periods, the `Deprecation` and `Sunset` HTTP headers, communication, migration help, usage tracking, brownouts), end of life versus end of support, **decommissioning** in full (traffic and dependencies, data retention, archiving and deletion, access and secrets, DNS and certificates, infrastructure and costs, licences and contracts, monitoring, documentation, the final record), gate **G6 retirement decision** in full |
| 14 Gates: stage gates and quality gates | why gates exist (risk, investment, compliance, coordination), the **anatomy of a gate** (deliverables, criteria, gatekeepers, outcomes: go, kill, hold, recycle, conditional go), **Stage-Gate** (Robert Cooper) in full and its agile hybrids, gates in other methods (PRINCE2 stage boundaries, RUP milestones, SAFe summarised), gates in agile teams (definition of ready, definition of done, sprint review, release readiness), entry and exit criteria, **quality gates in pipelines** in full (blocking versus advisory, absolute thresholds versus "new code" conditions and ratchets, the SonarQube quality gate as an example), **policy as code** for gates (Open Policy Agent and Conftest, Kyverno), deployment approvals and environment protection rules (GitHub, GitLab, Azure DevOps), automated change approval versus change advisory boards, **risk-based gating** (risk tiers decide which gates apply), gate metrics (pass rate, time in gate, escapes past each gate), gate anti-patterns (gate theatre, rubber stamps, gates as blame, gates without criteria, too many gates, manual checks a machine could do), designing a gate system: the shop's G0 to G6 and its quality gates, guardrails versus gates (summary, linking to Platform Engineering 10) |
| 15 Secure development and compliance | why security belongs in every phase, secure development frameworks in full (Microsoft SDL, NIST SSDF SP 800-218, OWASP SAMM, BSIMM), security activities phase by phase (security requirements with OWASP ASVS, threat modelling, secure design review, secure coding, SAST, SCA, secret scanning, DAST, penetration tests, security sign-off), security champions, the software supply chain summarised (SBOM, signing, SLSA, linking to Security 15), vulnerability management and coordinated disclosure (`security.txt`), privacy by design and data protection impact assessments, segregation of duties, what compliance frameworks ask of the lifecycle (ISO/IEC 27001:2022 Annex A controls 8.25 to 8.34, SOC 2 change management, PCI DSS v4.0.1 requirement 6, the EU Cyber Resilience Act timeline), regulated lifecycles at a glance (IEC 62304 for medical device software, DO-178C for airborne software, ISO 26262 for road vehicles), audit evidence from pipelines and compliance as code, governing AI-generated code |
| 16 Traceability, ALM and lifecycle metrics | application lifecycle management and its tools, **traceability** in full (forward, backward and bidirectional, the requirements traceability matrix, from requirement to design to code to test to release, suspect links, impact analysis, automated traceability with IDs in commits, pull requests and test names), configuration management (identification, change control, status accounting, audits, baselines), documentation across the lifecycle (what each phase leaves behind, docs as code, the Diátaxis framework), **measuring the lifecycle** (lead time by phase, value stream mapping in full, DORA summarised, flow metrics summarised, quality metrics summarised), process improvement (retrospectives, CMMI at a glance), tailoring the lifecycle to risk and size, AI across the lifecycle in 2026 |
| 17 Capstone: click and collect, idea to retirement | the click and collect feature end to end through every phase and gate, with each artefact (problem statement, feasibility summary and business case outline, requirements, Gherkin specification, design document, pull requests and CI gates, test plan and exit report, release checklist and go/no-go, runbook, post-implementation review, and the deprecation and decommissioning of `warehouse-pickup`); the lab builds a small lifecycle pack in a Git repository: requirements in a file and a requirements linter, a Gherkin feature, a small Python implementation with tests, a local pipeline script with quality gates, a traceability matrix generator, and a go/no-go gate checker |

### Facts to use the same way everywhere (as of December 2026)

- **Lifecycle standards:** ISO/IEC/IEEE 12207:2017 (software life cycle
  processes) groups processes into agreement, organizational
  project-enabling, technical management and technical processes;
  ISO/IEC/IEEE 15288:2023 is its system-level counterpart. ISO/IEC/IEEE
  29148:2018 covers requirements engineering and replaced IEEE 830-1998
  (the classic software requirements specification standard). The
  ISO/IEC/IEEE 29119 series covers software testing (concepts, processes,
  documentation, techniques). ISO/IEC 25010:2023 is the product quality
  model with nine characteristics: functional suitability, performance
  efficiency, compatibility, interaction capability (formerly usability),
  reliability, security, maintainability, flexibility (formerly
  portability) and safety (new in 2023). Standards are revised; say "the
  current edition at the time of writing" when unsure and tell readers to
  check.
- **Models and history:** Winston Royce, 1970 (summarise and link to
  Leadership 02). The V-model was described in the 1980s and became the
  German government's V-Modell (later V-Modell XT, 2005). Barry Boehm's
  spiral model: 1986 paper, 1988 in IEEE Computer. Boehm also framed
  verification ("are we building the product right?") versus validation
  ("are we building the right product?") and published the cost-of-change
  curve in *Software Engineering Economics* (1981); the often-quoted "100
  times more expensive" figures are disputed (Laurent Bossavit, *The
  Leprechauns of Software Engineering*), so say "much more expensive, by
  how much depends on the context". RAD: James Martin, 1991. The Rational
  Unified Process (Rational Software, late 1990s; IBM bought Rational in
  2003) has four phases, inception, elaboration, construction and
  transition, each ending in a milestone (lifecycle objectives, lifecycle
  architecture, initial operational capability, product release).
  "Water-Scrum-Fall": Dave West, Forrester, 2011. Continuous delivery: Jez
  Humble and David Farley's book (2010). Continuous integration: named by
  Grady Booch (1991), made a core practice by Extreme Programming; Martin
  Fowler's article (2000, revised since). DevOps: 2009 (Patrick Debois).
- **Requirements:** EARS (Easy Approach to Requirements Syntax), Alistair
  Mavin and colleagues at Rolls-Royce, 2009: ubiquitous ("The system
  shall..."), event-driven ("When..."), state-driven ("While..."),
  unwanted behaviour ("If ..., then ..."), optional feature ("Where...")
  and complex (combinations). User stories come from Extreme Programming;
  the three Cs (card, conversation, confirmation) are Ron Jeffries's
  (2001); Mike Cohn, *User Stories Applied* (2004); INVEST: Bill Wake
  (2003). Use cases: Ivar Jacobson (1987, popularised in 1992); Alistair
  Cockburn, *Writing Effective Use Cases* (2000). Story mapping: Jeff
  Patton, *User Story Mapping* (2014). Planguage: Tom Gilb. The Volere
  template: Suzanne and James Robertson. The IIBA's BABOK Guide (version 3,
  2015) and IREB's CPRE certification are the main business-analysis and
  requirements-engineering bodies of knowledge. Continuous discovery and
  opportunity solution trees: Teresa Torres, *Continuous Discovery Habits*
  (2021). The Lean Canvas: Ash Maurya (2010). The inception deck: Jonathan
  Rasmusson, *The Agile Samurai* (2010).
- **Specifications:** behaviour-driven development: Dan North (about 2006);
  Gherkin and Cucumber: Aslak Hellesøy (2008); specification by example:
  Gojko Adzic (2011). Design by contract: Bertrand Meyer, Eiffel (1986).
  TLA+: Leslie Lamport; Amazon Web Services described its use of TLA+ in a
  2014 paper and a 2015 article in *Communications of the ACM*. In 2025
  spec-driven development tools for AI coding agents appeared (GitHub's
  open-source Spec Kit and AWS's Kiro editor are examples); describe the
  idea, not features that may have changed.
- **Implementation and integration:** trunk-based development; GitFlow
  (Vincent Driessen, 2010; in 2020 he added a note that it does not suit
  continuously delivered web apps); GitHub flow (2011). Conventional
  Commits 1.0.0. Semantic Versioning 2.0.0. Keep a Changelog. TDD: Kent
  Beck, *Test-Driven Development: By Example* (2002). Refactoring: Martin
  Fowler (1999, second edition 2018). Technical debt: Ward Cunningham
  (1992); Fowler's technical debt quadrant (2009). Fagan inspections:
  Michael Fagan, IBM (1976). Feature toggles: Pete Hodgson's article on
  martinfowler.com (2017) names release, experiment, ops and permission
  toggles. SBOM formats: SPDX (ISO/IEC 5962:2021) and CycloneDX (ECMA-424).
  SLSA: use the facts in the Security track.
- **Testing:** the ISTQB Certified Tester Foundation Level syllabus v4.0
  (2023) lists seven testing principles (testing shows the presence, not
  the absence, of defects; exhaustive testing is impossible; early testing
  saves time and money; defects cluster together; tests wear out, the
  "pesticide paradox"; testing is context dependent; absence-of-defects
  fallacy) and five test levels: component, component integration,
  system, system integration and acceptance (many teams simply say unit,
  integration, system and acceptance). Test pyramid: Mike Cohn, *Succeeding with Agile* (2009).
  Testing trophy: Kent C. Dodds (2018). Agile testing quadrants: Brian
  Marick (2003), popularised by Lisa Crispin and Janet Gregory. Test
  doubles: Gerard Meszaros, *xUnit Test Patterns* (2007). Property-based
  testing: QuickCheck (Koen Claessen and John Hughes, 1999); Hypothesis
  for Python. Contract testing: Pact. Exploratory testing: Cem Kaner coined
  the term (1984); session-based test management: Jonathan and James Bach
  (2000). Shift-left testing: Larry Smith (2001). WCAG 2.2 became a W3C
  Recommendation in October 2023. Chaos engineering: Netflix's Chaos Monkey
  (2011).
- **Gates:** Stage-Gate: Robert G. Cooper, from his research in the 1980s
  (*Winning at New Products*, 1986); gate outcomes go, kill, hold,
  recycle; the Agile-Stage-Gate hybrid: Cooper and Anita Friis Sommer
  (2016). PRINCE2 (the current edition, PRINCE2 7, was published in 2023)
  decides at each stage boundary whether to continue. The SonarQube
  default quality gate ("Sonar way") checks new code: no new issues, all
  new security hotspots reviewed, at least 80% coverage and at most 3%
  duplication on new code; describe it as "at the time of writing".
  DORA's research (*Accelerate*, Nicole Forsgren, Jez Humble and Gene Kim,
  2018) found that approval by an external change advisory board was not
  associated with fewer failures and was associated with slower delivery;
  peer review plus automation worked better. Use the DORA facts in the
  Platform Engineering section above.
- **Release and operations:** ITIL 4 (2019) calls the practice change
  enablement and has three change types: standard (pre-authorised, low
  risk), normal (assessed and authorised) and emergency. ITIL is owned by
  PeopleCert, which updates it; tell readers to check the current version.
  Google's SRE book (2016) describes the production readiness review.
  Maintenance types: corrective, adaptive and perfective (E. Burton Swanson,
  1976), with preventive added later in IEEE and ISO/IEC maintenance
  standards. Lehman's laws of software evolution: Meir "Manny" Lehman, from
  1974, eight laws by 1996.
- **Retirement:** the `Sunset` HTTP header is RFC 8594 (2019) and the
  `Deprecation` header RFC 9745 (March 2025). The TIME model (tolerate,
  invest, migrate, eliminate) comes from Gartner. GDPR's storage-limitation
  principle (Article 5(1)(e)) says personal data is kept no longer than
  necessary; the shop's retention periods are illustrative and set with its
  data protection officer.
- **Secure development and compliance:** Microsoft's Security Development
  Lifecycle (2004). NIST SP 800-218, the Secure Software Development
  Framework (SSDF) version 1.1 (February 2022), groups practices into
  Prepare the Organization (PO), Protect the Software (PS), Produce
  Well-Secured Software (PW) and Respond to Vulnerabilities (RV); NIST has
  been revising it, so tell readers to check for a newer revision. OWASP
  SAMM version 2 (2020): five business functions (governance, design,
  implementation, verification, operations). BSIMM is a yearly study of
  what real organisations do; do not quote its numbers. OWASP ASVS 5.0
  (May 2025). `security.txt` is RFC 9116 (2022). ISO/IEC 27001:2022 Annex A
  8.25 secure development life cycle, 8.26 application security
  requirements, 8.27 secure system architecture and engineering principles,
  8.28 secure coding, 8.29 security testing in development and acceptance,
  8.30 outsourced development, 8.31 separation of development, test and
  production environments, 8.32 change management, 8.33 test information,
  8.34 protection of information systems during audit testing. SOC 2 change
  management is criterion CC8.1. PCI DSS v4.0.1 (June 2024) requirement 6
  is "develop and maintain secure systems and software". The EU Cyber
  Resilience Act (Regulation (EU) 2024/2847) entered into force on 10
  December 2024; its vulnerability and incident reporting obligations apply
  from 11 September 2026 and most other obligations from 11 December 2027.
  GDPR Article 25 (data protection by design and by default) and Article 35
  (data protection impact assessments). IEC 62304 (software safety classes
  A, B, C); DO-178C (2011; software levels A to E); ISO 26262 (second
  edition 2018; ASIL A to D). CMMI is maintained by ISACA; CMMI V3.0 was
  released in 2023; maturity levels 1 to 5 (initial, managed, defined,
  quantitatively managed, optimizing).
- **Documentation:** Diátaxis (Daniele Procida): tutorials, how-to guides,
  reference and explanation. arc42 and C4: link to Architecture 15.

### The running example: click and collect at the shop

The same shop as the other tracks (`www.shop.example`, `api.shop.example`,
customers `alice` and `bob`, orders such as `ord_42`, the logistics partner
`acme-logistics`), now seen through one feature's whole life. All dates,
numbers and people are illustrative; say so once per module.

- **The feature: click and collect.** Customers choose one of
  `acme-logistics`'s pickup points or parcel lockers at checkout instead of
  home delivery, receive a pickup code when the parcel arrives, and collect
  it within 7 days; uncollected parcels go back to the warehouse and the
  customer is refunded. It launches in two countries first.
- **What it replaces:** `warehouse-pickup`, a 2019 feature inside the
  monolith that lets customers collect orders from the shop's own warehouse
  counter (about 1% of orders). It is deprecated after launch and retired
  (module 13 and the capstone).
- **The software:** a new service **`pickup-api`** (Python, owned by the
  `checkout` team) that finds pickup points, books slots with the partner's
  **Pickup API v2**, issues pickup codes and tracks parcels; changes to the
  checkout in `web` and `mobile`; the existing `notifications` service sends
  codes by email and push; the `warehouse` team adds pickup-point labels and
  manifests. Code vocabulary: `PickupPoint`, `PickupBooking`,
  `PickupCode`, `find_pickup_points`, `book_pickup`, `issue_pickup_code`,
  events `PickupBooked`, `ParcelArrivedAtPickup`, `ParcelCollected`,
  `ParcelReturned`.
- **People (use they/them for everyone):** **Priya**, product manager for
  checkout; **Omar**, solution architect for checkout (the same Omar as in
  the Software Architecture track); **Tomas**, engineering manager of the
  checkout team; **dev-kim**, checkout developer (as in other tracks);
  **Lena**, quality engineer; **Noor**, the application security champion;
  **Sasha**, release manager; **Ines**, chief architect, chairs the
  architecture review; the sponsor is the shop's chief product officer,
  who chairs the **product investment board**.
- **Timeline (illustrative):** September 2026 idea (customers asking,
  delivery costs rising) and **G0**; October discovery and feasibility,
  **G1** on 30 October 2026; November requirements and specification,
  **G2** on 27 November; December design, **G3** on 11 December 2026;
  January to March 2027 build in two-week sprints with automated quality
  gates on every change; March system and acceptance testing; **G4
  go/no-go** on 13 April 2027; launch by canary from 14 April (5% of
  traffic, then 25%, then 100% over a week) and two weeks of hypercare;
  **G5 post-implementation review** in late May 2027; `warehouse-pickup`
  deprecated in June 2027 and switched off on 31 August 2027 after **G6**;
  its data deleted or archived by 30 September 2027.
- **The shop's gates:** **G0 idea screen** (is it worth exploring?
  weekly product intake), **G1 investment decision** (is it worth funding
  and feasible? product investment board), **G2 requirements baseline**
  (do we agree what to build? Priya, Tomas, Omar, Lena, stakeholders), **G3
  design approval** (is the design sound, secure and operable? architecture
  review chaired by Ines, with Noor and an SRE), **G4 release readiness or
  go/no-go** (is it safe to ship? Sasha with Priya, Tomas, Lena, on-call and
  support), **G5 post-implementation review** (did it deliver the
  outcome? Priya and the sponsor), **G6 retirement decision** (can the old
  thing be switched off safely? Priya, Tomas, data protection). **Automated
  quality gates (QG)** run on every change: pre-commit hooks, pull request
  checks (build, lint, unit tests, coverage on new code at least 80%, SAST,
  dependency and secret scanning, one approving review from a code owner),
  the merge queue, image scanning and signing, deployment to staging with
  smoke and contract tests, and automated canary analysis in production.
  Small, low-risk changes skip G1 to G3 (a standard change); G2 and G3
  repeat per epic, not per story.
- **Numbers (illustrative):** about 2.1 million orders a year in the two
  launch countries; home delivery costs the shop about 6.50 per parcel and a
  pickup point about 2.80. Expected take-up 18% of eligible orders within a
  year. One-off build cost about **0.62 million** (roughly 3.6
  engineer-years at the loaded 171,000 a year from the Leadership track),
  running cost about **0.09 million a year**, expected benefit about
  **0.85 million a year** (delivery savings plus a small conversion
  lift), payback about 10 months. Money is in "the shop's currency" with no
  symbol.
- **Canonical requirement IDs** (modules 04, 05, 09, 16 and 17 use them;
  others may cite them):
  - `CC-BR-01` Reduce the average delivery cost per eligible order by 15%
    within 12 months of launch. `CC-BR-02` Offer click and collect to at
    least 60% of customers in the launch countries.
  - `CC-UR-01` As a customer, I want to choose a pickup point near me at
    checkout, so that I can collect my order when it suits me. `CC-UR-02`
    As a customer, I want a pickup code when my parcel arrives, so that I
    can collect it quickly. `CC-UR-03` As a warehouse operator, I want
    pickup parcels labelled and manifested separately, so that they reach
    the right pickup point.
  - `CC-FR-001` The checkout shall display up to 10 pickup points nearest
    to the delivery postcode, sorted by distance. `CC-FR-002` When the
    customer selects a pickup point, the checkout shall show the earliest
    collection date. `CC-FR-003` If a pickup point has no free capacity on
    the expected arrival date, then the checkout shall not offer it.
    `CC-FR-004` When a parcel is scanned in at the pickup point, the system
    shall send the customer a pickup code by email and push notification
    within 5 minutes. `CC-FR-005` While a parcel is awaiting collection,
    the system shall hold it for 7 days. `CC-FR-006` If a parcel is not
    collected within 7 days, then the system shall return it to the
    warehouse and refund the customer within 3 working days. `CC-FR-007`
    Where an order contains age-restricted items, the system shall require
    an ID check at collection.
  - `CC-NFR-001` Pickup point search shall respond within 300 ms at the
    95th percentile at 200 requests per second. `CC-NFR-002` `pickup-api`
    shall be available 99.9% of each calendar month (its SLO). `CC-NFR-003`
    Pickup codes shall be single-use, at least 8 characters from a 32-symbol
    alphabet, and expire at collection or after 7 days. `CC-NFR-004` The
    pickup point selector shall meet WCAG 2.2 level AA. `CC-NFR-005`
    Customer location searches shall not be stored after the order is
    placed.
  - `CC-CON-01` Pickup points and bookings come from the `acme-logistics`
    Pickup API v2. `CC-CON-02` Launch before the end of April 2027.
  - Tests use `CC-TC-NNN` and link back to these IDs.

- **Details the modules settled while being written** (keep new text
  consistent with them): the idea reaches intake on 7 September and **G0**
  says go on 16 September 2026; **G1** is a go with three conditions
  (TELOS feasibility 3.55 of 5); **G2** is a conditional go on 27 November
  and a go on 2 December; **G3** is a conditional go on 11 December with
  three design conditions (webhook signature and replay window, the
  code-attempt limit and alert, the partner-error alert and runbook entry)
  closed on 18 December, plus four verification conditions (load test,
  fallback, hashed codes and rate limit, the DPIA) evidenced by 30 March;
  **G4** on 13 April is a conditional go because the 9 April load test gave
  p95 340 ms (no cache for repeated postcode searches; the 6 April staging
  test had passed at 182 ms on a small postcode set), the rollout holds at
  5% until `pickup-api` 1.0.1 adds the cache and the re-run on 15 April
  gives 230 ms, then 25% on 16 April and 100% on 21 April; hypercare ends
  5 May; incident **INC-1183** on 26 April (pickup codes up to 47 minutes
  late behind a marketing campaign in the shared notifications queue)
  becomes problem PRB-0042, fixed on 4 May; **G5** on 27 May 2027 finds the
  benefits partly realised (cost per eligible order down 6.3%, take-up 11%
  after five weeks, 61% coverage, 99.96% availability) and notes that an 18%
  take-up can only save about 10%, so the 15% target in `CC-BR-01` needs
  about 26%: a deliberate lesson about checking a business case's numbers;
  `warehouse-pickup` is deprecated on 1 June, browned out on 3 and 17
  August, retired at **G6** on 24 August, switched off on 31 August and its
  data deleted or archived by 30 September 2027. The change request used
  across modules is **CR-014** (a 10-day hold for one country, deferred).
  Test IDs (`CC-TC-NNN`) are local to each lab: two labs may give the same
  number to different tests.

### Labs

- **Labs run on a laptop** with Python 3.10 or later and `git`. Prefer
  the standard library (`unittest`, `json`, `csv`, `re`, `dataclasses`,
  `subprocess`); when a lab needs a tool, create a virtual environment in
  the lab folder and install a pinned version that you have checked exists
  (`python3 -m pip index versions NAME`), for example `pytest==8.4.2`.
  No cluster, no cloud account and no paid service. Say "Needs only Python
  and git" (or what it needs) in the lab goal.
- **One folder per lab:** `mkdir -p ~/sdlc-labs/NN && cd ~/sdlc-labs/NN`
  (NN is the module number), created in the first step and removed in the
  last. Write files with heredocs (`cat > pickup.py <<'EOF'` … `EOF`).
- **Test every lab.** Run every command and script yourself before
  publishing (`/opt/homebrew/bin/python3` is Python 3.14 on the authoring
  machine; the system `python3` is 3.9 and too old) and paste real output
  into `pre.output` blocks. Use fixed dates and seeds so output matches.
- **Every lab produces an artefact a team would use:** a problem statement
  and feasibility score, a linted requirements file, a Gherkin feature, a
  design document, a pull request template and pre-commit hooks, a local
  CI pipeline with quality gates, a test plan with boundary-value tests, a
  release checklist and go/no-go report, a runbook, a deprecation notice
  and decommissioning checklist, a traceability matrix.
- **Comments in `pre.shell` go on their own line** (zsh passes a trailing
  `# comment` to the command). At least four `pre.shell` blocks per module.
  Git commands set a local identity in the lab repository
  (`git config user.name "dev-kim"` and `git config user.email
  "dev-kim@shop.example"`) and use `git init -b main`.

### Playgrounds for this track

| `data-play` | What it does | Options | Used in |
| --- | --- | --- | --- |
| `reqlint` | Requirement quality checker: paste requirements, one per line (an ID such as `CC-FR-001` at the start is optional), and see for each one its EARS pattern, weak or ambiguous words, missing measurable values in quality requirements, compound requirements ("and", "or", "and/or"), missing "shall" and passive voice, with a score and a suggested rewrite hint | `data-preset` (`good`, `bad` default, `mixed`) | track home, 04, 05 |
| `gatesim` | Pipeline gate simulator: a change moves through pull request checks, the merge queue, build and scan, staging and a production canary; set the inputs (failing tests, coverage on new code, new critical or high vulnerabilities, secrets found, approving reviews, change type, canary error rate and latency) and watch each gate pass, warn or block, with the reason and what would unblock it | `data-preset` (`clean` default, `coverage`, `vuln`, `canary`, `emergency`) | track home, 08, 14 |

### Lifecycle icons for figures

On top of the icons listed in the other tracks, `site.js` defines:

| Icon id | Picture | Icon id | Picture |
| --- | --- | --- | --- |
| `i-gate` | a barrier gate with a striped arm (a gate, a checkpoint) | `i-flask` | a laboratory flask (testing) |
| `i-link` | two chain links (traceability, a trace link) | `i-checklist` | a clipboard with ticks (criteria, a checklist, requirements) |
| `i-wrench` | a spanner (maintenance, a fix) | `i-archive` | an archive box (retirement, archiving) |
