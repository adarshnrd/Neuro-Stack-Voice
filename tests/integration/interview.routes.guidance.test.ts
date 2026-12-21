import { createMockPrisma, MockSessionRecord } from '../helpers/mockPrisma';

const mock = createMockPrisma();

jest.mock('../../src/config/database', () => ({
  prisma: mock.prisma,
  pingDatabase: jest.fn(async () => true),
  disconnectDatabase: jest.fn(async () => undefined),
}));

import { randomUUID } from 'crypto';
import request from 'supertest';
import { createApp } from '../../src/app';

const GROQ_GUIDANCE_RESPONSE = {
  choices: [
    {
      message: {
        content: JSON.stringify({
          guidance: '### Key Concepts\n- Event loop phases\n### Model Answer\nHere is how to answer...',
        }),
      },
    },
  ],
};

function seedSession(overrides: Partial<MockSessionRecord> = {}): MockSessionRecord {
  const now = new Date();
  const record: MockSessionRecord = {
    id: randomUUID(),
    userId: null,
    techStack: 'Node.js',
    provider: 'groq',
    model: 'groq',
    difficultyLevel: 'software_engineer',
    questions: [
      { id: 1, question: 'Explain the event loop.', difficulty: 'medium', topic: 'Architecture', expectedKeywords: [] },
      { id: 2, question: 'What is clustering in Node?', difficulty: 'medium', topic: 'Scaling', expectedKeywords: [] },
    ],
    answers: [
      { questionId: 1, text: 'The event loop manages async I/O.', timestamp: now.toISOString() },
    ],
    evaluations: [
      { questionId: 1, status: 'completed', score: 8, summary: 'Good overview.' },
    ],
    status: 'active',
    finalEvaluation: null,
    jobDescription: null,
    questionHistory: null,
    extensionCount: 0,
    totalQuestions: 2,
    answeredCount: 1,
    interviewContext: null,
    userApiKeyUsed: false,
    historyEmail: null,
    resumeProfile: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
  mock.sessions.set(record.id, record);
  return record;
}

describe('POST /api/interviews/:sessionId/questions/:questionId/guidance', () => {
  const app = createApp();
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    mock.sessions.clear();
    fetchSpy = jest.spyOn(global, 'fetch').mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => GROQ_GUIDANCE_RESPONSE,
      text: async () => JSON.stringify(GROQ_GUIDANCE_RESPONSE),
    } as unknown as Response));
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('generates and persists guidance for an unattempted/skipped question', async () => {
    const session = seedSession();

    // Question 2 was not answered (unattempted/skipped) and has no evaluation record yet
    const res = await request(app)
      .post(`/api/interviews/${session.id}/questions/2/guidance`)
      .send();

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const updatedSession = res.body.session;
    const eval2 = updatedSession.evaluations.find((e: { questionId: number }) => e.questionId === 2);
    expect(eval2).toBeDefined();
    expect(eval2.status).toBe('completed');
    expect(eval2.score).toBeNull();
    expect(eval2.guidance).toContain('Key Concepts');

    // Stored in repository as well
    const inRepo = mock.sessions.get(session.id);
    const repoEval = (inRepo?.evaluations as Array<{ questionId: number; guidance?: string; score?: unknown }>).find(
      (e) => e.questionId === 2
    );
    expect(repoEval?.guidance).toContain('Key Concepts');
    expect(repoEval?.score).toBeNull();
  });

  it('returns cached guidance without calling AI if guidance already exists', async () => {
    const session = seedSession({
      evaluations: [
        { questionId: 1, status: 'completed', score: 8, summary: 'Good' },
        { questionId: 2, status: 'completed', score: null, guidance: 'Cached guidance from previous call.' },
      ],
    });

    const res = await request(app)
      .post(`/api/interviews/${session.id}/questions/2/guidance`)
      .send();

    expect(res.status).toBe(200);
    expect(res.body.session.evaluations.find((e: { questionId: number }) => e.questionId === 2).guidance).toBe(
      'Cached guidance from previous call.'
    );
    // Fetch should not have been called for guidance
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('still supports guidance for answered questions whose evaluation failed', async () => {
    const session = seedSession({
      answers: [
        { questionId: 1, text: 'My answer', timestamp: new Date().toISOString() },
      ],
      evaluations: [
        { questionId: 1, status: 'failed', feedback: 'All providers failed' },
      ],
    });

    const res = await request(app)
      .post(`/api/interviews/${session.id}/questions/1/guidance`)
      .send();

    expect(res.status).toBe(200);
    const eval1 = res.body.session.evaluations.find((e: { questionId: number }) => e.questionId === 1);
    expect(eval1.status).toBe('failed'); // preserves existing status
    expect(eval1.guidance).toContain('Key Concepts');
  });

  it('rejects guidance with 400 for a successfully scored answered question', async () => {
    const session = seedSession({
      answers: [
        { questionId: 1, text: 'Answer text', timestamp: new Date().toISOString() },
      ],
      evaluations: [
        { questionId: 1, status: 'completed', score: 9 },
      ],
    });

    const res = await request(app)
      .post(`/api/interviews/${session.id}/questions/1/guidance`)
      .send();

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Answer guidance is only available');
  });

  it('rejects guidance with 404 for a non-existent question ID', async () => {
    const session = seedSession();

    const res = await request(app)
      .post(`/api/interviews/${session.id}/questions/999/guidance`)
      .send();

    expect(res.status).toBe(404);
  });

  it('generates guidance for unattempted questions in a historical completed session and caches it on subsequent calls', async () => {
    const session = seedSession({
      status: 'completed',
      answers: [{ questionId: 1, text: 'Answer 1', timestamp: new Date().toISOString() }],
      evaluations: [{ questionId: 1, status: 'completed', score: 8, summary: 'Good' }],
    });

    // First call generates guidance
    const res1 = await request(app)
      .post(`/api/interviews/${session.id}/questions/2/guidance`)
      .send();

    expect(res1.status).toBe(200);
    expect(res1.body.success).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const evalEntry = res1.body.session.evaluations.find((e: { questionId: number }) => e.questionId === 2);
    expect(evalEntry.guidance).toBeDefined();
    expect(evalEntry.score).toBeNull();
    expect(evalEntry.status).toBe('completed');

    // Second call returns cached guidance without calling fetch again
    const res2 = await request(app)
      .post(`/api/interviews/${session.id}/questions/2/guidance`)
      .send();

    expect(res2.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1); // Still 1, did not call AI again
    expect(res2.body.session.evaluations.find((e: { questionId: number }) => e.questionId === 2).guidance).toBe(
      evalEntry.guidance
    );
  });
});
