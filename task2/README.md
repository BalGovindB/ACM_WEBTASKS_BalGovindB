# Task 2 — Cloud Computing: Google Cloud Platform (GCP)

- **Author:** Bal Govind B (`AM.SC.U4CSE25028`)
- **Deliverables:** Cloud & GCP Concept Reference (Sections 1–5), Hands-On Lab Walkthrough (`labs/`), and Screenshot Checklist (`screenshots/`).

---

## 1. Introduction to Cloud Computing

**Cloud computing** is the on-demand delivery of compute power, storage, databases, networking, and software over the internet with pay-as-you-go pricing instead of buying and maintaining physical hardware.

### How Cloud Computing Works
Cloud providers operate massive regional data centers packed with bare-metal servers, storage arrays, and high-speed fiber networking. A **hypervisor** and **software-defined networking (SDN)** slice physical servers into isolated virtual machines, containers, and virtual private networks shared safely across tenants (**multi-tenancy**). Through a web console, CLI, or REST API, customers provision and tear down virtual resources in seconds and are metered only for what they consume.

### Service Models (IaaS vs PaaS vs SaaS)

| Model | Full Name | You Manage | Provider Manages | Examples |
| :--- | :--- | :--- | :--- | :--- |
| **IaaS** | Infrastructure as a Service | OS, runtime, middleware, app, data | Physical servers, virtualization, networking | **Google Compute Engine**, AWS EC2 |
| **PaaS** | Platform as a Service | Your application code & config | OS patches, runtime scaling, servers | **Cloud Run / App Engine**, Render, Heroku |
| **SaaS** | Software as a Service | User settings & your data | Everything (infra, runtime, application) | Gmail, Google Docs, Figma |

### Deployment Models
- **Public Cloud:** Shared multi-tenant infrastructure operated by providers like GCP, AWS, or Azure. Lower upfront cost and rapid elasticity.
- **Private Cloud:** Dedicated infrastructure for a single organization (on-premises or isolated hosted). Maximum control, higher capital cost.
- **Hybrid Cloud:** Connects on-premises/private environments with public cloud resources (e.g., keeping sensitive records on-prem while bursting compute workloads to GCP).

### Core Benefits & Real-World Use Cases
- **Benefits:** On-demand self-service, elastic auto-scaling, global low-latency regions, high availability, and pay-per-use cost efficiency.
- **Industry Use Cases:** Web/API hosting, serverless event pipelines, big data analytics (BigQuery), ML model training, disaster recovery backups, and static asset/media CDNs.

---

## 2. Google Cloud Platform (GCP) Fundamentals

### Resource Hierarchy & Organization
GCP organizes resources in a strict parent-child hierarchy so permissions (IAM) and billing inherit cleanly downward:

```text
Organization (company/university domain)
  └── Folders (optional departments/teams)
        └── Projects (isolated billing, APIs, IAM boundary)
              └── Resources (VMs, Buckets, Cloud Run Functions, DBs)
```

### Regions and Zones
- **Region:** A specific geographical area (e.g., `asia-south1` Mumbai, `us-central1` Iowa). Pick regions near users for lower latency and compliance.
- **Zone:** An isolated deployment location *within* a region (e.g., `us-central1-a`, `us-central1-b`). Spreading instances across zones protects against single-datacenter failures.

### Console, Cloud Shell & `gcloud` CLI
- **Google Cloud Console:** Web dashboard at `console.cloud.google.com`. Use the top-left Navigation Menu (`≡`) to jump between **Billing**, **Compute Engine**, **Cloud Storage**, **IAM & Admin**, and **Cloud Run**.
- **Cloud Shell:** Browser-based Debian terminal with `gcloud`, `git`, Python, and Node preinstalled and authenticated to your active account.
- **Billing & Budgets:** Every billable resource belongs to a Project linked to a Billing Account. **Always set a Budget Alert** (e.g., Rs. 100 / \$2) and delete idle VMs/IPs after testing.

---

## 3. Compute Services (Compute Engine vs Cloud Run Functions)

### Virtual Machines & Google Compute Engine (IaaS)
A **Virtual Machine (VM)** emulates a physical computer using a hypervisor, running its own guest OS (e.g., Debian/Ubuntu Linux).
- **Machine Types:** General-purpose shared-core (`e2-micro`, eligible for GCP Always Free tier in `us-west1`, `us-central1`, `us-east1`), balanced (`e2-standard`), compute-optimized (`c2`), memory-optimized (`m2`).
- **SSH Access:** Connect securely via Browser SSH (`SSH` button in Console) or `gcloud compute ssh <vm-name> --zone=<zone>`.
- **Sample VM App:** See [`labs/vm-hello-server.py`](./labs/vm-hello-server.py) for a clean Python HTTP status server you can deploy onto your VM.

### Serverless Computing & Cloud Run Functions (FaaS)
**Serverless** means writing event- or HTTP-driven code without managing VMs, OS updates, or idle servers.
- **Cloud Run Functions:** Single-purpose functions triggered by HTTP requests, Cloud Storage uploads, or Pub/Sub messages. Scales down to zero (no cost when idle) and auto-scales up on traffic spikes.
- **Sample Function:** See [`labs/cloud-run-function/index.js`](./labs/cloud-run-function/index.js).

| Choose **Compute Engine (VM)** when... | Choose **Cloud Run / Cloud Run Functions** when... |
| :--- | :--- |
| You need full OS/kernel control or custom background daemons | You want event-driven HTTP endpoints or webhooks |
| Running long-lived stateful processes or legacy software | Traffic is spiky or mostly idle (scale-to-zero saves money) |

---

## 4. Google Cloud Storage (GCS)

**Google Cloud Storage** stores unstructured data as immutable **objects** (file bytes + metadata) inside globally uniquely named **buckets**.

### Storage Types Comparison

| Storage Type | Structure | Best Used For | GCP Service |
| :--- | :--- | :--- | :--- |
| **Object Storage** | Flat key-value namespace (`bucket/path/file`) via HTTP | Images, backups, static websites, logs, datasets | **Cloud Storage (GCS)** |
| **Block Storage** | Raw fixed-size disk blocks attached to one VM | OS root disks, high-IOPS relational databases | **Persistent Disk** |
| **File Storage** | Hierarchical POSIX shared filesystem (NFS/SMB) | Shared directories accessed by multiple VMs | **Filestore** |

### Permissions & Access Control
- **Uniform Bucket-Level Access (Recommended):** Manages access consistently via IAM policies at the bucket/project level instead of per-object ACLs.
- **Public Access Prevention:** Enabled by default on new buckets to avoid accidental data leaks unless explicitly intended for public static assets.

---

## 5. Identity and Access Management (IAM)

IAM answers one question: **Who** (Principal) can do **What** (Role/Permissions) on **Which Resource** (Project/Bucket/VM)?

- **Authentication (AuthN):** Verifying *who you are* (Google account login, OAuth token, or Service Account key/metadata token).
- **Authorization (AuthZ):** Verifying *what you are allowed to do* (IAM policy check).
- **Roles:**
  - **Basic Roles** (*Owner, Editor, Viewer*): Coarse-grained; avoid in production.
  - **Predefined Roles** (e.g., `roles/storage.objectViewer`, `roles/run.invoker`): Maintained by Google for least-privilege access to specific services.
  - **Custom Roles:** Created manually with an exact list of permissions when predefined roles are still too broad.
- **Service Accounts:** Non-human identities (`<name>@<project-id>.iam.gserviceaccount.com`) used by VMs, Cloud Run services, or CI pipelines to call GCP APIs securely. **Never commit downloaded service account JSON keys to Git.**

---

## 6. Hands-On Manual Checklist (What You Must Execute)

Follow [`labs/gcp-lab-commands.sh`](./labs/gcp-lab-commands.sh) step-by-step inside **Google Cloud Console / Cloud Shell** and save screenshots in `task2/screenshots/`:

1. **Activate GCP Free Trial & Billing Alert:**
   - Enable Free Trial with your debit/credit card.
   - Create project `acm-webtasks-gcp-bal` (or similar unique ID) and set a Budget Alert.
   - *Screenshot 1:* `01-project-and-budget.png`
2. **Cloud Shell Exploration:**
   - Open Cloud Shell and run `gcloud config list` and `gcloud compute regions list`.
   - *Screenshot 2:* `02-cloud-shell.png`
3. **Compute Engine VM + App:**
   - Create an `e2-micro` Debian/Ubuntu VM in `us-central1-a` with HTTP traffic allowed (`http-server` tag).
   - SSH in, copy/run `labs/vm-hello-server.py` on port `80` (with `sudo`) or port `8080` (with firewall rule), and open `http://<EXTERNAL_IP>` in your browser.
   - *Screenshot 3:* `03-compute-engine-vm-running.png`
4. **Cloud Storage Bucket:**
   - Create a globally unique bucket, upload `labs/sample-upload.txt`, list it, and download it via Cloud Shell.
   - *Screenshot 4:* `04-cloud-storage-bucket.png`
5. **IAM & Service Account:**
   - Create service account `acm-reader` and grant **only** `roles/storage.objectViewer` (Storage Object Viewer) to demonstrate least privilege.
   - *Screenshot 5:* `05-iam-service-account.png`
6. **Cloud Run Function:**
   - Upload/deploy `labs/cloud-run-function/` and call its HTTPS trigger URL in your browser or `curl`.
   - *Screenshot 6:* `06-cloud-run-function.png`
7. **Cleanup (CRITICAL):**
   - Run the cleanup commands at the bottom of `labs/gcp-lab-commands.sh` to delete the VM and test resources so your credits are not consumed overnight.
