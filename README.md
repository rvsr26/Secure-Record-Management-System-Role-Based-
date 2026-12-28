# 🔐 Secure Record Management System  
### (RBAC + MFA + Encryption)

A secure, role-based web application designed for managing sensitive citizen records.  
This system demonstrates **core cybersecurity concepts** including:

- Role-Based Access Control (RBAC)
- Authenticated AES-256-GCM encryption for new files, with an explicit legacy AES-256-CBC read path
- Multi-Factor Authentication (MFA)
- Digital Integrity Hashing

---

## 📘 Academic Context

**Course:** 23CSE313 – Foundations of Cyber Security  
**Type:** Lab Evaluation Project  

**Objective:**  
To design and implement a real-world application that integrates:
- Authentication  
- Authorization  
- Encryption  
- Hashing  
- Encoding  

---

## 🛡️ Key Security Features

### 1️⃣ Authentication & MFA
- Secure login using **bcrypt password hashing**
- TOTP-based MFA using **Google Authenticator**
- QR code provisioning for MFA setup

### 2️⃣ Authorization (RBAC)

| Role | Capabilities |
|----|----|
| Citizen | Request & view own records |
| Registrar | Approve requests & issue records |
| Admin | Manage users & audit logs |

RBAC is enforced using Express middleware.

### 3️⃣ Encryption (Confidentiality)
- New uploads use AES-256-GCM with a per-file random nonce and stored authentication tag.
- Existing AES-256-CBC records remain readable only when the original legacy key is explicitly configured.
- Encryption keys are supplied through environment variables and are never hard-coded.
- Files are downloaded through an authenticated, ownership-checked endpoint; the uploads directory is not served publicly.

### 4️⃣ Integrity (Hashing)
- SHA-256 checksum generated for each certificate and printed on the PDF. This is an unkeyed checksum, not a digital signature or proof of authenticity.

### 5️⃣ Encoding
- Base64 encoding for sensitive request data
- QR codes for MFA secret exchange

---

## 🛠️ Technology Stack

**Frontend:** HTML, CSS, JavaScript  
**Backend:** Node.js, Express.js  
**Database:** MongoDB (Mongoose)

### Security Libraries
- bcryptjs
- crypto
- speakeasy
- qrcode
- pdfkit / pdf-lib

---

## 🚀 Installation & Setup

### Prerequisites
- Node.js
- MongoDB (local or Atlas)

### Clone Repository
```bash
git clone https://github.com/rvsr26/Secure-Record-Management-System-Role-Based-.git
cd Secure-Record-Management-System-Role-Based-
```

### Install Dependencies
```bash
cd backend
npm install
```

### Configure encryption keys

Generate independent 32-byte keys and store them in your local environment or secret manager:

```bash
openssl rand -base64 32  # FILE_ENCRYPTION_KEY
openssl rand -base64 32  # FILE_INTEGRITY_HMAC_KEY
```

Set both values in `backend/.env` (see `backend/.env.example`). For records created before the AES-GCM migration, set `LEGACY_FILE_SECRET` to the exact original 32-byte legacy key until those records have been re-encrypted. Never commit `.env` files.

### Run Server
```bash
npm start
```

Server runs on: http://localhost:5000

---

## 📖 Usage Guide

### 👤 Citizen
- Login & enable MFA
- Submit service request
- Download approved encrypted PDF

### 🧑‍⚖️ Registrar
- View requests
- Approve & issue certificates
- PDFs generated with digital hash

### 👑 Admin
- Manage users
- Assign roles
- View audit logs

---

## 🧪 Cryptography Tests

Run the built-in Node.js tests from `backend/`:

```bash
npm test
```

The tests cover AES-GCM round trips, tamper detection, and the legacy CBC read path.

## 🔍 Security Audit Mapping

| Feature | File |
|------|------|
| RBAC | middlewares/rbacMiddleware.js |
| Encryption | utils/cryptoUtils.js |
| MFA | routes/mfaRoutes.js |
| Hashing | registrarRoutes.js |
| Encoding | citizenRoutes.js |
