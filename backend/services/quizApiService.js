import { aiConfig } from '../config/aiConfig.js';
import { AppError } from '../middleware/errorHandler.js';

const QUIZAPI_CATEGORY_MAP = {
  linux: 'Linux',
  devops: 'DevOps',
  code: 'Code',
  programming: 'Code',
  'programming languages': 'Code',
  javascript: 'Code',
  react: 'Code',
  nodejs: 'Code',
  python: 'Code',
  cloud: 'Cloud',
  'cloud computing': 'Cloud',
  docker: 'Docker',
  sql: 'SQL',
  database: 'SQL',
  bash: 'Bash',
  networking: 'Networking',
  cybersecurity: 'Linux',
  'web development': 'Code',
};

const DIFFICULTY_MAP = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

const FALLBACK_BANK = {
  linux: [
    {
      question: 'Which command lists all files in a directory including hidden dotfiles?',
      options: ['ls -a', 'ls -l', 'dir -h', 'find -all'],
      correctAnswer: 0,
      explanation: 'The -a option tells ls to include entries starting with a dot (hidden files).',
    },
    {
      question: 'Which command prints the absolute path of the current working directory?',
      options: ['pwd', 'cwd', 'cd .', 'whoami'],
      correctAnswer: 0,
      explanation: 'pwd stands for Print Working Directory.',
    },
    {
      question: 'Which command modifies file and directory access permissions in Linux?',
      options: ['chmod', 'chown', 'chgrp', 'usermod'],
      correctAnswer: 0,
      explanation: 'chmod changes read, write, and execute permission bits on files and directories.',
    },
    {
      question: 'Which signal does the Linux kill command send by default when no signal is specified?',
      options: ['SIGTERM (15)', 'SIGKILL (9)', 'SIGINT (2)', 'SIGHUP (1)'],
      correctAnswer: 0,
      explanation: 'kill defaults to SIGTERM (15), allowing a process to clean up before exiting.',
    },
    {
      question: 'Which file stores basic local user account metadata like username, UID, and home directory?',
      options: ['/etc/passwd', '/etc/shadow', '/etc/group', '/var/log/auth.log'],
      correctAnswer: 0,
      explanation: '/etc/passwd stores user metadata; hashed passwords are stored separately in /etc/shadow.',
    },
    {
      question: 'Which command displays real-time running processes and CPU/memory usage?',
      options: ['top', 'df -h', 'uname -a', 'cat /proc/version'],
      correctAnswer: 0,
      explanation: 'top provides a dynamic real-time view of running system processes and resource usage.',
    },
  ],
  devops: [
    {
      question: 'What does CI/CD stand for in modern DevOps workflows?',
      options: [
        'Continuous Integration / Continuous Delivery',
        'Central Integration / Code Deployment',
        'Container Isolation / Cloud Distribution',
        'Continuous Inspection / Continuous Debugging',
      ],
      correctAnswer: 0,
      explanation: 'CI/CD automates building, testing, and delivering code changes reliably.',
    },
    {
      question: 'Which file contains the build instructions to create a Docker image?',
      options: ['Dockerfile', 'docker-compose.yml', 'package.json', 'Makefile'],
      correctAnswer: 0,
      explanation: 'docker build reads instructions sequentially from a Dockerfile to assemble an image.',
    },
    {
      question: 'In Kubernetes, what is the smallest deployable computing unit?',
      options: ['Pod', 'Node', 'Namespace', 'Ingress'],
      correctAnswer: 0,
      explanation: 'A Pod wraps one or more tightly coupled containers sharing network and storage.',
    },
    {
      question: 'Which tool is primarily designed for declarative Infrastructure as Code (IaC)?',
      options: ['Terraform', 'Webpack', 'Postman', 'Jest'],
      correctAnswer: 0,
      explanation: 'Terraform provisions and manages cloud infrastructure using declarative configuration files.',
    },
    {
      question: 'Which Git command integrates commits from a feature branch into the current branch?',
      options: ['git merge', 'git fetch', 'git status', 'git init'],
      correctAnswer: 0,
      explanation: 'git merge joins another branch history into the currently checked-out branch.',
    },
    {
      question: 'What is the purpose of a liveness probe in Kubernetes?',
      options: [
        'Detect if a container is deadlocked and needs restarting',
        'Encrypt secrets stored in etcd',
        'Assign external DNS names to nodes',
        'Compress container image layers',
      ],
      correctAnswer: 0,
      explanation: 'Kubelet uses liveness probes to know when to restart an unresponsive container.',
    },
  ],
  cloud: [
    {
      question: 'Which cloud service model provides virtualized compute, storage, and networking resources?',
      options: ['IaaS', 'SaaS', 'PaaS', 'DaaS'],
      correctAnswer: 0,
      explanation: 'Infrastructure as a Service (IaaS) supplies fundamental compute, storage, and network primitives.',
    },
    {
      question: 'Which AWS service provides durable, scalable object storage?',
      options: ['Amazon S3', 'Amazon EC2', 'Amazon RDS', 'Amazon VPC'],
      correctAnswer: 0,
      explanation: 'Amazon S3 (Simple Storage Service) stores objects inside buckets with high durability.',
    },
    {
      question: 'What is the primary role of a Cloud Load Balancer?',
      options: [
        'Distribute incoming requests across healthy backend instances',
        'Compile TypeScript into JavaScript',
        'Replace relational database indexes',
        'Disable TLS encryption',
      ],
      correctAnswer: 0,
      explanation: 'Load balancers spread traffic across multiple targets to improve availability and scalability.',
    },
    {
      question: 'What does horizontal auto-scaling do in cloud architectures?',
      options: [
        'Adds or removes compute instances based on demand metrics',
        'Increases single-CPU clock speed permanently',
        'Deletes old object storage buckets daily',
        'Replaces DNS records with static IPs',
      ],
      correctAnswer: 0,
      explanation: 'Horizontal scaling adjusts the number of running instances automatically as load changes.',
    },
    {
      question: 'Why are Content Delivery Networks (CDNs) used in cloud apps?',
      options: [
        'Cache content at edge locations closer to end users to lower latency',
        'Execute long-running SQL migrations',
        'Manage local Git repositories',
        'Provision bare-metal BIOS firmware',
      ],
      correctAnswer: 0,
      explanation: 'CDNs serve cached assets from geographically distributed edge PoPs near users.',
    },
  ],
  code: [
    {
      question: 'What is the worst-case time complexity of binary search on a sorted array of size n?',
      options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(1)'],
      correctAnswer: 0,
      explanation: 'Each comparison halves the remaining search interval, giving O(log n) complexity.',
    },
    {
      question: 'Which data structure follows the Last-In, First-Out (LIFO) order?',
      options: ['Stack', 'Queue', 'Binary Search Tree', 'Graph'],
      correctAnswer: 0,
      explanation: 'The most recently pushed element on a stack is the first one popped.',
    },
    {
      question: 'In React, which hook manages state inside a functional component?',
      options: ['useState', 'useMemo', 'useRef', 'useId'],
      correctAnswer: 0,
      explanation: 'useState returns a stateful value and a setter function that triggers re-renders.',
    },
    {
      question: 'In JavaScript, which array method returns a new array containing only elements that pass a predicate?',
      options: ['filter()', 'forEach()', 'push()', 'reduceRight()'],
      correctAnswer: 0,
      explanation: 'Array.prototype.filter creates a new array with elements for which the callback returns truthy.',
    },
    {
      question: 'In Express.js, what is the third parameter passed to standard middleware functions `(req, res, next)`?',
      options: [
        'A callback to pass control to the next middleware or error handler',
        'A database connection pool',
        'The parsed JSON body',
        'The HTTP response status code',
      ],
      correctAnswer: 0,
      explanation: 'Calling next() passes control to the next matching middleware, or next(err) forwards to error middleware.',
    },
    {
      question: 'What does HTTP status code 401 Unauthorized indicate?',
      options: [
        'Authentication credentials are missing or invalid',
        'The server encountered an unhandled exception',
        'The requested page was permanently moved',
        'The request succeeded with no content',
      ],
      correctAnswer: 0,
      explanation: '401 means the client must provide valid authentication credentials.',
    },
  ],
  networking: [
    {
      question: 'Which protocol resolves human-readable domain names into IP addresses?',
      options: ['DNS', 'SMTP', 'ARP', 'ICMP'],
      correctAnswer: 0,
      explanation: 'The Domain Name System (DNS) maps domain names such as example.com to IP addresses.',
    },
    {
      question: 'Which default TCP port does HTTPS traffic use?',
      options: ['443', '80', '22', '53'],
      correctAnswer: 0,
      explanation: 'HTTPS runs HTTP over TLS on TCP port 443 by default.',
    },
    {
      question: 'At which layer of the OSI model do IP addresses and packet routing operate?',
      options: ['Network Layer (Layer 3)', 'Transport Layer (Layer 4)', 'Data Link Layer (Layer 2)', 'Session Layer (Layer 5)'],
      correctAnswer: 0,
      explanation: 'Layer 3 (Network Layer) handles logical IP addressing and routing between networks.',
    },
    {
      question: 'Which transport protocol guarantees ordered, reliable byte-stream delivery?',
      options: ['TCP', 'UDP', 'ICMP', 'IGMP'],
      correctAnswer: 0,
      explanation: 'TCP uses sequence numbers, acknowledgments, and retransmissions for reliable ordered delivery.',
    },
    {
      question: 'What subnet mask corresponds to CIDR notation /24 in IPv4?',
      options: ['255.255.255.0', '255.255.0.0', '255.0.0.0', '255.255.255.128'],
      correctAnswer: 0,
      explanation: '24 leading 1-bits equal three 255 octets followed by 0: 255.255.255.0.',
    },
  ],
  sql: [
    {
      question: 'Which SQL clause filters rows after grouping with GROUP BY?',
      options: ['HAVING', 'WHERE', 'ORDER BY', 'DISTINCT'],
      correctAnswer: 0,
      explanation: 'WHERE filters individual rows before grouping, whereas HAVING filters grouped aggregate results.',
    },
    {
      question: 'Which SQL JOIN returns all rows from the left table and matching rows from the right table?',
      options: ['LEFT JOIN', 'INNER JOIN', 'CROSS JOIN', 'RIGHT JOIN'],
      correctAnswer: 0,
      explanation: 'LEFT JOIN preserves every row from the left table and fills unmatched right columns with NULL.',
    },
    {
      question: 'Which constraint uniquely identifies each record in a relational database table?',
      options: ['PRIMARY KEY', 'FOREIGN KEY', 'CHECK', 'DEFAULT'],
      correctAnswer: 0,
      explanation: 'A PRIMARY KEY enforces uniqueness and non-nullability for every row in a table.',
    },
    {
      question: 'Which SQL keyword removes duplicate rows from a SELECT result set?',
      options: ['DISTINCT', 'UNIQUE', 'GROUP', 'FILTER'],
      correctAnswer: 0,
      explanation: 'SELECT DISTINCT eliminates duplicate rows in query output.',
    },
    {
      question: 'What does ACID stand for in database transactions?',
      options: [
        'Atomicity, Consistency, Isolation, Durability',
        'Availability, Concurrency, Indexing, Distribution',
        'Access, Control, Integrity, Data',
        'Atomic, Cached, Indexed, Durable',
      ],
      correctAnswer: 0,
      explanation: 'ACID properties guarantee reliable processing of database transactions.',
    },
  ],
};


function normalizeQuizApiItem(q) {
  const answers = Array.isArray(q?.answers)
    ? q.answers
    : [];

  const options = answers
    .map((answer) => answer?.text?.trim())
    .filter(Boolean);

  if (!q?.text?.trim() || options.length < 2) {
    return null;
  }

  const correctIndex = answers.findIndex(
    (answer) => answer?.isCorrect === true
  );

  if (correctIndex === -1) {
    return null;
  }

  return {
    question: q.text.trim(),
    options,
    correctAnswer: options.indexOf(
      answers[correctIndex].text.trim()
    ),
    explanation:
      q.explanation?.trim() ||
      `The correct answer is "${options[correctIndex]}".`,
    difficulty: q.difficulty?.toLowerCase() || "easy",
  };
}

export async function fetchQuizApiQuestions({
  category,
  difficulty = "easy",
  count = 10,
}) {
  if (!aiConfig.quizApiKey) {
    throw new AppError(
      "QUIZ_API_KEY is not configured on the backend.",
      503,
      "QUIZAPI_KEY_MISSING"
    );
  }

  const normalizedCategory = (category || "code")
    .trim()
    .toLowerCase();

  const requestedDifficulty = (
    DIFFICULTY_MAP[difficulty.toLowerCase()] || "Easy"
  ).toUpperCase();

  const categoryAliases = {
    code: ["programming"],
    programming: ["programming"],
    "programming languages": ["programming"],
    javascript: ["javascript", "programming"],
    react: ["react", "javascript", "programming"],
    nodejs: ["nodejs", "javascript", "programming"],
    python: ["python", "programming"],
    linux: ["linux"],
    devops: ["devops"],
    cloud: ["cloud"],
    "cloud computing": ["cloud"],
    docker: ["docker", "devops"],
    sql: ["sql", "database"],
    database: ["database", "sql"],
    bash: ["bash", "linux"],
    networking: ["networking"],
    cybersecurity: ["cybersecurity", "security"],
    "web development": ["web development", "javascript", "programming"],
  };

  const searchTerms =
    categoryAliases[normalizedCategory] || [normalizedCategory];

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    aiConfig.requestTimeoutMs
  );

  try {
    const headers = {
      Authorization: `Bearer ${aiConfig.quizApiKey}`,
      Accept: "application/json",
    };

    // Step 1: Fetch available quizzes.
    const quizzesUrl = new URL(
      "https://quizapi.io/api/v1/quizzes"
    );

    quizzesUrl.searchParams.set("limit", "100");
    quizzesUrl.searchParams.set("offset", "0");

    const quizResponse = await fetch(quizzesUrl.toString(), {
      method: "GET",
      headers,
      signal: controller.signal,
    });

    if (quizResponse.status === 401) {
      throw new AppError(
        "QuizAPI authentication failed. Check QUIZ_API_KEY.",
        401,
        "QUIZAPI_UNAUTHORIZED"
      );
    }

    if (quizResponse.status === 429) {
      throw new AppError(
        "QuizAPI quota exceeded.",
        429,
        "QUIZAPI_QUOTA_EXCEEDED"
      );
    }

    if (!quizResponse.ok) {
      throw new AppError(
        `QuizAPI quiz listing failed: ${quizResponse.status}`,
        quizResponse.status,
        "QUIZAPI_ERROR"
      );
    }

    const quizPayload = await quizResponse.json();

    if (!quizPayload?.success || !Array.isArray(quizPayload.data)) {
      throw new AppError(
        "QuizAPI returned an invalid quiz listing.",
        502,
        "QUIZAPI_INVALID_FORMAT"
      );
    }

    const quizzes = quizPayload.data;

    // Step 2: Match category and difficulty.
    const matchingQuizzes = quizzes
      .filter((quiz) => {
        const searchableText = [
          quiz.title,
          quiz.category,
          quiz.categoryName,
          quiz.topic,
          ...(quiz.tags || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchTerms.some((term) =>
          searchableText.includes(term.toLowerCase())
        );
      })
      .sort((a, b) => {
        const aDifficulty =
          a.difficulty === requestedDifficulty ? 1 : 0;

        const bDifficulty =
          b.difficulty === requestedDifficulty ? 1 : 0;

        return bDifficulty - aDifficulty;
      });

    if (matchingQuizzes.length === 0) {
      throw new AppError(
        `No QuizAPI quizzes found for category "${category}".`,
        404,
        "QUIZAPI_NO_MATCH"
      );
    }

    // Step 3: Try matching quizzes until sufficient questions are found.
    const allQuestions = [];
    const seenQuestionIds = new Set();

    for (const quiz of matchingQuizzes) {
      if (allQuestions.length >= count) break;

      const questionsUrl = new URL(
        "https://quizapi.io/api/v1/questions"
      );

      questionsUrl.searchParams.set("quiz_id", quiz.id);
      questionsUrl.searchParams.set("include_answers", "true");

      const questionResponse = await fetch(
        questionsUrl.toString(),
        {
          method: "GET",
          headers,
          signal: controller.signal,
        }
      );

      if (!questionResponse.ok) {
        continue;
      }

      const questionPayload = await questionResponse.json();

      if (
        !questionPayload?.success ||
        !Array.isArray(questionPayload.data)
      ) {
        continue;
      }

      const normalizedQuestions = questionPayload.data
        .filter(
          (question) =>
            question.difficulty?.toUpperCase() === requestedDifficulty
        )
        .map(normalizeQuizApiItem)
        .filter(Boolean);

      for (const question of normalizedQuestions) {
        const original = questionPayload.data.find(
          (item) => item.text === question.question
        );

        if (
          original?.id &&
          seenQuestionIds.has(original.id)
        ) {
          continue;
        }

        if (original?.id) {
          seenQuestionIds.add(original.id);
        }

        allQuestions.push(question);

        if (allQuestions.length >= count) break;
      }
    }

    if (allQuestions.length === 0) {
      throw new AppError(
        `QuizAPI returned no valid ${requestedDifficulty.toLowerCase()} questions for "${category}".`,
        404,
        "QUIZAPI_EMPTY"
      );
    }

    if (allQuestions.length < count) {
      console.warn(
        `[QuizAPI] Requested ${count} questions but found ${allQuestions.length}.`
      );
    }

    return {
      questions: allQuestions.slice(0, count),
      source: "quizapi",
    };
  } catch (err) {
    if (err.name === "AbortError") {
      throw new AppError(
        "QuizAPI request timed out.",
        504,
        "QUIZAPI_TIMEOUT"
      );
    }

    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function getFallbackQuestions({ category, count = 10 }) {
  const normalized = (category || 'code').trim().toLowerCase();
  const aliasMap = {
    'web development': 'code',
    'programming languages': 'code',
    'mobile development': 'code',
    'data science': 'code',
    'artificial intelligence': 'code',
    javascript: 'code',
    react: 'code',
    nodejs: 'code',
    python: 'code',
    'cloud computing': 'cloud',
    aws: 'cloud',
    azure: 'cloud',
    gcp: 'cloud',
    cybersecurity: 'linux',
    database: 'sql',
    databases: 'sql',
    docker: 'devops',
    kubernetes: 'devops',
  };

  const bankKey = FALLBACK_BANK[normalized]
    ? normalized
    : aliasMap[normalized] || 'code';

  const primary = FALLBACK_BANK[bankKey] || FALLBACK_BANK.code;
  const combined = [...primary];

  if (combined.length < count) {
    for (const [key, list] of Object.entries(FALLBACK_BANK)) {
      if (key === bankKey) continue;
      for (const item of list) {
        if (combined.length >= count) break;
        combined.push(item);
      }
      if (combined.length >= count) break;
    }
  }

  return {
    questions: combined.slice(0, count),
    source: 'fallback',
  };
}
