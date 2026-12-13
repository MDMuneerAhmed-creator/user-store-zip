# Justin CSC + Cyber Cafe + E-commerce Portal

Django starter project for a Cyber Cafe / CSC service-request portal with a small
online store. This is a **starter foundation**, not a production-ready payment or
government-service integration.

## Included modules

- `core`: homepage and shared site configuration
- `accounts`: Django authentication foundation
- `store`: product catalogue, categories, cart/order foundations
- `services`: CSC, RTO, banking and agriculture service catalogue and applications
- `payments`: payment transaction records and webhook placeholder

## Requirements

- Python 3.11+
- pip
- (Recommended for production) PostgreSQL, HTTPS, a supported payment gateway account,
  and authorized API access for any third-party/government service integrations.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Open:
- Website: http://127.0.0.1:8000/
- Admin: http://127.0.0.1:8000/admin/

## First development milestone

1. Review the homepage and admin.
2. Add service categories and services from Django admin.
3. Add products and categories from Django admin.
4. Build customer-facing application and checkout screens.
5. Integrate a payment provider only after merchant/KYC credentials are ready.
6. Integrate CSC/RTO/banking services only where the client has documented authorization
   and supported API access. Otherwise, use application submission + staff processing.

## Important

- No live payment is processed by this starter.
- No government, CSC, RTO or banking portal is connected.
- Never collect banking passwords, OTPs, card PINs or other authentication secrets.
- Store only the minimum documents needed, restrict staff access, and define a retention policy.
- Before launch, add validation, permissions, audit logs, tests, backups, rate limits,
  privacy notice, terms, and production security settings.
