# VulnTrack v1.0

**VulnTrack** is a web-based Vulnerability Assessment and Penetration Testing (VAPT) management platform built to organize targets, execute security scans, identify vulnerabilities, and generate reports.

## Features

- **Dashboard:** View security assessment statistics and scan summaries.
- **Target Management:** Add and manage assessment targets.
- **Security Scanning:** Execute Nmap and Nuclei scans.
- **Findings Management:** Review and manage discovered vulnerabilities.
- **Service Discovery:** View services identified during assessments.
- **Reports:** Generate scan reports and export them as PDF using the browser's print functionality.
- **Settings:** Monitor backend API and MongoDB connection status.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Icons | Lucide React |
| HTTP Client | Axios |
| Backend | Python, FastAPI |
| Database | MongoDB |
| Database Driver | PyMongo |
| Network Scanner | Nmap |
| Vulnerability Scanner | Nuclei |
| Testing | Pytest |

## Architecture

```text
                 VulnTrack
                     |
          +----------+----------+
          |                     |
       Frontend               Backend
       React + Vite           FastAPI
          |                     |
          |                  API Routes
          |                     |
          |          +----------+----------+
          |          |          |          |
          |        Nmap       Nuclei    MongoDB
          |       Scanner    Scanner    Database
          |          |          |
          +----------+----------+
                 REST API
```

## Project Structure

```text
VulnTrack/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── scanners/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── utils/
│   │
│   ├── tests/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Requirements

Install the following before running VulnTrack:

- Python 3.10 or newer
- Node.js and npm
- MongoDB
- Nmap
- Nuclei

Make sure Nmap and Nuclei are installed and accessible through the system PATH.

## Installation and Setup

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd VulnTrack
```

### 2. Configure MongoDB

Start your local MongoDB service.

The backend uses the following default connection:

```text
mongodb://127.0.0.1:27017
```

The database name is:

```text
vulntrack
```

To use a different MongoDB connection, set the `MONGODB_URL` environment variable.

### 3. Set up the backend

From the project root:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
```

Start the backend:

```powershell
python -m uvicorn backend.app.main:app --reload
```

Backend address:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 4. Set up the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the frontend URL displayed by Vite in your terminal.

The Vite development server proxies `/api` requests to the FastAPI backend at `http://127.0.0.1:8000`.

## Scanner Integration

### Nmap

Nmap is used for network and service discovery during authorized assessments.

### Nuclei

Nuclei is used to identify potential vulnerabilities using its template-based scanning engine.

**Important:** Only scan systems that you own or have explicit authorization to assess. Use VulnTrack in a controlled testing environment.

## API Documentation

FastAPI provides interactive API documentation at:

```text
http://127.0.0.1:8000/docs
```

The application includes API modules for:

- Targets
- Scans
- Findings
- Services
- Reports
- Dashboard
- Settings and health checks

Report endpoints include:

```text
GET /reports/summary
GET /reports/scan/{scan_id}
```

## Testing

### Backend tests

Run from the project root with the virtual environment activated:

```powershell
python -m pytest backend/tests/ -v
```

**Latest verified result:** 
