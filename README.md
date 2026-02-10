# 🔐 Secure Record Management System  
### (RBAC + MFA + Encryption)

A secure, role-based web application designed for managing sensitive citizen records.  
This system demonstrates **core cybersecurity concepts** including:

- Role-Based Access Control (RBAC)
- AES-256 Encryption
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
- AES-256-CBC encryption for files at rest
- Secure in-memory decryption during download

### 4️⃣ Integrity (Hashing)
- SHA-256 hash generated per certificate
- Hash printed on PDF for tamper detection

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

## 🔍 Security Audit Mapping

| Feature | File |
|------|------|
| RBAC | middlewares/rbacMiddleware.js |
| Encryption | utils/cryptoUtils.js |
| MFA | routes/mfaRoutes.js |
| Hashing | registrarRoutes.js |
| Encoding | citizenRoutes.js |

---

## 📜 License

This project is developed strictly for **educational purposes**  
as part of the **Cyber Security Laboratory Evaluation**.
