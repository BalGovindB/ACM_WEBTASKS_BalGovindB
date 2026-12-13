#!/usr/bin/env bash
# Task 2 Hands-On Reference Commands (Run inside Google Cloud Shell)
# Replace <PROJECT_ID> and <UNIQUE_BUCKET_NAME> before running.

set -euo pipefail

PROJECT_ID="acm-webtasks-gcp-bal"
REGION="us-central1"
ZONE="us-central1-a"
VM_NAME="acm-demo-vm"
BUCKET_NAME="acm-task2-bucket-balgovindb-2026"
SA_NAME="acm-storage-reader"

# 1. Inspect configuration & set active project
gcloud config set project "$PROJECT_ID"
gcloud config list
gcloud compute regions list --limit=10

# 2. Enable required GCP APIs
gcloud services enable compute.googleapis.com storage.googleapis.com cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com

# 3. Compute Engine: Create free-tier e2-micro VM with HTTP tag + firewall rule
gcloud compute instances create "$VM_NAME" \
  --zone="$ZONE" \
  --machine-type=e2-micro \
  --image-family=debian-12 \
  --image-project=debian-cloud \
  --tags=http-server

gcloud compute firewall-rules create allow-http-8080 \
  --allow=tcp:8080 \
  --target-tags=http-server \
  --description="Allow demo HTTP server on port 8080"

# Copy vm-hello-server.py to VM and run:
# gcloud compute scp ./vm-hello-server.py "$VM_NAME":~ --zone="$ZONE"
# gcloud compute ssh "$VM_NAME" --zone="$ZONE" --command="python3 ~/vm-hello-server.py"

# 4. Cloud Storage: Create bucket with uniform access + upload/download object
gcloud storage buckets create "gs://$BUCKET_NAME" \
  --location="$REGION" \
  --uniform-bucket-level-access

gcloud storage cp ./sample-upload.txt "gs://$BUCKET_NAME/demo/sample-upload.txt"
gcloud storage ls -l "gs://$BUCKET_NAME/demo/"
gcloud storage cp "gs://$BUCKET_NAME/demo/sample-upload.txt" ./downloaded-sample.txt

# 5. IAM: Create a least-privilege Service Account (Storage Object Viewer only)
gcloud iam service-accounts create "$SA_NAME" \
  --display-name="ACM Storage Reader"

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/storage.objectViewer"

# 6. Cloud Run Function (2nd Gen): Deploy HTTP function
# (Run from inside task2/labs/cloud-run-function/)
gcloud functions deploy acmHello \
  --gen2 \
  --runtime=nodejs20 \
  --region="$REGION" \
  --source=. \
  --entry-point=acmHello \
  --trigger-http \
  --allow-unauthenticated

# 7. CLEANUP AFTER SCREENSHOTS (Stops billing immediately)
# gcloud functions delete acmHello --region="$REGION" --gen2 --quiet
# gcloud compute instances delete "$VM_NAME" --zone="$ZONE" --quiet
# gcloud compute firewall-rules delete allow-http-8080 --quiet
# gcloud storage rm -r "gs://$BUCKET_NAME"
