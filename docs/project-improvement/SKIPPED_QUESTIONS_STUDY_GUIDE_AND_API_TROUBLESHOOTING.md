# Implementation Plan: Skipped/Unattempted Question Study Guides & AI Provider Troubleshooting

**Document Status:** READY FOR IMPLEMENTATION  
**Target Feature:** On-Demand Model Answers & Study Guides for Skipped/Unattempted Questions (Live & Historical Sessions)  
**Related Incidents:** Groq & Gemini LLM Authentication Failures, Groq Whisper STT 401 Error, Gemini STT Timeout  

---

## 1. Executive Summary

During interview sessions, users may skip questions or finish an interview early, leaving remaining questions unattempted (e.g., questions Q11–Q20 in a 20-question session). Currently, the review screen marks these cards with a `Skipped` badge and renders only:
> *"This question was not attempted."*

This plan outlines a **3-Phase Modular Roadmap** to address credentials, study guidance, and smart interview resumption:

| Phase | Module | Scope & Documentation |
| :--- | :--- | :--- |
| **Phase 1** | **API Keys & Model Connectivity** | Resolve Groq/Gemini LLM 400/401 and Groq Whisper STT 401 errors. (Documented in §2, §3, §7 below). |
| **Phase 2** | **On-Demand Study Guides** | Allow candidates to generate & view model answers for skipped/unattempted questions (both live and historical sessions). (Documented in §4, §5, §6 below). |
| **Phase 3** | **Smart Interview Extension & Resume** | When extending an interview that has unanswered questions, offer the choice to resume where left off vs. generate +5 new questions. (Detailed in [SMART_INTERVIEW_EXTENSION_AND_RESUME_PLAN.md](./SMART_INTERVIEW_EXTENSION_AND_RESUME_PLAN.md)). |

---

## 2. Diagnosis of Observed Issues

### Issue 1: LLM Question Generation Failure on Gemini & Groq
* **Observed Log:**
  ```text
  [ERROR] Gemini API error response {"provider":"google","model":"gemini-3.5-flash","statusCode":400,"body":"API key not valid..."}
  [WARN] question generation: provider failed {"provider":"google", ... "nextProvider":"groq"}
  [ERROR] Groq API error response {"provider":"Groq","model":"openai/gpt-oss-120b","statusCode":401,"body":"{\"error\":{\"message\":\"Invalid API Key\"...}}"}
  [WARN] question generation: provider failed {"provider":"groq", ... "nextProvider":"nvidia"}
  [WARN] question generation: succeeded after switching provider {"provider":"nvidia"}
  ```
* **Root Cause:**
  1. `GEMINI_API_KEY` in `.env` is invalid or formatted as an oauth/session string rather than a standard Google AI Studio API key (starts with `AIzaSy...`).
  2. `GROQ_API_KEY` in `.env` (`gsk_g17gg17...`) is invalid, expired, or revoked (confirmed via direct `curl.exe` to `https://api.groq.com/openai/v1/models` returning HTTP 401).
  3. The model configured in `.env` (`openai/gpt-oss-120b`) is **valid** on Groq Cloud; the failure was purely authentication, not an obsolete model identifier.
  4. The application's resilient 3-provider fallback chain worked as intended: it tried Google → Groq → NVIDIA, and NVIDIA succeeded, allowing the interview to start.

### Issue 2: Voice Model (Groq Whisper & Gemini STT) Failure
* **Observed Log:**
  ```text
  [WARN] Groq transcription: API error response {"provider":"groq-stt","statusCode":401,"body":"{\"error\":{\"message\":\"Invalid API Key\"...}}"}
  [WARN] Gemini transcription request failed {"provider":"gemini-stt","error":"This operation was aborted"}
  [WARN] Transcription: every configured provider failed {"tried":["groq","gemini"]}
  POST /api/interviews/.../questions/7/transcribe 200 17344.341 ms
  ```
* **Root Cause:**
  1. `transcriptionService.ts` uploads answer audio to Groq's endpoint (`https://api.groq.com/openai/v1/audio/transcriptions`) with model `whisper-large-v3-turbo`.
  2. It shares `GROQ_API_KEY` from `.env`. Because that key is invalid, Groq rejects the audio request immediately with `401 Unauthorized`. The Whisper model is not the problem; it never ran because the key was rejected.
  3. The service then fell back to Gemini STT (`STT_PROVIDER_CHAIN=groq,gemini`). With an invalid `GEMINI_API_KEY` and network delay, the request hung until the 15-second timeout (`STT_TIMEOUT_MS=15000`) fired, aborting the connection (`"This operation was aborted"`).
  4. The system gracefully handled the failure: it logged a warning and safely fell back to the client browser's local Web Speech API transcript without interrupting the interview.

---

## 3. Active Groq Models Reference

When updating Groq configurations, the following models are actively supported on GroqCloud:

| Category | Model Identifier | Context / Description |
| :--- | :--- | :--- |
| **Reasoning / General LLM** | `openai/gpt-oss-120b` | 131k context, high capacity (Current default in `.env`) |
| **Fast LLM** | `openai/gpt-oss-20b` | 131k context, low latency |
| **Multimodal / Reasoning** | `qwen/qwen3.8-27b` | 131k context, text and vision |
| **Advanced LLM** | `minimaxai/minimax-m2.7` | High performance reasoning |
| **Speech-to-Text (Voice)** | `whisper-large-v3-turbo` | Fast multilingual transcription (Set in `STT_GROQ_MODEL`) |
| **Speech-to-Text (Voice)** | `whisper-large-v3` | High precision multilingual transcription |

*(Legacy models like `llama-3.3-70b-versatile` and `mixtral-8x7b-32768` have been deprecated or restricted on free tiers).*

---

## 4. Addon Feature: Study Guides for Skipped & Unattempted Questions

### 4.1 Current Architecture vs. Desired State

```
Current Flow (Skipped Questions):
User finishes interview OR opens an older conversation from History
  → uiManager._renderQuestionItems detects `!wasAnswered`
  → Displays badge: "Skipped"
  → Displays body: "This question was not attempted." (No study content or button)
  → Calling /guidance endpoint throws 400: "Answer guidance is only available for a question whose scoring genuinely failed."

New Flow (With Study Guide Addon):
User finishes interview OR opens an older conversation from History
  → uiManager._renderQuestionItems detects `!wasAnswered`
  → Displays badge: "Skipped"
  → Checks if guidance already cached on evaluation record:
      - If cached: Renders Markdown Study Guide (Key Concepts, Model Answer, Common Pitfalls)
      - If not cached: Displays interactive button: [💡 Prepare Model Answer / Study Guide]
  → User clicks button:
      → Client dispatches POST /api/interviews/:sessionId/questions/:questionId/guidance
      → Server generates level-aware guidance via provider chain (NVIDIA / Groq / Gemini)
      → Result cached in session evaluations in DB/memory (no redundant AI calls on refresh)
      → Card refreshes automatically with rich markdown study material
```

### 4.2 Why On-Demand Lazy Generation is Optimal
Generating model answers for 10–20 skipped questions all at once when an interview ends would:
1. Spike API token consumption (4,000–8,000 tokens per prompt across 10+ questions).
2. Risk hitting provider Rate Limits / Tokens-Per-Minute (TPM) ceilings (especially Groq free tier).
3. Delay interview completion if run synchronously.

By loading study guides **on-demand** when the user clicks the button for a specific skipped question, requests are instant, cost-effective, and cached permanently once loaded.

---

## 5. Support for Older Conversations & Past History

Candidates frequently revisit past interviews in the **History tab** (`public/js/app.js` and `public/js/uiManager.js`). In historical sessions, skipped or unattempted questions also currently show the static italic note `"This question was not attempted."`

### 5.1 Historical Session Integration
1. **Shared Renderer Architecture:**
   Both the live completion view (`#questions-breakdown`) and the historical interview modal (`#detail-questions-breakdown`) share the exact same rendering pipeline: `uiManager._renderQuestionItems()`.
2. **Event Delegation Already in Place:**
   `app.js` already listens for clicks on `.q-guidance-btn` across both containers:
   ```javascript
   // Live breakdown:
   this._listen(this.ui.el('questions-breakdown'), 'click', (e) => {
     const btn = e.target.closest('.q-guidance-btn');
     if (!btn || btn.disabled) return;
     this.getAnswerGuidance(this.session?.id, Number(btn.dataset.questionId), btn, 'questions-breakdown');
   });

   // Historical interview detail modal (Older Conversations):
   this._listen(this.ui.el('detail-questions-breakdown'), 'click', (e) => {
     const btn = e.target.closest('.q-guidance-btn');
     if (!btn || btn.disabled) return;
     this.getAnswerGuidance(this._historyDetailSessionId, Number(btn.dataset.questionId), btn, 'detail-questions-breakdown');
   });
   ```
3. **Seamless Persistence for Past Sessions:**
   When a user clicks **"💡 Prepare Model Answer"** on an old session from history:
   * The backend fetches the historical session from the database (via `sessionId`).
   * The AI generates the model answer calibrated to the difficulty level and tech stack recorded for that historical interview.
   * `interviewRepository.updateSessionWith(sessionId, ...)` persists the new `guidance` onto that historical interview record in Supabase/PostgreSQL.
   * Next time the user opens that old interview from History, the answer is already there — no second AI call needed!

---

## 6. Technical Implementation Steps

### Step 1: Update Backend Service (`src/services/interview.service.ts`)
* **File:** [src/services/interview.service.ts](file:///e:/Neuro-Stack-Voice/src/services/interview.service.ts#L970-L1015)
* **Changes:**
  1. Modify `getAnswerGuidance` validation check to permit unattempted/skipped questions:
     ```typescript
     const isSkippedOrUnattempted = !session.answers || !session.answers.some((a) => a.questionId === questionId && a.text?.trim());
     const isFailedEvaluation =
       !!evalEntry && (evalEntry.status === 'failed' || (!evalEntry.status && evalEntry.unavailable));

     if (!isFailedEvaluation && !isSkippedOrUnattempted) {
       throw new AppError(
         'Answer guidance is only available for unattempted questions or questions whose scoring failed.',
         400
       );
     }
     ```
  2. Handle session persistence when `evalEntry` does not yet exist:
     When a question was never attempted (in live or historical sessions), `session.evaluations` does not yet contain an entry for it. The update function will insert a new evaluation record:
     ```typescript
     const updated = await interviewRepository.updateSessionWith(sessionId, (current) => {
       const existingEvals = current.evaluations || [];
       const currentEntry = existingEvals.find((e) => e.questionId === questionId);
       
       const updatedEntry = currentEntry
         ? { ...currentEntry, guidance: result.guidance }
         : {
             questionId,
             guidance: result.guidance,
             status: 'completed' as const,
             score: null,
             summary: 'Study guide and model answer requested for unattempted question.',
           };

       const evaluations = [
         ...existingEvals.filter((e) => e.questionId !== questionId),
         updatedEntry,
       ];
       return { evaluations };
     });
     ```

### Step 2: Update Prompt Builder Calibration (`src/utils/promptBuilder.ts`)
* **File:** [src/utils/promptBuilder.ts](file:///e:/Neuro-Stack-Voice/src/utils/promptBuilder.ts#L630-L649)
* **Refinement:**
  Make the framing in `getAnswerGuidancePrompt` neutral so it accurately handles both failed evaluations and unattempted/historical study requests:
  ```typescript
  // Replace:
  // "A candidate was asked the interview question below during a technical interview, but their answer could not be scored (the scoring AI was unavailable)..."
  // With:
  // "A candidate has the following interview question to study from their technical interview..."
  ```
  The rest of the prompt instructs the model to return:
  - 1. The key technical concepts tested at the target seniority level.
  - 2. Comprehensive model answer with code examples.
  - 3. Common pitfalls and anti-patterns.

### Step 3: Update Frontend UI Renderer (`public/js/uiManager.js`)
* **File:** [public/js/uiManager.js](file:///e:/Neuro-Stack-Voice/public/js/uiManager.js#L710-L715)
* **Changes in `_renderQuestionItems`:**
  Replace the static skipped block with the interactive study guide block:
  ```javascript
  if (!wasAnswered) {
    const guidanceBlock = evalData?.guidance
      ? `
        <div class="q-section-label" style="margin-top:12px">Study Guide & Model Answer</div>
        <div class="q-feedback-text">${renderMarkdown(evalData.guidance)}</div>
      `
      : `
        <button type="button" class="btn-link q-guidance-btn" data-question-id="${q.id}" style="margin-top:12px">
          💡 Prepare Model Answer & Study Guide
        </button>
      `;

    bodyContent = `
      <p class="q-feedback-text" style="color:var(--text-3);font-style:italic">This question was not attempted.</p>
      ${guidanceBlock}
    `;
  }
  ```

### Step 4: Verification & Testing
* Ensure existing tests pass:
  - `tests/unit/interview.service.test.ts`
  - `tests/integration/interview.routes.test.ts`
* Add integration test verifying that calling `POST /api/interviews/:sessionId/questions/:questionId/guidance` on an unattempted question from both a new session and an older historical session returns 200 with `session.evaluations[].guidance`.

---

## 7. Required API Keys to Update

To resolve the 400/401 and voice model errors on your machine, update the following keys in your [.env](file:///e:/Neuro-Stack-Voice/.env) file:

### 1. `GROQ_API_KEY`
* **File:** [.env line 10](file:///e:/Neuro-Stack-Voice/.env#L10)
* **Powers:**
  - Groq LLM fallback for question generation & evaluations (`GROQ_MODEL=openai/gpt-oss-120b`).
  - Groq Whisper speech-to-text (`STT_GROQ_MODEL=whisper-large-v3-turbo`).
* **Where to get it:**
  1. Open [https://console.groq.com/keys](https://console.groq.com/keys)
  2. Click **Create API Key**.
  3. Replace `GROQ_API_KEY=gsk_...` in `.env`.

### 2. `GEMINI_API_KEY`
* **File:** [.env line 11](file:///e:/Neuro-Stack-Voice/.env#L11)
* **Powers:**
  - Google Gemini primary LLM (`gemini-3.5-flash`).
  - Google Gemini audio transcription fallback.
* **Where to get it:**
  1. Open [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
  2. Click **Create API Key**.
  3. Ensure it starts with `AIzaSy...` and paste it into `GEMINI_API_KEY=...` in `.env`.

*(Note: `NVIDIA_API_KEY` is already valid and working as demonstrated by the fallback success in your logs).*
