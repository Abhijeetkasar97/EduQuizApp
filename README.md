# 🎮 EduQuizApp – AI-Powered Gamified Learning Platform

**Discover. Learn. Play. Improve.**

EduQuizApp is an interactive, AI-powered educational platform designed to make learning more engaging, personalized, and rewarding.

It combines interactive quizzes, gamification, vocabulary learning, student performance tracking, administrative quiz management, and AI-powered educational assistance into one learning experience.

Built with **React.js, Node.js, Express.js, MongoDB, JWT Authentication, and Google Gemini AI**, EduQuizApp aims to help learners practice technical and academic concepts, evaluate their knowledge, and continuously improve their skills.

**Discovered, Designed & Developed independently by Abhijeet Kasar.**

---

## 🌐 Live Application

- **Live Demo:** https://educationquizzapp.netlify.app/
- **GitHub Repository:** https://github.com/Abhijeetkasar97/EduQuizApp

---

## 🎯 Project Objectives

The primary objective of EduQuizApp is to transform traditional learning into an interactive and engaging experience.

The platform focuses on:

- Making education interactive through gamified quizzes.
- Helping students evaluate their knowledge.
- Providing immediate feedback and explanations.
- Supporting AI-assisted learning.
- Tracking student progress and performance.
- Encouraging continuous learning through achievements and rewards.
- Providing administrative quiz management.
- Offering vocabulary-building activities.

---

## ✨ Core Features

### 1. Interactive Quiz System

An interactive quiz experience with dynamic question retrieval, timed challenges, scoring, and performance feedback.

**Features:**
- Multiple quiz categories.
- Easy, medium, and hard difficulty levels.
- Dynamic question retrieval and generation.
- Ten-question sessions in the category-based quiz flow.
- Thirty-second timer per question in the category-based quiz flow.
- Automatic score calculation.
- Correct-answer validation.
- Instant answer feedback.
- Question explanations.
- Quiz completion and result summaries.
- Fallback questions when external or AI-generated content is unavailable.

**Workflow:**

1. Student selects a quiz category.
2. Student chooses difficulty.
3. React frontend requests questions from the backend.
4. Express backend attempts to retrieve suitable questions.
5. Gemini AI can generate questions when needed and available.
6. Local question banks provide fallback content.
7. Student answers questions.
8. Application calculates the score.
9. Results and explanations are displayed.
10. Progress can be recorded through the application.

### 2. AI-Powered Quiz Generation

Google Gemini AI is integrated through the Node.js backend using Google's Gen AI SDK.

**Capabilities:**
- Generate educational multiple-choice questions.
- Support different difficulty levels.
- Generate structured JSON question responses.
- Provide educational explanations.
- Assist with personalized learning.
- Support AI-powered educational conversations.

**Configured Gemini models:**
- `gemini-3-flash-preview`
- `gemini-flash-lite-latest`
- `gemini-3.1-flash-lite-preview`

The backend includes model selection, response validation, timeout handling, and error classification.

### 3. QuizAPI.io Integration

The backend integrates with QuizAPI.io to retrieve available quiz information and questions.

**Capabilities:**
- Server-side API authentication.
- Quiz listing and metadata retrieval.
- Category-based matching.
- Difficulty-based question filtering.
- Question normalization.
- AI and local fallback handling.

API credentials are maintained on the backend rather than exposed in frontend code.

### 4. Gamification & Rewards

Gamification makes learning more engaging and encourages students to practice consistently.

**Features include:**
- Achievement badges.
- Points and rewards.
- Learning progress.
- Level-up animations.
- Achievement notifications.
- Performance feedback.
- Visual learning indicators.

### 5. Student Dashboard

A central interface for accessing learning activities and student information.

**Features:**
- Student profile.
- Quiz activity.
- Performance reports.
- Learning progress.
- Quiz history.
- Points and achievements.
- Access to learning activities.

### 6. Leaderboards & Performance Tracking

The platform includes leaderboard and student progress functionality.

**Features:**
- Student ranking.
- Competitive learning experience.
- Progress visualization.
- Performance comparisons.
- Interactive reports.
- Student performance monitoring.

### 7. Vocabulary Learning Game

An interactive vocabulary activity designed to improve word knowledge and language skills.

**Features:**
- Dynamic word discovery.
- Vocabulary practice.
- Word meanings and explanations.
- Duplicate-word prevention through backend storage.
- MongoDB-backed vocabulary persistence.
- Local fallback vocabulary when the remote operation is unavailable.

### 8. Authentication & Authorization

The application uses a Node.js backend authentication architecture with JWT-based authorization.

**Features:**
- User authentication.
- JWT-based protected API requests.
- Token-based session access.
- Student account access.
- Administrator access controls.
- Protected backend routes.

The frontend stores its authentication token using the `eduquiz_token` local storage key.

### 9. Admin Panel & Quiz Management

The administration interface provides functionality for managing quiz content.

**Features:**
- Admin login interface.
- Admin dashboard.
- Quiz creation and editing.
- Managed quiz question retrieval.
- Question updates.
- Quiz result access.
- Protected administrative API operations.

### 10. AI-Generated Reports

AI-assisted reporting functionality provides educational insights based on student progress data.

**Features:**
- AI-assisted report generation.
- Student progress retrieval.
- Educational performance insights.
- Structured learning feedback.

---

## 🧠 AI Quiz Generation Architecture

The category-based quiz system communicates with the backend rather than exposing external API credentials in the browser.

```text
                 React Frontend
                       |
                       v
                Quiz Selection
                       |
                       v
                Express Backend
                       |
                       v
                POST /api/ai/quiz
                       |
             +---------+---------+
             |                   |
             v                   v
          QuizAPI.io          Gemini AI
             |                   |
             v                   v
       Retrieve suitable    Generate missing
          questions            questions
             |                   |
             +---------+---------+
                       |
                       v
                Local Fallback
                Question Bank
                       |
                       v
                Question Response
                       |
                       v
                  React Quiz UI
                       |
                       v
                Answer Validation
                       |
                       v
                 Score Calculation
                       |
                       v
                  Quiz Results
                       |
                       v
                Student Progress
```

**Provider priority:**

1. QuizAPI.io – retrieve suitable external questions.
2. Gemini AI – generate missing questions when available.
3. Local fallback bank – fill remaining questions.

Provider availability depends on API credentials, quotas, category coverage, and external service availability.

---

## 🏗️ Application Architecture

EduQuizApp follows a frontend-backend architecture.

```text
                    EduQuizApp
                        |
             +----------+----------+
             |                     |
             v                     v
       React Frontend        Node.js Backend
         Vite + React          Express.js
             |                     |
             |              +------+------+
             |              |      |      |
             v              v      v      v
        Axios/API         MongoDB Gemini QuizAPI
             |             |       AI      |
             |             |               |
             +-------------+---------------+
                           |
                           v
                     API Responses
                           |
                           v
                    React Interface
```

### Frontend Responsibilities

- User interface and navigation.
- Authentication screens.
- Quiz interactions.
- Student dashboard.
- Admin interface.
- Vocabulary game.
- Result and progress visualization.
- Backend API communication.

### Backend Responsibilities

- REST API endpoints.
- Authentication and JWT authorization.
- MongoDB database operations.
- AI-powered content generation.
- Gemini model communication.
- External quiz provider communication.
- Quiz response processing.
- API validation and error handling.
- Rate limiting and server-side security.

### Database Responsibilities

MongoDB is used for persistent application data, including supported user, quiz, and vocabulary workflows.

Mongoose provides schema-based data modeling and database interaction.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend Framework | React.js 18 |
| Build Tool | Vite 7 |
| Language | JavaScript |
| Styling | Tailwind CSS |
| Routing | React Router DOM |
| HTTP Client | Axios |
| Animations | Framer Motion |
| Data Visualization | Recharts |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcrypt |
| AI SDK | Google Gen AI SDK |
| AI Models | Google Gemini |
| Quiz Provider | QuizAPI.io |
| Configuration | dotenv |
| API Security | CORS, express-rate-limit |
| Version Control | Git and GitHub |
| Frontend Deployment | Netlify |

---

## 📁 Project Structure

The application uses separate frontend and backend directories.

```text
EduQuizApp/
│
├── backend/
│   │
│   ├── config/
│   │   ├── db.js
│   │   └── aiConfig.js
│   │
│   ├── controllers/
│   │   ├── aiController.js
│   │   └── vocabularyController.js
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorHandler.js
│   │
│   ├── models/
│   │   └── VocabularyWord.js
│   │
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   └── vocabularyRoutes.js
│   │
│   ├── services/
│   │   ├── geminiService.js
│   │   └── quizApiService.js
│   │
│   ├── tests/
│   │
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── public/
│
├── src/
│   │
│   ├── components/
│   │   ├── AdminLogin.jsx
│   │   ├── AdminPanel.jsx
│   │   ├── AdminQuizEditor.jsx
│   │   ├── AiGenReport.jsx
│   │   ├── AuthForm.jsx
│   │   ├── FetchWord.js
│   │   ├── LandingPage.jsx
│   │   ├── Navbar.jsx
│   │   ├── Profile.jsx
│   │   ├── ProgressReport.jsx
│   │   ├── Quiz.jsx
│   │   ├── QuizGame.jsx
│   │   ├── QuizResults.jsx
│   │   ├── StudentDashboard.jsx
│   │   └── VocabluryGame.jsx
│   │
│   ├── services/
│   │   └── generateContent.js
│   │
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
│
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── README.md
```

*Note: This is a representative structure. Additional files, routes, models, and components may exist in the repository.*

---

## 🔌 Backend API Documentation

### AI Routes

Base path: `/api/ai`

| Endpoint | Method | Purpose |
|---|---|---|
| `/health` | GET | Check backend AI provider configuration |
| `/generate` | POST | Generate AI educational content |
| `/chat` | POST | AI educational conversation |
| `/quiz` | POST | Retrieve or generate quiz questions |

### Vocabulary Routes

Base path: `/api/vocabulary`

| Endpoint | Method | Authentication | Purpose |
|---|---|---|---|
| `/words` | GET | JWT | Retrieve existing vocabulary words |
| `/words` | POST | JWT | Save a vocabulary word |

### Student Progress

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/users/me/progress` | GET | Retrieve authenticated student progress and quiz history |

### Managed Quiz Routes

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/managed-quizzes/:id/questions` | GET | Retrieve managed quiz questions |
| `/api/managed-quizzes/:id/questions` | PUT | Update managed quiz questions |
| `/api/managed-quizzes/:id/results` | GET | Retrieve quiz results |

Protected routes require a valid JWT access token.

### Example Quiz Request

```json
{
  "category": "Linux",
  "difficulty": "easy",
  "count": 5,
  "preferAI": false
}
```

### Example Quiz Response

```json
{
  "success": true,
  "source": "quizapi+gemini",
  "sourceBreakdown": {
    "quizapi": 3,
    "gemini": 2,
    "fallback": 0
  },
  "category": "Linux",
  "difficulty": "easy",
  "requestedCount": 5,
  "returnedCount": 5,
  "questions": []
}
```

*Example response structure only. Actual provider breakdown and question content depend on availability.*

---

## ⚙️ Installation & Local Setup

### Prerequisites

Install:

- Node.js (Node.js 22 recommended).
- npm.
- Git.
- MongoDB database (local or MongoDB Atlas).
- Google Gemini API key.
- QuizAPI.io API key.

### Step 1: Clone the repository

```bash
git clone https://github.com/Abhijeetkasar97/EduQuizApp.git
```

```bash
cd EduQuizApp
```

### Step 2: Install frontend dependencies

```bash
npm install
```

### Step 3: Configure frontend environment

Create a `.env` file in the project root.

```env
VITE_API_URL=http://localhost:5000
```

### Step 4: Configure backend environment

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
QUIZ_API_KEY=your_quizapi_key
```

Use the exact environment variable names required by the backend configuration. Never commit actual credentials.

### Step 5: Start the backend

From the backend directory:

```bash
npm run dev
```

Backend address:

```text
http://localhost:5000
```

### Step 6: Start the frontend

Open another terminal and navigate to the project root:

```bash
cd EduQuizApp
```

Start Vite:

```bash
npm run dev
```

Open the local frontend URL displayed in the terminal, normally:

```text
http://localhost:5173
```

Keep both frontend and backend running during local development.

---

## 📦 Available Commands

### Frontend

Run commands from the project root.

| Command | Description |
|---|---|
| `npm install` | Install frontend dependencies |
| `npm run dev` | Start Vite development server |
| `npm run build` | Generate production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint checks |

### Backend

Run commands from the `backend` directory.

| Command | Description |
|---|---|
| `npm install` | Install backend dependencies |
| `npm run dev` | Start development server |
| `npm start` | Start production server |
| `npm test` | Run backend tests |

---

## 🚀 Production Build & Deployment

### Build frontend

```bash
npm run build
```

Vite generates optimized production files inside:

```text
dist/
```

### Preview production build

```bash
npm run preview
```

### Deployment considerations

The frontend live demo is hosted on Netlify.

For a complete production deployment:

1. Deploy the React frontend.
2. Deploy the Express backend to a Node.js-compatible hosting provider.
3. Configure the production MongoDB connection.
4. Add backend environment variables through the hosting provider's secure environment settings.
5. Configure frontend `VITE_API_URL` to point to the deployed backend.
6. Configure CORS to allow the frontend domain.
7. Verify authentication, database access, and external API connectivity.

The frontend and backend must both be deployed and configured correctly for all integrated features to work in production.

---

## 🔐 Security & Configuration

Security considerations:

- Store Gemini API credentials on the backend.
- Store QuizAPI.io credentials on the backend.
- Never commit `.env` files.
- Use JWT authentication for protected routes.
- Store password hashes rather than plain-text passwords.
- Validate incoming API requests.
- Configure CORS appropriately.
- Apply API rate limiting.
- Avoid exposing private credentials in client-side JavaScript.
- Use secure environment variables in production.
- Protect administrative endpoints with authorization checks.

---

## 🧪 Testing & Build Verification

The project includes frontend build and backend integration workflows.

### Frontend build

```bash
npm run build
```

### Backend tests

```bash
npm test
```

### AI health check

```http
GET http://localhost:5000/api/ai/health
```

### AI quiz endpoint

```http
POST http://localhost:5000/api/ai/quiz
```

The following have been verified during development:

- Frontend production build completed successfully.
- MongoDB backend connection established.
- AI health endpoint responded successfully.
- Gemini educational content generation tested.
- Gemini chat functionality tested.
- AI quiz endpoint tested with provider fallback behavior.
- Several frontend components migrated to backend API communication.

External provider availability, full application workflows, and production deployment should be verified independently.

---

## 🚀 Future Enhancements

Potential improvements:

- Personalized AI learning paths.
- Adaptive quiz difficulty.
- Expanded academic question banks.
- Advanced student analytics.
- Additional vocabulary challenges.
- More achievement levels and rewards.
- Enhanced accessibility.
- Improved mobile learning experience.
- Comprehensive automated testing.
- AI-powered personalized study recommendations.

---

## 👨‍💻 Creator & Developer

**Abhijeet Kasar**

Full Stack Developer | React.js | Node.js | MongoDB | AI Integration

**Independently responsible for the discovery, concept, architecture, development, integration, and ongoing improvement of EduQuizApp.**

### Development Contributions

- Project discovery and conceptualization.
- Application architecture.
- React.js frontend development.
- Node.js and Express.js backend development.
- MongoDB database integration.
- JWT authentication and authorization.
- Google Gemini AI integration.
- QuizAPI.io integration.
- Interactive quiz development.
- Vocabulary game development.
- API development and integration.
- Application testing and debugging.
- Deployment and maintenance.

### Connect

- **GitHub:** https://github.com/Abhijeetkasar97
- **Portfolio:** https://abhijeetkasarportfolio.netlify.app
- **LinkedIn:** https://www.linkedin.com/in/abhijeet-kasar-048938171/

---

## 📄 License

This project is licensed under the MIT License. Refer to the `LICENSE` file for details.

---

## ❤️ Final Note

EduQuizApp represents an effort to combine education, interactive technology, gamification, and artificial intelligence into a unified learning platform.

The goal is simple:

**Make learning more engaging, accessible, and effective.**

**EduQuizApp – Learn Smarter. Play Better. Achieve More.**

**Discovered, Designed & Developed with ❤️ by Abhijeet Kasar.**
