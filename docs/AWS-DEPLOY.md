# Deploy CJISNest on AWS

Pick **AWS GovCloud (US)** for agencies, or a US commercial region (`us-east-1`, `us-west-2`). CJISNest stores compliance-tracking data, not CJI, but most agencies still prefer GovCloud and an agency-controlled account.

## 1. Web app (static): S3 + CloudFront
```bash
cd web && npm ci && npm run build
aws s3 mb s3://cjisnest-web-<unique>
aws s3 sync dist/ s3://cjisnest-web-<unique>/ --delete
# sw.js and config.js must never be cached:
aws s3 cp dist/sw.js s3://cjisnest-web-<unique>/sw.js --cache-control no-cache
aws s3 cp dist/config.js s3://cjisnest-web-<unique>/config.js --cache-control no-cache
```
Create a CloudFront distribution with the bucket as origin (Origin Access Control), default root `index.html`, an ACM certificate for your domain and TLS 1.2+. HTTPS is required for installing the app.

## 2. Team API (optional): App Runner or ECS Fargate
```bash
cd backend
aws ecr create-repository --repository-name cjisnest-api
docker build -t cjisnest-api .
docker tag cjisnest-api:latest <acct>.dkr.ecr.<region>.amazonaws.com/cjisnest-api:latest
aws ecr get-login-password | docker login --username AWS --password-stdin <acct>.dkr.ecr.<region>.amazonaws.com
docker push <acct>.dkr.ecr.<region>.amazonaws.com/cjisnest-api:latest
```
Service settings: port **8081**, health check `/api/health`, environment:
- `CJISNEST_API_KEY` – a long random secret (store it in Secrets Manager)
- `CORS_ORIGINS` – your web URL, e.g. `https://cjisnest.your-agency.gov`
- `CJISNEST_DATA_DIR` – a persistent path (EFS volume on ECS), e.g. `/data`

(App Runner has no persistent disk. Use ECS Fargate + EFS, or replace `WorkspaceStore` with RDS PostgreSQL / DynamoDB.)

## 3. Connect them
Edit `config.js` in the bucket: `window.CJISNEST_CONFIG = { apiUrl: "https://<api-domain>" };`. Users enter the API key once in **Settings → Server sync**.

## Hardening checklist
- AWS WAF on CloudFront and the API, restricted to agency IP ranges if possible
- CloudTrail + CloudWatch alarms on `/api/health`
- Enable S3/EFS encryption with KMS keys the agency controls
- Typical pilot cost: about $15–40/month

**AWS deployment add-on buyers:** reply to your Gumroad receipt with access to a dedicated IAM user (or a GovCloud account role) and your preferred domain. It's done within 3 business days.
