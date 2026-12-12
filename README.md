
# AI Career Guidance Chatbot

An AI-powered Career Guidance Chatbot that helps students explore career opportunities, identify required skills, and create personalized learning roadmaps.

## Features

- AI-powered career guidance and recommendations
- Interactive chatbot with conversation context
- Personalized learning roadmaps
- Career and skill suggestions
- Chat history management
- Learning resources and course recommendations
- User authentication and profile management

## Technologies Used

### Frontend
- React.js
- JavaScript
- HTML
- CSS

### Backend
- Python
- FastAPI
- REST API

### AI Integration
- Ollama
- Large Language Models (LLMs)

### Database
- SQLite

## Project Structure

career-guidance/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── db.py
│   └── routes/
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
├── .gitignore
└── README.md

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/ThanmaisreeKarneti/AI-Career-Guidance-Chatbot.git
cd AI-Career-Guidance-Chatbot
```

### 2. Backend setup

```bash
cd backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn main:app --reload
```

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm start
```

## Project Objective

The main objective of this project is to help students make informed career decisions through AI-based guidance, personalized learning suggestions, and structured career roadmaps.

## Author

Thanmaisree Karneti

Computer Science and Engineering
