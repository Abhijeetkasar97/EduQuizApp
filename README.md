# 🎮 EduQuizApp – AI-Powered Gamified Learning Platform

**Discover. Learn. Play. Improve.**

EduQuizApp is an interactive, AI-powered educational platform designed to make learning more engaging, personalized, and rewarding.

The platform combines interactive quizzes, gamification, vocabulary learning, student performance tracking, Firebase authentication, and AI-powered educational assistance into one learning experience.

Built using React.js, Node.js, Express.js, Firebase, and Google Gemini AI, EduQuizApp aims to help learners practice technical and academic concepts, evaluate their knowledge, and continuously improve their skills.

**Discovered, Designed & Developed independently by Abhijeet Kasar.**

---

## 🌐 Live Application

**Live Demo:** [EduQuizApp – Educational Quiz App](https://educationquizzapp.netlify.app/)

**GitHub Repository:** [Abhijeetkasar97/EduQuizApp](https://github.com/Abhijeetkasar97/EduQuizApp)

---

## 🎯 Project Objectives

The primary objective of EduQuizApp is to transform traditional learning into an interactive and engaging experience.

The application focuses on:

- Making education more interactive through gamified quizzes.
- Helping students evaluate their knowledge.
- Providing immediate feedback and explanations.
- Supporting personalized learning through AI.
- Tracking student progress and performance.
- Encouraging continuous learning through achievements and rewards.
- Providing an administration interface for managing quizzes.
- Offering vocabulary-building activities.

---

## ✨ Core Features

### 1. Interactive Quiz System

EduQuizApp provides an interactive quiz experience with dynamic question loading, timed challenges, scoring, and performance feedback.

**Features:**
- Multiple quiz categories.
- Easy, medium, and hard difficulty levels.
- Dynamic question generation and retrieval.
- Ten-question quiz sessions in the category-based quiz flow.
- Thirty-second timer per question in the category-based quiz flow.
- Automatic score calculation.
- Correct-answer validation.
- Instant answer feedback.
- Question explanations.
- Quiz completion and result summaries.
- Fallback questions when external or AI-generated content is unavailable.

**Quiz workflow:**

1. Student selects a quiz category.
2. Student chooses the difficulty level.
3. The frontend requests quiz questions from the backend.
4. The backend attempts to retrieve suitable questions and uses Gemini AI fallback when needed.
5. Questions are displayed with a timer.
6. Student submits answers.
7. The application calculates the score.
8. Results and explanations are presented.
9. Quiz history and points can be recorded through the application.

### 2. AI-Powered Quiz Generation

EduQuizApp integrates Google Gemini AI through a Node.js backend.

The backend uses Google's Gen AI SDK to communicate with Gemini models.

**AI capabilities:**
- Generate educational quiz questions.
- Support different difficulty levels.
- Provide structured question content.
- Generate educational explanations.
- Assist with personalized learning.
- Support AI-powered educational assistance.

**Configured Gemini models:**
- `gemini-3-flash-preview`
- `gemini-flash-lite-latest`
- `gemini-3.1-flash-lite-preview`

The backend includes model selection and fallback handling to improve reliability when a preferred model is unavailable.

### 3. QuizAPI.io Integration

The application includes QuizAPI.io integration through the backend.

**Integration capabilities:**
- Secure API authentication using a backend API key.
- Retrieval of available quiz information.
- Quiz category and difficulty metadata.
- Backend-controlled communication with the external API.
- AI fallback when suitable external quiz questions are unavailable.

The API key is stored on the backend rather than exposed in frontend code.

### 4. Gamification & Rewards

Gamification helps make learning more enjoyable and encourages students to practice consistently.

**Features:**
- Achievement badges.
- Reward and points system.
- Progress tracking.
- Level-up animations.
- Achievement notifications.
- Personalized performance messages.
- Visual learning feedback.

### 5. Student Dashboard

The student dashboard provides access to learning activities and progress information.

**Features:**
- Student profile.
- Quiz activity.
- Performance reports.
- Learning progress.
- Quiz history.
- Points and achievements.
- Access to learning activities.

### 6. Leaderboards & Performance Tracking

The application includes leaderboard and progress-tracking functionality.

**Features:**
- Student ranking.
- Competitive learning experience.
- Progress visualization.
- Performance comparisons.
- Interactive reports.
- Student performance monitoring.

### 7. Vocabulary Learning Game

EduQuizApp includes a vocabulary-building game designed to improve word knowledge and language skills.

**Features:**
- Interactive vocabulary activities.
- Word discovery.
- Vocabulary practice.
- Learning through game-based interactions.

### 8. Authentication System

Firebase is used for application authentication and related application data.

**Features:**
- User authentication.
- Student account access.
- Admin login interface.
- Student profile access.
- Protected application sections.

### 9. Admin Panel & Quiz Management

The administration interface provides tools for managing quiz content and application activities.

**Features:**
- Admin login.
- Admin dashboard.
- Quiz creation.
- Quiz editing.
- Quiz management.
- Administrative access to application functionality.

### 10. AI-Generated Reports

The application includes an AI report component for educational reporting and performance-related insights.

**Features:**
- AI-assisted report generation.
- Educational performance insights.
- Structured learning feedback.

---

## 🧠 Quiz Generation Architecture

The category-based quiz system communicates with the backend rather than exposing external API credentials directly in the browser.

```text
                 React Frontend
                       |
                       |
              Quiz Selection
                       |
                       v
                Express Backend
                       |
                       v
               POST /api/ai/quiz
                       |
              +--------+--------+
              |                 |
              v                 v
           QuizAPI.io        Gemini AI
              |                 |
              |                 |
       Suitable questions?     Generate
              |                 |
              +--------+--------+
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

**Fallback behavior:** When suitable questions are not available from the external quiz provider, the backend can use Gemini AI to generate questions.

---

## 🏗️ Application Architecture

EduQuizApp is organized into a React frontend and a Node.js/Express backend, with Firebase and external AI and quiz services supporting the application.

```text
                         EduQuizApp
                             |
                +------------+------------+
                |                         |
                v                         v
          React Frontend             Node Backend
           Vite + React              Express.js
                |                         |
       +--------+--------+       +--------+--------+
       |        |        |       |        |        |
       v        v        v       v        v        v
    Firebase  Quiz UI  Reports  AI API  Quiz API  Services
       |                         |        |
       v                         v        v
 Authentication             Gemini AI  QuizAPI.io
 Application Data
```

### Frontend Responsibilities
- User interface and navigation.
- Authentication screens.
- Quiz interactions.
- Student dashboard.
- Admin interface.
- Vocabulary game.
- Result and progress visualization.
- Communication with backend APIs.

### Backend Responsibilities
- REST API endpoints.
- AI-powered question generation.
- Gemini model communication.
- External quiz provider communication.
- Quiz response processing.
- API configuration and error handling.
- Rate limiting and server-side security.

### Firebase Responsibilities
- Authentication.
- Application data services.
- Firebase Hosting deployment.
- Supporting Firebase project integrations.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend Framework | React.js 18 |
| Build Tool | Vite 7 |
| Programming Language | JavaScript |
| Styling | Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Animations | Framer Motion |
| Data Visualization | Recharts |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| AI SDK | Google Gen AI SDK |
| AI Models | Google Gemini |
| Authentication | Firebase Authentication |
| Application Services | Firebase |
| Quiz Provider | QuizAPI.io |
| API Security | dotenv, CORS, express-rate-limit |
| Deployment | Firebase Hosting |
| CI/CD | GitHub Actions |
| Version Control | Git and GitHub |

---

## 📁 Project Structure

The project uses a separate frontend and backend architecture.

```text
EduQuizApp/
│
├── .github/
│   └── workflows/
│       ├── firebase-hosting-merge.yml
│       └── firebase-hosting-pull-request.yml
│
├── backend/
│   │
│   ├── controllers/
│   │
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   └── quizRoutes.js
│   │
│   ├── services/
│   │
│   ├── tests/
│   │
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── dataconnect/
│
├── functions/
│
├── public/
│
├── src/
│   │
│   ├── aicomponents/
│   │   └── geminie/
│   │       └── generateContent.js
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
│   │   ├── Particle.jsx
│   │   ├── Profile.jsx
│   │   ├── ProgressReport.jsx
│   │   ├── Quiz.jsx
│   │   ├── QuizGame.jsx
│   │   ├── QuizResults.jsx
│   │   ├── StudentDashboard.jsx
│   │   └── VocabluryGame.jsx
│   │
│   ├── services/
│   │
│   ├── firebase.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
│
├── firebase.json
├── package.json
├── package-lock.json
├── index.html
└── README.md
```

*Note: This is a representative structure based on the current project organization. Some directories contain additional files and subdirectories.*

---

## 🔀 Application Routes

The frontend includes the following application routes:

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/auth` | User authentication |
| `/admin-login` | Administrator login |
| `/admin-panel` | Administration dashboard |
| `/student-dashboard/*` | Student dashboard and learning sections |
| `/quiz/:category` | Category-based quiz |
| `/quiz-game/:quizId` | Firebase-administered quiz |

---

## 🔌 Backend API

The Node.js backend provides endpoints for AI and quiz functionality.

### AI Routes

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/ai/health` | GET | Check backend AI and provider configuration |
| `/api/ai/generate` | POST | Generate AI-powered educational content |
| `/api/ai/chat` | POST | AI educational conversation |
| `/api/ai/quiz` | POST | Generate or retrieve quiz questions |

### Quiz Generation Request

Example request:

```json
{
  "category": "Linux",
  "difficulty": "easy",
  "count": 5,
  "preferAI": false
}
```

Example response structure:

```json
{
  "success": true,
  "source": "gemini",
  "model": "gemini-3-flash-preview",
  "questions": []
}
```

The actual response includes the generated question data. The source and model fields help identify which provider supplied the questions.

*The example illustrates the response structure; actual question content and metadata depend on the API result.*

### Health Check

```http
GET /api/ai/health
```

The health endpoint reports backend availability and whether Gemini and QuizAPI configuration is present.

### Backend Quiz Routes

The backend also includes a dedicated quiz routes module for quiz-related API functionality.

---

## ⚙️ Installation & Local Setup

Follow these steps to run EduQuizApp locally.

### Prerequisites

Install the following:

- Node.js 22 recommended for the current deployment environment.
- npm.
- Git.
- Firebase project configuration.
- Google Gemini API key.
- QuizAPI.io API key.

### Step 1: Clone the repository

```bash
git clone https://github.com/Abhijeetkasar97/EduQuizApp.git
```

Navigate into the project:

```bash
cd EduQuizApp
```

### Step 2: Install frontend dependencies

```bash
npm install
```

### Step 3: Configure frontend environment

Create a `.env` file in the project root.

Add the Firebase and frontend configuration variables required by `src/firebase.js` and the application services.

Use the exact variable names expected by the current source code.

### Step 4: Configure backend environment

Navigate to the backend directory:

```bash
cd backend
```

Install backend dependencies:

```bash
npm install
```

Create a backend `.env` file.

Example:

```env
PORT=5000
QUIZ_API_KEY=your_quizapi_key
```

Also configure the Gemini API credential using the environment variable expected by the backend source code.

**Security:** Never expose backend API keys in frontend environment variables or commit `.env` files to GitHub.

### Step 5: Start the backend

From the backend directory:

```bash
npm run dev
```

The backend runs on:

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

Open the URL displayed in the terminal, normally:

```text
http://localhost:5173
```

**Important:** Keep the frontend and backend running in separate terminals during local development.

---

## 📦 Available Commands

### Frontend

Run these commands from the root directory.

| Command | Description |
|---|---|
| `npm install` | Install frontend dependencies |
| `npm run dev` | Start Vite development server |
| `npm run build` | Generate production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint checks |

### Backend

Run these commands from the `backend` directory.

| Command | Description |
|---|---|
| `npm install` | Install backend dependencies |
| `npm run dev` | Start development server with Node watch mode |
| `npm start` | Start production server |
| `npm test` | Run Node.js tests |

---

## 🏗️ Production Build & Deployment

EduQuizApp uses Vite to create an optimized frontend production build.

### Build locally

```bash
npm run build
```

The generated production files are placed in:

```text
dist/
```

Preview the production build:

```bash
npm run preview
```

### Firebase Hosting Deployment

The project uses GitHub Actions to automate the production deployment process.

**Workflow configuration:**

```text
.github/workflows/
│
├── firebase-hosting-merge.yml
└── firebase-hosting-pull-request.yml
```

### Automated deployment process

1. Developer pushes changes to the `master` branch.
2. GitHub Actions checks out the repository.
3. Node.js 22 is configured.
4. npm dependencies are installed using `npm ci --include=dev`.
5. Vite executes the production build.
6. Firebase Hosting deployment action deploys the production application.

### Latest verified build

The latest GitHub Actions execution confirmed:

| Build Step | Result |
|---|---|
| Repository checkout | Successful |
| Node.js 22 setup | Successful |
| npm dependency installation | Successful |
| Vite production build | Successful |
| Firebase Hosting deployment | Successful |

The production build successfully transformed 2,672 modules.

**Deployment:** Firebase Hosting deployment successfully completed.

---

## 🔐 Security & Configuration

The application uses environment variables and backend-side API integrations to protect sensitive credentials.

Security considerations:

- Keep Gemini API keys on the backend.
- Keep QuizAPI.io credentials on the backend.
- Never commit `.env` files.
- Protect Firebase service-account credentials.
- Use environment-specific configuration.
- Validate API inputs.
- Configure CORS appropriately.
- Apply API rate limiting.
- Avoid exposing private credentials in client-side JavaScript.

---

## 🧪 Testing & Build Verification

The project includes frontend build and lint commands and a backend Node.js test command.

The production build has been verified using:

```bash
npm ci --include=dev
npm run build
```

The build completed successfully in GitHub Actions.

The backend health endpoint and AI quiz endpoint have also been tested during integration.

---

## 🚀 Future Enhancements

Potential improvements for the platform include:

- More AI-personalized learning paths.
- Adaptive quiz difficulty based on student performance.
- Expanded subject and question libraries.
- Advanced student analytics.
- Additional vocabulary challenges.
- More achievement levels and reward mechanisms.
- Improved accessibility.
- Enhanced mobile learning experience.
- More comprehensive automated testing.

---

## 👨‍💻 Creator & Developer

**Abhijeet Kasar**

Full Stack Developer | React.js | Node.js | AI Integration

**Independently responsible for the discovery, concept, architecture, development, integration, and deployment of EduQuizApp.**

### Areas of Development

- Project discovery and conceptualization.
- Application architecture.
- React.js frontend development.
- Node.js and Express.js backend development.
- Firebase authentication and integration.
- Google Gemini AI integration.
- External API integration.
- Interactive quiz functionality.
- Vocabulary game development.
- Application deployment and CI/CD.
- Testing, debugging, and maintenance.

---

## 📄 License

This project is licensed under the MIT License. Refer to the `LICENSE` file for details.

---

## ❤️ Final Note

EduQuizApp represents an effort to combine education, interactive technology, gamification, and artificial intelligence into a unified learning platform.

The goal is simple: make learning more engaging, accessible, and effective.

**EduQuizApp – Learn Smarter. Play Better. Achieve More.**

**Discovered, Designed & Developed with ❤️ by Abhijeet Kasar.**
