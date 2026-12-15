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
  const answersObj = q?.answers || {};
  const correctObj = q?.correct_answers || {};

  const entries = Object.entries(answersObj).filter(
    ([, val]) => typeof val === 'string' && val.trim() !== ''
  );
  const options = entries.map(([, val]) => val.trim());
  if (options.length < 2) return null;

  let correctOptionText = null;
  for (const [key, val] of Object.entries(correctObj)) {
    if (val === 'true' || val === true) {
      const answerKey = key.replace('_correct', '');
      if (answersObj[answerKey]) {
        correctOptionText = answersObj[answerKey].trim();
        break;
      }
    }
  }

  if (!correctOptionText && q?.correct_answer && answersObj[q.correct_answer]) {
    correctOptionText = answersObj[q.correct_answer].trim();
  }

  const correctAnswer = options.indexOf(correctOptionText);
  if (correctAnswer === -1 || !q?.question) return null;

  return {
    question: q.question.trim(),
    options,
    correctAnswer,
    explanation:
      (typeof q.explanation === 'string' && q.explanation.trim()) ||
      `The correct answer is "${options[correctAnswer]}".`,
  };
}

export async function fetchQuizApiQuestions({ category, difficulty = 'easy', count = 10 }) {
  if (!aiConfig.quizApiKey) {
    throw new AppError('QUIZ_API_KEY is not configured on the backend.', 503, 'QUIZAPI_KEY_MISSING');
  }

  const normalizedCat = (category || 'code').trim().toLowerCase();
  const mappedCategory = QUIZAPI_CATEGORY_MAP[normalizedCat] || category;
  const mappedDifficulty = DIFFICULTY_MAP[difficulty.toLowerCase()] || 'Easy';

  const url = new URL('https://quizapi.io/api/v1/questions');
  url.searchParams.set('limit', String(Math.min(Math.max(count, 1), 20)));
  if (mappedCategory) {
    url.searchParams.set('category', mappedCategory);
  }
  url.searchParams.set('difficulty', mappedDifficulty);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), aiConfig.requestTimeoutMs);

  let response;
  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'X-Api-Key': aiConfig.quizApiKey,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
  } catch (err) {
    throw new AppError(
      `QuizAPI network error: ${err.message}`,
      502,
      'QUIZAPI_NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401) {
    throw new AppError(
      'QuizAPI authentication failed (401 Unauthorized). Check QUIZ_API_KEY in backend/.env.',
      401,
      'QUIZAPI_UNAUTHORIZED'
    );
  }

  if (response.status === 429) {
    throw new AppError(
      'QuizAPI rate limit or subscription quota exceeded (429).',
      429,
      'QUIZAPI_QUOTA_EXCEEDED'
    );
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new AppError(
      `QuizAPI request failed with status ${response.status}.`,
      response.status,
      'QUIZAPI_ERROR',
      bodyText
    );
  }

  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new AppError(
      `QuizAPI returned no questions for category "${mappedCategory}".`,
      404,
      'QUIZAPI_EMPTY'
    );
  }

  const normalized = data.map(normalizeQuizApiItem).filter(Boolean);
  if (normalized.length === 0) {
    throw new AppError('QuizAPI returned questions in an unsupported format.', 502, 'QUIZAPI_INVALID_FORMAT');
  }

  return {
    questions: normalized.slice(0, count),
    source: 'quizapi',
  };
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
