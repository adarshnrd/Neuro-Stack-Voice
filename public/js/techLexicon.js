/**
 * Client-Side Technical Lexicon Engine
 * Provides phonetic & fuzzy keyword correction for Chrome Web Speech recognition
 * using Soundex, Double Metaphone, and Levenshtein distance matching.
 *
 * @module techLexicon
 */

// Common developer dictionary (~300 standard technical terms across languages,
// frameworks, databases, cloud, devops, security, and systems engineering)
export const COMMON_TECH_TERMS = [
  // Languages & Runtimes
  'JavaScript', 'TypeScript', 'Node.js', 'Python', 'Golang', 'Rust', 'Java', 'Kotlin', 'Swift', 'C++',
  'C#', 'PHP', 'Ruby', 'Dart', 'Elixir', 'Scala', 'Haskell', 'Clojure', 'Lua', 'Erlang',
  'Perl', 'Julia', 'Assembly', 'HTML5', 'CSS3', 'WebAssembly', 'Wasm', 'V8', 'Bun', 'Deno',
  'JVM', 'CLR', 'SpiderMonkey', 'Hermes',

  // Frameworks & Libraries
  'React', 'Next.js', 'NestJS', 'Vue', 'Angular', 'Svelte', 'SvelteKit', 'Nuxt', 'Express', 'Fastify',
  'Koa', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'Ruby on Rails', 'Laravel', 'ASP.NET', 'ASP.NET Core',
  'Redux', 'Zustand', 'MobX', 'RxJS', 'GraphQL', 'Apollo', 'Relay', 'Prisma', 'TypeORM', 'Mongoose',
  'Sequelize', 'Drizzle', 'Knex', 'Tailwind', 'Tailwind CSS', 'Bootstrap', 'Material UI', 'Chakra UI',
  'Ant Design', 'Radix UI', 'Shadcn', 'Socket.IO', 'Axios', 'Fetch', 'jQuery', 'Three.js', 'D3.js',

  // Node Internals & Systems
  'libuv', 'uv_queue_work', 'AsyncLocalStorage', 'EventEmitter', 'Buffer', 'Stream',
  'worker_threads', 'child_process', 'process.nextTick', 'setImmediate',

  // Databases & Stores
  'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Cassandra', 'DynamoDB', 'CouchDB', 'Couchbase',
  'Elasticsearch', 'OpenSearch', 'Neo4j', 'MariaDB', 'Memcached', 'ClickHouse', 'CockroachDB', 'Supabase',
  'Firebase', 'Firestore', 'PlanetScale', 'FaunaDB', 'ChromaDB', 'Pinecone', 'Milvus', 'Qdrant',
  'TimescaleDB', 'InfluxDB', 'DuckDB', 'RocksDB',

  // Cloud & Infrastructure
  'Kubernetes', 'Docker', 'Dockerfile', 'Docker Compose', 'Podman', 'Helm', 'Terraform', 'Ansible',
  'Vagrant', 'AWS', 'Amazon Web Services', 'EC2', 'S3', 'Lambda', 'ECS', 'EKS', 'Fargate', 'CloudFront',
  'Route53', 'CloudWatch', 'SQS', 'SNS', 'GCP', 'Google Cloud', 'BigQuery', 'Cloud Run', 'Cloud Functions',
  'GKE', 'Azure', 'AKS', 'Blob Storage', 'Cosmos DB', 'Vercel', 'Netlify', 'Railway', 'Render',
  'Heroku', 'Fly.io', 'Cloudflare', 'Cloudflare Workers',

  // DevOps, CI/CD & Observability
  'CI/CD', 'GitHub Actions', 'GitLab CI', 'Jenkins', 'CircleCI', 'Travis CI', 'ArgoCD', 'Prometheus',
  'Grafana', 'Datadog', 'OpenTelemetry', 'Jaeger', 'Sentry', 'Logstash', 'Fluentd', 'Kibana',
  'Splunk', 'New Relic',

  // Messaging & Streaming
  'Kafka', 'RabbitMQ', 'Apache Pulsar', 'NATS', 'BullMQ', 'Celery', 'ZeroMQ', 'ActiveMQ',

  // Architecture & Paradigms
  'Microservices', 'Serverless', 'REST', 'RESTful', 'gRPC', 'Protobuf', 'Protocol Buffers',
  'WebSocket', 'WebSockets', 'WebRTC', 'Server-Sent Events', 'SSE', 'Webhook', 'Webhooks',
  'Pub/Sub', 'Message Queue', 'CQRS', 'Event Sourcing', 'Domain-Driven Design',
  'Clean Architecture', 'Hexagonal Architecture', 'MVC', 'MVVM', 'Dependency Injection',
  'Circuit Breaker', 'Rate Limiting', 'Dead Letter Queue', 'Sharding', 'Replication',
  'Load Balancer', 'Reverse Proxy', 'Microfrontends',

  // Security & Auth
  'JWT', 'JSON Web Token', 'OAuth', 'OAuth2', 'OpenID Connect', 'SAML', 'SSO', 'RBAC', 'ABAC',
  'CSRF', 'XSS', 'CORS', 'SQL Injection', 'Bcrypt', 'Argon2', 'Scrypt', 'PBKDF2', 'HMAC',
  'TLS', 'SSL', 'HTTPS', 'PKI', 'MFA', '2FA', 'Zero Trust',

  // Networking, Web & Browser
  'HTTP', 'HTTP/2', 'HTTP/3', 'TCP', 'UDP', 'IP', 'DNS', 'CDN', 'Nginx', 'Apache', 'Traefik',
  'Envoy', 'HAProxy', 'API Gateway', 'Kong', 'Postman', 'cURL', 'WebGPU', 'Service Worker',
  'Web Worker', 'DOM', 'Virtual DOM', 'CSSOM',

  // Testing
  'Jest', 'Vitest', 'Mocha', 'Chai', 'Cypress', 'Playwright', 'Selenium', 'Puppeteer', 'Supertest',
  'SonarQube',

  // Tooling, Package Managers & VCS
  'Git', 'GitHub', 'GitLab', 'Bitbucket', 'Webpack', 'Vite', 'Rollup', 'esbuild', 'Babel', 'Turbopack',
  'Turborepo', 'npm', 'yarn', 'pnpm', 'npx', 'Prettier', 'ESLint', 'Husky', 'Lerna', 'Nx'
];

// Direct mapping of common Chromium Web Speech misrecognitions to canonical technical names
export const COMMON_MISRECOGNITIONS = {
  // PostgreSQL
  'post grey sequel': 'PostgreSQL',
  'post gray sequel': 'PostgreSQL',
  'postgre sequel': 'PostgreSQL',
  'postgres sequel': 'PostgreSQL',
  'post grey sql': 'PostgreSQL',
  'post gray sql': 'PostgreSQL',
  'post grey': 'PostgreSQL',
  'post gray': 'PostgreSQL',
  'postgress': 'PostgreSQL',
  'postgres': 'PostgreSQL',

  // Kubernetes
  'cooper netties': 'Kubernetes',
  'cooper netis': 'Kubernetes',
  'cooper neties': 'Kubernetes',
  'koober netties': 'Kubernetes',
  'kuber netties': 'Kubernetes',
  'cube netties': 'Kubernetes',
  'k eight s': 'Kubernetes',
  'k eights': 'Kubernetes',
  'k8s': 'Kubernetes',

  // NestJS & Next.js
  'next chase': 'NestJS',
  'next chase js': 'NestJS',
  'next js': 'NestJS',
  'nest js': 'NestJS',

  // RBAC & ABAC
  'are back': 'RBAC',
  'our back': 'RBAC',
  'r back': 'RBAC',
  'arr back': 'RBAC',
  'a back': 'ABAC',
  'aye back': 'ABAC',

  // JWT & JSON Web Token
  'jason web token': 'JSON Web Token',
  'jay son web token': 'JSON Web Token',
  'jason web tokens': 'JSON Web Tokens',
  'jay double you tee': 'JWT',
  'j w t': 'JWT',

  // Kafka & Queues
  'cough car': 'Kafka',
  'cough ka': 'Kafka',
  'caf ca': 'Kafka',
  'cuff car': 'Kafka',
  'rabbit em cue': 'RabbitMQ',
  'rabbit m q': 'RabbitMQ',
  'bull em cue': 'BullMQ',
  'bull m q': 'BullMQ',

  // Redis
  'red is': 'Redis',
  'read is': 'Redis',

  // GraphQL & gRPC
  'graph ql': 'GraphQL',
  'graph cue ell': 'GraphQL',
  'graph q l': 'GraphQL',
  'g rpc': 'gRPC',
  'jee rpc': 'gRPC',
  'gee rpc': 'gRPC',
  'g r p c': 'gRPC',

  // Node Internals & libuv
  "you've cue work": 'uv_queue_work',
  'youve cue work': 'uv_queue_work',
  "you've queue work": 'uv_queue_work',
  'youve queue work': 'uv_queue_work',
  'uv cue work': 'uv_queue_work',
  'uv queue work': 'uv_queue_work',
  'u v queue work': 'uv_queue_work',
  'leave you': 'libuv',
  'lib uv': 'libuv',
  'lib you vee': 'libuv',
  'live uv': 'libuv',
  'a sink local storage': 'AsyncLocalStorage',
  'async local storage': 'AsyncLocalStorage',
  'a sync local storage': 'AsyncLocalStorage',
  'process next tick': 'process.nextTick',

  // Web servers & Proxies
  'engine x': 'Nginx',
  'engine-x': 'Nginx',
  'engine ex': 'Nginx',

  // CI/CD
  'see eye see dee': 'CI/CD',
  'ci cd': 'CI/CD',
  'c i c d': 'CI/CD',

  // Auth & Security
  'bee crypt': 'Bcrypt',
  'b crypt': 'Bcrypt',
  'o auth': 'OAuth',
  'oh auth': 'OAuth',
  'o auth two': 'OAuth2',
  'o auth 2': 'OAuth2',
  'oh auth two': 'OAuth2',

  // Databases
  'my sequel': 'MySQL',
  'sequel lite': 'SQLite',
  'sequel light': 'SQLite',
  'no sequel': 'NoSQL',
  'super base': 'Supabase',
  'elastic search': 'Elasticsearch',
  'open search': 'OpenSearch',

  // Cloud
  'cloud front': 'CloudFront',
  'cloud watch': 'CloudWatch',
  'terra form': 'Terraform',
  'an sible': 'Ansible',
  'pro me theus': 'Prometheus',

  // Frameworks & Tooling
  'socket io': 'Socket.IO',
  'socket eye oh': 'Socket.IO',
  'p npm': 'pnpm',
  'pee n p m': 'pnpm',
  'web gpu': 'WebGPU',
  'web assembly': 'WebAssembly',
  'web sockets': 'WebSockets',
  'web socket': 'WebSocket',
};

// Common English words to protect from accidental 1-word fuzzy/phonetic replacement
const COMMON_ENGLISH_WORDS = new Set([
  'a', 'about', 'all', 'also', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'been',
  'being', 'but', 'by', 'can', 'cluster', 'could', 'did', 'do', 'does', 'done',
  'event', 'events', 'experience', 'five', 'for', 'from', 'had', 'has', 'have',
  'he', 'hello', 'her', 'here', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is',
  'it', 'its', 'just', 'leading', 'lead', 'like', 'loop', 'make', 'me', 'memory',
  'more', 'my', 'no', 'not', 'now', 'of', 'on', 'one', 'only', 'or', 'our', 'out',
  'over', 'pass', 'passed', 'process', 'processes', 'proxy', 'queue', 'request',
  'right', 'routed', 'said', 'say', 'see', 'she', 'should', 'so', 'some', 'store',
  'stream', 'streams', 'team', 'teams', 'than', 'that', 'the', 'their', 'them',
  'then', 'there', 'these', 'they', 'this', 'thread', 'threads', 'through', 'to',
  'up', 'us', 'use', 'used', 'using', 'via', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'who', 'will', 'with', 'work', 'worker', 'would', 'years',
  'yes', 'you', 'your'
]);

/**
 * Standard Soundex phonetic algorithm
 * @param {string} str
 * @returns {string} 4-character soundex code
 */
export function soundex(str) {
  if (!str) return '';
  const s = str.toUpperCase().replace(/[^A-Z]/g, '');
  if (!s.length) return '';

  const table = {
    B: 1, F: 1, P: 1, V: 1,
    C: 2, G: 2, J: 2, K: 2, Q: 2, S: 2, X: 2, Z: 2,
    D: 3, T: 3,
    L: 4,
    M: 5, N: 5,
    R: 6
  };

  let result = s[0];
  let lastCode = table[s[0]] || 0;

  for (let i = 1; i < s.length && result.length < 4; i++) {
    const code = table[s[i]] || 0;
    if (code !== 0 && code !== lastCode) {
      result += code;
    }
    lastCode = code;
  }

  return (result + '000').slice(0, 4);
}

/**
 * Double Metaphone phonetic algorithm
 * Returns [primaryCode, secondaryCode]
 * @param {string} str
 * @returns {[string, string]}
 */
export function doubleMetaphone(str) {
  if (!str) return ['', ''];
  const s = str.toUpperCase().replace(/[^A-Z]/g, '');
  if (!s.length) return ['', ''];

  let primary = '';
  let secondary = '';
  let current = 0;
  const length = s.length;

  const charAt = (idx) => (idx >= 0 && idx < length ? s[idx] : '');
  const substr = (start, len) => s.substr(start, len);

  // Initial silent combinations
  if (['GN', 'KN', 'PN', 'WR', 'PS'].includes(substr(0, 2))) {
    current += 1;
  } else if (charAt(0) === 'X') {
    primary += 'S';
    secondary += 'S';
    current += 1;
  }

  // Initial vowels
  if (current === 0 && 'AEIOUY'.includes(charAt(0))) {
    primary += 'A';
    secondary += 'A';
    current += 1;
  }

  while (current < length && primary.length < 8) {
    const ch = charAt(current);

    switch (ch) {
      case 'B':
        primary += 'P';
        secondary += 'P';
        current += charAt(current + 1) === 'B' ? 2 : 1;
        break;

      case 'C':
        if (substr(current, 2) === 'CH') {
          primary += 'X';
          secondary += 'K';
          current += 2;
        } else if (['CI', 'CE', 'CY'].includes(substr(current, 2))) {
          primary += 'S';
          secondary += 'S';
          current += 2;
        } else if (['CK', 'CG', 'CQ'].includes(substr(current, 2))) {
          primary += 'K';
          secondary += 'K';
          current += 2;
        } else {
          primary += 'K';
          secondary += 'K';
          current += charAt(current + 1) === 'C' ? 2 : 1;
        }
        break;

      case 'D':
        if (substr(current, 2) === 'DG') {
          primary += 'J';
          secondary += 'J';
          current += 2;
        } else {
          primary += 'T';
          secondary += 'T';
          current += ['D', 'T'].includes(charAt(current + 1)) ? 2 : 1;
        }
        break;

      case 'F':
      case 'V':
        primary += 'F';
        secondary += 'F';
        current += ['F', 'V'].includes(charAt(current + 1)) ? 2 : 1;
        break;

      case 'G':
        if (substr(current, 2) === 'GH') {
          primary += 'F';
          secondary += 'K';
          current += 2;
        } else if (substr(current, 2) === 'GN') {
          primary += 'N';
          secondary += 'N';
          current += 2;
        } else if (['GE', 'GI', 'GY'].includes(substr(current, 2))) {
          primary += 'J';
          secondary += 'K';
          current += 2;
        } else {
          primary += 'K';
          secondary += 'K';
          current += charAt(current + 1) === 'G' ? 2 : 1;
        }
        break;

      case 'H':
        if ('AEIOUY'.includes(charAt(current + 1)) && (current === 0 || !'AEIOUY'.includes(charAt(current - 1)))) {
          primary += 'H';
          secondary += 'H';
        }
        current += 1;
        break;

      case 'J':
        primary += 'J';
        secondary += 'H';
        current += charAt(current + 1) === 'J' ? 2 : 1;
        break;

      case 'K':
      case 'Q':
        primary += 'K';
        secondary += 'K';
        current += charAt(current + 1) === ch ? 2 : 1;
        break;

      case 'L':
        primary += 'L';
        secondary += 'L';
        current += charAt(current + 1) === 'L' ? 2 : 1;
        break;

      case 'M':
        primary += 'M';
        secondary += 'M';
        current += charAt(current + 1) === 'M' ? 2 : 1;
        break;

      case 'N':
        primary += 'N';
        secondary += 'N';
        current += charAt(current + 1) === 'N' ? 2 : 1;
        break;

      case 'P':
        if (substr(current, 2) === 'PH') {
          primary += 'F';
          secondary += 'F';
          current += 2;
        } else {
          primary += 'P';
          secondary += 'P';
          current += charAt(current + 1) === 'P' ? 2 : 1;
        }
        break;

      case 'R':
        primary += 'R';
        secondary += 'R';
        current += charAt(current + 1) === 'R' ? 2 : 1;
        break;

      case 'S':
        if (substr(current, 2) === 'SH') {
          primary += 'X';
          secondary += 'X';
          current += 2;
        } else if (['SIO', 'SIA'].includes(substr(current, 3))) {
          primary += 'X';
          secondary += 'S';
          current += 3;
        } else {
          primary += 'S';
          secondary += 'S';
          current += charAt(current + 1) === 'S' ? 2 : 1;
        }
        break;

      case 'T':
        if (['TION', 'TIAN'].includes(substr(current, 4))) {
          primary += 'X';
          secondary += 'X';
          current += 4;
        } else if (substr(current, 2) === 'TH') {
          primary += '0';
          secondary += 'T';
          current += 2;
        } else {
          primary += 'T';
          secondary += 'T';
          current += ['T', 'D'].includes(charAt(current + 1)) ? 2 : 1;
        }
        break;

      case 'W':
      case 'Y':
        if ('AEIOUY'.includes(charAt(current + 1))) {
          primary += ch;
          secondary += ch;
        }
        current += 1;
        break;

      case 'X':
        primary += 'KS';
        secondary += 'KS';
        current += charAt(current + 1) === 'X' ? 2 : 1;
        break;

      case 'Z':
        primary += 'S';
        secondary += 'S';
        current += charAt(current + 1) === 'Z' ? 2 : 1;
        break;

      default:
        current += 1;
        break;
    }
  }

  return [primary, secondary];
}

/**
 * Standard Levenshtein distance
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const m = a.length;
  const n = b.length;
  const d = [];

  for (let i = 0; i <= m; i++) d[i] = [i];
  for (let j = 0; j <= n; j++) d[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + cost
      );
    }
  }

  return d[m][n];
}

/**
 * Normalizes text for comparison (lowercase alphanumeric only)
 * @param {string} str
 * @returns {string}
 */
function normalize(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Builds normalized dictionary item
 * @param {string} term
 */
function createDictionaryItem(term) {
  const norm = normalize(term);
  const [pMeta, sMeta] = doubleMetaphone(term);
  const isMultiWord = /[\s_.-]/.test(term.trim());
  return {
    canonical: term,
    normalized: norm,
    soundex: soundex(term),
    pMeta,
    sMeta,
    isMultiWord,
  };
}

/**
 * Selects best alternative from Chromium's hypotheses
 * Prioritizes alternatives containing known technical keywords or aliases
 * @param {string} rawText
 * @param {string[]} alternatives
 * @param {Map<string, string>} aliasMap
 * @param {Map<string, any>} dictMap
 * @returns {string}
 */
function selectBestAlternative(rawText, alternatives, aliasMap, dictMap) {
  if (!alternatives || !Array.isArray(alternatives) || alternatives.length <= 1) {
    return rawText;
  }

  const candidates = [rawText, ...alternatives.filter(a => a && a !== rawText)];
  let bestCandidate = rawText;
  let bestScore = -1;

  for (const candidate of candidates) {
    let score = 0;
    const lower = candidate.toLowerCase();
    const words = lower.split(/\s+/);

    // Exact technical keyword presence (e.g. "kubernetes", "postgresql")
    for (const w of words) {
      const normW = normalize(w);
      if (normW.length >= 4 && !COMMON_ENGLISH_WORDS.has(normW)) {
        if (dictMap.has(normW)) {
          score += 10;
        }
      }
    }

    // Check alias misrecognitions
    for (const alias of aliasMap.keys()) {
      if (lower.includes(alias)) {
        score += 5;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }

  return bestCandidate;
}

/**
 * Tokenizes text while preserving punctuation and spacing
 * @param {string} text
 * @returns {Array<{ leading: string, word: string, trailing: string, space: string, raw: string }>}
 */
function tokenize(text) {
  if (!text) return [];
  const parts = text.match(/\S+|\s+/g) || [];
  const tokens = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (/^\s+$/.test(part)) {
      if (tokens.length > 0) {
        tokens[tokens.length - 1].space += part;
      } else {
        tokens.push({ leading: '', word: '', trailing: '', space: part, raw: part });
      }
      continue;
    }

    // Separate leading/trailing punctuation from word core
    const match = part.match(/^([^a-zA-Z0-9_]*)(.*?)([^a-zA-Z0-9_]*)$/);
    if (match && match[2]) {
      tokens.push({
        leading: match[1],
        word: match[2],
        trailing: match[3],
        space: '',
        raw: part,
      });
    } else {
      tokens.push({
        leading: part,
        word: '',
        trailing: '',
        space: '',
        raw: part,
      });
    }
  }

  return tokens;
}

/**
 * Cleans technical speech transcripts by replacing misheard technical terminology
 * with their canonical developer spelling and casing.
 *
 * @param {string} rawText Raw transcript from speech recognition
 * @param {object} [options]
 * @param {string} [options.techStack] Active interview tech stack (e.g. 'Node.js', 'PostgreSQL')
 * @param {string} [options.topic] Active question topic (e.g. 'Event Loop', 'RBAC')
 * @param {string[]} [options.expectedKeywords] Question's expected technical keywords
 * @param {string[]} [options.alternatives] Chromium speech recognition alternative hypotheses
 * @returns {string} Cleaned transcript
 */
export function cleanTechnicalTranscript(rawText, options = {}) {
  if (!rawText || typeof rawText !== 'string') {
    return rawText || '';
  }

  const { techStack, topic, expectedKeywords, alternatives } = options;

  // 1. Build active dictionary and alias maps
  const aliasMap = new Map();
  let maxPhraseWords = 3;

  for (const [k, v] of Object.entries(COMMON_MISRECOGNITIONS)) {
    aliasMap.set(k.toLowerCase(), v);
    aliasMap.set(normalize(k), v);
    const count = k.split(/\s+/).length;
    if (count > maxPhraseWords) maxPhraseWords = count;
  }

  // Adjust Next.js / NestJS default if techStack is Next.js
  if (techStack && techStack.toLowerCase().includes('next')) {
    aliasMap.set('next js', 'Next.js');
    aliasMap.set('nextjs', 'Next.js');
  }

  const dictMap = new Map();
  const dictList = [];

  const addTerm = (term) => {
    if (!term || typeof term !== 'string') return;
    const item = createDictionaryItem(term);
    if (!dictMap.has(item.normalized)) {
      dictMap.set(item.normalized, item);
      dictList.push(item);
    }
  };

  for (const term of COMMON_TECH_TERMS) {
    addTerm(term);
  }

  // 2. Dynamic vocabulary injection from question context
  if (techStack) addTerm(techStack);
  if (topic) addTerm(topic);

  if (Array.isArray(expectedKeywords)) {
    for (const kw of expectedKeywords) {
      if (!kw || typeof kw !== 'string') continue;
      addTerm(kw);

      // Register space-separated and spoken variants for compound identifiers
      const spaceVariant = kw.replace(/[_.-]/g, ' ').toLowerCase();
      aliasMap.set(spaceVariant, kw);
      aliasMap.set(normalize(spaceVariant), kw);
      const count = spaceVariant.split(/\s+/).length;
      if (count > maxPhraseWords) maxPhraseWords = count;
    }
  }

  // 3. Alternative hypotheses picker
  let textToClean = rawText;
  if (alternatives && Array.isArray(alternatives) && alternatives.length > 0) {
    textToClean = selectBestAlternative(rawText, alternatives, aliasMap, dictMap);
  }

  // 4. Sliding-window matching
  const tokens = tokenize(textToClean);
  let i = 0;

  while (i < tokens.length) {
    let matched = false;

    // Check sliding window sizes from maxPhraseWords down to 1 word
    for (let w = Math.min(maxPhraseWords, tokens.length - i); w >= 1; w--) {
      const windowTokens = tokens.slice(i, i + w);
      if (windowTokens.some(t => !t.word)) continue;

      const words = windowTokens.map(t => t.word);
      const phrase = words.join(' ').toLowerCase();
      const normPhrase = normalize(phrase);

      let canonical = null;

      // 4a. Exact alias match (multi-word and single-word)
      if (aliasMap.has(phrase)) {
        canonical = aliasMap.get(phrase);
      } else if (aliasMap.has(normPhrase)) {
        canonical = aliasMap.get(normPhrase);
      }

      // 4b. Multi-word exact dictionary matches (w > 1)
      if (!canonical && w > 1) {
        if (dictMap.has(normPhrase)) {
          const item = dictMap.get(normPhrase);
          if (item.isMultiWord && item.canonical !== words.join(' ')) {
            canonical = item.canonical;
          }
        }
      }

      // 4c. Single-word matches (w === 1)
      if (!canonical && w === 1) {
        const wordCore = words[0];
        const lowerWord = wordCore.toLowerCase();

        // Exact normalized dictionary match for technical terms
        if (dictMap.has(normPhrase)) {
          const item = dictMap.get(normPhrase);
          // Protect everyday English words unless explicitly in techStack/expectedKeywords
          const isStopWord = COMMON_ENGLISH_WORDS.has(lowerWord);
          const isExplicitContext = (
            (techStack && normalize(techStack) === normPhrase) ||
            (Array.isArray(expectedKeywords) && expectedKeywords.some(k => normalize(k) === normPhrase))
          );

          if (!isStopWord || isExplicitContext) {
            if (item.canonical !== wordCore) {
              canonical = item.canonical;
            }
          }
        }

        // Fuzzy/phonetic single-word match: only for longer non-English words
        if (!canonical && normPhrase.length > 5 && !COMMON_ENGLISH_WORDS.has(lowerWord)) {
          const [pMeta] = doubleMetaphone(normPhrase);

          for (const item of dictList) {
            if (item.isMultiWord) continue;
            if (item.normalized.length <= 5) continue;
            // Must share initial character
            if (item.normalized[0] !== normPhrase[0]) continue;

            const dist = levenshteinDistance(normPhrase, item.normalized);
            const phoneticMatch = pMeta && (pMeta === item.pMeta || pMeta === item.sMeta);

            if (dist <= 2 || (phoneticMatch && Math.abs(normPhrase.length - item.normalized.length) <= 2)) {
              canonical = item.canonical;
              break;
            }
          }
        }
      }

      if (canonical) {
        // Replace window tokens with the canonical term while preserving punctuation and spacing
        const firstToken = windowTokens[0];
        const lastToken = windowTokens[windowTokens.length - 1];

        const replacementToken = {
          leading: firstToken.leading,
          word: canonical,
          trailing: lastToken.trailing,
          space: lastToken.space,
          raw: `${firstToken.leading}${canonical}${lastToken.trailing}${lastToken.space}`,
        };

        tokens.splice(i, w, replacementToken);
        matched = true;
        break;
      }
    }

    i++;
  }

  // 5. Reconstruct final transcript
  let result = '';
  for (const t of tokens) {
    result += (t.leading || '') + (t.word || '') + (t.trailing || '') + (t.space || '');
  }

  return result;
}
