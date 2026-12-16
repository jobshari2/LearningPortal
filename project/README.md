# Notes: the Field Guide Kubernetes capstone project

Every file used by `modules/26-capstone-project.html`. The guide explains each
step; this folder lets you run them straight from the repository root, for
example `kubectl apply -f project/04-db/db.yaml`.

## The app

| Tier | What runs | Kubernetes objects |
| --- | --- | --- |
| `db` | PostgreSQL 16 (`postgres:16.16`), non-root | StatefulSet, headless Service, PVC per Pod |
| `migrate` | `psql` creating the schema and roles | Job with an init container |
| `api` | PostgREST (`postgrest/postgrest:v12.2.12`) | Deployment, Service, ServiceAccount |
| `web` | `nginxinc/nginx-unprivileged:1.27` serving a single-page app and proxying `/api/` | Deployment with a native sidecar, Service, PDB, HPA |
| `backup` | `pg_dump` every 15 minutes | CronJob, PVC, restore-test Job |
| `node-agent` | busybox printing node load | DaemonSet |

Traffic enters through a Gateway API `Gateway` (Envoy Gateway) with a TLS
certificate from cert-manager. No image has to be built.

## Phase order

| Phase | Folder or command | Topic |
| --- | --- | --- |
| 1 | `kind-cluster.yaml` | 3-node kind cluster, Calico, metrics-server |
| 2 | `02-namespace/` | Namespace with Pod Security Admission, quota, limits, RBAC |
| 3 | `03-config/` | ConfigMap and Secret (create the Secret yourself, never commit it) |
| 4 | `04-db/` | PostgreSQL StatefulSet |
| 5 | `05-migrate/` | Migration Job |
| 6 | `06-api/` | PostgREST API |
| 7 | `07-web/` | Web front end, PriorityClasses, scheduling (the taint is set in phase 1), temporary NodePort |
| 8 | `08-gateway/` | cert-manager issuers, Gateway, HTTPRoutes |
| 9 | `09-reliability/` | PodDisruptionBudgets, version 2 of the page |
| 10 | `10-security/` | NetworkPolicies and a netshoot test Pod |
| 11 | `11-autoscaling/` | HorizontalPodAutoscaler and a load generator |
| 12 | `12-batch/` | Backup CronJob, restore test, DaemonSet |
| 13 | `13-observability/` | kube-prometheus-stack values and a PodMonitor |
| 14 | (commands only) | Troubleshooting drills |
| 15 | `kustomize/`, `helm/notes/` | Packaging: Kustomize base and overlays, Helm chart |
| 16 | `16-gitops/` | Argo CD Application for `kustomize/overlays/dev` |
| 17 | `17-day2/` | Drain, etcd snapshot, certificates, NoteBoard CRD |
| 18 | `kind delete cluster --name notes` | Clean up |

## Quick start

```bash
kind create cluster --config project/kind-cluster.yaml
# install Calico and metrics-server as described in phase 1, then:
kubectl apply -f project/02-namespace/
kubectl -n notes create secret generic db-credentials \
  --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)" \
  --from-literal=AUTHENTICATOR_PASSWORD="$(openssl rand -hex 16)"
kubectl apply -f project/03-config/notes-config.yaml
kubectl apply -f project/04-db/
kubectl apply -f project/05-migrate/
kubectl apply -f project/06-api/
```

Continue with the guide for phases 7 onwards: some steps install third-party
controllers (Envoy Gateway, cert-manager, kube-prometheus-stack, Argo CD)
whose versions you should check on their release pages.

## Notes on the files

- `03-config/db-credentials.example.yaml` is an example only. `.gitignore`
  excludes `03-config/db-credentials.yaml` so a real copy is never committed.
- `kustomize/base/` holds copies of the phase manifests without a namespace,
  with generated ConfigMaps (from `kustomize/base/files/`) and Argo CD hook
  annotations on the migration Job.
- `helm/notes/` is a self-contained chart for the same app (without
  NetworkPolicies, PDBs and the HPA), meant for a separate namespace.
- `16-gitops/application.yaml` contains the placeholder `YOUR-GITHUB-USER`.
