/* ==========================================================================
   Field Guide - shared behaviour for every track
   Builds the top bar, sidebar, table of contents and pager around each page,
   enhances code blocks (highlighting + copy), tracks progress in
   localStorage and powers search. No build step and no dependencies, so the
   site works straight from the file system.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------------
     Course map: the single source of truth for navigation.
     --------------------------------------------------------------------- */
  var STAGES = [
    { id: 'foundations', title: 'Foundations', color: 'var(--stage-foundations)',
      desc: 'What Kubernetes is, how a cluster is built, how to get one running and how to talk to it with kubectl.' },
    { id: 'workloads', title: 'Workloads', color: 'var(--stage-workloads)',
      desc: 'The objects that run your containers, from a single Pod to rolling Deployments, StatefulSets and scheduled Jobs.' },
    { id: 'networking', title: 'Networking', color: 'var(--stage-networking)',
      desc: 'How Pods find and talk to each other, how traffic gets into the cluster and how to lock it down.' },
    { id: 'config', title: 'Configuration and storage', color: 'var(--stage-config)',
      desc: 'Feed configuration and secrets to applications and give stateful workloads durable storage.' },
    { id: 'scheduling', title: 'Scheduling and reliability', color: 'var(--stage-scheduling)',
      desc: 'Size workloads, control where they run, scale them automatically and keep them healthy.' },
    { id: 'security', title: 'Security', color: 'var(--stage-security)',
      desc: 'Decide who can do what in the cluster and harden the Pods that run in it.' },
    { id: 'operations', title: 'Operations', color: 'var(--stage-operations)',
      desc: 'See what the cluster is doing, fix what breaks and keep the cluster itself upgraded and backed up.' },
    { id: 'ecosystem', title: 'Ecosystem and production', color: 'var(--stage-ecosystem)',
      desc: 'Package and customise apps, extend the API with your own resources and run it all the way real teams do.' },
    { id: 'project', title: 'Capstone project', color: 'var(--stage-project)',
      desc: 'Put every feature together: build, secure, scale, observe, package and GitOps-deploy a real multi-tier app, step by step.' }
  ];

  var MODULES = [
    { n: '01', id: 'what-is-kubernetes', stage: 'foundations', title: 'What is Kubernetes?',
      summary: 'Why containers need an orchestrator, the declarative model and what Kubernetes does for you.' },
    { n: '02', id: 'architecture', stage: 'foundations', title: 'Cluster architecture',
      summary: 'The control plane, worker nodes and how one kubectl command becomes a running container.' },
    { n: '03', id: 'cluster-setup', stage: 'foundations', title: 'Setting up a cluster',
      summary: 'Local clusters with kind, minikube and k3s, kubeadm on real machines, and managed services.' },
    { n: '04', id: 'kubectl', stage: 'foundations', title: 'kubectl essentials',
      summary: 'Command syntax, output formats, contexts, dry runs, diffs and everyday productivity tricks.' },
    { n: '05', id: 'objects-namespaces-labels', stage: 'foundations', title: 'Objects, namespaces and labels',
      summary: 'The API object model, namespaces, labels, selectors, annotations and garbage collection.' },

    { n: '06', id: 'pods', stage: 'workloads', title: 'Pods',
      summary: 'The smallest deployable unit: lifecycle, multi-container patterns, init and sidecar containers.' },
    { n: '07', id: 'deployments', stage: 'workloads', title: 'ReplicaSets and Deployments',
      summary: 'Run stateless apps, roll out new versions safely and roll back when a release goes wrong.' },
    { n: '08', id: 'statefulsets-daemonsets-jobs', stage: 'workloads', title: 'StatefulSets, DaemonSets, Jobs and CronJobs',
      summary: 'Workloads with stable identity, one Pod per node, run-to-completion tasks and schedules.' },

    { n: '09', id: 'services', stage: 'networking', title: 'Services and cluster networking',
      summary: 'The Pod network model, Service types, EndpointSlices, kube-proxy and cluster DNS.' },
    { n: '10', id: 'ingress-gateway', stage: 'networking', title: 'Ingress and Gateway API',
      summary: 'HTTP routing into the cluster, TLS termination and the role-oriented Gateway API.' },
    { n: '11', id: 'network-policies', stage: 'networking', title: 'Network policies',
      summary: 'Firewall rules for Pods: default deny, namespace isolation and egress control.' },

    { n: '12', id: 'configmaps-secrets', stage: 'config', title: 'ConfigMaps and Secrets',
      summary: 'Keep configuration out of images and handle passwords, tokens and certificates safely.' },
    { n: '13', id: 'storage', stage: 'config', title: 'Storage and volumes',
      summary: 'Volumes, PersistentVolumes, claims, StorageClasses, CSI drivers, expansion and snapshots.' },

    { n: '14', id: 'resources', stage: 'scheduling', title: 'Requests, limits and quotas',
      summary: 'CPU and memory requests and limits, QoS classes, LimitRanges and ResourceQuotas.' },
    { n: '15', id: 'scheduling', stage: 'scheduling', title: 'Scheduling',
      summary: 'How Pods are placed: node selectors, affinity, taints and tolerations, topology spread and priority.' },
    { n: '16', id: 'autoscaling', stage: 'scheduling', title: 'Autoscaling',
      summary: 'Horizontal and vertical Pod autoscaling, node autoscaling and event-driven scaling.' },
    { n: '17', id: 'health-lifecycle', stage: 'scheduling', title: 'Health checks and Pod lifecycle',
      summary: 'Liveness, readiness and startup probes, lifecycle hooks, graceful shutdown and disruption budgets.' },

    { n: '18', id: 'rbac', stage: 'security', title: 'Authentication and RBAC',
      summary: 'Users and ServiceAccounts, Roles and bindings, and checking exactly who can do what.' },
    { n: '19', id: 'pod-security', stage: 'security', title: 'Pod and cluster security',
      summary: 'Security contexts, Pod Security Standards, admission control, policy engines and supply chain.' },

    { n: '20', id: 'observability', stage: 'operations', title: 'Logging, monitoring and observability',
      summary: 'Logs, events, metrics-server, Prometheus, Grafana, log aggregation and tracing.' },
    { n: '21', id: 'troubleshooting', stage: 'operations', title: 'Troubleshooting',
      summary: 'A repeatable method plus fixes for Pending, CrashLoopBackOff, ImagePullBackOff and more.' },
    { n: '22', id: 'cluster-admin', stage: 'operations', title: 'Cluster administration',
      summary: 'kubeadm upgrades, etcd backup and restore, certificates, node maintenance and API deprecations.' },

    { n: '23', id: 'helm-kustomize', stage: 'ecosystem', title: 'Helm and Kustomize',
      summary: 'Package, template and customise manifests for many environments.' },
    { n: '24', id: 'extending', stage: 'ecosystem', title: 'Extending Kubernetes',
      summary: 'CustomResourceDefinitions, controllers, operators, admission webhooks and kubectl plugins.' },
    { n: '25', id: 'production-gitops', stage: 'ecosystem', title: 'Production practices and GitOps',
      summary: 'GitOps with Argo CD and Flux, CI/CD, multi-tenancy, cost control and a go-live checklist.' },

    { n: '26', id: 'capstone-project', stage: 'project', title: 'Capstone project: ship an app end to end',
      summary: 'Build, secure, scale, observe, package and GitOps-deploy a multi-tier app using every feature in the course.' }
  ];
  /* Security track: general (not Kubernetes-specific) security, identity and PKI. */
  var SEC_STAGES = [
    { id: 'sec-foundations', title: 'Foundations', color: 'var(--sec-foundations)',
      desc: 'How attackers think, how risk is measured, and the cryptography every other security control is built on.' },
    { id: 'sec-identity', title: 'Identity and access', color: 'var(--sec-identity)',
      desc: 'Prove who someone is, decide what they may do, and let them sign in once across many systems.' },
    { id: 'sec-pki', title: 'Certificates and PKI', color: 'var(--sec-pki)',
      desc: 'Certificates, certificate authorities and TLS: how a browser knows it is really talking to your server.' },
    { id: 'sec-appsec', title: 'Application security', color: 'var(--sec-appsec)',
      desc: 'The attacks that hit web apps and APIs every day, how to stop them, and how to handle secrets safely.' },
    { id: 'sec-infra', title: 'Infrastructure and operations', color: 'var(--sec-infra)',
      desc: 'Secure networks, remote access, clouds and software supply chains, then detect and respond when something goes wrong.' }
  ];

  var SEC_MODULES = [
    { n: '01', id: 'security-fundamentals', stage: 'sec-foundations', title: 'Security fundamentals',
      summary: 'The CIA triad, threats and risk, attack surface, defence in depth, least privilege and threat modelling.' },
    { n: '02', id: 'cryptography', stage: 'sec-foundations', title: 'Cryptography essentials',
      summary: 'Encoding, hashing, symmetric and public-key encryption, key exchange, MACs and digital signatures, without the maths.' },
    { n: '03', id: 'authentication', stage: 'sec-identity', title: 'Authentication: passwords, MFA and passkeys',
      summary: 'Proving who someone is: password storage, multi-factor authentication, one-time codes, passkeys and sessions.' },
    { n: '04', id: 'authorization', stage: 'sec-identity', title: 'Authorization and access control',
      summary: 'Deciding what someone may do: ACLs, RBAC, ABAC, relationship-based access, policy as code and least privilege.' },
    { n: '05', id: 'oauth-oidc-jwt', stage: 'sec-identity', title: 'OAuth 2.0, OpenID Connect and JWT',
      summary: 'Delegated access and modern sign-in: the authorization code flow with PKCE, tokens, scopes and JWT validation.' },
    { n: '06', id: 'sso-federation', stage: 'sec-identity', title: 'Single sign-on: SAML, LDAP and Kerberos',
      summary: 'Enterprise identity: identity providers, SAML assertions, directories, Kerberos tickets and SCIM provisioning.' },
    { n: '07', id: 'pki-certificates', stage: 'sec-pki', title: 'Certificates and PKI',
      summary: 'What a certificate is, chains of trust, certificate authorities, CSRs, revocation, transparency logs and file formats.' },
    { n: '08', id: 'tls-https', stage: 'sec-pki', title: 'TLS and HTTPS',
      summary: 'The TLS 1.3 handshake, cipher suites, forward secrecy, HSTS, and how to debug every common certificate error.' },
    { n: '09', id: 'mtls-cert-automation', stage: 'sec-pki', title: 'Mutual TLS and certificate automation',
      summary: 'Client certificates, ACME and Let\'s Encrypt, private CAs, short-lived certificates, rotation and workload identity.' },
    { n: '10', id: 'web-security', stage: 'sec-appsec', title: 'Web application security',
      summary: 'The OWASP Top 10 in practice: injection, XSS, CSRF, SSRF, broken access control, CORS and security headers.' },
    { n: '11', id: 'api-security', stage: 'sec-appsec', title: 'API security',
      summary: 'API keys, tokens and request signing, webhook verification, rate limits and the OWASP API Security Top 10.' },
    { n: '12', id: 'secrets-management', stage: 'sec-appsec', title: 'Secrets management and encryption at rest',
      summary: 'Keep secrets out of code: vaults, KMS and envelope encryption, dynamic secrets, rotation and secret scanning.' },
    { n: '13', id: 'network-security', stage: 'sec-infra', title: 'Network security and zero trust',
      summary: 'Firewalls, segmentation, VPNs and WireGuard, DNS security, DDoS protection and the zero trust model.' },
    { n: '14', id: 'ssh', stage: 'sec-infra', title: 'SSH and secure remote access',
      summary: 'SSH keys, host key verification, agents, SSH certificates, bastions, tunnels and server hardening.' },
    { n: '15', id: 'cloud-supply-chain', stage: 'sec-infra', title: 'Cloud, container and supply chain security',
      summary: 'Shared responsibility, cloud IAM, hardened images, SBOMs, signing with Sigstore and SLSA.' },
    { n: '16', id: 'security-operations', stage: 'sec-infra', title: 'Security operations and incident response',
      summary: 'Logging and detection, vulnerability management, penetration testing, incident response and compliance.' }
  ];

  /* APIs track: designing, securing and managing APIs on any platform. */
  var API_STAGES = [
    { id: 'api-foundations', title: 'Foundations', color: 'var(--api-foundations)',
      desc: 'What an API is, how HTTP carries every call, and the API styles you will meet: REST, GraphQL, gRPC, webhooks and events.' },
    { id: 'api-design', title: 'Design and build', color: 'var(--api-design)',
      desc: 'Design resources, errors and pagination that clients enjoy, describe them with OpenAPI, evolve them without breaking anyone, and keep them fast and reliable.' },
    { id: 'api-security', title: 'Authentication and authorization', color: 'var(--api-security)',
      desc: 'Prove who is calling with keys, OAuth tokens, mutual TLS and signatures, then decide what each caller may do with scopes, roles and object-level checks.' },
    { id: 'api-management', title: 'API management', color: 'var(--api-management)',
      desc: 'Put a gateway and a developer portal in front of your APIs, then compare the main platforms with the same policies written for each.' },
    { id: 'api-production', title: 'Production and best practices', color: 'var(--api-production)',
      desc: 'Observe and govern APIs in production, work through a best-practice checklist and ship a secured API behind a gateway end to end.' }
  ];

  var API_MODULES = [
    { n: '01', id: 'what-is-an-api', stage: 'api-foundations', title: 'What is an API?',
      summary: 'Clients, servers and contracts, the anatomy of an HTTP request and response, methods, status codes, headers and JSON.' },
    { n: '02', id: 'api-styles', stage: 'api-foundations', title: 'API styles: REST, GraphQL, gRPC and events',
      summary: 'How REST, GraphQL, gRPC, WebSockets, server-sent events and webhooks work, and how to choose between them.' },
    { n: '03', id: 'rest-design', stage: 'api-design', title: 'Designing REST APIs',
      summary: 'Resources and URLs, methods and idempotency, status codes, problem details errors, pagination, filtering and long-running operations.' },
    { n: '04', id: 'openapi-versioning', stage: 'api-design', title: 'OpenAPI contracts and versioning',
      summary: 'Design-first with OpenAPI, linting, mock servers, generated docs and SDKs, contract tests, and evolving an API without breaking clients.' },
    { n: '05', id: 'reliability-performance', stage: 'api-design', title: 'Reliable and fast APIs',
      summary: 'Timeouts, retries with backoff, idempotency keys, rate limits, HTTP caching with ETags, compression and asynchronous work.' },
    { n: '06', id: 'api-authentication', stage: 'api-security', title: 'API authentication',
      summary: 'API keys, OAuth 2.0 client credentials and authorization code with PKCE, validating JWTs, mutual TLS, request signing and workload identity.' },
    { n: '07', id: 'api-authorization', stage: 'api-security', title: 'API authorization',
      summary: 'Scopes, roles and claims, object-level checks, coarse checks at the gateway and fine checks in the service, policy engines and multi-tenancy.' },
    { n: '08', id: 'api-gateways', stage: 'api-management', title: 'API gateways and API management',
      summary: 'What a gateway does, the parts of an API management platform, developer portals, products and subscriptions, and deployment patterns.' },
    { n: '09', id: 'apim-platforms', stage: 'api-management', title: 'API management platforms with examples',
      summary: 'Azure API Management, Amazon API Gateway, Apigee, Kong, Tyk and Envoy Gateway compared, with the same policies written for each.' },
    { n: '10', id: 'api-best-practices', stage: 'api-production', title: 'API best practices and capstone',
      summary: 'Observability, governance and a production checklist, then build, secure and publish a small API behind a gateway end to end.' }
  ];

  /* System Design track: building blocks, data, architecture and reliability
     patterns for large systems, ending in an end-to-end design. */
  var SD_STAGES = [
    { id: 'sd-foundations', title: 'Foundations', color: 'var(--sd-foundations)',
      desc: 'What system design is, how to run a design from requirements to trade-offs, how to estimate load and storage on the back of an envelope, and what scalability and availability really mean.' },
    { id: 'sd-blocks', title: 'Traffic building blocks', color: 'var(--sd-blocks)',
      desc: 'Get requests to the right place fast: DNS, CDNs and proxies, load balancers and every layer of caching.' },
    { id: 'sd-data', title: 'Data at scale', color: 'var(--sd-data)',
      desc: 'Pick the right database, replicate and shard it, and understand the consistency and consensus rules every distributed store lives by.' },
    { id: 'sd-architecture', title: 'Architecture and communication', color: 'var(--sd-architecture)',
      desc: 'Queues and event streams, monoliths, microservices and serverless, and the data patterns that keep many services correct: sagas, outbox, CQRS and event sourcing.' },
    { id: 'sd-reliability', title: 'Reliability and operations', color: 'var(--sd-reliability)',
      desc: 'Survive failure with timeouts, retries, circuit breakers, rate limits and disaster recovery, then observe, deploy and scale a system safely in production.' },
    { id: 'sd-practice', title: 'Design practice', color: 'var(--sd-practice)',
      desc: 'The specialised techniques big systems rely on, then classic design problems worked from requirements to trade-offs.' },
    { id: 'sd-capstone', title: 'End-to-end scenario', color: 'var(--sd-capstone)',
      desc: 'Design one real system from a blank page to a multi-region launch, and trace a single request through every building block in the track.' }
  ];

  var SD_MODULES = [
    { n: '01', id: 'what-is-system-design', stage: 'sd-foundations', title: 'What is system design?',
      summary: 'Functional and non-functional requirements, a repeatable design process, trade-offs, design documents and how interviews differ from real projects.' },
    { n: '02', id: 'estimation', stage: 'sd-foundations', title: 'Back-of-the-envelope estimation',
      summary: 'Latency numbers, powers of two, requests per second, storage, bandwidth, cache size, server counts, availability nines and Little\'s law.' },
    { n: '03', id: 'scalability-availability', stage: 'sd-foundations', title: 'Scalability, availability and reliability',
      summary: 'Vertical and horizontal scaling, stateless services, latency and throughput, redundancy, failover and the journey from one server to millions of users.' },
    { n: '04', id: 'dns-cdn-proxies', stage: 'sd-blocks', title: 'DNS, CDNs and proxies',
      summary: 'How a name becomes an address, GeoDNS and anycast, content delivery networks, edge caching, and forward and reverse proxies.' },
    { n: '05', id: 'load-balancing', stage: 'sd-blocks', title: 'Load balancing',
      summary: 'Layer 4 and layer 7 balancers, balancing algorithms, health checks, session affinity, connection draining and global traffic management.' },
    { n: '06', id: 'caching', stage: 'sd-blocks', title: 'Caching',
      summary: 'Cache layers, cache-aside, read-through, write-through and write-back, eviction, invalidation, stampedes, hot keys, Redis and Memcached.' },
    { n: '07', id: 'databases', stage: 'sd-data', title: 'Choosing a database',
      summary: 'Relational and NoSQL families, ACID and BASE, B-trees and LSM-trees, indexes, normalisation, object storage, search and time-series stores.' },
    { n: '08', id: 'replication-sharding', stage: 'sd-data', title: 'Replication and sharding',
      summary: 'Leader-follower, multi-leader and leaderless replication, quorums, replication lag, sharding strategies, consistent hashing and hot partitions.' },
    { n: '09', id: 'consistency-consensus', stage: 'sd-data', title: 'Consistency, CAP and consensus',
      summary: 'CAP and PACELC, consistency models, isolation levels, two-phase commit, Raft, leader election, fencing tokens, distributed locks and clocks.' },
    { n: '10', id: 'messaging-streaming', stage: 'sd-architecture', title: 'Queues, pub/sub and event streaming',
      summary: 'Message queues, publish-subscribe and logs, Kafka partitions and consumer groups, delivery guarantees, ordering, back-pressure and dead-letter queues.' },
    { n: '11', id: 'architecture-styles', stage: 'sd-architecture', title: 'Monoliths, microservices and serverless',
      summary: 'Architecture styles, service boundaries, synchronous and asynchronous calls, service discovery, API gateways, BFF, service mesh, cells and the strangler fig.' },
    { n: '12', id: 'distributed-data-patterns', stage: 'sd-architecture', title: 'Data patterns for distributed systems',
      summary: 'Database per service, the dual-write problem, sagas, the transactional outbox, change data capture, CQRS, event sourcing and idempotent consumers.' },
    { n: '13', id: 'resilience-patterns', stage: 'sd-reliability', title: 'Resilience and fault tolerance',
      summary: 'Timeouts, retries, circuit breakers, bulkheads, rate limiting algorithms, load shedding, graceful degradation, disaster recovery and chaos engineering.' },
    { n: '14', id: 'observability-operations', stage: 'sd-reliability', title: 'Observability, deployment and operations',
      summary: 'Metrics, logs and traces, SLIs, SLOs and error budgets, safe deployments, schema migrations, autoscaling, capacity planning, cost and security reviews.' },
    { n: '15', id: 'scale-techniques', stage: 'sd-practice', title: 'Techniques for scale',
      summary: 'Unique ID generation, Bloom filters, HyperLogLog, count-min sketch, geohashes and quadtrees, inverted indexes, top-K and Merkle trees.' },
    { n: '16', id: 'case-studies', stage: 'sd-practice', title: 'Classic design problems',
      summary: 'URL shortener, rate limiter, news feed, chat, notifications, autocomplete, video streaming, ride hailing and a web crawler, each worked end to end.' },
    { n: '17', id: 'capstone-flash-sale', stage: 'sd-capstone', title: 'Capstone: design a flash sale end to end',
      summary: 'Take the shop from requirements and estimates to a multi-region design, trace one checkout through every component, then break it and fix it.' }
  ];

  /* Databases track: every family of database, the products in each (classic
     and new), and which one fits APIs, AI apps and other scenarios. */
  var DB_STAGES = [
    { id: 'db-foundations', title: 'Foundations', color: 'var(--db-foundations)',
      desc: 'What a database does, the shapes data can take (tables, documents, keys, graphs, time series, text, vectors, columns) and the ways databases are delivered today.' },
    { id: 'db-relational', title: 'Relational and SQL', color: 'var(--db-relational)',
      desc: 'PostgreSQL, MySQL, SQL Server, Oracle and SQLite, the extensions and managed services around them, then distributed SQL for when one primary is not enough.' },
    { id: 'db-nosql', title: 'NoSQL', color: 'var(--db-nosql)',
      desc: 'Key-value and in-memory stores such as Redis, Valkey and DynamoDB, then document and wide-column databases such as MongoDB, Firestore, Cassandra and ScyllaDB.' },
    { id: 'db-specialised', title: 'Specialised engines', color: 'var(--db-specialised)',
      desc: 'Graph, time-series and search engines for connected data, metrics and full-text search, then column stores, warehouses and lakehouses for analytics.' },
    { id: 'db-modern', title: 'Serverless, edge and AI', color: 'var(--db-modern)',
      desc: 'Supabase, Firebase, Neon, PlanetScale, Turso, Convex and other modern platforms, then vector databases, retrieval-augmented generation and memory for AI agents.' },
    { id: 'db-choosing', title: 'Choosing', color: 'var(--db-choosing)',
      desc: 'A repeatable way to pick a database, the best fit for APIs, AI, SaaS, e-commerce, fintech, gaming, IoT, analytics, mobile and edge, and one polyglot design for the whole shop.' }
  ];

  var DB_MODULES = [
    { n: '01', id: 'database-landscape', stage: 'db-foundations', title: 'The database landscape',
      summary: 'What a database does, every data model from tables to vectors, OLTP and OLAP, query languages, and the ways databases are delivered: self-hosted, managed, serverless, embedded, edge and backend-as-a-service.' },
    { n: '02', id: 'relational-databases', stage: 'db-relational', title: 'Relational databases: PostgreSQL, MySQL and more',
      summary: 'PostgreSQL and its extensions, MySQL and MariaDB, SQL Server, Oracle and SQLite compared, MVCC, managed services, and the workloads each one fits best.' },
    { n: '03', id: 'distributed-sql', stage: 'db-relational', title: 'Distributed SQL and NewSQL',
      summary: 'CockroachDB, YugabyteDB, TiDB, Spanner, Aurora DSQL, Vitess and Citus: how they split and replicate data with Raft, multi-region designs, and what they cost you.' },
    { n: '04', id: 'key-value-in-memory', stage: 'db-nosql', title: 'Key-value and in-memory databases',
      summary: 'Redis, Valkey, Dragonfly and Memcached, DynamoDB and its key design, embedded engines like RocksDB, and patterns for sessions, carts, leaderboards, rate limits and idempotency keys.' },
    { n: '05', id: 'document-wide-column', stage: 'db-nosql', title: 'Document and wide-column databases',
      summary: 'MongoDB, Couchbase, Firestore and Cosmos DB, then Cassandra, ScyllaDB and Bigtable: modelling documents and partitions around the questions your application asks.' },
    { n: '06', id: 'graph-time-series-search', stage: 'db-specialised', title: 'Graph, time-series and search databases',
      summary: 'Neo4j and other graph databases for connected data, InfluxDB, TimescaleDB and QuestDB for metrics and IoT, and Elasticsearch, OpenSearch, Meilisearch and Typesense for full-text search.' },
    { n: '07', id: 'analytics-olap', stage: 'db-specialised', title: 'Analytical databases, warehouses and lakehouses',
      summary: 'Column stores for analytics: ClickHouse, DuckDB, Snowflake, BigQuery, Redshift and Databricks, real-time OLAP, Apache Iceberg and other open table formats, and HTAP.' },
    { n: '08', id: 'serverless-edge-baas', stage: 'db-modern', title: 'Serverless, edge and backend-as-a-service',
      summary: 'Supabase, Firebase, Neon, PlanetScale, Turso, Cloudflare D1, Convex, Appwrite and PocketBase: scale to zero, branching, instant APIs, row level security, realtime and local-first sync.' },
    { n: '09', id: 'vector-ai-databases', stage: 'db-modern', title: 'Databases for AI: vectors, RAG and agent memory',
      summary: 'Embeddings and vector search, HNSW and quantisation, pgvector, Pinecone, Qdrant, Weaviate, Milvus and Chroma, hybrid search, retrieval-augmented generation, and memory and safe database tools for AI agents.' },
    { n: '10', id: 'choosing-a-database', stage: 'db-choosing', title: 'Choosing a database for every scenario',
      summary: 'A decision method, then the best-fit databases for APIs, AI apps, SaaS, e-commerce, fintech, gaming, IoT, analytics, mobile and edge, and a polyglot data tier for the whole shop.' }
  ];

  /* Platform Engineering track: internal developer platforms, golden paths,
     platform teams and ways of working, maturity models, cloud and AI. */
  var PE_STAGES = [
    { id: 'pe-foundations', title: 'Foundations', color: 'var(--pe-foundations)',
      desc: 'What platform engineering is, the problem it solves, and how it relates to DevOps, SRE, cloud computing and the PaaS products that came before it.' },
    { id: 'pe-people', title: 'Product and people', color: 'var(--pe-people)',
      desc: 'Run the platform as a product for developers, then organise the teams around it: Team Topologies, roles, operating models, funding and the different ways of working.' },
    { id: 'pe-build', title: 'Build the platform', color: 'var(--pe-build)',
      desc: 'The reference architecture of an internal developer platform, developer portals such as Backstage, golden paths and self-service, and the infrastructure control planes underneath.' },
    { id: 'pe-run', title: 'Run the platform', color: 'var(--pe-run)',
      desc: 'Deliver software through the platform with CI/CD, GitOps and environments, build in security, compliance and cost guardrails, and operate the platform itself reliably.' },
    { id: 'pe-measure', title: 'Measure and mature', color: 'var(--pe-measure)',
      desc: 'Prove the platform is working with DORA, SPACE and developer experience metrics, then use the CNCF and Microsoft maturity models to see where you are and plan the next level.' },
    { id: 'pe-cloud-ai', title: 'Cloud and AI', color: 'var(--pe-cloud-ai)',
      desc: 'Build platforms on AWS, Azure and Google Cloud with their native services, and use platform engineering both to serve AI workloads and to put AI agents to work safely.' },
    { id: 'pe-capstone', title: 'Capstone', color: 'var(--pe-capstone)',
      desc: 'Build a small but complete internal developer platform for the shop on a laptop, and plan its first year from a single golden path to a product the whole company uses.' }
  ];

  var PE_MODULES = [
    { n: '01', id: 'what-is-platform-engineering', stage: 'pe-foundations', title: 'What is platform engineering?',
      summary: 'Cognitive load and the "you build it, you run it" problem, internal developer platforms, golden paths, platform teams, a short history, common myths and when you need a platform.' },
    { n: '02', id: 'devops-sre-cloud', stage: 'pe-foundations', title: 'DevOps, SRE, cloud and platform engineering',
      summary: 'How platform engineering grows out of DevOps and SRE, what the cloud changed, PaaS and its limits, shifting left versus shifting down, and how the roles compare.' },
    { n: '03', id: 'platform-as-a-product', stage: 'pe-people', title: 'Platform as a product',
      summary: 'Developers as customers, the platform product manager, discovery and user research, the thinnest viable platform, roadmaps, adoption without mandates, documentation and support.' },
    { n: '04', id: 'teams-ways-of-working', stage: 'pe-people', title: 'Teams, roles and ways of working',
      summary: 'Team Topologies, interaction modes, platform team shapes and sizes, roles, operating and funding models, InnerSource contributions, ways of working day to day and the anti-patterns to avoid.' },
    { n: '05', id: 'platform-architecture', stage: 'pe-build', title: 'Internal developer platform architecture',
      summary: 'The planes of an internal developer platform, the CNCF platform capabilities, interfaces and platform APIs, portal-first and API-first approaches, build, buy or assemble, and reference stacks.' },
    { n: '06', id: 'developer-portals', stage: 'pe-build', title: 'Developer portals and Backstage',
      summary: 'Software catalogs, ownership and scorecards, software templates, TechDocs and plugins in Backstage, and how Port, Cortex, OpsLevel, Compass, Roadie and Red Hat Developer Hub compare.' },
    { n: '07', id: 'golden-paths', stage: 'pe-build', title: 'Golden paths and self-service',
      summary: 'Golden paths and paved roads, service templates, workload specifications such as Score, platform orchestrators, ephemeral environments and day-2 self-service, without building a cage.' },
    { n: '08', id: 'infrastructure-control-planes', stage: 'pe-build', title: 'Infrastructure as code and control planes',
      summary: 'Terraform, OpenTofu, Pulumi and Bicep, Kubernetes as a universal control plane, Crossplane compositions, landing zones, cluster fleets, multi-tenancy and drift.' },
    { n: '09', id: 'delivery-gitops-environments', stage: 'pe-run', title: 'Delivery, GitOps and environments',
      summary: 'Reusable CI pipelines, GitOps with Argo CD and Flux, environment promotion, progressive delivery, preview environments, feature flags and release management as platform services.' },
    { n: '10', id: 'security-governance-finops', stage: 'pe-run', title: 'Security, governance and cost guardrails',
      summary: 'Guardrails instead of gates, secure-by-default golden paths, policy as code, supply chain security, secrets and identity, compliance as code, and FinOps with showback and chargeback.' },
    { n: '11', id: 'platform-operations', stage: 'pe-run', title: 'Operating the platform',
      summary: 'SLOs for the platform itself, observability as a service, on-call and incidents, upgrades and versioning, support and communication, and keeping toil and platform sprawl under control.' },
    { n: '12', id: 'measuring-platforms', stage: 'pe-measure', title: 'Measuring platform success',
      summary: 'DORA\'s five delivery metrics, SPACE, the DevEx framework, DX Core 4, adoption and satisfaction, developer surveys, and building the business case and return on investment.' },
    { n: '13', id: 'maturity-models', stage: 'pe-measure', title: 'Platform engineering maturity models',
      summary: 'The CNCF maturity model\'s five aspects and four levels, Microsoft\'s capability model, assessing your organisation, and a roadmap for moving up one level at a time.' },
    { n: '14', id: 'cloud-platforms', stage: 'pe-cloud-ai', title: 'Platform engineering on AWS, Azure and Google Cloud',
      summary: 'Landing zones, managed Kubernetes and serverless as platform foundations, each cloud\'s developer self-service services, managed portals, and multi-cloud and hybrid platform strategies.' },
    { n: '15', id: 'ai-platform-engineering', stage: 'pe-cloud-ai', title: 'Platform engineering and AI',
      summary: 'Platforms for AI (GPUs, model serving, LLM gateways, evaluation) and AI for platforms (assistants, MCP servers, agents as platform users), with the guardrails that keep both safe.' },
    { n: '16', id: 'capstone-platform', stage: 'pe-capstone', title: 'Capstone: build the shop\'s platform',
      summary: 'Build a working internal developer platform on kind with a golden path, GitOps, policies and a catalog, then plan its first year from one team to the whole company.' }
  ];

  /* Cloud track: AWS, Microsoft Azure and Google Cloud side by side, every
     service category compared, the major cloud design patterns and complete
     reference architectures from the edge to the database. */
  var CL_STAGES = [
    { id: 'cl-foundations', title: 'Foundations', color: 'var(--cl-foundations)',
      desc: 'What the cloud is, how AWS, Azure and Google Cloud are organised, and the identity, security and governance model every other service sits inside.' },
    { id: 'cl-services', title: 'Core services compared', color: 'var(--cl-services)',
      desc: 'Compute, networking and content delivery, storage and databases, integration, analytics and AI, and operations: what each cloud calls every building block and how they differ.' },
    { id: 'cl-architecture', title: 'Patterns and architectures', color: 'var(--cl-architecture)',
      desc: 'The major cloud design patterns, then complete reference architectures traced end to end on all three clouds: CDN, WAF, application gateways, Kubernetes, firewalls, databases and more.' },
    { id: 'cl-strategy', title: 'Strategy and capstone', color: 'var(--cl-strategy)',
      desc: 'Choose a cloud, migrate to it, run on more than one, and put the whole track together by designing the shop on AWS, Azure and Google Cloud.' },
    { id: 'cl-deep', title: 'Deep dives', color: 'var(--cl-deep)',
      desc: 'Go further on two subjects every cloud team lives with: network architecture, explained in detail on Azure, and the tools that provision infrastructure on every cloud.' }
  ];

  var CL_MODULES = [
    { n: '01', id: 'cloud-fundamentals', stage: 'cl-foundations', title: 'Cloud fundamentals and the big three',
      summary: 'Service and deployment models, shared responsibility, regions and availability zones, how AWS, Azure and Google Cloud organise accounts, subscriptions and projects, pricing models and how to read a cloud bill.' },
    { n: '02', id: 'identity-security-governance', stage: 'cl-foundations', title: 'Identity, security and governance',
      summary: 'AWS IAM, Microsoft Entra ID with Azure RBAC, and Google Cloud IAM side by side, workload identities, guardrail policies, keys and secrets, security posture services and landing zones.' },
    { n: '03', id: 'compute', stage: 'cl-services', title: 'Compute: VMs, containers, Kubernetes and serverless',
      summary: 'Virtual machines and scale sets, containers without servers, EKS, AKS and GKE, functions, application platforms, batch, GPUs and Arm, and how to choose the right compute for each job.' },
    { n: '04', id: 'networking', stage: 'cl-services', title: 'Networking and content delivery',
      summary: 'VPCs and VNets, subnets, routing, security groups and firewalls, NAT, private endpoints, hub and spoke, hybrid links, DNS, load balancers, application gateways, CDNs, WAF and DDoS protection.' },
    { n: '05', id: 'storage-databases', stage: 'cl-services', title: 'Storage and databases',
      summary: 'Object, block and file storage with their tiers, managed relational, NoSQL, in-memory and analytical databases on each cloud, backup and data protection, and which store fits which job.' },
    { n: '06', id: 'integration-data-ai', stage: 'cl-services', title: 'Integration, analytics and AI',
      summary: 'Queues, pub/sub, event buses and streams, workflows and API management, data pipelines and lakehouses, and the AI platforms: Amazon Bedrock, Microsoft Foundry and the Gemini Enterprise Agent Platform.' },
    { n: '07', id: 'operations-devops-cost', stage: 'cl-services', title: 'Operations, DevOps and cost',
      summary: 'Monitoring, logging and tracing, infrastructure as code, CI/CD, backup and disaster recovery services, cost management and FinOps, and the Well-Architected frameworks of all three clouds.' },
    { n: '08', id: 'cloud-design-patterns', stage: 'cl-architecture', title: 'Cloud design patterns',
      summary: 'The major cloud patterns with the services that implement them on each cloud: scaling, messaging, data, resilience, gateways, security, deployment stamps and cells, and modernisation.' },
    { n: '09', id: 'reference-architectures', stage: 'cl-architecture', title: 'Reference architectures end to end',
      summary: 'Complete architectures traced request by request on AWS, Azure and Google Cloud: CDN, WAF, application gateway, Kubernetes, firewall and database; hub and spoke; serverless; event-driven; data; AI; multi-region; hybrid.' },
    { n: '10', id: 'migration-multicloud-capstone', stage: 'cl-strategy', title: 'Migration, multi-cloud and the capstone',
      summary: 'Choosing a cloud, the migration strategies and tools, multi-cloud and hybrid without the pain, and a capstone that designs, prices and secures the shop on all three clouds.' },
    { n: '11', id: 'azure-network-architectures', stage: 'cl-deep', title: 'Network architectures in depth, on Azure',
      summary: 'Network topologies from first principles, then built on Azure: single VNet, hub and spoke, Virtual WAN, Virtual Network Manager, perimeter designs with Azure Firewall, Application Gateway and Front Door, private endpoints and DNS at scale, ExpressRoute and VPN, AKS networking and multi-region, with the AWS and Google Cloud equivalents.' },
    { n: '12', id: 'infrastructure-provisioning', stage: 'cl-deep', title: 'Infrastructure provisioning and IaC tools',
      summary: 'Every way to provision cloud infrastructure, from the portal and CLI scripts to CloudFormation and CDK, Bicep, Terraform and OpenTofu, Pulumi, Crossplane, Ansible and Packer: one stack written in each, state, pipelines with OIDC, testing, policy checks, drift and choosing a tool.' }
  ];

  /* Software Architecture track: principles, quality attributes, every major
     architecture style, domain, data and AI architecture, documenting and
     governing architecture, and enterprise architecture with TOGAF. */
  var ARCH_STAGES = [
    { id: 'arch-foundations', title: 'Foundations', color: 'var(--arch-foundations)',
      desc: 'What software architecture is and what architects do, the design principles good structures share, and the quality attributes every architecture trades against each other.' },
    { id: 'arch-app', title: 'Application architecture', color: 'var(--arch-app)',
      desc: 'How one application is organised inside: monoliths, layers and tiers, hexagonal, onion and clean architecture, user interface patterns from MVC to micro-frontends, and the classic styles from pipelines to plug-ins.' },
    { id: 'arch-distributed', title: 'Distributed architecture', color: 'var(--arch-distributed)',
      desc: 'Styles for systems made of many deployable parts: SOA, microservices and serverless, event-driven, reactive and space-based systems, integration patterns, and cloud-native architecture.' },
    { id: 'arch-domain', title: 'Domain, data and AI', color: 'var(--arch-domain)',
      desc: 'Shape software around the business with domain-driven design, organise data from one shared database to a data mesh, and place models, retrieval and agents inside real applications.' },
    { id: 'arch-practice', title: 'Architecture in practice', color: 'var(--arch-practice)',
      desc: 'Describe an architecture with views, C4, arc42, UML and diagrams as code, make and record decisions, evaluate designs, and keep the architecture healthy as it evolves.' },
    { id: 'arch-enterprise', title: 'Enterprise architecture', color: 'var(--arch-enterprise)',
      desc: 'Architecture across a whole organisation: TOGAF and its Architecture Development Method in depth, then Zachman, ArchiMate, the other frameworks, capability maps, portfolio management and the tools enterprise architects use.' },
    { id: 'arch-capstone', title: 'Capstone', color: 'var(--arch-capstone)',
      desc: 'Architect the shop end to end: requirements and quality attributes, the styles it uses and why, C4 diagrams as code, decision records, fitness functions and a TOGAF-style roadmap.' }
  ];

  var ARCH_MODULES = [
    { n: '01', id: 'what-is-software-architecture', stage: 'arch-foundations', title: 'What is software architecture?',
      summary: 'Definitions, architecture versus design, the kinds of architect, stakeholders and architecturally significant requirements, Conway\'s law, technical debt and a short history of the field.' },
    { n: '02', id: 'design-principles', stage: 'arch-foundations', title: 'Design principles and patterns',
      summary: 'Modularity, coupling, cohesion and connascence, SOLID, DRY, KISS and YAGNI, component principles, the classic design patterns with examples, and the anti-patterns that rot a codebase.' },
    { n: '03', id: 'quality-attributes', stage: 'arch-foundations', title: 'Quality attributes and trade-offs',
      summary: 'ISO/IEC 25010, quality attribute scenarios, utility trees, architectural tactics for performance, availability, security and modifiability, and how to reason about trade-offs.' },
    { n: '04', id: 'monoliths-layers-tiers', stage: 'arch-app', title: 'Monoliths, layers and tiers',
      summary: 'Client-server, two-tier, three-tier and n-tier, layered architecture, the monolith and the modular monolith, with code layouts, real examples and when each one fits.' },
    { n: '05', id: 'hexagonal-clean-onion', stage: 'arch-app', title: 'Hexagonal, onion and clean architecture',
      summary: 'Ports and adapters, onion and clean architecture, the dependency rule, vertical slices and functional core, imperative shell, each shown on the same checkout code.' },
    { n: '06', id: 'presentation-patterns', stage: 'arch-app', title: 'User interface architecture: MVC, MVVM and beyond',
      summary: 'MVC, MVP, MVVM and MVI, Flux and unidirectional data flow, component architecture, SPA, SSR, static and island rendering, mobile app architecture, backends for frontends and micro-frontends.' },
    { n: '07', id: 'classic-styles', stage: 'arch-app', title: 'Pipelines, plug-ins and other classic styles',
      summary: 'Pipes and filters, microkernel and plug-in architecture, blackboard, interpreter and rules engines, broker, primary-replica, peer-to-peer and shared-repository styles, with real systems that use each.' },
    { n: '08', id: 'service-architectures', stage: 'arch-distributed', title: 'SOA, microservices and serverless',
      summary: 'Service-oriented architecture and the ESB, service-based architecture, microservices and how to size them, serverless and functions, the distributed monolith, and real migrations in both directions.' },
    { n: '09', id: 'event-driven-reactive', stage: 'arch-distributed', title: 'Event-driven, reactive and space-based architecture',
      summary: 'Broker and mediator topologies, the four meanings of event-driven, choreography and orchestration, the Reactive Manifesto, the actor model, stream processing and space-based architecture.' },
    { n: '10', id: 'integration-architecture', stage: 'arch-distributed', title: 'Integration architecture and enterprise integration patterns',
      summary: 'The four integration styles, enterprise integration patterns with examples, ESB, iPaaS and API-led connectivity, workflow engines, anti-corruption layers and B2B integration.' },
    { n: '11', id: 'cloud-native-architecture', stage: 'arch-distributed', title: 'Cloud-native architecture and well-architected frameworks',
      summary: 'The twelve-factor app, container design patterns, serverless-first designs, multi-tenant SaaS, cell-based and multi-region architecture, edge computing, and the AWS, Azure and Google Cloud well-architected frameworks.' },
    { n: '12', id: 'domain-driven-design', stage: 'arch-domain', title: 'Domain-driven design',
      summary: 'Subdomains, bounded contexts, ubiquitous language and context maps, then entities, value objects, aggregates, domain events and repositories, with Event Storming and the shop\'s domain as the example.' },
    { n: '13', id: 'data-architecture', stage: 'arch-domain', title: 'Data architecture: from shared databases to data mesh',
      summary: 'Shared database and database per service, polyglot persistence, warehouses, lakes and lakehouses, the medallion layout, Lambda and Kappa architectures, data mesh and data fabric.' },
    { n: '14', id: 'ai-system-architecture', stage: 'arch-domain', title: 'Architecture for AI-powered systems',
      summary: 'Where models sit in an application: LLM gateways, retrieval-augmented generation, tool use, MCP and agent architectures, guardrails, evaluation and observability, and the architecture of classic machine learning systems.' },
    { n: '15', id: 'documenting-architecture', stage: 'arch-practice', title: 'Documenting architecture: views, C4, arc42 and UML',
      summary: 'Views and viewpoints from ISO/IEC/IEEE 42010, the 4+1 view model, the C4 model, the arc42 template, the UML diagrams worth knowing, and diagrams as code with Structurizr, PlantUML, Mermaid and D2.' },
    { n: '16', id: 'decisions-evaluation', stage: 'arch-practice', title: 'Architecture decisions, evaluation and governance',
      summary: 'Architecture decision records, RFCs and design documents, trade-off analysis, ATAM and lightweight evaluations, risk storming and katas, review boards and the advice process.' },
    { n: '17', id: 'evolutionary-architecture', stage: 'arch-practice', title: 'Evolutionary architecture, fitness functions and modernisation',
      summary: 'Fitness functions and architecture tests, technical debt, the strangler fig and branch by abstraction, the 7 Rs of migration, socio-technical architecture and Team Topologies.' },
    { n: '18', id: 'togaf', stage: 'arch-enterprise', title: 'Enterprise architecture and TOGAF',
      summary: 'What enterprise architecture is for, the TOGAF Standard 10th Edition, every phase of the Architecture Development Method, building blocks, the Enterprise Continuum and repository, and TOGAF applied to the shop.' },
    { n: '19', id: 'ea-frameworks-tools', stage: 'arch-enterprise', title: 'Zachman, ArchiMate and other frameworks and tools',
      summary: 'The Zachman Framework, ArchiMate, FEAF, DoDAF and NAF, industry reference models, capability maps and portfolio management, SAFe architecture roles, and the modelling and enterprise architecture tools teams use.' },
    { n: '20', id: 'capstone-shop-architecture', stage: 'arch-capstone', title: 'Capstone: architect the shop end to end',
      summary: 'Take the shop from requirements to a reviewed architecture: quality attribute scenarios, style choices, a context map, C4 diagrams as code, decision records, fitness functions and a transition roadmap.' }
  ];

  /* Artificial Intelligence track: from what AI is to the architectures inside
     every kind of model (text, vision, speech, multimodal and more), how models
     are trained and served, RAG and agents, safety, and real-world systems. */
  var AI_STAGES = [
    { id: 'ai-foundations', title: 'Foundations', color: 'var(--ai-foundations)',
      desc: 'What artificial intelligence is and where it came from, how machines learn from data, and how neural networks learn by gradient descent.' },
    { id: 'ai-architectures', title: 'Model architectures', color: 'var(--ai-architectures)',
      desc: 'The designs inside every model: convolutional and recurrent networks, the transformer layer by layer, mixture of experts, state space and hybrid models, and the generative architectures behind images, video and audio.' },
    { id: 'ai-building', title: 'Training and serving', color: 'var(--ai-building)',
      desc: 'How large models are pretrained and aligned, how to adapt them with fine-tuning and LoRA, and how to run them fast and cheaply with quantisation, batching and the right hardware.' },
    { id: 'ai-modalities', title: 'Model types', color: 'var(--ai-modalities)',
      desc: 'Every kind of model, proprietary and open: language, vision, image and video generation, speech and audio, multimodal, and the models for time series, tables, recommendations, science and robots.' },
    { id: 'ai-applications', title: 'Building AI applications', color: 'var(--ai-applications)',
      desc: 'Prompt and context engineering, retrieval-augmented generation from naive to agentic, AI agents with tools and MCP, and the evaluation, safety and governance that keep them trustworthy.' },
    { id: 'ai-production', title: 'Real-world architectures', color: 'var(--ai-production)',
      desc: 'How the best AI systems in production are put together, then a capstone that builds the shop\'s AI assistant end to end.' }
  ];

  var AI_MODULES = [
    { n: '01', id: 'what-is-ai', stage: 'ai-foundations', title: 'What is artificial intelligence?',
      summary: 'AI, machine learning, deep learning and generative AI, seventy years of history from Turing to reasoning models, the main kinds of AI and of model, how a model is built and used, and the vocabulary for the rest of the track.' },
    { n: '02', id: 'machine-learning', stage: 'ai-foundations', title: 'Machine learning fundamentals',
      summary: 'Supervised, unsupervised, self-supervised and reinforcement learning, features and labels, training and test data, loss and gradient descent, overfitting, the classic algorithms from linear regression to gradient boosting, and how to measure a model.' },
    { n: '03', id: 'neural-networks', stage: 'ai-foundations', title: 'Neural networks and deep learning',
      summary: 'Neurons, activation functions and layers, the forward pass and backpropagation, optimisers such as Adam, normalisation and regularisation, embeddings, tensors and why GPUs made deep learning possible.' },
    { n: '04', id: 'cnns-rnns', stage: 'ai-architectures', title: 'Convolutional and recurrent networks',
      summary: 'Convolutions, pooling and the CNN family from LeNet to ResNet and ConvNeXt, recurrent networks, LSTMs and GRUs, sequence-to-sequence models and the attention mechanism that led to the transformer.' },
    { n: '05', id: 'transformers', stage: 'ai-architectures', title: 'Transformers, layer by layer',
      summary: 'Tokens and embeddings, positional encodings and RoPE, self-attention with queries, keys and values, multi-head attention, feed-forward blocks, normalisation and residuals, and the encoder, decoder and encoder-decoder families.' },
    { n: '06', id: 'modern-architectures', stage: 'ai-architectures', title: 'Modern LLM architectures: MoE, state space and hybrids',
      summary: 'What changed after the original transformer: grouped-query and latent attention, long context, FlashAttention, mixture of experts, Mamba and other state space models, hybrid models, and how today\'s open models are built.' },
    { n: '07', id: 'generative-architectures', stage: 'ai-architectures', title: 'Generative architectures: VAEs, GANs, diffusion and flow matching',
      summary: 'Autoencoders and VAEs, generative adversarial networks, diffusion and latent diffusion, U-Nets and diffusion transformers, flow matching, consistency models, and autoregressive image and audio tokens.' },
    { n: '08', id: 'training-llms', stage: 'ai-building', title: 'How large language models are trained',
      summary: 'Data and tokenisers, pretraining and scaling laws, distributed training across thousands of GPUs, supervised fine-tuning, RLHF, DPO and GRPO, reinforcement learning with verifiable rewards, reasoning models and distillation.' },
    { n: '09', id: 'fine-tuning', stage: 'ai-building', title: 'Fine-tuning and adapting models',
      summary: 'When to prompt, retrieve or fine-tune, full fine-tuning, LoRA and QLoRA, preparing data, preference tuning, distillation and model merging, and the tools and managed services that do it.' },
    { n: '10', id: 'inference-serving', stage: 'ai-building', title: 'Inference, optimisation and serving',
      summary: 'Prefill and decode, sampling, the KV cache, paged attention and continuous batching, speculative decoding, quantisation, serving engines such as vLLM and llama.cpp, GPUs and accelerators, latency and cost.' },
    { n: '11', id: 'language-models', stage: 'ai-modalities', title: 'Language models, proprietary and open',
      summary: 'The GPT, Claude, Gemini, Grok, Llama, DeepSeek, Qwen, Mistral, Gemma and other families with their architectures, reasoning models, small and code models, embedding and reranking models, licences, and how to choose.' },
    { n: '12', id: 'vision-models', stage: 'ai-modalities', title: 'Vision models: understanding and generating images and video',
      summary: 'Classification, detection and segmentation, CLIP and vision encoders, vision-language models, OCR and document AI, image generation and editing, video generation, and 3D and world models.' },
    { n: '13', id: 'speech-audio-models', stage: 'ai-modalities', title: 'Speech, voice and audio models',
      summary: 'How sound becomes something a model can read, speech recognition from Whisper onwards, text-to-speech and voice cloning, real-time speech-to-speech, voice agent pipelines, and music and sound generation.' },
    { n: '14', id: 'multimodal-other-models', stage: 'ai-modalities', title: 'Multimodal and other model types',
      summary: 'Native multimodal and any-to-any models, then the models beyond chat: time series, tabular data, recommender systems, graph neural networks, science and weather, robotics and vision-language-action models, and game-playing agents.' },
    { n: '15', id: 'prompt-context-engineering', stage: 'ai-applications', title: 'Prompt and context engineering',
      summary: 'Prompts that work, few-shot examples and chain of thought, system prompts, structured output, tool calling, context windows, prompt caching, and context engineering for long-running tasks.' },
    { n: '16', id: 'rag', stage: 'ai-applications', title: 'Retrieval-augmented generation (RAG)',
      summary: 'Why models need retrieval, the RAG pipeline step by step, chunking, embeddings, hybrid search and reranking, query transformation, GraphRAG, agentic and corrective RAG, long context versus RAG, and evaluating a RAG system.' },
    { n: '17', id: 'agents', stage: 'ai-applications', title: 'AI agents, tools and MCP',
      summary: 'Workflows versus agents, the agent loop, tool calling, planning and memory, multi-agent patterns, the Model Context Protocol and Agent2Agent, coding and computer-use agents, frameworks, and keeping agents safe.' },
    { n: '18', id: 'evaluation-safety', stage: 'ai-applications', title: 'Evaluation, safety and governance',
      summary: 'Benchmarks and what they really measure, evals for your own app, LLM-as-judge, hallucination, prompt injection and the OWASP lists, guardrails, observability, alignment and interpretability, and the EU AI Act, NIST and ISO 42001.' },
    { n: '19', id: 'real-world-architectures', stage: 'ai-production', title: 'AI architectures in the real world',
      summary: 'How the best AI systems are built: chat assistants, enterprise search, coding agents, voice agents, recommendation and ranking, fraud detection, document processing, AI gateways and model routing, and the MLOps and LLMOps lifecycle.' },
    { n: '20', id: 'capstone-ai-assistant', stage: 'ai-production', title: 'Capstone: build the shop\'s AI assistant',
      summary: 'Design, build, evaluate, secure and deploy the shop\'s AI shopping assistant with a local model: retrieval over products and reviews, tools for orders, guardrails, evals and a Kubernetes deployment.' }
  ];

  /* Engineering Leadership track: what engineering managers and a Head of
     Platform Engineering need, from Agile, Scrum and SAFe to estimation,
     roadmaps, budgets, people and the annual plan. */
  var LD_STAGES = [
    { id: 'ld-foundations', title: 'The leader\'s job', color: 'var(--ld-foundations)',
      desc: 'What engineering managers, directors and a Head of Platform Engineering actually do, how the job changes at each level, and how to start well in a new leadership role.' },
    { id: 'ld-agile', title: 'Agile ways of working', color: 'var(--ld-agile)',
      desc: 'The Agile and Lean ideas behind every framework, Scrum and Kanban in practice, the other team-level methods, and scaling agile across many teams with SAFe, LeSS and the alternatives.' },
    { id: 'ld-planning', title: 'Plan, estimate and measure', color: 'var(--ld-planning)',
      desc: 'Estimate and forecast honestly, plan capacity across roadmap work, keeping the lights on and interrupts, prioritise with evidence, and set goals with OKRs and engineering metrics.' },
    { id: 'ld-strategy', title: 'Strategy and roadmaps', color: 'var(--ld-strategy)',
      desc: 'Write an engineering strategy that makes real choices, turn it into a roadmap people trust, and build a platform engineering roadmap step by step.' },
    { id: 'ld-finance', title: 'Budgets and money', color: 'var(--ld-finance)',
      desc: 'Plan and defend an engineering budget, understand OpEx, CapEx and capitalisation, model headcount and cloud costs, build business cases with ROI and NPV, and choose and manage vendors.' },
    { id: 'ld-people', title: 'People and organisation', color: 'var(--ld-people)',
      desc: 'Hire, grow and lead teams, manage performance and careers, work with stakeholders and lead change, and run the organisation\'s operating rhythm, risks and governance.' },
    { id: 'ld-platform', title: 'Leading platform engineering', color: 'var(--ld-platform)',
      desc: 'Bring it all together as Head of Platform Engineering, then build the shop\'s platform plan for 2027: strategy, roadmap, OKRs, budget, headcount and the leadership pack.' }
  ];

  var LD_MODULES = [
    { n: '01', id: 'leadership-roles', stage: 'ld-foundations', title: 'The engineering leader\'s job',
      summary: 'Engineering manager, senior manager, director, Head of Platform Engineering and VP: what each does, from maker to multiplier, managers, tech leads and staff engineers, the five areas of the job, and your first 90 days.' },
    { n: '02', id: 'agile-lean', stage: 'ld-agile', title: 'Agile and Lean foundations',
      summary: 'Waterfall and why it struggled, the Agile Manifesto\'s values and principles, Lean thinking and the wastes of software, flow and Little\'s law, Cynefin, the agile frameworks at a glance, and cargo-cult agile.' },
    { n: '03', id: 'scrum', stage: 'ld-agile', title: 'Scrum in practice',
      summary: 'The Scrum Guide\'s accountabilities, events and artifacts, backlogs and user stories, sprint goals and the definition of done, velocity and burn charts, Scrum for platform teams with interrupts, and the anti-patterns.' },
    { n: '04', id: 'kanban-flow', stage: 'ld-agile', title: 'Kanban, flow and other team methods',
      summary: 'The Kanban method, boards, WIP limits and classes of service, flow metrics and cumulative flow diagrams, Extreme Programming, Shape Up and Scrumban, and choosing a way of working for each kind of team.' },
    { n: '05', id: 'scaling-agile-safe', stage: 'ld-agile', title: 'Scaling agile: SAFe, LeSS and the alternatives',
      summary: 'SAFe\'s configurations, Agile Release Trains and PI Planning step by step, WSJF, Lean portfolio management and Lean budgets, platform teams inside SAFe, then LeSS, Nexus, Scrum@Scale, the Spotify model, Flight Levels and the criticism.' },
    { n: '06', id: 'estimation-forecasting', stage: 'ld-planning', title: 'Estimation and forecasting',
      summary: 'Estimates, targets and commitments, the cone of uncertainty, story points and planning poker, T-shirt sizes, three-point and PERT estimates, reference classes, #NoEstimates, and Monte Carlo forecasts with confidence levels.' },
    { n: '07', id: 'capacity-prioritisation', stage: 'ld-planning', title: 'Planning, capacity and prioritisation',
      summary: 'Quarterly and annual planning, team capacity and allocations for roadmap, keeping the lights on, tech debt and interrupts, dependencies, MoSCoW, RICE, WSJF, Kano and cost of delay, intake and saying no.' },
    { n: '08', id: 'okrs-metrics', stage: 'ld-planning', title: 'Goals, OKRs and engineering metrics',
      summary: 'Outcomes versus outputs, OKRs with committed and aspirational goals, scoring and cadence, KPIs and North Star metrics, platform OKR examples, engineering metrics and dashboards for leaders, and the anti-patterns.' },
    { n: '09', id: 'engineering-strategy', stage: 'ld-strategy', title: 'Engineering strategy and vision',
      summary: 'Vision, mission, strategy and plan, Rumelt\'s kernel of good strategy, writing an engineering strategy, Wardley maps, technology radars, build or buy, narratives and PR/FAQs, and getting a strategy adopted.' },
    { n: '10', id: 'roadmaps', stage: 'ld-strategy', title: 'Roadmaps: types, anatomy and tools',
      summary: 'What a roadmap is and is not, audiences, timeline, now/next/later, outcome, theme and technology roadmaps, horizons and confidence, the anatomy of a good roadmap, visual formats, tools and the classic mistakes.' },
    { n: '11', id: 'platform-roadmap', stage: 'ld-strategy', title: 'Building a platform engineering roadmap',
      summary: 'A step-by-step method for a platform roadmap: discovery and baselines, themes and outcomes, sequencing foundations first, capacity, fixed dates and migrations, maturity-driven planning, review, publishing and keeping it alive.' },
    { n: '12', id: 'budgeting', stage: 'ld-finance', title: 'Budgeting and financial planning',
      summary: 'The annual budget cycle, OpEx and CapEx, capitalising software, fully loaded headcount costs, cloud, licence and vendor budgets, forecasting and variance, unit economics, chargeback and presenting to finance.' },
    { n: '13', id: 'business-cases-vendors', stage: 'ld-finance', title: 'Business cases, ROI and vendors',
      summary: 'Writing a business case, ROI, NPV, payback and total cost of ownership, build or buy, vendor selection and RFPs, contracts and negotiation, cloud commitments and licence management, and saying it to a CFO.' },
    { n: '14', id: 'building-teams', stage: 'ld-people', title: 'Hiring, growing and leading teams',
      summary: 'Hiring with scorecards and structured interviews, onboarding, one-to-ones, feedback and coaching, delegation, psychological safety, performance reviews and calibration, career ladders, managing managers and remote teams.' },
    { n: '15', id: 'stakeholders-communication', stage: 'ld-people', title: 'Stakeholders, communication and change',
      summary: 'Stakeholder maps, RACI and DACI, decision making, managing up and status reports, writing for executives, running meetings, negotiating priorities, saying no, and leading change with Kotter and ADKAR.' },
    { n: '16', id: 'operating-cadence', stage: 'ld-people', title: 'Running the organisation: cadence, risk and governance',
      summary: 'The operating rhythm from weekly staff meetings to quarterly business reviews, delivery and programme management, RAID logs and risk matrices, dependencies, incidents and postmortems, compliance and audits, and reporting.' },
    { n: '17', id: 'head-of-platform', stage: 'ld-platform', title: 'Leading a platform engineering organisation',
      summary: 'The Head of Platform Engineering\'s job: charter and mandate, funding and org design, platform product management, internal service levels, migrations at scale, executive sponsorship, proving value, AI in the organisation, and the first year.' },
    { n: '18', id: 'capstone-annual-plan', stage: 'ld-platform', title: 'Capstone: the platform\'s 2027 plan',
      summary: 'Build the shop\'s platform plan for 2027 end to end: diagnosis, strategy, roadmap, OKRs, capacity and estimates, budget and business case, headcount and hiring, risks, operating rhythm and the leadership presentation.' }
  ];

  /* Software Lifecycle track: every phase of the software development
     lifecycle from idea to retirement, the lifecycle models, and the gates
     between phases (stage gates and automated quality gates). */
  var LC_STAGES = [
    { id: 'lc-foundations', title: 'Foundations', color: 'var(--lc-foundations)',
      desc: 'What the software lifecycle is, its phases, artefacts, roles, standards and gates, and the lifecycle models from waterfall and the V-model to spiral, agile and DevOps.' },
    { id: 'lc-define', title: 'Discover and define', color: 'var(--lc-define)',
      desc: 'Find the problem worth solving, test feasibility and win funding, then elicit, write and manage requirements and turn them into specifications everyone can test against.' },
    { id: 'lc-build', title: 'Design and build', color: 'var(--lc-build)',
      desc: 'Design the solution, write and review the code with branching, pull requests and test-driven development, and integrate it continuously behind automated quality gates.' },
    { id: 'lc-verify', title: 'Verify and validate', color: 'var(--lc-verify)',
      desc: 'Test levels, types and design techniques, the defect lifecycle, test automation, performance, security and accessibility testing, and the quality model behind them.' },
    { id: 'lc-run', title: 'Release, operate and retire', color: 'var(--lc-run)',
      desc: 'Release and deploy safely, hand over to operations, maintain and evolve the software, and finally deprecate and decommission it without breaking anyone.' },
    { id: 'lc-govern', title: 'Gates and governance', color: 'var(--lc-govern)',
      desc: 'Stage gates and quality gates in full, secure development and compliance, traceability from requirement to release, lifecycle tools and the metrics that show where work waits.' },
    { id: 'lc-capstone', title: 'Capstone', color: 'var(--lc-capstone)',
      desc: 'Take the shop\'s click and collect feature from first idea to the retirement of the feature it replaces, through every phase, artefact and gate.' }
  ];

  var LC_MODULES = [
    { n: '01', id: 'what-is-sdlc', stage: 'lc-foundations', title: 'What is the software lifecycle?',
      summary: 'The phases from idea to retirement, the artefacts that flow between them, the roles, SDLC versus product and application lifecycles, the standards behind it, gates at a glance and why problems found late cost more.' },
    { n: '02', id: 'lifecycle-models', stage: 'lc-foundations', title: 'Lifecycle models',
      summary: 'Code-and-fix, waterfall, the V-model, incremental and iterative development, prototyping, the spiral model, RAD, the Rational Unified Process, agile, DevOps and continuous delivery, hybrids, and how to choose.' },
    { n: '03', id: 'discovery-feasibility', stage: 'lc-define', title: 'Discovery, feasibility and inception',
      summary: 'Where work comes from, problem statements, product discovery and opportunity trees, the Lean Canvas, vision and scope, feasibility studies, rough sizing and the business case, and the idea and investment gates.' },
    { n: '04', id: 'requirements-engineering', stage: 'lc-define', title: 'Requirements engineering',
      summary: 'Levels and types of requirements, elicitation techniques, use cases and user stories, quality attributes, what makes a requirement good, EARS, measurable quality requirements, validation, baselines and change control.' },
    { n: '05', id: 'specifications', stage: 'lc-define', title: 'Specifications',
      summary: 'PRDs, software requirements specifications, interface and API specs, acceptance criteria, behaviour-driven development and Gherkin, specification by example, formal methods, design by contract, spec-driven AI development and the requirements baseline gate.' },
    { n: '06', id: 'design', stage: 'lc-build', title: 'Design',
      summary: 'High-level and low-level design, design documents and RFCs, designing for testability, operability, security and cost, data and UX design, threat modelling, spikes, design reviews and the design approval gate.' },
    { n: '07', id: 'implementation', stage: 'lc-build', title: 'Implementation',
      summary: 'The inner loop, coding standards, branching strategies from trunk-based development to GitFlow, commits, pull requests and code review, pairing, test-driven development, refactoring, static analysis, the definition of done and AI coding assistants.' },
    { n: '08', id: 'build-integration', stage: 'lc-build', title: 'Build and continuous integration',
      summary: 'Build systems, continuous integration practices, pipeline stages and pipeline as code, artifacts and versioning, reproducible builds, SBOMs and signing, the automated quality gates in CI, branch protection and merge queues.' },
    { n: '09', id: 'testing-fundamentals', stage: 'lc-verify', title: 'Testing fundamentals',
      summary: 'Verification and validation, the seven testing principles, test levels and types, reviews, equivalence partitions, boundary values, decision tables and state transitions, test plans, entry and exit criteria, and the defect lifecycle.' },
    { n: '10', id: 'test-automation-quality', stage: 'lc-verify', title: 'Test automation and quality',
      summary: 'The test pyramid and its rivals, test doubles, contract and end-to-end tests, flaky tests, performance, security and accessibility testing, mutation and property-based testing, shift-left and shift-right, ISO/IEC 25010 and quality metrics.' },
    { n: '11', id: 'release-deployment', stage: 'lc-run', title: 'Release and deployment',
      summary: 'Release versus deployment, release cadences, environments and promotion, release notes, blue-green, canary and feature-flag releases, database migrations, change management and CABs, rollback, hypercare and the go/no-go gate.' },
    { n: '12', id: 'operations-maintenance', stage: 'lc-run', title: 'Operations and maintenance',
      summary: 'Handover to operations, runbooks and production readiness, incidents and problem management, support tiers, the four kinds of maintenance, Lehman\'s laws, patching and end-of-life tracking, and the post-implementation review.' },
    { n: '13', id: 'evolution-retirement', stage: 'lc-run', title: 'Evolution and retirement',
      summary: 'Compatibility promises and long-term support, modernisation options, portfolio decisions with the TIME model, deprecation policies and Sunset headers, decommissioning step by step, data retention and the retirement gate.' },
    { n: '14', id: 'gates', stage: 'lc-govern', title: 'Gates: stage gates and quality gates',
      summary: 'The anatomy of a gate, Stage-Gate and its agile hybrids, entry and exit criteria, quality gates in pipelines, policy as code, deployment approvals, CABs versus automation, risk-based gating, gate metrics and gate anti-patterns.' },
    { n: '15', id: 'secure-sdlc-compliance', stage: 'lc-govern', title: 'Secure development and compliance',
      summary: 'Microsoft SDL, NIST SSDF, OWASP SAMM and BSIMM, security activities in every phase, security champions, supply chain, vulnerability disclosure, privacy by design, ISO 27001, SOC 2, PCI DSS, the Cyber Resilience Act and regulated lifecycles.' },
    { n: '16', id: 'traceability-alm-metrics', stage: 'lc-govern', title: 'Traceability, ALM and lifecycle metrics',
      summary: 'Application lifecycle management tools, the requirements traceability matrix, impact analysis, configuration management and baselines, documentation, value stream mapping, lifecycle metrics, process improvement and tailoring.' },
    { n: '17', id: 'capstone-click-and-collect', stage: 'lc-capstone', title: 'Capstone: click and collect, idea to retirement',
      summary: 'Take the shop\'s click and collect feature through every phase and gate with every artefact, then build a lifecycle pack: linted requirements, a Gherkin spec, tested code, a gated pipeline, a traceability matrix and a go/no-go check.' }
  ];

  /* Tracks: every subject in the guide. A module page names its track with
     <body data-track="ID">; pages without one belong to Kubernetes. */
  var TRACKS = [
    { id: 'kubernetes', title: 'Kubernetes', home: 'kubernetes.html', dir: 'modules', icon: 'wheel', color: 'var(--track-kubernetes)', bright: '#8fb0ff',
      tagline: 'From first Pod to production',
      desc: 'Run containers at scale: workloads, networking, storage, scaling, security and operations, then ship a real app with GitOps.',
      stages: STAGES, modules: MODULES,
      shelves: [
        { title: 'Commands by scenario', href: 'commands.html', note: 'kubectl, Helm and friends, organised by what you are trying to do' },
        { title: 'CNCF projects', href: 'cncf/index.html', note: 'Every graduated and incubating CNCF project with install steps and a mini project' }
      ] },
    { id: 'security', title: 'Security', home: 'security.html', dir: 'security', icon: 'shield', color: 'var(--track-security)', bright: '#52c7b0',
      tagline: 'From first principles to certificates in production',
      desc: 'Cryptography, authentication, OAuth and SSO, certificates and TLS, application and API security, secrets, networks and incident response.',
      stages: SEC_STAGES, modules: SEC_MODULES,
      shelves: [
        { title: 'Security toolkit', href: 'security/toolkit.html', note: 'openssl, ssh-keygen, curl and more, organised by scenario' }
      ] },
    { id: 'apis', title: 'APIs', home: 'apis.html', dir: 'apis', icon: 'braces', color: 'var(--track-apis)', bright: '#ff9f5a',
      tagline: 'Design, secure and manage APIs',
      desc: 'HTTP and API styles, REST and OpenAPI design, reliability, authentication and authorization, gateways, API management platforms and production best practices.',
      stages: API_STAGES, modules: API_MODULES,
      shelves: [] },
    { id: 'system-design', title: 'System Design', home: 'system-design.html', dir: 'system-design', icon: 'blueprint', color: 'var(--track-sd)', bright: '#ff7eb6',
      tagline: 'Design systems that scale and survive',
      desc: 'Estimation, load balancing, caching, databases, replication and sharding, consistency, messaging, microservices, resilience and operations, then a full design traced end to end.',
      stages: SD_STAGES, modules: SD_MODULES,
      shelves: [] },
    { id: 'architecture', title: 'Software Architecture', home: 'architecture.html', dir: 'architecture', icon: 'column', color: 'var(--track-arch)', bright: '#a3e36b',
      tagline: 'From first principles to enterprise architecture',
      desc: 'Design principles and quality attributes, every major style from layers and MVC to hexagonal, microservices, event-driven and cloud-native, domain-driven design, data and AI architecture, C4 and decision records, evolutionary architecture, and TOGAF, ArchiMate and the enterprise frameworks.',
      stages: ARCH_STAGES, modules: ARCH_MODULES,
      shelves: [
        { title: 'Architecture tool catalog', href: 'architecture/19-ea-frameworks-tools.html#tool-catalog', note: 'Diagramming, diagrams as code, EA repositories, decision records and architecture tests, with what each is best for' }
      ] },
    { id: 'databases', title: 'Databases', home: 'databases.html', dir: 'databases', icon: 'cylinder', color: 'var(--track-db)', bright: '#b69cff',
      tagline: 'Every kind of database, and when to use it',
      desc: 'Relational, distributed SQL, key-value, document, wide-column, graph, time-series, search, analytical, serverless and vector databases, including Supabase, Neon and the other new platforms, and which one fits APIs, AI and every other job.',
      stages: DB_STAGES, modules: DB_MODULES,
      shelves: [
        { title: 'Database catalog', href: 'databases/catalog.html', note: 'More than 100 databases by type, licence and delivery model, with what each is best for' }
      ] },
    { id: 'platform-engineering', title: 'Platform Engineering', home: 'platform-engineering.html', dir: 'platform-engineering', icon: 'road', color: 'var(--track-pe)', bright: '#ffd04d',
      tagline: 'Golden paths for every developer',
      desc: 'Internal developer platforms, platform as a product, Team Topologies and ways of working, Backstage, golden paths, infrastructure control planes, GitOps, guardrails, metrics, maturity models, the big clouds and AI.',
      stages: PE_STAGES, modules: PE_MODULES,
      shelves: [
        { title: 'Platform engineering toolbox', href: 'platform-engineering/toolbox.html', note: 'Portals, orchestrators, IaC, GitOps, policy and metrics tools by platform capability, with what each is best for' }
      ] },
    { id: 'cloud', title: 'Cloud', home: 'cloud.html', dir: 'cloud', icon: 'cloudy', color: 'var(--track-cloud)', bright: '#6cc6ff',
      tagline: 'AWS, Azure and Google Cloud, side by side',
      desc: 'Every service category compared across AWS, Microsoft Azure and Google Cloud, identity, security and networking in depth, the major cloud design patterns, complete reference architectures from the CDN to the database, network architectures on Azure and the tools that provision it all.',
      stages: CL_STAGES, modules: CL_MODULES,
      shelves: [
        { title: 'Cloud services compared', href: 'cloud/services.html', note: 'Every AWS, Azure and Google Cloud service by category, with what each one is called and does on the other two clouds' },
        { title: 'Cloud security checklist', href: 'cloud/security-checklist.html', note: 'Security best practices for every kind of cloud resource, with the setting or service that enforces each one on AWS, Azure and Google Cloud' }
      ] },
    { id: 'ai', title: 'Artificial Intelligence', home: 'ai.html', dir: 'ai', icon: 'neuron', color: 'var(--track-ai)', bright: '#e879f9',
      tagline: 'From first neuron to production AI systems',
      desc: 'How machines learn, the architectures inside every model from CNNs and transformers to mixture of experts, diffusion and Mamba, text, vision, speech and multimodal models both proprietary and open, training and serving, RAG, agents and MCP, safety, and the AI systems that run in the real world.',
      stages: AI_STAGES, modules: AI_MODULES,
      shelves: [
        { title: 'AI model catalog', href: 'ai/models.html', note: 'More than 300 proprietary and open models by type, with architecture, size, context, licence and what each is best for' }
      ] },
    { id: 'leadership', title: 'Engineering Leadership', home: 'leadership.html', dir: 'leadership', icon: 'summit', color: 'var(--track-lead)', bright: '#ff7a66',
      tagline: 'Agile, roadmaps, budgets and people for engineering leaders',
      desc: 'What engineering managers and a Head of Platform Engineering need: Agile, Scrum, Kanban and SAFe, estimation and forecasting, capacity and prioritisation, OKRs, strategy and roadmaps, budgets and business cases, hiring and growing teams, stakeholders, and the operating rhythm.',
      stages: LD_STAGES, modules: LD_MODULES,
      shelves: [] },
    { id: 'lifecycle', title: 'Software Lifecycle', home: 'lifecycle.html', dir: 'lifecycle', icon: 'loop', color: 'var(--track-lc)', bright: '#4ade80',
      tagline: 'From first idea to retirement, gate by gate',
      desc: 'Every phase of the software development lifecycle: discovery and feasibility, requirements and specifications, design, implementation, continuous integration, testing, release, operations, maintenance and retirement, the lifecycle models from waterfall to DevOps, and the stage gates and quality gates between the phases.',
      stages: LC_STAGES, modules: LC_MODULES,
      shelves: [] }
  ];
  TRACKS.forEach(function (t) {
    t.modules.forEach(function (m) { m.file = m.n + '-' + m.id + '.html'; m.track = t.id; });
    t.stages.forEach(function (s) { s.track = t.id; });
  });
  var ALL_MODULES = [].concat.apply([], TRACKS.map(function (t) { return t.modules; }));
  var ALL_STAGES = [].concat.apply([], TRACKS.map(function (t) { return t.stages; }));

  /* CNCF section: category pages and the graduated / incubating projects on each.
     Project entries are [name, anchor id, maturity (g = graduated, i = incubating)]. */
  var CNCF_PAGES = [
    { id: 'index', title: 'CNCF landscape overview',
      summary: 'What the CNCF is, how projects mature, and a filterable catalog of every graduated and incubating project.', projects: [] },
    { id: 'runtime', title: 'Runtimes, operating systems and virtualization',
      summary: 'Where containers, VMs and Wasm actually run, and the OS and bare-metal layers underneath.',
      projects: [['containerd', 'containerd', 'g'], ['CRI-O', 'cri-o', 'g'], ['KubeVirt', 'kubevirt', 'g'], ['Confidential Containers', 'confidential-containers', 'i'],
        ['wasmCloud', 'wasmcloud', 'i'], ['Flatcar Container Linux', 'flatcar', 'i'], ['Lima', 'lima', 'i'], ['Metal3', 'metal3', 'i']] },
    { id: 'networking', title: 'Networking and ingress',
      summary: 'Pod networking, DNS, eBPF dataplanes, proxies and ingress controllers.',
      projects: [['CNI', 'cni', 'i'], ['Cilium', 'cilium', 'g'], ['CoreDNS', 'coredns', 'g'], ['Envoy', 'envoy', 'g'],
        ['Contour', 'contour', 'i'], ['Emissary-Ingress', 'emissary-ingress', 'i']] },
    { id: 'service-mesh', title: 'Service mesh, RPC and application runtimes',
      summary: 'mTLS, traffic management and resilient service-to-service communication.',
      projects: [['Istio', 'istio', 'g'], ['Linkerd', 'linkerd', 'g'], ['gRPC', 'grpc', 'i'], ['Dapr', 'dapr', 'g'], ['Meshery', 'meshery', 'i']] },
    { id: 'observability', title: 'Observability, cost and chaos engineering',
      summary: 'Metrics, traces, logs, long-term storage, cost allocation and deliberate failure testing.',
      projects: [['Prometheus', 'prometheus', 'g'], ['OpenTelemetry', 'opentelemetry', 'g'], ['Jaeger', 'jaeger', 'g'], ['Fluentd', 'fluentd', 'g'],
        ['Thanos', 'thanos', 'i'], ['Cortex', 'cortex', 'i'], ['OpenCost', 'opencost', 'i'], ['Chaos Mesh', 'chaos-mesh', 'i'], ['Litmus', 'litmus', 'i']] },
    { id: 'security-policy', title: 'Runtime security, policy and access control',
      summary: 'Detect threats, enforce policy as code, scan posture and manage authentication and authorization.',
      projects: [['Falco', 'falco', 'g'], ['Open Policy Agent (OPA)', 'opa', 'g'], ['Kyverno', 'kyverno', 'g'], ['Kubescape', 'kubescape', 'i'],
        ['Cloud Custodian', 'cloud-custodian', 'i'], ['Keycloak', 'keycloak', 'i'], ['OpenFGA', 'openfga', 'i']] },
    { id: 'supply-chain', title: 'Supply chain, registries and workload identity',
      summary: 'Certificates, workload identity, signed artifacts, trusted registries and fast image distribution.',
      projects: [['cert-manager', 'cert-manager', 'g'], ['SPIFFE', 'spiffe', 'g'], ['SPIRE', 'spire', 'g'], ['Harbor', 'harbor', 'g'],
        ['Notary Project', 'notary-project', 'i'], ['The Update Framework (TUF)', 'tuf', 'g'], ['in-toto', 'in-toto', 'g'], ['Dragonfly', 'dragonfly', 'g']] },
    { id: 'delivery', title: 'Packaging, CI/CD and GitOps',
      summary: 'Package apps, build images without Dockerfiles, run pipelines and deploy continuously from Git.',
      projects: [['Helm', 'helm', 'g'], ['Argo', 'argo', 'g'], ['Flux', 'flux', 'g'], ['Tekton', 'tekton', 'i'], ['Buildpacks', 'buildpacks', 'g'], ['Artifact Hub', 'artifact-hub', 'i']] },
    { id: 'platform', title: 'Platform engineering and application definition',
      summary: 'Developer portals, infrastructure as Kubernetes APIs, app models, operators, feature flags and API mocks.',
      projects: [['Backstage', 'backstage', 'i'], ['Crossplane', 'crossplane', 'g'], ['KubeVela', 'kubevela', 'i'], ['Operator Framework', 'operator-framework', 'i'],
        ['OpenFeature', 'openfeature', 'i'], ['Microcks', 'microcks', 'i']] },
    { id: 'storage', title: 'Storage and databases',
      summary: 'Cloud-native block, file and object storage, and databases built to run on Kubernetes.',
      projects: [['etcd', 'etcd', 'g'], ['Rook', 'rook', 'g'], ['Longhorn', 'longhorn', 'i'], ['CubeFS', 'cubefs', 'g'],
        ['CloudNativePG', 'cloudnativepg', 'i'], ['TiKV', 'tikv', 'g'], ['Vitess', 'vitess', 'g']] },
    { id: 'event-driven', title: 'Autoscaling, serverless, messaging and batch',
      summary: 'Event-driven scaling, scale-to-zero services, messaging systems, event formats and batch scheduling.',
      projects: [['KEDA', 'keda', 'g'], ['Knative', 'knative', 'g'], ['NATS', 'nats', 'g'], ['Strimzi', 'strimzi', 'i'],
        ['CloudEvents', 'cloudevents', 'g'], ['Volcano', 'volcano', 'i'], ['OpenKruise', 'openkruise', 'i']] },
    { id: 'ai-ml', title: 'AI and machine learning',
      summary: 'Train, serve and accelerate machine learning workloads on Kubernetes.',
      projects: [['Kubeflow', 'kubeflow', 'g'], ['KServe', 'kserve', 'i'], ['HAMi', 'hami', 'i'], ['Fluid', 'fluid', 'i']] },
    { id: 'multicluster-edge', title: 'Multi-cluster and edge',
      summary: 'Run one application across many clusters, and extend Kubernetes to edge devices.',
      projects: [['Karmada', 'karmada', 'g'], ['Open Cluster Management', 'open-cluster-management', 'i'], ['KubeEdge', 'kubeedge', 'g'],
        ['OpenYurt', 'openyurt', 'i'], ['k8gb', 'k8gb', 'i']] },
    { id: 'sandbox', title: 'Sandbox projects catalog',
      summary: 'Every CNCF sandbox project: what it does and where it fits next to Kubernetes.', projects: [] }
  ];
  CNCF_PAGES.forEach(function (c) { c.file = c.id + '.html'; });

  var STORE_DONE = 'k8sfg-done';
  var STORE_THEME = 'k8sfg-theme';

  var body = document.body;
  var root = body.getAttribute('data-root') || '.';
  var pageKind = body.getAttribute('data-page') || 'module';
  function trackById(id) { return TRACKS.filter(function (t) { return t.id === id; })[0] || null; }
  var currentTrack = pageKind === 'home' ? null : (trackById(body.getAttribute('data-track')) || TRACKS[0]);
  if (currentTrack) body.setAttribute('data-track', currentTrack.id);
  var currentId = body.getAttribute('data-module') || '';
  var current = currentTrack && pageKind === 'module' ?
    (currentTrack.modules.filter(function (m) { return m.id === currentId; })[0] || null) : null;
  var cncfId = body.getAttribute('data-cncf') || '';
  var currentCncf = pageKind === 'cncf' ? (CNCF_PAGES.filter(function (c) { return c.id === cncfId; })[0] || null) : null;
  function cncfHref(c, anchor) { return root + '/cncf/' + c.file + (anchor ? '#' + anchor : ''); }

  /* ---------------------------------------------------------------------
     Small helpers
     --------------------------------------------------------------------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, attrs, html) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (html != null) node.innerHTML = html;
    return node;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function slug(s) {
    return String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'section';
  }
  function stageOf(id) { return ALL_STAGES.filter(function (s) { return s.id === id; })[0]; }
  function moduleHref(m) { return root + '/' + trackById(m.track).dir + '/' + m.file; }
  function trackHref(t, anchor) { return root + '/' + t.home + (anchor ? '#' + anchor : ''); }
  function trackDone(t, done) { return t.modules.filter(function (m) { return done.indexOf(m.id) !== -1; }).length; }
  function getDone() {
    try { return JSON.parse(localStorage.getItem(STORE_DONE) || '[]'); } catch (e) { return []; }
  }
  function setDone(list) {
    try { localStorage.setItem(STORE_DONE, JSON.stringify(list)); } catch (e) { /* storage disabled */ }
  }
  function isDone(id) { return getDone().indexOf(id) !== -1; }

  var ICONS = {
    wheel: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round">' +
      '<circle cx="16" cy="16" r="8.5"/><circle cx="16" cy="16" r="2.6" fill="#f2b705"/>' +
      (function () {
        var out = '';
        for (var i = 0; i < 7; i++) {
          var a = (Math.PI * 2 * i) / 7 - Math.PI / 2;
          var x1 = 16 + Math.cos(a) * 2.6, y1 = 16 + Math.sin(a) * 2.6;
          var x2 = 16 + Math.cos(a) * 14, y2 = 16 + Math.sin(a) * 14;
          out += '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '"/>';
        }
        return out;
      })() + '</g></svg>',
    compass: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="#f2b705" stroke-width="2.2"/>' +
      '<path d="M16 3.5v3M16 25.5v3M3.5 16h3M25.5 16h3" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M16 7.5l3.4 8.5L16 24.5 12.6 16z" fill="#f2b705"/><path d="M16 16l3.4 0L16 24.5z" fill="#c98f00"/><circle cx="16" cy="16" r="1.6" fill="#13233a"/></svg>',
    braces: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M11 4.5c-3 0-4.2 1.4-4.2 4.2v3.6c0 1.9-1 3.1-3.1 3.7 2.1.6 3.1 1.8 3.1 3.7v3.6c0 2.8 1.2 4.2 4.2 4.2"/>' +
      '<path d="M21 4.5c3 0 4.2 1.4 4.2 4.2v3.6c0 1.9 1 3.1 3.1 3.7-2.1.6-3.1 1.8-3.1 3.7v3.6c0 2.8-1.2 4.2-4.2 4.2"/></g>' +
      '<circle cx="12.6" cy="16" r="1.9" fill="#f2b705"/><circle cx="19.4" cy="16" r="1.9" fill="#f2b705"/></svg>',
    blueprint: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="10.5" y="3.5" width="11" height="7.5" rx="1.6"/><rect x="3" y="21" width="10" height="7.5" rx="1.6"/><rect x="19" y="21" width="10" height="7.5" rx="1.6"/>' +
      '<path d="M16 11v5M8 21v-5h16v5"/></g><circle cx="16" cy="16" r="2" fill="#f2b705"/></svg>',
    cylinder: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<ellipse cx="16" cy="7.2" rx="10.5" ry="3.9"/><path d="M5.5 7.2v17.6c0 2.2 4.7 3.9 10.5 3.9s10.5-1.7 10.5-3.9V7.2"/>' +
      '<path d="M5.5 13.1c0 2.2 4.7 3.9 10.5 3.9s10.5-1.7 10.5-3.9M5.5 19c0 2.2 4.7 3.9 10.5 3.9s10.5-1.7 10.5-3.9"/></g>' +
      '<circle cx="21.6" cy="14.7" r="1.5" fill="#f2b705"/><circle cx="21.6" cy="20.6" r="1.5" fill="#f2b705"/><circle cx="21.6" cy="26.4" r="1.5" fill="#f2b705"/></svg>',
    column: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 10.5L16 3.6l12 6.9z"/><path d="M5.5 13.5h21M5.5 26.5h21M3.5 29.2h25"/><path d="M9 16.5v7M16 16.5v7M23 16.5v7"/></g></svg>',
    road: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M11.5 3.5L4 28.5M20.5 3.5l7.5 25"/></g><path d="M16 5.5v3.2M16 12.6v4.2M16 21v6.5" fill="none" stroke="#f2b705" stroke-width="2.6" stroke-linecap="round"/></svg>',
    cloudy: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9.2 23.5a6 6 0 0 1-.6-11.9 8 8 0 0 1 15.3 2.2 4.9 4.9 0 0 1-.4 9.7z" fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="11" cy="28" r="1.6" fill="#f2b705"/><circle cx="16" cy="28" r="1.6" fill="#f2b705"/><circle cx="21" cy="28" r="1.6" fill="#f2b705"/>' +
      '<path d="M11 23.5v3M16 23.5v3M21 23.5v3" stroke="#f2b705" stroke-width="1.8"/></svg>',
    neuron: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 9.5L16 5.5M6 9.5L16 16M6 9.5L16 26.5M6 22.5L16 5.5M6 22.5L16 16M6 22.5L16 26.5M16 5.5L26.5 16M16 16H26.5M16 26.5L26.5 16" fill="none" stroke="#f2b705" stroke-width="1.6" stroke-linecap="round"/>' +
      '<g fill="#f2b705"><circle cx="6" cy="9.5" r="2.7"/><circle cx="6" cy="22.5" r="2.7"/><circle cx="16" cy="5.5" r="2.7"/><circle cx="16" cy="16" r="2.7"/><circle cx="16" cy="26.5" r="2.7"/><circle cx="26.5" cy="16" r="3.2"/></g></svg>',
    summit: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2.5 28.5L12.5 12l4.6 7.2 3.4-4.9 9 14.2z"/><path d="M12.5 12V3.5"/></g><path d="M12.5 3.5h8.5l-2.2 2.7 2.2 2.7h-8.5z" fill="#f2b705"/></svg>',
    loop: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M26.6 12.6A11 11 0 0 0 7.2 9"/><path d="M5.4 19.4A11 11 0 0 0 24.8 23"/><path d="M7.2 4v5h5"/><path d="M24.8 28v-5h-5"/></g>' +
      '<path d="M16 10.6l5.4 5.4-5.4 5.4-5.4-5.4z" fill="#f2b705"/></svg>',
    shield: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.2l10.5 3.9v7.6c0 6.7-4.5 11.5-10.5 13.3C10 26.2 5.5 21.4 5.5 14.7V7.1z" fill="none" stroke="#f2b705" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="11.2" y="14.2" width="9.6" height="7.6" rx="1.4" fill="#f2b705"/><path d="M13.2 14.2v-2.2a2.8 2.8 0 0 1 5.6 0v2.2" fill="none" stroke="#f2b705" stroke-width="2"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    term: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7l5 5-5 5M12 18h7"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>'
  };

  /* ---------------------------------------------------------------------
     Toast + clipboard
     --------------------------------------------------------------------- */
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = el('div', { 'class': 'toast', role: 'status', 'aria-live': 'polite' });
      body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 1600);
  }
  function copyText(text) {
    function fallback() {
      var ta = el('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      body.removeChild(ta);
      return Promise.resolve(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
    }
    return fallback();
  }

  /* ---------------------------------------------------------------------
     Theme
     --------------------------------------------------------------------- */
  function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'light'; }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(STORE_THEME, t); } catch (e) { /* ignore */ }
    var btn = $('#theme-btn');
    if (btn) {
      btn.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
      btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }

  /* ---------------------------------------------------------------------
     Top bar
     --------------------------------------------------------------------- */
  function buildTopbar() {
    var bar = el('header', { 'class': 'topbar' });
    var hasSidebar = pageKind !== 'home' && pageKind !== 'track';
    var links = '<a href="' + root + '/index.html"' + (pageKind === 'home' ? ' aria-current="page"' : '') + '>All tracks</a>';
    TRACKS.forEach(function (t) {
      var on = currentTrack && currentTrack.id === t.id;
      links += '<a href="' + trackHref(t) + '"' + (on ? ' aria-current="' + (pageKind === 'track' ? 'page' : 'true') + '"' : '') + '>' + esc(t.title) + '</a>';
    });
    bar.innerHTML =
      (hasSidebar ? '<button class="icon-btn menu-btn" id="menu-btn" aria-label="Open course menu" aria-expanded="false" aria-controls="sidebar">' + ICONS.menu + '</button>' : '') +
      '<a class="brand" href="' + root + '/index.html">' + ICONS.compass + '<span class="brand-name">Field Guide</span></a>' +
      '<nav class="topbar-links" aria-label="Tracks">' + links + '</nav>' +
      '<div class="search" role="search">' +
        '<label class="visually-hidden" for="search-input">Search the guide</label>' +
        '<input id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Search topics and commands" ' +
          'role="combobox" aria-expanded="false" aria-controls="search-results" aria-autocomplete="list">' +
        '<kbd>/</kbd>' +
        '<ul class="search-results" id="search-results" role="listbox" hidden></ul>' +
      '</div>' +
      '<button class="icon-btn" id="theme-btn" type="button"></button>';
    body.insertBefore(bar, body.firstChild);
    body.insertBefore(el('a', { 'class': 'skip-link', href: '#content' }, 'Skip to content'), body.firstChild);

    $('#theme-btn').addEventListener('click', function () {
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    });
    applyTheme(currentTheme());

    var menuBtn = $('#menu-btn');
    if (menuBtn) {
      menuBtn.addEventListener('click', function () { toggleNav(!body.classList.contains('nav-open')); });
    }
  }

  function toggleNav(open) {
    var btn = $('#menu-btn');
    body.classList.toggle('nav-open', open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    var scrim = $('.scrim');
    if (open && !scrim) {
      scrim = el('div', { 'class': 'scrim' });
      scrim.addEventListener('click', function () { toggleNav(false); });
      body.appendChild(scrim);
    } else if (!open && scrim) {
      scrim.parentNode.removeChild(scrim);
    }
  }

  /* ---------------------------------------------------------------------
     Sidebar
     --------------------------------------------------------------------- */
  function isHere(href) {
    var path = decodeURIComponent(location.pathname).replace(/\/index\.html$/, '/');
    var want = href.replace(/^(\.\.?\/)+/, '').replace(/index\.html$/, '');
    return path.slice(-want.length) === want && want.length > 0;
  }

  function sidebarHTML() {
    var done = getDone();
    var T = currentTrack;
    var count = trackDone(T, done);
    var pct = Math.round((count / T.modules.length) * 100);
    var html = '<div class="track-switch" role="group" aria-label="Choose a track">';
    TRACKS.forEach(function (t) {
      var on = t.id === T.id;
      html += '<a href="' + trackHref(t) + '" style="--chip:' + t.color + '"' + (on ? ' aria-current="true"' : '') + '>' +
        '<span class="ts-ico">' + (ICONS[t.icon] || '') + '</span>' + esc(t.title) + '</a>';
    });
    html += '</div>';
    html += '<a class="track-home-link" href="' + trackHref(T) + '">' + esc(T.title) + ' learning path</a>';
    html += '<div class="sidebar-progress"><span id="progress-text">' + count + ' of ' + T.modules.length +
      ' modules done</span><div class="meter" aria-hidden="true"><span style="width:' + pct + '%"></span></div></div>';
    T.stages.forEach(function (s) {
      html += '<div class="nav-stage" style="--chip:' + s.color + '"><p class="nav-stage-title"><span class="chip"></span>' + esc(s.title) + '</p><ol>';
      T.modules.filter(function (m) { return m.stage === s.id; }).forEach(function (m) {
        var isCur = current && current.id === m.id;
        html += '<li><a href="' + moduleHref(m) + '"' + (isCur ? ' aria-current="page"' : '') + '>' +
          '<span class="n">' + m.n + '</span><span>' + esc(m.title) + '</span>' +
          (done.indexOf(m.id) !== -1 ? '<span class="done" title="Done">' + '&#10003;' + '</span>' : '<span></span>') +
          '</a></li>';
      });
      html += '</ol></div>';
    });
    if (T.id === 'kubernetes') {
      html += '<div class="nav-stage" style="--chip:var(--stage-cncf)"><p class="nav-stage-title"><span class="chip"></span>CNCF projects</p><ol>';
      CNCF_PAGES.forEach(function (c) {
        var isCur = currentCncf && currentCncf.id === c.id;
        html += '<li><a href="' + cncfHref(c) + '"' + (isCur ? ' aria-current="page"' : '') + '>' +
          '<span class="n">' + (c.projects.length ? c.projects.length : '&#8226;') + '</span><span>' + esc(c.title) + '</span><span></span></a></li>';
      });
      html += '</ol></div>';
    }
    var refs = T.shelves.filter(function (s) { return s.href.indexOf('cncf/') !== 0; });
    if (refs.length) {
      html += '<div class="nav-stage" style="--chip:var(--stage-reference)"><p class="nav-stage-title"><span class="chip"></span>Reference</p><ol>';
      refs.forEach(function (s) {
        html += '<li><a href="' + root + '/' + s.href + '"' + (pageKind !== 'module' && isHere(s.href) ? ' aria-current="page"' : '') +
          '><span class="n">&#8226;</span><span>' + esc(s.title) + '</span><span></span></a></li>';
      });
      html += '</ol></div>';
    }
    return html;
  }

  function refreshSidebar() {
    var sb = $('#sidebar');
    if (sb) sb.innerHTML = sidebarHTML();
  }

  /* ---------------------------------------------------------------------
     Frame: sidebar | main | toc
     --------------------------------------------------------------------- */
  function buildFrame() {
    var main = $('main');
    if (!main) return;
    main.id = main.id || 'content';
    var frame = el('div', { 'class': 'frame' });
    main.parentNode.insertBefore(frame, main);

    if (pageKind === 'home' || pageKind === 'track') {
      frame.classList.add('no-sidebar');
      frame.appendChild(main);
      return;
    }
    var sidebar = el('nav', { 'class': 'sidebar', id: 'sidebar', 'aria-label': 'Course modules' }, sidebarHTML());
    frame.appendChild(sidebar);
    frame.appendChild(main);
    var toc = el('aside', { 'class': 'toc', 'aria-label': 'On this page' });
    frame.appendChild(toc);

    sidebar.addEventListener('click', function (e) {
      if (e.target.closest('a') && body.classList.contains('nav-open')) toggleNav(false);
    });
    // Keep the active module visible in a long sidebar.
    var active = $('a[aria-current="page"]', sidebar);
    if (active && active.scrollIntoView) {
      var top = active.offsetTop - sidebar.clientHeight / 3;
      sidebar.scrollTop = Math.max(0, top);
    }
  }

  /* ---------------------------------------------------------------------
     Headings, anchors and table of contents
     --------------------------------------------------------------------- */
  function prepareHeadings() {
    var used = {};
    $all('.doc h2, .doc h3').forEach(function (h) {
      if (!h.id) {
        var base = slug(h.textContent), id = base, i = 2;
        while (used[id] || document.getElementById(id)) { id = base + '-' + i++; }
        h.id = id;
      }
      used[h.id] = true;
      if (!h.closest('.lab') || h.tagName === 'H2') {
        var a = el('a', { 'class': 'anchor', href: '#' + h.id, 'aria-label': 'Link to this section' }, '#');
        h.appendChild(a);
      }
    });
  }

  function buildToc() {
    var toc = $('.toc');
    if (!toc) return;
    var heads = $all('.doc h2');
    if (heads.length < 2) {
      toc.parentNode.removeChild(toc);
      $('.frame').classList.add('no-toc');
      return;
    }
    var html = '<p class="toc-title">On this page</p><ol>';
    heads.forEach(function (h) {
      var text = h.cloneNode(true);
      $all('.anchor', text).forEach(function (a) { a.parentNode.removeChild(a); });
      html += '<li><a href="#' + h.id + '">' + esc(text.textContent.trim()) + '</a></li>';
    });
    toc.innerHTML = html + '</ol>';

    if (!('IntersectionObserver' in window)) return;
    var links = {};
    $all('a', toc).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var visible = {};
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var firstVisible = null;
      for (var i = 0; i < heads.length; i++) { if (visible[heads[i].id]) { firstVisible = heads[i]; break; } }
      if (!firstVisible) {
        // Pick the last heading above the viewport.
        for (var j = heads.length - 1; j >= 0; j--) {
          if (heads[j].getBoundingClientRect().top < 120) { firstVisible = heads[j]; break; }
        }
      }
      Object.keys(links).forEach(function (k) { links[k].classList.remove('is-active'); });
      if (firstVisible && links[firstVisible.id]) links[firstVisible.id].classList.add('is-active');
    }, { rootMargin: '-60px 0px -55% 0px' });
    heads.forEach(function (h) { obs.observe(h); });
  }

  /* ---------------------------------------------------------------------
     Module header (plate) metadata
     --------------------------------------------------------------------- */
  function enhancePlate() {
    if (currentCncf) {
      body.style.setProperty('--stage-color', 'var(--stage-cncf)');
      var cp = $('.plate');
      if (cp && !$('.plate-meta', cp)) {
        var cdoc = $('.doc');
        var cwords = cdoc ? cdoc.textContent.split(/\s+/).length : 0;
        var cmeta = el('ul', { 'class': 'plate-meta' });
        var nproj = $all('.doc section.project').length;
        cmeta.innerHTML = '<li>' + ICONS.layers + 'CNCF ecosystem</li>' +
          (nproj ? '<li>' + ICONS.layers + nproj + ' projects</li>' : '') +
          '<li>' + ICONS.clock + 'About ' + Math.max(5, Math.round(cwords / 210)) + ' min read</li>';
        cp.appendChild(cmeta);
      }
      document.title = currentCncf.title + ' | CNCF projects | Field Guide';
      return;
    }
    if (!current) {
      if (currentTrack && pageKind !== 'track') body.style.setProperty('--stage-color', currentTrack.color);
      return;
    }
    var stage = stageOf(current.stage);
    body.style.setProperty('--stage-color', stage.color);
    var plate = $('.plate');
    if (!plate || $('.plate-meta', plate)) return;
    var doc = $('.doc');
    var words = doc ? doc.textContent.split(/\s+/).length : 0;
    var minutes = Math.max(5, Math.round(words / 210));
    var cmdCount = $all('.doc pre.shell').length;
    var meta = el('ul', { 'class': 'plate-meta' });
    var plays = $all('.doc .play').length;
    meta.innerHTML =
      '<li>' + ICONS.layers + esc(currentTrack.title) + ': ' + esc(stage.title) + '</li>' +
      '<li>' + ICONS.clock + 'About ' + minutes + ' min read</li>' +
      '<li>' + ICONS.term + cmdCount + ' command ' + (cmdCount === 1 ? 'block' : 'blocks') + '</li>' +
      (plays ? '<li>' + ICONS.check + plays + ' interactive ' + (plays === 1 ? 'playground' : 'playgrounds') + '</li>' : '');
    plate.appendChild(meta);
    document.title = current.title + ' | ' + currentTrack.title + ' | Field Guide';
  }

  /* ---------------------------------------------------------------------
     Code blocks
     --------------------------------------------------------------------- */
  function cleanText(pre) {
    var text = pre.textContent.replace(/\r\n/g, '\n');
    return text.replace(/^\s*\n/, '').replace(/\s+$/, '');
  }

  function tokenizeShell(line) {
    var out = [], i = 0, n = line.length;
    while (i < n) {
      var c = line.charAt(i), j;
      if (c === ' ' || c === '\t') {
        j = i; while (j < n && (line.charAt(j) === ' ' || line.charAt(j) === '\t')) j++;
        out.push({ t: 'ws', v: line.slice(i, j) }); i = j; continue;
      }
      if (c === '#' && (i === 0 || /\s/.test(line.charAt(i - 1)))) { out.push({ t: 'com', v: line.slice(i) }); break; }
      if (c === '"' || c === "'") {
        j = i + 1;
        while (j < n && line.charAt(j) !== c) { if (c === '"' && line.charAt(j) === '\\') j++; j++; }
        j = Math.min(n, j + 1);
        out.push({ t: 'str', v: line.slice(i, j) }); i = j; continue;
      }
      j = i;
      while (j < n && !/\s/.test(line.charAt(j)) && line.charAt(j) !== '"' && line.charAt(j) !== "'") j++;
      if (j === i) j = i + 1;
      out.push({ t: 'word', v: line.slice(i, j) }); i = j;
    }
    return out;
  }

  var OPS = { '|': 1, '||': 1, '&&': 1, ';': 1, '&': 1, '>': 1, '>>': 1, '<': 1, '2>&1': 1, '\\': 1 };

  function highlightShell(text) {
    var lines = text.split('\n');
    var html = [], copy = [], continuing = false, heredoc = null;
    lines.forEach(function (line) {
      var trimmed = line.trim();
      // Inside a heredoc body: show and copy every line verbatim, including
      // blank lines and lines starting with #, until the terminator.
      if (heredoc) {
        html.push('<span class="ln cont">' + (line ? esc(line) : '') + '</span>');
        copy.push(line);
        if (line.replace(/^\t+/, '') === heredoc.tag) heredoc = null;
        return;
      }
      if (!continuing && /^#/.test(trimmed)) {
        html.push('<span class="ln com">' + esc(line) + '</span>');
        return;
      }
      if (!trimmed) { html.push('<span class="ln"></span>'); continuing = false; return; }
      var cls = continuing ? 'ln cont' : 'ln cmd';
      var tokens = tokenizeShell(continuing ? trimmed : line);
      var expectCmd = !continuing, out = '', copyLine = '';
      tokens.forEach(function (tk) {
        if (tk.t === 'ws') { out += tk.v; copyLine += tk.v; return; }
        if (tk.t === 'com') { out += '<span class="y-com">' + esc(tk.v) + '</span>'; return; }
        copyLine += tk.v;
        if (tk.t === 'str') { out += '<span class="t-str">' + esc(tk.v) + '</span>'; return; }
        var v = tk.v;
        if (OPS[v]) { out += '<span class="t-op">' + esc(v) + '</span>'; if (v !== '\\' && v.charAt(0) !== '>' && v !== '<' && v !== '2>&1') expectCmd = true; return; }
        if (v.indexOf('$(') === 0 && v.length > 2) {
          out += '<span class="t-op">$(</span><span class="t-bin">' + esc(v.slice(2)) + '</span>';
          expectCmd = false; return;
        }
        if (expectCmd && v.charAt(0) !== '-' && !/^[A-Z_][A-Z0-9_]*=/.test(v)) {
          out += '<span class="t-bin">' + esc(v) + '</span>'; expectCmd = false; return;
        }
        if (v.charAt(0) === '-' && v.length > 1) {
          var eq = v.indexOf('=');
          if (eq > 0) out += '<span class="t-flag">' + esc(v.slice(0, eq)) + '</span>' + esc(v.slice(eq));
          else out += '<span class="t-flag">' + esc(v) + '</span>';
          return;
        }
        out += esc(v);
      });
      html.push('<span class="' + cls + '">' + out + '</span>');
      copyLine = copyLine.replace(/\s+$/, '');
      copy.push(continuing ? '  ' + copyLine : copyLine);
      continuing = /\\$/.test(trimmed.replace(/\s+#.*$/, ''));
      var hd = line.match(/(?:^|[^<])<<-?[ \t]*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/);
      if (hd) heredoc = { tag: hd[2] };
    });
    return { html: html.join(''), copy: copy.join('\n') };
  }

  function findYamlComment(line) {
    var q = null;
    for (var i = 0; i < line.length; i++) {
      var c = line.charAt(i);
      if (q) { if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { if (i === 0 || /[\s:\[{,-]/.test(line.charAt(i - 1))) q = c; continue; }
      if (c === '#' && (i === 0 || /\s/.test(line.charAt(i - 1)))) return i;
    }
    return -1;
  }
  function yamlValue(v) {
    if (!v) return '';
    var lead = v.match(/^\s*/)[0], core = v.slice(lead.length), trail = '';
    var tm = core.match(/\s+$/); if (tm) { trail = tm[0]; core = core.slice(0, -trail.length); }
    if (/^(["']).*\1$/.test(core)) return lead + '<span class="y-str">' + esc(core) + '</span>' + trail;
    if (/^(-?\d+(\.\d+)?|true|false|null|~|yes|no)$/i.test(core)) return lead + '<span class="y-num">' + esc(core) + '</span>' + trail;
    return esc(v);
  }
  function highlightYaml(text) {
    return text.split('\n').map(function (line) {
      if (/^\s*#/.test(line)) return '<span class="y-com">' + esc(line) + '</span>';
      if (/^(---|\.\.\.)\s*$/.test(line)) return '<span class="y-doc">' + esc(line) + '</span>';
      var com = '', ci = findYamlComment(line);
      if (ci >= 0) { com = '<span class="y-com">' + esc(line.slice(ci)) + '</span>'; line = line.slice(0, ci); }
      var m = line.match(/^(\s*(?:-\s+)?)([A-Za-z0-9_.\/@$-]+|"[^"]*"|'[^']*')(:)(\s.*|$)/);
      if (m) {
        var pre = m[1].replace(/-/, '<span class="y-dash">-</span>');
        return pre + '<span class="y-key">' + esc(m[2]) + '</span>' + m[3] + yamlValue(m[4]) + com;
      }
      var d = line.match(/^(\s*-\s+)(.*)$/);
      if (d) return d[1].replace(/-/, '<span class="y-dash">-</span>') + yamlValue(d[2]) + com;
      return esc(line) + com;
    }).join('\n');
  }

  function enhanceCode() {
    $all('main pre.shell, main pre.yaml, main pre.output, main pre.code').forEach(function (pre) {
      if (pre.closest('.codeblock')) return;
      var kind = pre.classList.contains('shell') ? 'shell' :
        pre.classList.contains('yaml') ? 'yaml' :
        pre.classList.contains('output') ? 'output' : 'code';
      var raw = cleanText(pre);
      var label, icon, copy = raw;
      if (kind === 'shell') {
        var res = highlightShell(raw);
        pre.innerHTML = '<code>' + res.html + '</code>';
        copy = res.copy;
        label = pre.getAttribute('data-title') || 'Terminal'; icon = ICONS.term;
      } else if (kind === 'yaml') {
        pre.innerHTML = '<code>' + highlightYaml(raw) + '</code>';
        label = pre.getAttribute('data-file') || 'YAML'; icon = ICONS.file;
      } else if (kind === 'output') {
        pre.innerHTML = '<code>' + esc(raw) + '</code>';
        label = pre.getAttribute('data-title') || 'Output'; icon = '';
      } else {
        pre.innerHTML = '<code>' + esc(raw) + '</code>';
        label = pre.getAttribute('data-file') || pre.getAttribute('data-lang') || 'Code'; icon = ICONS.file;
      }
      var wrap = el('div', { 'class': 'codeblock' + (kind === 'output' ? ' is-output' : '') });
      var head = el('div', { 'class': 'codeblock-head' });
      head.innerHTML = '<span class="label">' + icon + esc(label) + '</span>';
      if (kind !== 'output') {
        var btn = el('button', { 'class': 'copy-btn', type: 'button', 'aria-label': 'Copy ' + label.toLowerCase() }, ICONS.copy + '<span>Copy</span>');
        btn.addEventListener('click', function () {
          copyText(copy).then(function (ok) {
            if (!ok) { toast('Copy failed. Select the text and copy it manually.'); return; }
            btn.classList.add('is-done');
            btn.innerHTML = ICONS.check + '<span>Copied</span>';
            setTimeout(function () { btn.classList.remove('is-done'); btn.innerHTML = ICONS.copy + '<span>Copy</span>'; }, 1500);
          });
        });
        head.appendChild(btn);
      }
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(head);
      wrap.appendChild(pre);
    });
  }

  function enhanceTables() {
    $all('main table').forEach(function (t) {
      if (t.parentNode.classList.contains('table-wrap')) return;
      var wrap = el('div', { 'class': 'table-wrap' });
      t.parentNode.insertBefore(wrap, t);
      wrap.appendChild(t);
    });
    $all('table.cmds td:first-child code').forEach(function (code) {
      code.setAttribute('title', 'Click to copy');
      code.setAttribute('tabindex', '0');
      code.setAttribute('role', 'button');
      function go() {
        copyText(code.textContent.trim()).then(function (ok) { toast(ok ? 'Copied to clipboard' : 'Copy failed'); });
      }
      code.addEventListener('click', go);
      code.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  /* ---------------------------------------------------------------------
     End of module: mark as done + previous / next
     --------------------------------------------------------------------- */
  function buildCncfEnd() {
    if (!currentCncf) return;
    var doc = $('.doc');
    if (!doc) return;
    var idx = CNCF_PAGES.indexOf(currentCncf);
    var prev = CNCF_PAGES[idx - 1], next = CNCF_PAGES[idx + 1];
    var end = el('nav', { 'class': 'module-end', 'aria-label': 'CNCF section navigation' });
    end.innerHTML = '<div class="pager">' +
      (prev ? '<a class="prev" href="' + prev.file + '"><span class="dir">Previous</span><span class="ttl">' + esc(prev.title) + '</span></a>' : '') +
      (next ? '<a class="next" href="' + next.file + '"><span class="dir">Next</span><span class="ttl">' + esc(next.title) + '</span></a>'
            : '<a class="next" href="' + root + '/kubernetes.html"><span class="dir">Back to</span><span class="ttl">The Kubernetes learning path</span></a>') +
      '</div>';
    doc.parentNode.insertBefore(end, doc.nextSibling);
  }

  function buildModuleEnd() {
    if (!current) return;
    var doc = $('.doc');
    if (!doc) return;
    var list = currentTrack.modules;
    var idx = list.indexOf(current);
    var prev = list[idx - 1], next = list[idx + 1];
    var shelf = currentTrack.shelves[0];
    var end = el('nav', { 'class': 'module-end', 'aria-label': 'Module navigation' });
    var done = isDone(current.id);
    end.innerHTML =
      '<button class="complete-btn" type="button" aria-pressed="' + done + '">' + ICONS.check +
      '<span>' + (done ? 'Module done' : 'Mark this module as done') + '</span></button>' +
      '<div class="pager">' +
      (prev ? '<a class="prev" href="' + prev.file + '"><span class="dir">Previous: module ' + prev.n + '</span><span class="ttl">' + esc(prev.title) + '</span></a>' : '') +
      (next ? '<a class="next" href="' + next.file + '"><span class="dir">Next: module ' + next.n + '</span><span class="ttl">' + esc(next.title) + '</span></a>'
            : (shelf ? '<a class="next" href="' + root + '/' + shelf.href + '"><span class="dir">Keep handy</span><span class="ttl">' + esc(shelf.title) + '</span></a>'
                     : '<a class="next" href="' + trackHref(currentTrack) + '"><span class="dir">Back to</span><span class="ttl">The ' + esc(currentTrack.title) + ' learning path</span></a>')) +
      '</div>';
    doc.parentNode.insertBefore(end, doc.nextSibling);
    var btn = $('.complete-btn', end);
    btn.addEventListener('click', function () {
      var list = getDone(), i = list.indexOf(current.id);
      if (i === -1) list.push(current.id); else list.splice(i, 1);
      setDone(list);
      var now = list.indexOf(current.id) !== -1;
      btn.setAttribute('aria-pressed', now ? 'true' : 'false');
      $('span', btn).textContent = now ? 'Module done' : 'Mark this module as done';
      toast(now ? 'Module ' + current.n + ' marked as done' : 'Module ' + current.n + ' marked as not done');
      refreshSidebar();
    });
  }

  /* ---------------------------------------------------------------------
     Home page: route and progress
     --------------------------------------------------------------------- */
  function buildHome() {
    var route = $('#route');
    if (!route || !currentTrack) return;
    var T = currentTrack;
    var done = getDone();
    var html = '';
    T.stages.forEach(function (s) {
      var mods = T.modules.filter(function (m) { return m.stage === s.id; });
      html += '<li class="route-stage" id="stage-' + s.id + '" style="--chip:' + s.color + '"><span class="route-port" aria-hidden="true"></span>' +
        '<h3>' + esc(s.title) + '</h3><p class="stage-desc">' + esc(s.desc) + '</p><ol class="route-modules">';
      mods.forEach(function (m) {
        var d = done.indexOf(m.id) !== -1;
        html += '<li><a href="' + moduleHref(m) + '"><span class="num">' + m.n + '</span>' +
          '<span><span class="t">' + esc(m.title) + '</span><span class="s">' + esc(m.summary) + '</span></span>' +
          '<span class="status' + (d ? ' is-done' : '') + '">' + (d ? '&#10003; Done' : '') + '</span></a></li>';
      });
      html += '</ol></li>';
    });
    route.innerHTML = html;

    var count = trackDone(T, done);
    var pText = $('#home-progress');
    if (pText) {
      var nextMod = T.modules.filter(function (m) { return done.indexOf(m.id) === -1; })[0];
      var shelf = T.shelves[0];
      pText.innerHTML = '<p class="progress-line"><strong>' + count + ' of ' + T.modules.length + '</strong> modules done.</p>' +
        '<div class="meter" aria-hidden="true"><span style="width:' + Math.round(count / T.modules.length * 100) + '%"></span></div>' +
        (nextMod ? '<p style="margin-top:0.9rem">' + (count ? 'Pick up where you left off: ' : 'Start here: ') +
          '<a href="' + moduleHref(nextMod) + '">' + nextMod.n + ' ' + esc(nextMod.title) + '</a></p>'
          : '<p style="margin-top:0.9rem">Every module is done.' + (shelf ? ' Keep the <a href="' + root + '/' + shelf.href + '">' + esc(shelf.title.toLowerCase()) + '</a> close.' : '') + '</p>');
    }
    var count2 = $('#module-count');
    if (count2) count2.textContent = String(T.modules.length);
  }

  /* ---------------------------------------------------------------------
     Hub page: the route map (one line per track, one station per stage)
     and a plate per track with progress and a continue link.
     --------------------------------------------------------------------- */
  function buildHub() {
    if (pageKind !== 'home') return;
    var done = getDone();
    var map = $('#route-map');
    if (map) {
      var html = '';
      TRACKS.forEach(function (t) {
        var count = trackDone(t, done);
        html += '<div class="map-line" style="--line-bright:' + t.bright + ';--n:' + t.stages.length + '">' +
          '<a class="map-track" href="' + trackHref(t) + '"><span class="map-ico">' + (ICONS[t.icon] || '') + '</span>' +
          '<span class="map-name">' + esc(t.title) + '</span><span class="map-sub">' + count + ' of ' + t.modules.length + ' done</span></a>' +
          '<ol class="map-stations">';
        t.stages.forEach(function (s, i) {
          var mods = t.modules.filter(function (m) { return m.stage === s.id; });
          var d = mods.filter(function (m) { return done.indexOf(m.id) !== -1; }).length;
          var state = d === 0 ? '' : d === mods.length ? ' is-done' : ' is-part';
          html += '<li style="--i:' + i + '"><a class="station' + state + '" href="' + trackHref(t, 'stage-' + s.id) + '">' +
            '<span class="stop" aria-hidden="true"></span><span class="lbl">' + esc(s.title) + '</span>' +
            '<span class="cnt">' + mods.length + ' ' + (mods.length === 1 ? 'module' : 'modules') + (d ? ', ' + d + ' done' : '') + '</span></a></li>';
        });
        html += '</ol></div>';
      });
      map.innerHTML = html;
    }
    var plates = $('#track-plates');
    if (plates) {
      var out = '';
      TRACKS.forEach(function (t) {
        var count = trackDone(t, done);
        var nextMod = t.modules.filter(function (m) { return done.indexOf(m.id) === -1; })[0];
        var go = nextMod ? (count ? 'Continue with ' + nextMod.n + ' ' + nextMod.title : 'Start with ' + nextMod.n + ' ' + nextMod.title) : 'Review the track';
        out += '<li class="track-plate" data-track="' + t.id + '" style="--plate:' + t.color + '">' +
          '<div class="tp-wall"><p class="tp-name">' + esc(t.title) + '</p><p class="tp-tag">' + esc(t.tagline) + '</p></div>' +
          '<div class="tp-body"><p>' + esc(t.desc) + '</p>' +
          '<p class="tp-facts">' + t.modules.length + ' modules in ' + t.stages.length + ' stages</p>' +
          '<div class="meter" aria-hidden="true"><span style="width:' + Math.round(count / t.modules.length * 100) + '%"></span></div>' +
          '<p class="tp-progress">' + count + ' of ' + t.modules.length + ' modules done</p>' +
          '<div class="tp-actions"><a class="btn btn-solid" href="' + (nextMod ? moduleHref(nextMod) : trackHref(t)) + '">' + esc(go) + '</a>' +
          '<a class="btn btn-line" href="' + trackHref(t) + '">See the ' + esc(t.title) + ' path</a></div></div></li>';
      });
      plates.innerHTML = out;
    }
    var shelves = $('#shelves');
    if (shelves) {
      var sh = '';
      TRACKS.forEach(function (t) {
        t.shelves.forEach(function (s) {
          sh += '<li style="--chip:' + t.color + '"><a href="' + root + '/' + s.href + '">' + esc(s.title) + '</a><span>' + esc(s.note) + '</span></li>';
        });
      });
      shelves.innerHTML = sh;
    }
    var total = $('#total-modules');
    if (total) total.textContent = String(ALL_MODULES.length);
  }

  /* ---------------------------------------------------------------------
     Command reference page: live filter
     --------------------------------------------------------------------- */
  function buildTableFilter() {
    $all('input[data-filter-table]').forEach(function (input) {
      /* data-filter-table may list several table ids separated by spaces; a
         table inside [data-filter-group] hides that group when none of its
         rows match. */
      var tables = input.getAttribute('data-filter-table').split(/\s+/)
        .map(function (id) { return document.getElementById(id); }).filter(Boolean);
      if (!tables.length) return;
      var rows = [].concat.apply([], tables.map(function (t) { return $all('tbody tr', t); }));
      var countEl = input.getAttribute('data-count') ? document.getElementById(input.getAttribute('data-count')) : null;
      var chips = $all('[data-filter-value]');
      var extra = '';
      rows.forEach(function (r) { r._text = r.textContent.toLowerCase() + ' ' + (r.getAttribute('data-tags') || '').toLowerCase(); });
      function run() {
        var terms = (input.value + ' ' + extra).toLowerCase().trim().split(/\s+/).filter(Boolean);
        var shown = 0;
        rows.forEach(function (r) {
          var ok = terms.every(function (t) { return r._text.indexOf(t) !== -1; });
          r.hidden = !ok; if (ok) shown++;
        });
        tables.forEach(function (t) {
          var group = t.closest('[data-filter-group]');
          if (group) group.hidden = !$all('tbody tr', t).some(function (r) { return !r.hidden; });
        });
        if (countEl) countEl.textContent = shown + ' of ' + rows.length + ' ' + (input.getAttribute('data-noun') || 'projects');
      }
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          var v = chip.getAttribute('data-filter-value');
          extra = extra === v ? '' : v;
          chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-filter-value') === extra && extra ? 'true' : 'false'); });
          run();
        });
      });
      input.addEventListener('input', run);
      run();
    });
  }

  function buildCommandFilter() {
    var input = $('#cmd-filter');
    if (!input) return;
    var scenarios = $all('.scenario');
    var cats = $all('.cat');
    var countEl = $('#cmd-count');
    scenarios.forEach(function (s) { s._text = s.textContent.toLowerCase(); });
    function run() {
      var terms = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      var shown = 0;
      scenarios.forEach(function (s) {
        var ok = terms.every(function (t) { return s._text.indexOf(t) !== -1; });
        s.hidden = !ok; if (ok) shown++;
      });
      cats.forEach(function (c) { c.hidden = !$all('.scenario', c).some(function (s) { return !s.hidden; }); });
      if (countEl) countEl.textContent = terms.length ? shown + ' of ' + scenarios.length + ' scenarios match' : scenarios.length + ' scenarios';
    }
    input.addEventListener('input', run);
    var q = (location.search.match(/[?&]q=([^&]+)/) || [])[1];
    if (q) { input.value = decodeURIComponent(q.replace(/\+/g, ' ')); }
    run();
  }

  /* ---------------------------------------------------------------------
     Search
     --------------------------------------------------------------------- */
  function searchEntries() {
    var list = [];
    TRACKS.forEach(function (t) {
      list.push({ title: t.title + ' learning path', where: 'Track', href: trackHref(t), extra: t.desc, weight: 3 });
      t.modules.forEach(function (m) {
        list.push({ title: m.title, where: t.title + ' ' + m.n + ', ' + stageOf(m.stage).title, href: moduleHref(m), extra: t.title + ' ' + m.summary, weight: 3 });
      });
      t.shelves.forEach(function (s) {
        list.push({ title: s.title, where: t.title + ' reference', href: root + '/' + s.href, extra: s.note, weight: 3 });
      });
    });
    CNCF_PAGES.forEach(function (c) {
      list.push({ title: c.title, where: 'CNCF projects', href: cncfHref(c), extra: 'cncf ' + c.summary, weight: 3 });
      c.projects.forEach(function (pr) {
        list.push({ title: pr[0], where: 'CNCF ' + (pr[2] === 'g' ? 'graduated' : 'incubating') + ' project, ' + c.title,
          href: cncfHref(c, pr[1]), extra: 'cncf', weight: 4 });
      });
    });
    (window.K8SFG_INDEX || []).forEach(function (e) {
      // e.p is "06-pods.html" for Kubernetes modules, otherwise a path from the site root.
      var path = e.p.indexOf('/') === -1 && e.p !== 'commands.html' ? 'modules/' + e.p : e.p;
      var href = root + '/' + path + '#' + e.id;
      if (path.indexOf('cncf/') === 0) {
        var cp = CNCF_PAGES.filter(function (x) { return 'cncf/' + x.file === path; })[0];
        if (cp && cp.projects.some(function (pr) { return pr[1] === e.id; })) return; // already listed as a project
        list.push({ title: e.t, where: cp ? 'CNCF: ' + cp.title : 'CNCF projects', href: href, extra: e.k || '', weight: 1 });
        return;
      }
      var m = ALL_MODULES.filter(function (x) { return trackById(x.track).dir + '/' + x.file === path; })[0];
      var shelf = null;
      TRACKS.forEach(function (t) { t.shelves.forEach(function (s) { if (s.href === path) shelf = { t: t, s: s }; }); });
      var where = m ? trackById(m.track).title + ' ' + m.n + ' ' + m.title : shelf ? shelf.t.title + ': ' + shelf.s.title : path;
      list.push({ title: e.t, where: where, href: href, extra: (m ? trackById(m.track).title + ' ' : '') + (e.k || ''), weight: shelf ? 2 : 1 });
    });
    return list;
  }

  function buildSearch() {
    var input = $('#search-input'), results = $('#search-results');
    if (!input) return;
    var entries = null, sel = -1, items = [];

    function highlight(text, terms) {
      var out = esc(text);
      terms.forEach(function (t) {
        if (t.length < 2) return;
        var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
        out = out.replace(re, '<mark>$1</mark>');
      });
      return out;
    }

    function render() {
      entries = entries || searchEntries();
      var q = input.value.toLowerCase().trim();
      if (!q) { close(); return; }
      var terms = q.split(/\s+/).filter(Boolean);
      var scored = [];
      entries.forEach(function (e) {
        var hay = (e.title + ' ' + e.where + ' ' + e.extra).toLowerCase();
        if (!terms.every(function (t) { return hay.indexOf(t) !== -1; })) return;
        var tl = e.title.toLowerCase(), score = e.weight;
        if (tl === q) score += 20;
        else if (tl.indexOf(q) === 0) score += 12;
        else if (tl.indexOf(q) !== -1) score += 8;
        terms.forEach(function (t) { if (tl.indexOf(t) !== -1) score += 2; });
        scored.push({ e: e, s: score });
      });
      scored.sort(function (a, b) { return b.s - a.s; });
      items = scored.slice(0, 14);
      sel = items.length ? 0 : -1;
      if (!items.length) {
        results.innerHTML = '<li class="search-empty">No matches for "' + esc(input.value) + '". Try a topic such as certificate, OAuth or Deployment, or a command such as openssl.</li>';
      } else {
        results.innerHTML = items.map(function (it, i) {
          return '<li role="option" id="sr-' + i + '" aria-selected="' + (i === sel) + '"><a href="' + it.e.href + '">' +
            '<span class="sr-title">' + highlight(it.e.title, terms) + '</span>' +
            '<span class="sr-where">' + esc(it.e.where) + '</span></a></li>';
        }).join('');
      }
      results.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      input.setAttribute('aria-activedescendant', sel >= 0 ? 'sr-' + sel : '');
    }
    function close() {
      results.hidden = true; results.innerHTML = ''; items = []; sel = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function move(d) {
      if (!items.length) return;
      sel = (sel + d + items.length) % items.length;
      $all('li[role="option"]', results).forEach(function (li, i) { li.setAttribute('aria-selected', i === sel ? 'true' : 'false'); });
      input.setAttribute('aria-activedescendant', 'sr-' + sel);
      var cur = $('#sr-' + sel);
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value) render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') {
        if (sel >= 0 && items[sel]) { e.preventDefault(); window.location.href = items[sel].e.href; close(); }
      } else if (e.key === 'Escape') { close(); input.blur(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) close(); });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && !e.target.isContentEditable) {
        e.preventDefault(); input.focus(); input.select();
      }
      if (e.key === 'Escape' && body.classList.contains('nav-open')) toggleNav(false);
    });
  }

  /* ---------------------------------------------------------------------
     SVG figures: shared arrow markers + step-by-step animations
     ---------------------------------------------------------------------
     <figure class="anim" [data-autoplay] [data-interval="2600"]>
       <svg viewBox="...">  elements may carry:
         data-show="2-4"           visible only in steps 2..4  ("3-" = from 3 on, "-2" = up to 2, "1,4" = list)
         data-hl="3"               highlighted in step 3
         data-pos="1:0,0;3:180,0"  translate (x,y) from that step on (animated)
         data-cls="1:k-box;4:k-pod" swap a class from that step on (colour changes)
         data-text="1:Pending;3:Running"  change the text from that step on
       </svg>
       <ol class="anim-steps"><li>Caption for step 1</li>...</ol>
     </figure>
     --------------------------------------------------------------------- */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function injectSvgDefs() {
    if (!$('svg') || $('#k-svg-defs')) return;
    function marker(id, cls) {
      return '<marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
        '<path class="' + cls + '" d="M0 0L10 5L0 10z"/></marker>';
    }
    var holder = el('div', { id: 'k-svg-defs', 'aria-hidden': 'true' });
    holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    holder.innerHTML = '<svg width="0" height="0" focusable="false"><defs>' +
      marker('k-arrow', 'k-arrowhead') + marker('k-arrow-helm', 'k-arrowhead-helm') +
      marker('k-arrow-ok', 'k-arrowhead-ok') + marker('k-arrow-bad', 'k-arrowhead-bad') +
      marker('k-arrow-secret', 'k-arrowhead-secret') + iconSymbols() +
      '</defs></svg>';
    body.insertBefore(holder, body.firstChild);
    if (reduceMotion) {
      $all('svg').forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
    }
  }

  /* Icon set for figures: <use href="#i-key" x=".." y=".." width="36" height="36" class="i-ok"/>.
     Strokes use currentColor (set with the i-* colour classes); solid parts use the page surface,
     so icons hide the lines behind them in both themes. */
  var ICON_PATHS = {
    user: '<circle cx="12" cy="8" r="4" class="i-fill"/><path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5" class="i-fill"/>',
    attacker: '<path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5" class="i-fill"/><circle cx="12" cy="8" r="4.3" class="i-fill"/>' +
      '<path d="M7.4 6.7h9.2v2.8H7.4z" fill="currentColor"/><circle cx="10.2" cy="8.1" r="0.85" class="i-fill" stroke="none"/><circle cx="13.8" cy="8.1" r="0.85" class="i-fill" stroke="none"/>',
    server: '<rect x="4" y="3" width="16" height="7.5" rx="1.5" class="i-fill"/><rect x="4" y="13.5" width="16" height="7.5" rx="1.5" class="i-fill"/>' +
      '<circle cx="8" cy="6.75" r="0.9" fill="currentColor"/><circle cx="8" cy="17.25" r="0.9" fill="currentColor"/><path d="M12 6.75h5M12 17.25h5"/>',
    browser: '<rect x="2.5" y="4" width="19" height="16" rx="2" class="i-fill"/><path d="M2.5 8.5h19"/>' +
      '<circle cx="5.5" cy="6.25" r="0.7" fill="currentColor"/><circle cx="7.9" cy="6.25" r="0.7" fill="currentColor"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.2" class="i-fill"/><path d="M10.5 18.5h3"/>',
    key: '<circle cx="7.5" cy="12" r="4.2" class="i-fill"/><circle cx="7.5" cy="12" r="1.3"/><path d="M11.7 12H21M17.6 12v3.6M20.6 12v2.6"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2" class="i-fill"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.6v2.8"/>',
    unlock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2" class="i-fill"/><path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.6"/><path d="M12 14.6v2.8"/>',
    cert: '<rect x="2.5" y="4" width="19" height="13" rx="1.5" class="i-fill"/><path d="M6 8h8M6 11h5"/>' +
      '<path d="M14.8 14.6l-1 5.4 2.7-1.5 2.7 1.5-1-5.4" class="i-fill"/><circle cx="16.5" cy="12.6" r="2.7" class="i-fill"/>',
    shield: '<path d="M12 2.8l8 3v5.7c0 5-3.4 8.6-8 9.9-4.6-1.3-8-4.9-8-9.9V5.8z" class="i-fill"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    db: '<path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13" class="i-fill"/><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" class="i-fill"/>' +
      '<path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    doc: '<path d="M6 2.5h8.5l4 4v15H6z" class="i-fill"/><path d="M14.5 2.5v4h4"/><path d="M9 11h7M9 14.5h7M9 18h4.5"/>',
    mail: '<rect x="2.5" y="5" width="19" height="14" rx="2" class="i-fill"/><path d="M3 6.2l9 7 9-7"/>',
    token: '<rect x="3" y="5" width="18" height="14" rx="2" class="i-fill"/><circle cx="8.5" cy="10.8" r="2.2"/>' +
      '<path d="M5.4 16.2c.6-1.6 1.7-2.4 3.1-2.4s2.5.8 3.1 2.4"/><path d="M13.8 10h4.4M13.8 13.5h3.2"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" class="i-fill"/><path d="M15 7.5v9" stroke-dasharray="1.5 1.6"/>',
    eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" class="i-fill"/><circle cx="12" cy="12" r="3"/>',
    cloud: '<path d="M7 19h10.5a4.5 4.5 0 0 0 .6-9A6 6 0 0 0 6.6 9.1 5 5 0 0 0 7 19z" class="i-fill"/>',
    globe: '<circle cx="12" cy="12" r="9" class="i-fill"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    hash: '<rect x="3" y="3" width="18" height="18" rx="3" class="i-fill"/><path d="M10 7l-1.4 10M15.4 7L14 17M7 10.3h10.6M6.4 13.9H17"/>',
    check: '<circle cx="12" cy="12" r="9" class="i-fill"/><path d="M7.8 12.3l2.8 2.8 5.6-6"/>',
    cross: '<circle cx="12" cy="12" r="9" class="i-fill"/><path d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4"/>',
    clock: '<circle cx="12" cy="12" r="9" class="i-fill"/><path d="M12 7v5l3.2 2"/>',
    wall: '<rect x="3" y="4" width="18" height="16" rx="1" class="i-fill"/><path d="M3 9.3h18M3 14.7h18M9 4v5.3M15 4v5.3M6 9.3v5.4M12 9.3v5.4M18 9.3v5.4M9 14.7V20M15 14.7V20"/>',
    bug: '<ellipse cx="12" cy="13.5" rx="5" ry="6.5" class="i-fill"/><path d="M12 7.5v12.5M7 13.5H3M21 13.5h-4M7.6 9.2L4.6 6.7M16.4 9.2l3-2.5M7.6 17.8l-3 2.5M16.4 17.8l3 2.5M9.5 7.6a2.5 2.5 0 0 1 5 0"/>',
    terminal: '<rect x="2.5" y="4" width="19" height="16" rx="2" class="i-fill"/><path d="M6.5 9l3 3-3 3M11.5 15.5h5"/>',
    signature: '<path d="M3 17.5c2.2-5.5 4-8 5.2-8 1.6 0-.8 6.6.9 6.6 1.2 0 2.2-3.2 3.3-3.2.9 0 .8 2.3 1.9 2.3.8 0 1.4-1 2.2-1.6"/><path d="M3 20.5h18"/>' +
      '<path d="M17.8 4.2l2 2-6.4 6.4-2.6.6.6-2.6z" class="i-fill"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    package: '<path d="M12 2.8l8.5 4.6v9.2L12 21.2l-8.5-4.6V7.4z" class="i-fill"/><path d="M3.8 7.6L12 12l8.2-4.4M12 12v9"/>',
    code: '<rect x="2.5" y="4" width="19" height="16" rx="2" class="i-fill"/><path d="M9 9l-3 3 3 3M15 9l3 3-3 3M13.2 8l-2.4 8"/>',
    chart: '<rect x="3" y="3" width="18" height="18" rx="2" class="i-fill"/><path d="M7.5 17v-4M12 17V7.5M16.5 17v-6.5"/>',
    plug: '<path d="M5.5 8h13v3.2a6.5 6.5 0 0 1-13 0z" class="i-fill"/><path d="M9 3v5M15 3v5M12 17.7V21.5"/>',
    bolt: '<circle cx="12" cy="12" r="9" class="i-fill"/><path d="M13.2 5.8L8.4 12.8h3.9l-1.1 5.4 4.8-7h-3.9z"/>',
    gateway: '<path d="M3 21V9.2l9-5.7 9 5.7V21z" class="i-fill"/><path d="M2 21h20M8.5 21v-5.5a3.5 3.5 0 0 1 7 0V21"/>',
    queue: '<rect x="3" y="3.5" width="18" height="4.6" rx="1.2" class="i-fill"/><rect x="3" y="9.7" width="18" height="4.6" rx="1.2" class="i-fill"/>' +
      '<rect x="3" y="15.9" width="18" height="4.6" rx="1.2" class="i-fill"/><path d="M6 5.8h3M6 12h3M6 18.2h3"/>',
    lb: '<rect x="8" y="2.5" width="8" height="6" rx="1.2" class="i-fill"/><path d="M12 8.5v7M4.5 15.5V12h15v3.5"/>' +
      '<circle cx="4.5" cy="18.5" r="2.6" class="i-fill"/><circle cx="12" cy="18.5" r="2.6" class="i-fill"/><circle cx="19.5" cy="18.5" r="2.6" class="i-fill"/>',
    chip: '<rect x="5.5" y="5.5" width="13" height="13" rx="1.8" class="i-fill"/><rect x="9" y="9" width="6" height="6" rx="0.8"/>' +
      '<path d="M9 2.5v3M12 2.5v3M15 2.5v3M9 18.5v3M12 18.5v3M15 18.5v3M2.5 9h3M2.5 12h3M2.5 15h3M18.5 9h3M18.5 12h3M18.5 15h3"/>',
    shards: '<path d="M1.5 6v12c0 .9 1.3 1.6 3 1.6s3-.7 3-1.6V6" class="i-fill"/><ellipse cx="4.5" cy="6" rx="3" ry="1.5" class="i-fill"/>' +
      '<path d="M9 6v12c0 .9 1.3 1.6 3 1.6s3-.7 3-1.6V6" class="i-fill"/><ellipse cx="12" cy="6" rx="3" ry="1.5" class="i-fill"/>' +
      '<path d="M16.5 6v12c0 .9 1.3 1.6 3 1.6s3-.7 3-1.6V6" class="i-fill"/><ellipse cx="19.5" cy="6" rx="3" ry="1.5" class="i-fill"/>',
    pin: '<path d="M12 21.5s-6.5-6.4-6.5-11.5a6.5 6.5 0 0 1 13 0c0 5.1-6.5 11.5-6.5 11.5z" class="i-fill"/><circle cx="12" cy="10" r="2.4"/>',
    log: '<rect x="2" y="7" width="15" height="10" rx="1.2" class="i-fill"/><path d="M6 7v10M10 7v10M14 7v10"/><path d="M18.5 12h3.5M20 9.8l2.2 2.2-2.2 2.2"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5" class="i-fill"/><path d="M15.3 15.3l5.5 5.5"/>',
    flag: '<path d="M5 21.5V3"/><path d="M5 4h12.5l-2.5 4 2.5 4H5z" class="i-fill"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="1.5" class="i-fill"/><path d="M3 9h18M3 14.5h18M9.5 9v11"/>',
    columns: '<rect x="3" y="4" width="18" height="16" rx="1.5" class="i-fill"/><rect x="9" y="4" width="6" height="16" fill="currentColor" stroke="none" opacity="0.3"/><path d="M9 4v16M15 4v16M3 8.5h18"/>',
    graph: '<path d="M6.5 6.5L17.5 5.5M6.5 6.5l5 10.5M17.5 5.5l-6 11.5M11.5 17l7.5 2.5"/><circle cx="6.5" cy="6.5" r="2.6" class="i-fill"/>' +
      '<circle cx="17.5" cy="5.5" r="2.6" class="i-fill"/><circle cx="11.5" cy="17" r="2.6" class="i-fill"/><circle cx="19" cy="19.5" r="1.9" class="i-fill"/>',
    vector: '<path d="M4 3.5V20h16.5"/><path d="M4 20L13 8.5M4 20l12.5-4.5"/><circle cx="13" cy="8.5" r="1.9" class="i-fill"/><circle cx="16.5" cy="15.5" r="1.9" class="i-fill"/><circle cx="18.5" cy="6" r="1.2" fill="currentColor"/>',
    sparkle: '<path d="M11 2.5c.9 5 2.5 6.6 7.5 7.5-5 .9-6.6 2.5-7.5 7.5-.9-5-2.5-6.6-7.5-7.5 5-.9 6.6-2.5 7.5-7.5z" class="i-fill"/>' +
      '<path d="M18.5 15.5c.3 1.8 1 2.5 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1 2.8-2.8z" class="i-fill"/>',
    robot: '<path d="M12 6.5V3.8"/><circle cx="12" cy="3" r="1.2"/><rect x="4.5" y="6.5" width="15" height="12.5" rx="3" class="i-fill"/>' +
      '<circle cx="9.3" cy="11.8" r="1.2" fill="currentColor"/><circle cx="14.7" cy="11.8" r="1.2" fill="currentColor"/><path d="M9.5 15.6h5M2.5 11.5v3.5M21.5 11.5v3.5"/>',
    branch: '<path d="M6 7.4v9.2M18 10.4c0 4.6-7.6 3.4-11.2 7"/><circle cx="6" cy="5" r="2.4" class="i-fill"/><circle cx="6" cy="19" r="2.4" class="i-fill"/><circle cx="18" cy="8" r="2.4" class="i-fill"/>',
    sync: '<path d="M19.5 9.5A8 8 0 0 0 5.2 7.6M4.5 14.5a8 8 0 0 0 14.3 1.9"/><path d="M5 3.5v4.4h4.4M19 20.5v-4.4h-4.4"/>',
    team: '<circle cx="5" cy="9" r="2.3" class="i-fill"/><circle cx="19" cy="9" r="2.3" class="i-fill"/><path d="M1.5 18.5a3.8 3.8 0 0 1 5-3.6M22.5 18.5a3.8 3.8 0 0 0-5-3.6"/>' +
      '<circle cx="12" cy="7" r="3" class="i-fill"/><path d="M6.5 20a5.5 5.5 0 0 1 11 0z" class="i-fill"/>',
    road: '<path d="M9 3L3.5 21M15 3l5.5 18"/><path d="M12 4v2.4M12 9.6v3.2M12 16v4.6"/>',
    rocket: '<path d="M12 2.5c3.4 2.4 4.9 6 4.4 10.4L14.6 15H9.4l-1.8-2.1C7.1 8.5 8.6 4.9 12 2.5z" class="i-fill"/><circle cx="12" cy="8.8" r="1.7"/>' +
      '<path d="M7.6 12.6L5 16.4l3.6.2M16.4 12.6l2.6 3.8-3.6.2M10.4 18l1.6 3.3 1.6-3.3"/>',
    coin: '<circle cx="12" cy="12" r="8.5" class="i-fill"/><path d="M14.8 9.4c-.5-1-1.6-1.6-2.8-1.6-1.6 0-2.8.9-2.8 2 0 2.8 5.8 1.5 5.8 4.4 0 1.2-1.3 2.1-3 2.1-1.3 0-2.5-.6-3-1.6M12 5.9v1.9M12 16.3v1.9"/>',
    book: '<path d="M3 5h6a3 3 0 0 1 3 3v12.5a2.5 2.5 0 0 0-2.5-2.5H3z" class="i-fill"/><path d="M21 5h-6a3 3 0 0 0-3 3v12.5a2.5 2.5 0 0 1 2.5-2.5H21z" class="i-fill"/>',
    hexagon: '<path d="M7 3.5h10l5 8.5-5 8.5H7l-5-8.5z" class="i-fill"/><path d="M9.6 8h4.8l2.3 4-2.3 4H9.6L7.3 12z"/>',
    puzzle: '<path d="M4 7h4.3a2.6 2.6 0 0 1 5.2 0H18v4.3a2.6 2.6 0 0 1 0 5.2V21H4z" class="i-fill"/>',
    scale: '<path d="M12 4.5V20M7.5 20.5h9M4.5 7h15"/><circle cx="12" cy="4.3" r="1.4"/><path d="M4.5 7.5L2 13a2.5 2.5 0 0 0 5 0z" class="i-fill"/><path d="M19.5 7.5L17 13a2.5 2.5 0 0 0 5 0z" class="i-fill"/>',
    building: '<path d="M4 21V5.5l8-2.8V21z" class="i-fill"/><path d="M12 9h8v12h-8z" class="i-fill"/><path d="M2.5 21h19M7 7.8h2M7 11.3h2M7 14.8h2M15 12.5h2M15 16h2"/>',
    column: '<path d="M3 8.2L12 3l9 5.2z" class="i-fill"/><path d="M4 10.5h16M6.8 13v5.5M12 13v5.5M17.2 13v5.5M4 20.5h16"/>',
    decision: '<path d="M12 2.5l9.5 9.5-9.5 9.5L2.5 12z" class="i-fill"/><path d="M9.9 9.6a2.2 2.2 0 1 1 3.3 1.9c-.8.5-1.2 1-1.2 1.9M12 15.7v.2"/>',
    gauge: '<path d="M3.5 17a8.5 8.5 0 0 1 17 0z" class="i-fill"/><path d="M12 17l4.4-5.4M6.2 17h1.4M16.4 17h1.4M12 9.6V11"/><circle cx="12" cy="17" r="1.4" fill="currentColor"/>',
    template: '<rect x="4" y="3" width="16" height="18" rx="1.6" class="i-fill"/><path d="M7.5 7h9M7.5 10.5h5.5"/><rect x="7.5" y="13.5" width="9" height="4.2" rx="0.8" stroke-dasharray="2 1.6"/>',
    layers: '<path d="M12 3l9 4.5-9 4.5-9-4.5z" class="i-fill"/><path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5"/>',
    vm: '<rect x="2.5" y="3.5" width="19" height="13" rx="1.6" class="i-fill"/><rect x="6" y="6.8" width="12" height="6.4" rx="0.8" stroke-dasharray="2 1.5"/><path d="M8.5 20.5h7M12 16.5v4"/>',
    container: '<rect x="2.5" y="6" width="19" height="12.5" rx="1.2" class="i-fill"/><path d="M6.3 8.6v7.3M10.1 8.6v7.3M13.9 8.6v7.3M17.7 8.6v7.3"/>',
    function: '<rect x="3" y="3" width="18" height="18" rx="3.5" class="i-fill"/><path d="M8 6.5h1.3c.8 0 1.3.4 1.6 1.1L16.5 17.5M12.1 10.6L7.6 17.5"/>',
    bucket: '<path d="M4 6.5l1.9 12.8c.2 1 2.9 1.8 6.1 1.8s5.9-.8 6.1-1.8L20 6.5" class="i-fill"/><ellipse cx="12" cy="6.5" rx="8" ry="2.7" class="i-fill"/>',
    disk: '<rect x="3" y="3.5" width="18" height="17" rx="2" class="i-fill"/><circle cx="12" cy="11" r="4.3"/><circle cx="12" cy="11" r="1" fill="currentColor"/><path d="M6.5 17.5h3.5"/>',
    cdn: '<path d="M6.3 7.3l3.4 2.9M17.7 7.3l-3.4 2.9M6.3 16.7l3.4-2.9M17.7 16.7l-3.4-2.9"/><circle cx="12" cy="12" r="3.4" class="i-fill"/>' +
      '<circle cx="4.6" cy="5.7" r="2.3" class="i-fill"/><circle cx="19.4" cy="5.7" r="2.3" class="i-fill"/><circle cx="4.6" cy="18.3" r="2.3" class="i-fill"/><circle cx="19.4" cy="18.3" r="2.3" class="i-fill"/>',
    router: '<circle cx="12" cy="12" r="9.2" class="i-fill"/><path d="M7 9.5h9.5M14 7l2.5 2.5L14 12M17 14.5H7.5M10 12l-2.5 2.5L10 17"/>',
    k8s: '<path d="M12 2.4l7.7 3.7 1.9 8.3-5.3 6.7H7.7l-5.3-6.7 1.9-8.3z" class="i-fill"/><circle cx="12" cy="12.2" r="2.6"/>' +
      '<path d="M12 6.3v3.3M12 14.8v3.3M6.5 10.4l3 1M14.5 13l3 1M8.2 17.1l2.1-2.6M13.7 9.9l2.1-2.6M8.2 7.3l2.1 2.6M13.7 14.5l2.1 2.6"/>',
    datacenter: '<path d="M4 21V6l8-3 8 3v15z" class="i-fill"/><path d="M8 9h2.5M13.5 9H16M8 12.5h2.5M13.5 12.5H16M8 16h2.5M13.5 16H16M2.5 21h19"/>',
    /* AI track icons */
    brain: '<path d="M12 5.2a3.3 3.3 0 0 0-6 1.3 3.2 3.2 0 0 0-2 5.2 3.3 3.3 0 0 0 1.4 5.2A3.4 3.4 0 0 0 12 19.5a3.4 3.4 0 0 0 6.6-2.6A3.3 3.3 0 0 0 20 11.7a3.2 3.2 0 0 0-2-5.2 3.3 3.3 0 0 0-6-1.3z" class="i-fill"/>' +
      '<path d="M12 5.2v14.3M8.5 9.5c1.2.3 2 1 2.3 2.2M15.5 9.5c-1.2.3-2 1-2.3 2.2M8 15c1.3-.2 2.4.3 3 1.3M16 15c-1.3-.2-2.4.3-3 1.3"/>',
    neuron: '<path d="M5 7L12 4M5 7L12 12M5 7L12 20M5 17L12 4M5 17L12 12M5 17L12 20M12 4L19 12M12 12H19M12 20L19 12"/>' +
      '<circle cx="5" cy="7" r="2.1" class="i-fill"/><circle cx="5" cy="17" r="2.1" class="i-fill"/><circle cx="12" cy="4" r="2.1" class="i-fill"/>' +
      '<circle cx="12" cy="12" r="2.1" class="i-fill"/><circle cx="12" cy="20" r="2.1" class="i-fill"/><circle cx="19" cy="12" r="2.4" class="i-fill"/>',
    mic: '<rect x="8.5" y="2.8" width="7" height="11.5" rx="3.5" class="i-fill"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5M8.5 21h7"/>',
    speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" class="i-fill"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    wave: '<path d="M3 12h1.5M6 9v6M9 6v12M12 9.5v5M15 4v16M18 8v8M19.5 12H21"/>',
    image: '<rect x="3" y="4.5" width="18" height="15" rx="2" class="i-fill"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M3.5 17.5l5-5 4 4 3-3 5 5"/>',
    video: '<rect x="2.8" y="6" width="13" height="12" rx="2" class="i-fill"/><path d="M15.8 10.5l5.4-3v9l-5.4-3z" class="i-fill"/>',
    chat: '<path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5v-3.5H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.5z" class="i-fill"/><path d="M7 10h10M7 13.5h6.5"/>',
    target: '<circle cx="12" cy="12" r="9" class="i-fill"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3" class="i-fill"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor"/>' +
      '<circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/>',
    label: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.1 6.1a1.5 1.5 0 0 1-2.1 0z" class="i-fill"/><circle cx="8" cy="8" r="1.6"/>',
    /* Engineering Leadership track icons */
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2" class="i-fill"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M7 13h2.5M11 13h2.5M15 13h2M7 16.5h2.5M11 16.5h2.5"/>',
    compass: '<circle cx="12" cy="12" r="9.2" class="i-fill"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z"/><circle cx="12" cy="12" r="0.9" fill="currentColor"/><path d="M12 2.8v1.6M12 19.6v1.6M2.8 12h1.6M19.6 12h1.6"/>',
    megaphone: '<path d="M3.5 9.5v5h3.2l9.3 4.8V4.7L6.7 9.5z" class="i-fill"/><path d="M6.7 14.5l1.4 5.3h2.7l-1.1-4.4M19 9.3a3.2 3.2 0 0 1 0 5.4"/>',
    ladder: '<rect x="6" y="2.5" width="12" height="19" rx="1" class="i-fill"/><path d="M6 2.5v19M18 2.5v19M6 6.5h12M6 10.5h12M6 14.5h12M6 18.5h12"/>',
    /* Software Lifecycle track icons */
    gate: '<rect x="3" y="8" width="3.6" height="13" rx="1" class="i-fill"/><path d="M1.8 21h6"/><rect x="6.6" y="8.6" width="15" height="3.8" rx="1.2" class="i-fill"/>' +
      '<path d="M10.4 8.6l-2.3 3.8M14.6 8.6l-2.3 3.8M18.8 8.6l-2.3 3.8M20 12.4V21M18 21h4"/>',
    flask: '<path d="M10 3v6.2L4.7 18.4A1.7 1.7 0 0 0 6.2 21h11.6a1.7 1.7 0 0 0 1.5-2.6L14 9.2V3z" class="i-fill"/><path d="M8.4 3h7.2M7.4 15h9.2"/>',
    link: '<path d="M10 14a4.2 4.2 0 0 0 6 0l3.2-3.2a4.2 4.2 0 0 0-6-6l-1.3 1.3"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3.2 3.2a4.2 4.2 0 0 0 6 6l1.3-1.3"/>',
    checklist: '<rect x="4.5" y="4" width="15" height="17.5" rx="2" class="i-fill"/><rect x="8.5" y="2.5" width="7" height="3.6" rx="1" class="i-fill"/>' +
      '<path d="M7.5 10.6l1.4 1.4 2.4-2.6M13 11h4M7.5 15.6l1.4 1.4 2.4-2.6M13 16h4"/>',
    wrench: '<path d="M14.8 3.3a5.1 5.1 0 0 0-6 6.8l-5.3 5.3a2.1 2.1 0 0 0 3 3l5.3-5.3a5.1 5.1 0 0 0 6.8-6l-3.1 3.1-2.7-.6-.6-2.7z" class="i-fill"/>',
    archive: '<path d="M4.5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V8.5" class="i-fill"/><rect x="3" y="4" width="18" height="4.5" rx="1" class="i-fill"/><path d="M10 12.5h4"/>'
  };
  function iconSymbols() {
    return Object.keys(ICON_PATHS).map(function (k) {
      return '<symbol id="i-' + k + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        ICON_PATHS[k] + '</symbol>';
    }).join('');
  }

  /* Interactive playgrounds (<div class="play" data-play="hash">) live in playgrounds.js,
     loaded only on pages that use them. */
  function loadPlaygrounds() {
    if (!$('.play[data-play]')) return;
    var sc = document.createElement('script');
    sc.src = root + '/assets/js/playgrounds.js';
    body.appendChild(sc);
  }

  function inRanges(step, spec) {
    return String(spec).split(',').some(function (part) {
      part = part.trim();
      if (!part) return false;
      var m = part.match(/^(\d*)\s*(-)?\s*(\d*)$/);
      if (!m) return false;
      var lo = m[1] ? +m[1] : 1, hi = m[3] ? +m[3] : (m[2] ? Infinity : lo);
      if (!m[1] && m[2]) lo = 1;
      return step >= lo && step <= hi;
    });
  }
  function keyframes(spec) {
    return String(spec).split(';').map(function (part) {
      var i = part.indexOf(':');
      return i < 0 ? null : { at: parseInt(part.slice(0, i), 10), v: part.slice(i + 1) };
    }).filter(function (k) { return k && !isNaN(k.at); }).sort(function (a, b) { return a.at - b.at; });
  }
  function valueAt(frames, step) {
    var v = null;
    frames.forEach(function (k) { if (k.at <= step) v = k.v; });
    return v;
  }

  function buildAnimations() {
    $all('figure.anim').forEach(function (fig, figIndex) {
      var steps = $all('.anim-steps > li', fig);
      var svg = $('svg', fig);
      if (!svg || !steps.length) return;
      var total = steps.length, step = 1, timer = null, playing = false;
      var interval = parseInt(fig.getAttribute('data-interval'), 10) || 2800;

      // Wrap the SVG and add caption + controls.
      var stage = el('div', { 'class': 'anim-stage' });
      svg.parentNode.insertBefore(stage, svg);
      stage.appendChild(svg);
      var caption = el('p', { 'class': 'anim-caption', 'aria-live': 'polite' });
      var bar = el('div', { 'class': 'anim-bar' });
      var dots = '';
      for (var d = 1; d <= total; d++) dots += '<button type="button" data-go="' + d + '" aria-label="Go to step ' + d + '">' + d + '</button>';
      bar.innerHTML =
        '<button type="button" class="anim-prev" aria-label="Previous step"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Back</button>' +
        '<button type="button" class="anim-play"></button>' +
        '<button type="button" class="anim-next" aria-label="Next step">Next<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>' +
        '<div class="anim-dots">' + dots + '</div>';
      stage.parentNode.insertBefore(caption, stage.nextSibling);
      caption.parentNode.insertBefore(bar, caption.nextSibling);
      fig.classList.add('is-ready');
      fig.setAttribute('data-anim-id', String(figIndex));

      var shows = $all('[data-show]', svg), hls = $all('[data-hl]', svg);
      var poss = $all('[data-pos]', svg), texts = $all('[data-text]', svg), clss = $all('[data-cls]', svg);
      poss.forEach(function (n) { n._kfPos = keyframes(n.getAttribute('data-pos')); });
      texts.forEach(function (n) { n._kfText = keyframes(n.getAttribute('data-text')); });
      clss.forEach(function (n) {
        n._kfCls = keyframes(n.getAttribute('data-cls'));
        var all = n._kfCls.map(function (k) { return k.v; }).join(' ').split(/\s+/);
        n._base = (n.getAttribute('class') || '').split(/\s+/).filter(function (c) { return c && all.indexOf(c) === -1; }).join(' ');
      });

      var prevBtn = $('.anim-prev', bar), nextBtn = $('.anim-next', bar), playBtn = $('.anim-play', bar);
      var PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>Play';
      var PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>Pause';
      var REPLAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5"/></svg>Replay';

      function render() {
        // data-cls rewrites the class attribute, so it runs before the
        // is-off / is-hl toggles that may live on the same element.
        clss.forEach(function (n) {
          var v = valueAt(n._kfCls, step);
          n.setAttribute('class', (n._base + (v ? ' ' + v : '')).trim());
        });
        shows.forEach(function (n) { n.classList.toggle('is-off', !inRanges(step, n.getAttribute('data-show'))); });
        hls.forEach(function (n) { n.classList.toggle('is-hl', inRanges(step, n.getAttribute('data-hl'))); });
        poss.forEach(function (n) {
          var v = valueAt(n._kfPos, step) || '0,0', xy = v.split(',');
          n.style.transform = 'translate(' + (parseFloat(xy[0]) || 0) + 'px,' + (parseFloat(xy[1]) || 0) + 'px)';
        });
        texts.forEach(function (n) { var v = valueAt(n._kfText, step); if (v != null) n.textContent = v; });
        caption.innerHTML = '<strong>Step ' + step + ' of ' + total + '.</strong> ' + steps[step - 1].innerHTML;
        prevBtn.disabled = step === 1;
        nextBtn.disabled = step === total;
        $all('[data-go]', bar).forEach(function (b) {
          if (+b.getAttribute('data-go') === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        });
        playBtn.innerHTML = playing ? PAUSE : (step === total ? REPLAY : PLAY);
        playBtn.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
      }
      function go(n) { step = Math.max(1, Math.min(total, n)); render(); }
      function stop() { playing = false; clearInterval(timer); timer = null; render(); }
      function play() {
        if (step === total) go(1);
        playing = true; render();
        clearInterval(timer);
        timer = setInterval(function () {
          if (step >= total) { stop(); return; }
          go(step + 1);
        }, interval);
      }
      prevBtn.addEventListener('click', function () { stop(); go(step - 1); });
      nextBtn.addEventListener('click', function () { stop(); go(step + 1); });
      playBtn.addEventListener('click', function () { if (playing) stop(); else play(); });
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-go]');
        if (b) { stop(); go(+b.getAttribute('data-go')); }
      });

      // Autoplay once, only when the figure scrolls into view.
      if (fig.hasAttribute('data-autoplay') && !reduceMotion && 'IntersectionObserver' in window) {
        var started = false;
        new IntersectionObserver(function (entries, obs) {
          entries.forEach(function (en) {
            if (en.isIntersecting && !started) { started = true; play(); obs.disconnect(); }
          });
        }, { threshold: 0.45 }).observe(fig);
      }
      render();
    });
  }

  /* ---------------------------------------------------------------------
     Boot
     --------------------------------------------------------------------- */
  function boot() {
    buildTopbar();
    buildFrame();
    injectSvgDefs();
    buildAnimations();
    enhancePlate();
    prepareHeadings();
    enhanceCode();
    enhanceTables();
    buildToc();
    buildModuleEnd();
    buildHome();
    buildHub();
    loadPlaygrounds();
    buildCommandFilter();
    buildTableFilter();
    buildCncfEnd();
    buildSearch();
    // Re-apply hash scroll after layout changes.
    if (location.hash) {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) setTimeout(function () { target.scrollIntoView(); }, 0);
    }
  }

  window.K8SFG = { TRACKS: TRACKS, STAGES: STAGES, MODULES: MODULES, SEC_STAGES: SEC_STAGES, SEC_MODULES: SEC_MODULES, API_STAGES: API_STAGES, API_MODULES: API_MODULES, SD_STAGES: SD_STAGES, SD_MODULES: SD_MODULES, DB_STAGES: DB_STAGES, DB_MODULES: DB_MODULES, PE_STAGES: PE_STAGES, PE_MODULES: PE_MODULES, CL_STAGES: CL_STAGES, CL_MODULES: CL_MODULES, ARCH_STAGES: ARCH_STAGES, ARCH_MODULES: ARCH_MODULES, AI_STAGES: AI_STAGES, AI_MODULES: AI_MODULES, LD_STAGES: LD_STAGES, LD_MODULES: LD_MODULES, LC_STAGES: LC_STAGES, LC_MODULES: LC_MODULES, CNCF_PAGES: CNCF_PAGES };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
