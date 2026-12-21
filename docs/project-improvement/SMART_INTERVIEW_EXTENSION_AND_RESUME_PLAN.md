# Implementation Plan: Smart Interview Extension & Resume for Unanswered Questions

**Document Status:** READY FOR IMPLEMENTATION  
**Feature Name:** Smart Extension Choice (Resume Unanswered Questions vs. Generate +5 New Questions)  
**Parent Roadmap:** Phase 3 of `docs/project-improvement/SKIPPED_QUESTIONS_STUDY_GUIDE_AND_API_TROUBLESHOOTING.md`  

---

## 1. Executive Summary & Problem Definition

In NeuroStack Voice, a candidate may choose to end an interview early (e.g. at Question 10 of a 20-question session). When this happens:
- Questions 1 through 10 have candidate answers and evaluation results.
- Questions 11 through 20 were already generated, but remain **unattempted / skipped**.
- At the bottom of the completion screen, two primary actions exist:
  `[ + Extend Interview (+5 Questions) ]` and `[ ↺ Start New Interview ]`.

### The Problem with Current Behavior:
When a user clicks `[ + Extend Interview (+5 Questions) ]`:
1. The app calls `POST /api/interviews/:sessionId/extend`, asking the AI model to generate 5 **brand new questions** (IDs 21–25).
2. The 10 already-generated unanswered questions (Q11–Q20) are permanently bypassed and never asked.
3. This wastes API quota, tokens, and time by querying the LLM for new questions when 10 perfectly good interview questions are already loaded and waiting in the session.

---

## 2. Proposed Solution: The Smart Extend Dialog

When the user clicks `[ + Extend Interview (+5 Questions) ]`, the application inspects the session:

* **Scenario A: All questions were answered (`unansweredCount === 0`)**:
  * Directly proceeds to call the backend `/extend` endpoint to generate 5 new questions with AI (no dialog needed).

* **Scenario B: Unanswered questions exist (`unansweredCount > 0`, e.g. 10 remaining)**:
  * Presents an interactive, accessible modal dialog with two clear options:

```
┌────────────────────────────────────────────────────────────────────────┐
│                      Extend Your Interview                             │
│                                                                        │
│  You have 10 unanswered questions remaining from this interview.       │
│  How would you like to proceed?                                        │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  ▶ Resume Unanswered Questions (Recommended)                     │  │
│  │    Continue where you left off at Question 11 of 20.             │  │
│  │    Instant — no waiting for AI question generation.              │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  ✨ Generate 5 Brand New Questions                                │  │
│  │    Keep unanswered questions as skipped and generate 5 new ones. │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│                                                            [ Cancel ]  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. End-to-End User Flow

### Flow 1: Candidate Chooses "Resume Unanswered Questions"
1. Candidate clicks **"Resume Unanswered Questions"**.
2. Frontend sends `POST /api/interviews/:sessionId/resume`.
3. Backend:
   * Verifies session ownership and finds the index of the first unanswered question (`firstUnansweredIndex = 10` for Q11).
   * Sets `session.status = 'active'` (enabling `submitAnswer` to accept submissions again).
   * Returns `{ success: true, session, resumeQuestionIndex: 10 }`.
4. Frontend:
   * Sets `this.currentQuestionIndex = 10`.
   * Transitions state to `STATE.INTERVIEWING` and displays `#interview-panel`.
   * Reconnects socket or re-joins room if necessary.
   * Calls `this.askCurrentQuestion()`.
   * The text-to-speech engine speaks Question 11, the timer starts, and the candidate continues seamlessly.

### Flow 2: Candidate Chooses "Generate 5 Brand New Questions"
1. Candidate clicks **"Generate 5 Brand New Questions"**.
2. Frontend calls existing `POST /api/interviews/:sessionId/extend` with `{ additionalCount: 5 }`.
3. Backend generates questions 21–25 and appends them to `session.questions`.
4. Frontend advances `currentQuestionIndex` to the first newly added question and continues the interview.

---

## 4. Technical Architecture & File Changes

### 4.1 Backend Service (`src/services/interview.service.ts`)
Add a new method `resumeSession`:
```typescript
async resumeSession(
  sessionId: string,
  userId: string | null
): Promise<{ session: SessionData; resumeQuestionIndex: number }> {
  const session = await this.getOwnedSession(sessionId, userId);

  const answeredIds = new Set((session.answers || []).map((a) => a.questionId));
  const firstUnansweredIndex = session.questions.findIndex((q) => !answeredIds.has(q.id));

  if (firstUnansweredIndex === -1) {
    throw new AppError('All questions in this interview have already been answered.', 400);
  }

  const updated = await interviewRepository.updateSessionWith(sessionId, () => ({
    status: 'active',
  }));

  return {
    session: updated || session,
    resumeQuestionIndex: firstUnansweredIndex,
  };
}
```

### 4.2 Backend Controller & Routes
* **Controller (`src/http/controllers/interview.controller.ts`):**
  ```typescript
  async resumeSession(req: Request, res: Response, next: NextFunction) {
    try {
      const sessionId = req.params.sessionId;
      const userId = req.user?.id || null;
      const result = await interviewService.resumeSession(sessionId, userId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
  ```
* **Route (`src/http/routes/interview.routes.ts`):**
  ```typescript
  router.post('/:sessionId/resume', interviewController.resumeSession);
  ```

### 4.3 Frontend UI Manager (`public/js/uiManager.js`)
Add a clean modal dialog to `uiManager.js` that displays the choices:
* `showExtendChoiceModal({ unansweredCount, nextQuestionNumber, totalCount, onResume, onGenerateNew })`
* Includes keyboard accessibility (`Esc` to cancel, `Enter` to select recommended option).

### 4.4 Frontend App Controller (`public/js/app.js`)
Update `extendInterview()` in `public/js/app.js`:
```javascript
async extendInterview() {
  if (!this.session) return;

  const answeredIds = new Set(Object.keys(this.answers).map(Number));
  const firstUnansweredIndex = this.questions.findIndex((q) => !answeredIds.has(q.id));
  const unansweredCount = this.questions.filter((q) => !answeredIds.has(q.id)).length;

  if (unansweredCount > 0 && firstUnansweredIndex !== -1) {
    // Show choice modal
    this.ui.showExtendChoiceModal({
      unansweredCount,
      nextQuestionNumber: firstUnansweredIndex + 1,
      totalCount: this.questions.length,
      onResume: () => this.resumeUnansweredQuestions(firstUnansweredIndex),
      onGenerateNew: () => this._executeExtendWithNewQuestions(),
    });
    return;
  }

  // If no unanswered questions exist, directly extend with new questions
  await this._executeExtendWithNewQuestions();
}
```

Add `resumeUnansweredQuestions`:
```javascript
async resumeUnansweredQuestions(firstUnansweredIndex) {
  try {
    const resp = await fetch(`/api/interviews/${this.session.id}/resume`, { method: 'POST' });
    const data = await resp.json();
    if (!data.success) throw new Error(data.error || 'Failed to resume interview');

    this.session = data.data.session;
    this.currentQuestionIndex = data.data.resumeQuestionIndex;

    this.ui.showPanel('interview-panel');
    this.setState(STATE.INTERVIEWING);
    this.askCurrentQuestion();
  } catch (err) {
    this._showToast('Unable to resume interview: ' + err.message, 'error');
  }
}
```

---

## 5. Edge Cases & Safeguards

1. **Re-completing the Resumed Interview:**
   When the candidate finishes the newly resumed questions (or clicks "End Interview" again), `endSession` will run normally, scoring all newly submitted answers and recalculating the final report score.
2. **Double Submission Guard:**
   `session.answers` retains all answers previously submitted (e.g. Q1–Q10). The existing guard `alreadyAnswered` in `submitAnswer` ensures previously submitted questions cannot be overwritten or corrupted.
3. **Socket Reconnection:**
   If the socket timed out during the review screen, the socket automatically re-joins the session room on resume.
4. **Token & Rate Limit Savings:**
   Resuming unanswered questions requires **zero LLM generation calls**, preserving your Groq/Gemini TPM limits and avoiding unnecessary latency.

---

## 6. Implementation Readiness
* This plan is standalone and builds cleanly on top of existing session state and routes.
* Can be implemented alongside Phase 2 (Study Guides) without conflicts.
