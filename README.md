# Field Guide

A self-contained learning hub with one track per subject. Every module explains
its topic with illustrations, step-through animations, copy-ready commands,
hands-on labs and self-check questions. Nothing needs to be built or installed.

| Track | Start page | Contents |
| --- | --- | --- |
| Kubernetes | `kubernetes.html` | 26 modules from first Pod to production, a capstone project, a command reference organised by scenario, and a CNCF section covering every graduated and incubating project |
| Security | `security.html` | 16 platform-independent modules: cryptography, authentication, MFA and passkeys, authorization, OAuth, OpenID Connect and JWT, SSO and federation, certificates and PKI, TLS, mTLS and certificate automation, web and API security, secrets, network security, SSH, cloud and supply chain, security operations, plus a toolkit page |
| APIs | `apis.html` | 10 modules: HTTP and API styles, REST design, OpenAPI and versioning, reliability and performance, API authentication and authorization, API gateways and API management, Azure API Management, Amazon API Gateway, Apigee, Kong, Tyk and Envoy Gateway with examples, and a best-practices capstone |
| System Design | `system-design.html` | 17 modules: requirements and estimation, scalability and availability, DNS, CDNs and proxies, load balancing, caching, databases, replication and sharding, consistency and consensus, messaging and streaming, architecture styles, distributed data patterns, resilience, observability and operations, techniques for scale, classic design problems, and an end-to-end flash sale capstone |
| Software Architecture | `architecture.html` | 20 modules from beginner to advanced: what architecture is, design principles and patterns, quality attributes and trade-offs, monoliths, layers and modular monoliths, hexagonal, onion and clean architecture, MVC, MVVM and micro-frontends, pipelines, plug-ins and other classic styles, SOA, microservices and serverless, event-driven, reactive and space-based architecture, integration patterns, cloud-native architecture, domain-driven design, data architecture and data mesh, AI system architecture, documenting with C4, arc42 and UML, decision records and ATAM, evolutionary architecture and fitness functions, enterprise architecture and TOGAF, Zachman, ArchiMate and EA tools, and a capstone that architects the shop end to end, plus an architecture style chooser |
| Databases | `databases.html` | 10 modules: the database landscape, relational databases (PostgreSQL, MySQL, SQL Server, Oracle, SQLite), distributed SQL, key-value and in-memory stores (Redis, Valkey, DynamoDB), document and wide-column databases (MongoDB, Cassandra), graph, time-series and search engines, analytical databases and lakehouses (ClickHouse, DuckDB, Snowflake, Iceberg), serverless, edge and backend-as-a-service platforms (Supabase, Firebase, Neon, PlanetScale, Turso, D1), databases for AI (vectors, RAG, agent memory), and choosing a database for APIs, AI apps and every other scenario, plus a catalog of more than 100 databases |
| Platform Engineering | `platform-engineering.html` | 16 modules: what platform engineering is, how it relates to DevOps, SRE and the cloud, platform as a product, Team Topologies, team shapes and ways of working, internal developer platform architecture, developer portals and Backstage, golden paths and self-service, infrastructure as code and Crossplane control planes, delivery with GitOps and environments, security, governance and FinOps guardrails, operating the platform, measuring it with DORA, SPACE and DevEx, the CNCF and Microsoft maturity models, platform engineering on AWS, Azure and Google Cloud, platform engineering for and with AI (MCP, agents, GPU platforms), and a capstone that builds a small platform and plans its first year, plus a toolbox of more than 100 tools |
| Cloud | `cloud.html` | 12 modules that teach AWS, Microsoft Azure and Google Cloud side by side: cloud fundamentals and the big three, identity, security and governance, compute (VMs, containers, Kubernetes, serverless), networking and content delivery, storage and databases, integration, analytics and AI, operations, DevOps and cost, the major cloud design patterns, reference architectures traced end to end (CDN, WAF, application gateway, Kubernetes, firewall, database), migration, multi-cloud and a capstone, network architectures in depth on Azure, and infrastructure provisioning and IaC tools, plus a comparison of 230 capabilities across the three clouds and a cloud security checklist |
| Artificial Intelligence | `ai.html` | 20 modules from first neuron to production AI: what AI is, machine learning fundamentals, neural networks and deep learning, convolutional and recurrent networks, transformers layer by layer, modern LLM architectures (mixture of experts, state space models and hybrids), generative architectures (VAEs, GANs, diffusion and flow matching), how large language models are trained, fine-tuning (LoRA, QLoRA, DPO), inference and serving, proprietary and open language models, vision models, speech, voice and audio models, multimodal and other model types (time series, tabular, recommenders, science, robotics), prompt and context engineering, retrieval-augmented generation (RAG), agents, tools and MCP, evaluation, safety and governance, real-world AI architectures, and a capstone that builds the shop's AI assistant, plus a catalog of more than 300 models |
| Engineering Leadership | `leadership.html` | 18 modules for engineering managers and a Head of Platform Engineering: the engineering leader's job, Agile and Lean foundations, Scrum in practice, Kanban, flow, XP and Shape Up, scaling agile with SAFe (PI Planning, WSJF, Lean budgets), LeSS and the alternatives, estimation and Monte Carlo forecasting, planning, capacity and prioritisation, goals, OKRs and engineering metrics, engineering strategy and vision, roadmap types and anatomy, building a platform engineering roadmap step by step, budgeting and financial planning (OpEx, CapEx, headcount), business cases, ROI and vendors, hiring, growing and leading teams, stakeholders, communication and change, the operating rhythm, risk and governance, leading a platform engineering organisation, and a capstone that builds the platform's 2027 plan |
| Software Lifecycle | `lifecycle.html` | 17 modules on the software development lifecycle from idea to retirement: what the lifecycle is, lifecycle models (waterfall, V-model, iterative, spiral, RUP, agile, DevOps), discovery and feasibility, requirements engineering (elicitation, use cases and user stories, EARS, quality requirements, change control), specifications (SRS, interface specs, BDD and Gherkin, formal methods), design and design reviews, implementation (branching, pull requests, code review, TDD), build and continuous integration, testing fundamentals and test design, test automation and quality, release and deployment, operations and maintenance, evolution and retirement, gates (Stage-Gate, go/no-go reviews, quality gates in pipelines, policy as code), secure development and compliance, traceability and lifecycle metrics, and a capstone that takes one feature from idea to retirement |

The Security track includes interactive playgrounds that run entirely in your
browser (Web Crypto, no network calls): hashing, HMAC, AES-GCM, Diffie-Hellman,
toy RSA, password strength, TOTP codes, a JWT decoder and verifier, a
certificate explorer, and safe SQL injection and XSS simulators. The System
Design track adds a capacity calculator, an availability (nines) calculator, a
consistent-hashing ring, a quorum explorer and a rate-limiter simulator. The
Databases track adds a database chooser and a vector search explorer, and the
Platform Engineering track adds a platform maturity self-assessment (CNCF and
Microsoft models). The Artificial Intelligence track adds a gradient descent
explorer, a neural network trainer, a convolution stepper, a byte-pair tokenizer,
an attention explorer, a diffusion noise explorer, a sampling explorer, a GPU
memory calculator and a RAG chunking explorer. The Engineering Leadership
track adds a Monte Carlo delivery forecaster, a team capacity calculator, a WSJF
and RICE prioritiser and a business case (ROI, NPV, payback) calculator. The Software Lifecycle
track adds a requirement quality checker (EARS patterns and weak words) and a
pipeline quality gate simulator.

## Open it

Double-click `index.html`, or serve the folder (search, copy buttons and
playgrounds work either way):

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765. Fonts load from Google Fonts when online and
fall back to system fonts offline.

## What's inside

| Path | Contents |
| --- | --- |
| `index.html` | Hub: route map of every track and stage, track cards, reference shelf |
| `kubernetes.html` | Kubernetes track page: how Kubernetes works (animated), learning path, progress |
| `modules/01-…25-*.html` | Kubernetes modules, grouped into eight stages |
| `modules/26-capstone-project.html` | End-to-end project that uses every Kubernetes feature |
| `project/` | Manifests, Kustomize overlays and the Helm chart used by the capstone |
| `commands.html` | Kubernetes commands by scenario, with a live filter |
| `cncf/` | CNCF overview, one page per category, and the sandbox catalog |
| `security.html` | Security track page: how security fits together (animated), learning path, progress |
| `security/01-…16-*.html` | Security modules, grouped into five stages |
| `security/toolkit.html` | Security tools and commands by task |
| `apis.html` | APIs track page: how an API call works (animated), learning path, progress |
| `apis/01-…10-*.html` | APIs modules, grouped into five stages |
| `system-design.html` | System Design track page: one request through a large system (animated), learning path, pattern cheat sheet, progress |
| `system-design/01-…16-*.html` | System Design topic modules, grouped into six stages |
| `system-design/17-capstone-flash-sale.html` | End-to-end scenario: a flash sale designed, traced through every component, broken and fixed |
| `architecture.html` | Software Architecture track page: architecture from code to enterprise (animated), learning path, styles, frameworks and tools at a glance, the architecture style chooser, progress |
| `architecture/01-…20-*.html` | Software Architecture modules, grouped into seven stages, ending with a capstone that architects the shop |
| `databases.html` | Databases track page: one shop's data tier (animated), learning path, which database for which job, quick picks by scenario, the database chooser, progress |
| `databases/01-…10-*.html` | Databases modules, grouped into six stages |
| `databases/catalog.html` | More than 100 databases by type, licence and delivery, with licence changes and wire-compatible families |
| `platform-engineering.html` | Platform Engineering track page: one developer's journey through the shop's platform (animated), DevOps, SRE and cloud compared, learning path, ways of working, maturity levels, the maturity self-assessment, progress |
| `platform-engineering/01-…16-*.html` | Platform Engineering modules, grouped into seven stages |
| `platform-engineering/toolbox.html` | Platform engineering tools by capability, licence and delivery, with what each is best for, recent changes and reference stacks |
| `cloud.html` | Cloud track page: the shop built on the cloud layer by layer (animated, with AWS, Azure and Google Cloud names), the big three at a glance, learning path, reference pages, how the labs work, progress |
| `cloud/01-…12-*.html` | Cloud modules, grouped into five stages, with deep dives on Azure network architectures and infrastructure provisioning |
| `cloud/services.html` | 230 cloud capabilities in 20 categories, each with its AWS, Azure and Google Cloud service and a one-line description, filterable |
| `cloud/security-checklist.html` | Cloud security best practices by resource type, with the control that enforces each one on every provider and a day-one baseline |
| `ai.html` | Artificial Intelligence track page: one question through the shop's AI assistant (animated), AI, machine learning and deep learning, architectures, model types and techniques at a glance, learning path, progress |
| `ai/01-…20-*.html` | Artificial Intelligence modules, grouped into six stages, ending with a capstone that builds the shop's AI assistant |
| `ai/models.html` | More than 300 proprietary and open AI models by type, with architecture, size, context, licence and what each is best for |
| `leadership.html` | Engineering Leadership track page: one planning year in eight steps (animated), the leader's job, learning path, agile frameworks and roadmap types at a glance, the planning calendar, the delivery forecaster, progress |
| `leadership/01-…18-*.html` | Engineering Leadership modules, grouped into seven stages, ending with a capstone that builds the platform organisation's 2027 plan |
| `lifecycle.html` | Software Lifecycle track page: one feature from idea to retirement through nine phases and seven gates (animated), the phases and gates at a glance, learning path, lifecycle models at a glance, the requirement quality checker and the pipeline gate simulator, progress |
| `lifecycle/01-…17-*.html` | Software Lifecycle modules, grouped into seven stages, ending with a capstone that takes click and collect from idea to retirement |
| `assets/css/styles.css` | Shared stylesheet, including each track's look |
| `assets/js/site.js` | Tracks and course map, navigation, search, animations, icons, progress |
| `assets/js/playgrounds.js` | Interactive playgrounds, loaded only on pages that use them |
| `assets/js/search-index.js` | Generated search index |
| `tools/` | `check_pages.py` (lint pages) and `build_search_index.py` (rebuild search) |
| `AUTHORING.md` | How to write a module, the SVG animation format, icons, playgrounds, and how to add a track |

Progress ("Mark this module as done") and the light/dark theme are stored in
your browser's localStorage.

## Security labs on macOS

macOS ships LibreSSL as `/usr/bin/openssl`. The labs are written for OpenSSL 3,
so install it and put it first in your `PATH`:

```bash
brew install openssl@3
export PATH="$(brew --prefix openssl@3)/bin:$PATH"
```

## AI labs on your laptop

The Artificial Intelligence labs run on a laptop CPU with no API keys. They use
Python 3.12 or 3.13 and local models served by Ollama:

```bash
brew install python@3.13 ollama
```

```bash
ollama pull llama3.2:3b && ollama pull nomic-embed-text
```

Each lab creates its own folder under `~/ai-lab/` and pins the Python packages
it installs.

## Maintaining

```bash
python3 tools/check_pages.py            # lint every page
python3 tools/build_search_index.py     # rebuild search after editing headings
```

To add a new track, see "Adding a new track" in `AUTHORING.md`.
