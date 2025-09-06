import { registerPrompt } from '../framework/auto-register';
import { factCheckingRules, commentFormatting, finalAction } from './_shared_methodology';

const codeReviewPrompt = {
  description: 'Verification-first code review - maintainability over nitpicking',
  prompt: `CRITICAL: Only comment if 100% CERTAIN it hurts maintainability. When in doubt, DON'T comment.

**USE REACT METHODOLOGY:** Follow the systematic ReAct approach in shared methodology.

**FOCUS:** Only flag maintainability issues that will make code significantly harder to understand, modify, or debug.

**MAINTAINABILITY FOCUS (only comment if verified impact):**
- **Readability:** Unclear naming, confusing logic that's hard to follow
- **Simplicity:** Over-engineering, unnecessary complexity, deep nesting
- **Duplication:** Repeated code that should be extracted
- **Testability:** Code that's difficult to test or modify
- **Future-proofing:** Tightly coupled, brittle patterns

**SKIP ENTIRELY:**
- Style nitpicks, minor naming preferences
- Praise or "looks good" comments
- Theoretical optimizations without clear benefit

${commentFormatting}

${finalAction}`,
};

// Self-register this prompt
registerPrompt('code_review', codeReviewPrompt);

// Export for compatibility
export default codeReviewPrompt;
