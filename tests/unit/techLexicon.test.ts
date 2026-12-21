import {
  cleanTechnicalTranscript,
  soundex,
  doubleMetaphone,
  levenshteinDistance,
  COMMON_TECH_TERMS,
} from '../../public/js/techLexicon';
import { RecognitionEngine } from '../../public/js/recognitionEngine';

describe('techLexicon - Client-Side Technical Lexicon Engine', () => {
  describe('Required Test Cases', () => {
    it('cleans PostgreSQL and Prisma from phonetic misrecognition', () => {
      const input = 'we use post grey sequel with prisma';
      const expected = 'we use PostgreSQL with Prisma';
      expect(cleanTechnicalTranscript(input)).toBe(expected);
    });

    it('cleans RBAC and JSON Web Token from phonetic misrecognition', () => {
      const input = 'implemented are back using jason web token';
      const expected = 'implemented RBAC using JSON Web Token';
      expect(cleanTechnicalTranscript(input)).toBe(expected);
    });

    it('cleans uv_queue_work from phonetic misrecognition', () => {
      const input = "the event loop delegates to you've cue work";
      const expected = 'the event loop delegates to uv_queue_work';
      expect(cleanTechnicalTranscript(input)).toBe(expected);
    });

    it('cleans Kubernetes from phonetic misrecognition', () => {
      const input = 'deployed on cooper netties cluster';
      const expected = 'deployed on Kubernetes cluster';
      expect(cleanTechnicalTranscript(input)).toBe(expected);
    });

    it('respects casing and punctuation of unaffected words', () => {
      const input = 'Hello! We use post grey sequel with prisma, right?';
      const expected = 'Hello! We use PostgreSQL with Prisma, right?';
      expect(cleanTechnicalTranscript(input)).toBe(expected);
    });
  });

  describe('Additional Developer Terms & Chrome Misrecognitions', () => {
    it('cleans Kafka, Redis, NestJS, and libuv', () => {
      expect(cleanTechnicalTranscript('we stream events via cough car')).toBe(
        'we stream events via Kafka'
      );
      expect(cleanTechnicalTranscript('cached in red is memory store')).toBe(
        'cached in Redis memory store'
      );
      expect(cleanTechnicalTranscript('built with next chase backend')).toBe(
        'built with NestJS backend'
      );
      expect(cleanTechnicalTranscript('asynchronous I/O handled by leave you')).toBe(
        'asynchronous I/O handled by libuv'
      );
    });

    it('cleans Nginx, CI/CD, GraphQL, and gRPC', () => {
      expect(cleanTechnicalTranscript('routed through engine x proxy')).toBe(
        'routed through Nginx proxy'
      );
      expect(cleanTechnicalTranscript('automated see eye see dee pipeline')).toBe(
        'automated CI/CD pipeline'
      );
      expect(cleanTechnicalTranscript('queried using graph ql endpoint')).toBe(
        'queried using GraphQL endpoint'
      );
      expect(cleanTechnicalTranscript('microservices talk over g rpc')).toBe(
        'Microservices talk over gRPC'
      );
    });

    it('cleans AsyncLocalStorage and Bcrypt', () => {
      expect(cleanTechnicalTranscript('pass request context in a sink local storage')).toBe(
        'pass request context in AsyncLocalStorage'
      );
      expect(cleanTechnicalTranscript('passwords hashed with bee crypt')).toBe(
        'passwords hashed with Bcrypt'
      );
    });
  });

  describe('Dynamic Vocabulary Injection', () => {
    it('injects question expectedKeywords and replaces misheard terms', () => {
      const input = 'the queue processes with custom worker thread pool';
      const result = cleanTechnicalTranscript(input, {
        techStack: 'Node.js',
        topic: 'Thread Pool',
        expectedKeywords: ['custom_worker_thread_pool'],
      });
      expect(result).toBe('the queue processes with custom_worker_thread_pool');
    });

    it('biases Next.js when techStack is Next.js', () => {
      const input = 'built with next js frontend';
      const result = cleanTechnicalTranscript(input, {
        techStack: 'Next.js',
      });
      expect(result).toBe('built with Next.js frontend');
    });
  });

  describe('Alternative Hypotheses Picker', () => {
    it('prioritizes an alternative with a known technical keyword over everyday English', () => {
      const rawText = 'deployed on cooper netties cluster';
      const alternatives = [
        'deployed on cooper netties cluster',
        'deployed on kubernetes cluster',
        'deployed on cooper net ties cluster',
      ];
      const result = cleanTechnicalTranscript(rawText, { alternatives });
      expect(result).toBe('deployed on Kubernetes cluster');
    });
  });

  describe('Phonetic and Distance Algorithms', () => {
    it('computes Soundex codes accurately', () => {
      expect(soundex('PostgreSQL')).toBe('P232');
      expect(soundex('Prisma')).toBe('P625');
    });

    it('computes Double Metaphone codes', () => {
      const [primary] = doubleMetaphone('Kubernetes');
      const [cooperPrimary] = doubleMetaphone('coopernetties');
      expect(primary).toBe(cooperPrimary);
    });

    it('computes Levenshtein distance', () => {
      expect(levenshteinDistance('docker', 'docker')).toBe(0);
      expect(levenshteinDistance('dockr', 'docker')).toBe(1);
      expect(levenshteinDistance('dockrr', 'docker')).toBe(1);
      expect(levenshteinDistance('kitten', 'sitting')).toBe(3);
    });

    it('loads ~300 common technical terms', () => {
      expect(COMMON_TECH_TERMS.length).toBeGreaterThanOrEqual(100);
      expect(COMMON_TECH_TERMS).toContain('PostgreSQL');
      expect(COMMON_TECH_TERMS).toContain('Kubernetes');
      expect(COMMON_TECH_TERMS).toContain('Docker');
      expect(COMMON_TECH_TERMS).toContain('GraphQL');
    });
  });

  describe('Edge Cases', () => {
    it('handles empty, null, or undefined gracefully', () => {
      expect(cleanTechnicalTranscript('')).toBe('');
      expect(cleanTechnicalTranscript(null as unknown as string)).toBe('');
      expect(cleanTechnicalTranscript(undefined as unknown as string)).toBe('');
    });

    it('handles text with no technical terms without alteration', () => {
      const text = 'I have five years of experience leading engineering teams.';
      expect(cleanTechnicalTranscript(text)).toBe(text);
    });
  });

  describe('RecognitionEngine Integration', () => {
    let originalWindow: unknown;

    class MockSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = '';
      maxAlternatives = 1;
      onresult: ((event: unknown) => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start = jest.fn();
      stop = jest.fn();
    }

    beforeAll(() => {
      originalWindow = (globalThis as Record<string, unknown>).window;
      (globalThis as Record<string, unknown>).window = {
        webkitSpeechRecognition: MockSpeechRecognition,
      };
    });

    afterAll(() => {
      (globalThis as Record<string, unknown>).window = originalWindow;
    });

    it('sets question context on RecognitionEngine', () => {
      const engine = new RecognitionEngine();
      expect(engine.isSupported()).toBe(true);

      engine.setQuestionContext({
        techStack: 'Node.js',
        topic: 'Event Loop',
        expectedKeywords: ['uv_queue_work', 'thread pool'],
      });

      expect(
        (engine as unknown as { questionContext: Record<string, unknown> }).questionContext
      ).toEqual({
        techStack: 'Node.js',
        topic: 'Event Loop',
        expectedKeywords: ['uv_queue_work', 'thread pool'],
      });
    });

    it('cleans final transcript using question context and hypotheses on onresult', () => {
      const engine = new RecognitionEngine();
      engine.setQuestionContext({
        techStack: 'Node.js',
        expectedKeywords: ['uv_queue_work'],
      });

      const onResult = jest.fn();
      const onSilence = jest.fn();
      engine.start(onResult, onSilence);

      const mockEvent = {
        resultIndex: 0,
        results: [
          Object.assign([
            { transcript: "the event loop delegates to you've cue work" },
            { transcript: 'the event loop delegates to uv queue work' },
          ], { isFinal: true }),
        ],
      };

      (
        engine as unknown as { recognition: { onresult: (ev: unknown) => void } }
      ).recognition.onresult(mockEvent);

      expect(onResult).toHaveBeenCalledWith({
        interim: '',
        final: 'the event loop delegates to uv_queue_work',
      });

      engine.stop();
    });

    it('cleans full transcript on stop()', () => {
      const engine = new RecognitionEngine();
      engine.setQuestionContext({
        techStack: 'PostgreSQL',
      });

      const onResult = jest.fn();
      const onSilence = jest.fn();
      engine.start(onResult, onSilence);

      // Simulate accumulated raw text
      (engine as unknown as { finalTranscript: string }).finalTranscript =
        'we use post grey sequel with prisma';

      const fullText = engine.stop();
      expect(fullText).toBe('we use PostgreSQL with Prisma');
    });
  });
});
