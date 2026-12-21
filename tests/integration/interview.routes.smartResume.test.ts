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
import interviewService from '../../src/services/interview.service';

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
      { id: 1, question: 'Question 1', difficulty: 'medium', topic: 'General', expectedKeywords: [] },
      { id: 2, question: 'Question 2', difficulty: 'medium', topic: 'General', expectedKeywords: [] },
      { id: 3, question: 'Question 3', difficulty: 'medium', topic: 'General', expectedKeywords: [] },
    ],
    answers: [
      { questionId: 1, text: 'Answer 1', timestamp: now.toISOString() },
    ],
    evaluations: [
      { questionId: 1, status: 'completed', score: 8, summary: 'Good' },
    ],
    status: 'completed',
    finalEvaluation: null,
    jobDescription: null,
    questionHistory: null,
    extensionCount: 0,
    totalQuestions: 3,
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

describe('POST /api/interviews/:sessionId/resume (Smart Resume)', () => {
  const app = createApp();

  beforeEach(() => {
    mock.sessions.clear();
  });

  it('resumes a session with unanswered questions and returns the first unanswered index', async () => {
    const session = seedSession();

    const res = await request(app)
      .post(`/api/interviews/${session.id}/resume`)
      .send();

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.resumeQuestionIndex).toBe(1); // Question 2 is at index 1
    expect(res.body.session.status).toBe('active');

    // Verify stored state in repository
    const stored = mock.sessions.get(session.id);
    expect(stored?.status).toBe('active');
  });

  it('rejects with 400 if all questions in the session have already been answered', async () => {
    const session = seedSession({
      answers: [
        { questionId: 1, text: 'Answer 1', timestamp: new Date().toISOString() },
        { questionId: 2, text: 'Answer 2', timestamp: new Date().toISOString() },
        { questionId: 3, text: 'Answer 3', timestamp: new Date().toISOString() },
      ],
    });

    const res = await request(app)
      .post(`/api/interviews/${session.id}/resume`)
      .send();

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('All questions in this interview have already been answered');
  });

  it('rejects with 404 for a non-existent session ID', async () => {
    const nonExistentId = randomUUID();

    const res = await request(app)
      .post(`/api/interviews/${nonExistentId}/resume`)
      .send();

    expect(res.status).toBe(404);
  });

  it('rejects with 404 if the session belongs to a different authenticated user', async () => {
    const session = seedSession({
      userId: 'user-owner-123',
    });

    // Request made without auth or as anonymous
    const res = await request(app)
      .post(`/api/interviews/${session.id}/resume`)
      .send();

    expect(res.status).toBe(404);
  });

  it('resumes from index 0 when zero questions have been answered', async () => {
    const session = seedSession({
      answers: [],
      evaluations: [],
      status: 'completed',
    });

    const res = await request(app)
      .post(`/api/interviews/${session.id}/resume`)
      .send();

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.resumeQuestionIndex).toBe(0);
    expect(res.body.session.status).toBe('active');
  });

  it('identifies the first gap in questions correctly (e.g. Q1 and Q3 answered, Q2 unanswered)', async () => {
    const session = seedSession({
      answers: [
        { questionId: 1, text: 'Answer 1', timestamp: new Date().toISOString() },
        { questionId: 3, text: 'Answer 3', timestamp: new Date().toISOString() },
      ],
      evaluations: [
        { questionId: 1, status: 'completed', score: 8 },
        { questionId: 3, status: 'completed', score: 7 },
      ],
      status: 'completed',
    });

    const res = await request(app)
      .post(`/api/interviews/${session.id}/resume`)
      .send();

    expect(res.status).toBe(200);
    expect(res.body.resumeQuestionIndex).toBe(1); // Q2 is index 1
    expect(res.body.session.status).toBe('active');
  });

  it('waits for real evaluation in endSession when a previously-studied skipped question is resumed and answered', async () => {
    const session = seedSession({
      evaluations: [
        { questionId: 1, status: 'completed', score: 8, summary: 'Good' },
        {
          questionId: 2,
          status: 'completed',
          score: null,
          guidance: 'Study guide',
          summary: 'Study guide and model answer requested for unattempted question.',
        },
      ],
    });

    const evalPayload = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              score: 9,
              summary: 'Strong answer on Q2',
              strengths: 'Clear explanation',
              gaps: '',
              improvementAreas: '',
              betterAnswer: 'N/A',
              studyPoints: [],
            }),
          },
        },
      ],
    };
    const finalPayload = {
      choices: [
        {
          message: {
            content: JSON.stringify({ overallFeedback: 'Solid overall performance.' }),
          },
        },
      ],
    };

    const fetchSpy = jest.spyOn(global, 'fetch').mockImplementation(async (_url, init) => {
      const bodyStr = typeof init?.body === 'string' ? init.body : '';
      const isEval = bodyStr.includes('studyPoints');
      const payload = isEval ? evalPayload : finalPayload;
      return {
        ok: true,
        status: 200,
        json: async () => payload,
        text: async () => JSON.stringify(payload),
      } as unknown as Response;
    });

    try {
      const resumeRes = await request(app).post(`/api/interviews/${session.id}/resume`).send();
      expect(resumeRes.status).toBe(200);

      await interviewService.submitAnswer(session.id, null, 2, 'My resumed answer for question 2');
      const { session: completed } = await interviewService.endSession(session.id, null);

      const q2Eval = completed?.evaluations.find((e) => e.questionId === 2);
      expect(q2Eval?.score).toBe(9);
      expect(q2Eval?.summary).toBe('Strong answer on Q2');
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
