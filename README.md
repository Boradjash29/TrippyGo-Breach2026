# TrippyGo — AI-Powered Travel Intelligence

TrippyGo is a next-generation travel platform designed for the modern explorer. It combines high-fashion "Noir" aesthetics with deep travel intelligence to help you plan, connect, and explore with precision.

![TrippyGo Noir Interface](https://raw.githubusercontent.com/Boradjash29/TrippyGo-Breach2026/main/client/public/preview.png)

## 🌑 The Noir Experience
The platform features an **Ultra-Minimalist Noir** theme—a high-contrast, black-and-white aesthetic that prioritizes content and clarity. Every pixel is curated to provide a premium, editorial feel that stands apart from traditional travel apps.

## 🚀 Key Features

### 🧠 AI Journey Planner
The core of TrippyGo. A centered, search-focused landing page leads into an intelligent conversational flow that extracts your travel preferences and generates data-driven itineraries.
- **Search Engine Landing**: A minimal, centered interface for immediate inquiry.
- **Intelligent Extraction**: Seamlessly gathers destination, dates, budget, and categories via a conversational AI.
- **Precision Itineraries**: Powered by a Python/FastAPI backend utilizing advanced travel datasets.

### 🌐 SoloConnect
A dedicated social engine for solo travelers to find match-minded partners for their next adventure.
- **Smart Matching**: Connect based on destination and travel style.
- **Noir Social Feed**: A high-contrast feed for planning and collaboration.

### 🍱 Creator Dashboard
Tools for travel influencers and curators to build and share their own premium guides.

---

## 🛠 Tech Stack

TrippyGo is built as a highly performant, distributed system:

- **Frontend**: [React.js](https://reactjs.org/) + [Vite](https://vitejs.dev/) + [Tailwind CSS](https://tailwindcss.com/)
- **Core API**: [Node.js](https://nodejs.org/) & Express
- **Intelligence Engine**: [Python](https://www.python.org/) & [FastAPI](https://fastapi.tiangolo.com/)
- **State Management**: React Hooks & Context API
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 💻 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- Python (3.9+)
- npm or yarn

### 2. Installation & Setup

#### **Clone the Repository**
```bash
git clone https://github.com/Boradjash29/TrippyGo-Breach2026.git
cd TrippyGo-main
```

#### **Run the Frontend (Client)**
```bash
cd client
npm install
npm run dev
```

#### **Run the Core Server (Node.js)**
```bash
cd server
npm install
npm run dev
```

#### **Run the AI Engine (Python)**
```bash
cd fastapi
python -m venv venv
# Windows
.\venv\Scripts\activate
# Unix
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --port 8000 --reload
```

---

## 🎨 Design Philosophy
*"Precision is the ultimate luxury."*

TrippyGo follows a strict "Ultra-Noir" design system:
- **Background**: `#FFFFFF` (Pure White)
- **Primary**: `#111111` (Deep Black)
- **Typography**: Editorial hierarchy with sharp, bold headings.
- **Spacing**: Expansive, allowing the layout to breathe.

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

Developed with 🖤 by the TrippyGo Team.
