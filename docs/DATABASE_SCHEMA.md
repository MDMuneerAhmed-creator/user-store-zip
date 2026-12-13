# User Store — Complete Database Schema Architecture (Phase 2B)

**Database System**: PostgreSQL 16+  
**ORM / Tooling**: Prisma 7 / Prisma Client  
**Monetary Representation**: Integer Paise (`_paise` suffix) across separate government fees, store assistance fees, API costs, and customer payable amounts.  
**Security Standard**: Encrypted sensitive fields (`credentials_encrypted`), hashed passwords (`password_hash`), session and token hashes. Zero plaintext secrets.

---

## 1. Domain Model Overview (11 Functional Domains)

### 1. Authentication & Users
- **`User`**: Core user accounts (citizens and staff). Stores secure `password_hash`, contact details, email verification status, and active flags.
- **`Role`**: Access control roles (e.g. `ADMIN`, `STAFF`, `CUSTOMER`).
- **`UserRole`**: Many-to-many relationship mapping users to security roles.
- **`Session`**: Active user sessions tracked via secure token hashes, IP addresses, user agents, and expiry timestamps.
- **`PasswordResetToken`**: Time-limited password reset tokens with hash storage and usage tracking.

### 2. Catalogue (Preserving Legacy Identifiers)
- **`ServiceCategory`**: High-level grouping of services (CSC, RTO, ID Cards, Printing, Card/PDF, Banking, Agriculture, Tracking).
- **`Service`**: Individual services (e.g. Income Certificate, DL Renewal) with processing modes (`MANUAL`, `AUTOMATIC_API`, `AUTOMATIC_LOCAL`, `HYBRID`, `DISABLED`), pricing text, verification status, and required documents.
- **`ServiceAlias`**: Alternative names and slugs for unified search and redirects.
- **`OfficialPortal`**: Audited government portal registry (`VERIFIED_WORKING`, `VERIFIED_RESTRICTED`).

### 3. Dynamic Forms
- **`ServiceForm`**: Form definition container linked to a service.
- **`ServiceFormVersion`**: Versioned form schemas (`version_number`, `schema_json`) ensuring historical submissions retain exact original field definitions.
- **`ServiceFormField`**: Individual form inputs (`field_name`, `field_label`, `field_type`, validation rules, sort order).
- **`ServiceFormFieldOption`**: Selectable options for dropdown/radio form fields.

### 4. Pricing (Separate Fees & Integer Paise)
- **`ServicePrice`**: Active pricing breakdown for services storing integer paise: `government_fee_paise`, `store_fee_paise`, `api_cost_paise`, and `total_customer_paise`.
- **`ServicePriceHistory`**: Immutable audit snapshot of price changes (`change_reason`, `changed_by_user_id`, timestamps).

### 5. Applications (Strict Status / Payment Separation)
- **`ServiceApplication`**: Citizen service applications (`application_number`, applicant summary, status lifecycle: `submitted`, `under_review`, `waiting_documents`, `in_progress`, `completed`, `rejected`, `cancelled`). Separates application status from payment status.
- **`ApplicationFieldResponse`**: Stored user responses for dynamic form fields.
- **`ApplicationDocument`**: Uploaded document metadata (`encrypted_storage_path`, mime type, file size).
- **`ApplicationStatusHistory`**: Audit trail of application state transitions.

### 6. Payments
- **`PaymentTransaction`**: Financial transactions linked to applications or product orders (`amount_paise`, provider order/payment IDs, status: `created`, `pending`, `success`, `failed`, `refunded`).
- **`PaymentAttempt`**: Detailed provider response logs for payment retries.
- **`PaymentWebhookEvent`**: Raw incoming payment gateway webhook logs (`event_id`, payload JSON, processing status).
- **`Refund`**: Refund tracking (`refund_amount_paise`, reason, status).

### 7. Products & E-Commerce
- **`ProductCategory`**: E-commerce category grouping (Stationery, Electronics, Digital Services).
- **`Product`**: Physical and digital retail items (`sku`, `price_paise`, stock quantity).
- **`ProductImage`**: Product gallery images with sort order and primary designation.
- **`InventoryMovement`**: Audit log of stock changes (`sale`, `restock`, `adjustment`, `return`).
- **`ProductOrder`**: Customer retail orders (`total_amount_paise`, status).
- **`ProductOrderItem`**: Line items per order (`quantity`, `unit_price_paise`, subtotal).

### 8. API Integrations
- **`ApiProvider`**: External government or third-party API providers (`provider_code`, billing model: `PREPAID_WALLET`, `PAY_PER_REQUEST`, `POSTPAID`, `SUBSCRIPTION`, wallet balance in paise, encrypted credentials).
- **`ServiceProviderMapping`**: Mapping local services to external API endpoint codes and configuration.
- **`ApiUsageRecord`**: Log of API requests (`request_payload_hash`, response status, cost in paise, execution time in ms).

### 9. Background Processing
- **`ProcessingJob`**: Queue for asynchronous tasks (`job_type`, payload JSON, status: `queued`, `processing`, `completed`, `failed`, attempt counters, max attempts, last error).

### 10. Support & Notifications
- **`SupportTicket`**: Customer support inquiries (`subject`, category, priority, status).
- **`SupportMessage`**: Conversation messages per ticket (differentiating staff replies).
- **`Notification`**: In-app user notifications (`title`, message, read status).

### 11. Administration & Auditing
- **`AuditLog`**: System-wide administrative audit trail (`action`, entity type, entity ID, old/new values JSON, IP address).
- **`BusinessSetting`**: Key-value dynamic configuration store for operational settings (`setting_key`, setting value JSON).

---

## 2. Mermaid Entity Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o{ UserRole : has
    Role ||--o{ UserRole : assigned_to
    User ||--o{ Session : opens
    User ||--o{ PasswordResetToken : requests
    User ||--o{ SupportTicket : creates
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : performs
    User ||--o{ ServicePriceHistory : authorizes

    ServiceCategory ||--o{ Service : contains
    Service ||--o{ ServiceAlias : has
    Service ||--o{ ServiceForm : has
    Service ||--o{ ServicePrice : has
    Service ||--o{ ServicePriceHistory : tracks
    Service ||--o{ ServiceApplication : receives
    Service ||--o{ ServiceProviderMapping : maps
    Service ||--o{ ApiUsageRecord : incurs

    ServiceForm ||--o{ ServiceFormVersion : has
    ServiceFormVersion ||--o{ ServiceFormField : contains
    ServiceFormVersion ||--o{ ServiceApplication : references
    ServiceFormField ||--o{ ServiceFormFieldOption : has
    ServiceFormField ||--o{ ApplicationFieldResponse : records

    ServiceApplication ||--o{ ApplicationFieldResponse : contains
    ServiceApplication ||--o{ ApplicationDocument : attaches
    ServiceApplication ||--o{ ApplicationStatusHistory : transitions
    ServiceApplication ||--o{ PaymentTransaction : bills
    ServiceApplication ||--o{ ApiUsageRecord : triggers

    PaymentTransaction ||--o{ PaymentAttempt : attempts
    PaymentTransaction ||--o{ Refund : refunds
    PaymentTransaction }o--o{ ProductOrder : fulfills

    ProductCategory ||--o{ Product : groups
    Product ||--o{ ProductImage : gallery
    Product ||--o{ InventoryMovement : logs
    Product ||--o{ ProductOrderItem : ordered_in
    ProductOrder ||--o{ ProductOrderItem : contains

    ApiProvider ||--o{ ServiceProviderMapping : provides
    ApiProvider ||--o{ ApiUsageRecord : charges

    SupportTicket ||--o{ SupportMessage : contains
```

---

## 3. Key Constraints & Design Principles

1. **Monetary Precision**: All currency values are stored as integer paise (`_paise`) to prevent floating-point rounding errors. Fees are strictly separated into government fees, store assistance fees, API costs, and customer payable amounts.
2. **Strict Separation of Concerns**: Application operational status (`ServiceApplication.status`) and payment settlement status (`PaymentTransaction.status`) are completely independent.
3. **Form Versioning**: Dynamic forms are versioned (`ServiceFormVersion` + `schema_json`), ensuring that historical applications co-exist with updated form requirements without data corruption.
4. **Security & Cryptography**: Plaintext passwords, API keys, and sensitive payment tokens are strictly disallowed; hashed or encrypted variants (`password_hash`, `credentials_encrypted`, `token_hash`) are enforced at the database level.
5. **No Preview Mode Disruption**: The existing static catalogue and EJS rendering layer remain fully functional for Google AI Studio previews. Production environments connect directly to PostgreSQL via Prisma Client.
