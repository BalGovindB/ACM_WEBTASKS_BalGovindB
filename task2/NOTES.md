# Task 2 Notes — Google Cloud Platform (GCP)

## Architecture & Study Decisions
- **Always-Free / Low-Cost Boundaries:** Targeted `e2-micro` in `us-central1-a` and Cloud Run Functions Gen 2 (`--allow-unauthenticated` only for the harmless greeting demo) plus an explicit cleanup block at the end of `gcp-lab-commands.sh` so free-trial credits are preserved.
- **Uniform Bucket-Level Access:** Preferred over legacy per-object ACLs because it evaluates access strictly through IAM policies, making security audits straightforward.
- **No Downloaded Service Account Keys:** Demonstrated creating a Service Account and binding `roles/storage.objectViewer` without exporting JSON private keys—matching GCP's recommended security practice.

## Common Gotchas & Solutions
1. **VM unreachable on port 8080 even though server is running:**
   - *Cause:* GCP VPC firewall blocks custom ports by default unless a firewall rule matches the instance's network tag (`http-server`).
   - *Fix:* Add a VPC ingress rule allowing `tcp:8080` for target tag `http-server`.
2. **Bucket creation fails with "Bucket name already exists":**
   - *Cause:* Cloud Storage bucket names are globally unique across all GCP customers worldwide.
   - *Fix:* Append your roll/name suffix (e.g., `acm-task2-bucket-balgovindb-2026`).
3. **Cloud Functions Gen 2 deploy asks to enable extra APIs:**
   - *Cause:* Gen 2 functions use Cloud Run and Cloud Build underneath.
   - *Fix:* Enable `cloudfunctions.googleapis.com`, `run.googleapis.com`, and `cloudbuild.googleapis.com` first.

## Interview Q&A Cheat Sheet

1. **Q: What is the difference between IaaS, PaaS, and SaaS in GCP?**
   - **A:** Compute Engine is **IaaS** (you manage the OS, packages, and app). Cloud Run / App Engine is **PaaS** (you bring code/container; Google manages OS patching and scaling). Google Workspace / Gmail is **SaaS** (ready-to-use software).
2. **Q: Why do Regions and Zones matter when launching a VM?**
   - **A:** A Region is a geographic area (controls latency to users and legal data residency). Zones are isolated physical datacenters inside a region; placing instances across multiple zones prevents one power/network outage from taking down your app.
3. **Q: Compare Object Storage, Block Storage, and File Storage.**
   - **A:** **Object storage (Cloud Storage)** stores flat files + metadata over HTTP—best for uploads, backups, and static assets. **Block storage (Persistent Disk)** acts like a raw hard drive attached to a VM—best for OS disks and databases. **File storage (Filestore)** provides shared folders over NFS for multiple VMs simultaneously.
4. **Q: What is the difference between Authentication and Authorization, and why use a Service Account?**
   - **A:** Authentication proves *identity* (who you are); Authorization checks *permissions* (what actions you can perform). A Service Account represents an application/VM rather than a human so you can assign it minimal predefined IAM roles (e.g., `roles/storage.objectViewer`) following the Principle of Least Privilege.
5. **Q: When would you choose Compute Engine over Cloud Run Functions?**
   - **A:** Choose Compute Engine when you need full OS customization, persistent sockets/daemons, or steady 24/7 compute. Choose Cloud Run Functions for bursty HTTP webhooks or background events where scaling to zero saves cost.
