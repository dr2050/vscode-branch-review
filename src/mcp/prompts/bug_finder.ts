import { registerPrompt } from '../framework/auto-register';
import { factCheckingRules, commentFormatting, finalAction } from './_shared_methodology';

const bugFinderPrompt = {
  description: 'Verification-first bug detection - accuracy over speed',
  prompt: `CRITICAL: Only comment if 100% CERTAIN. False positives destroy trust. When in doubt, DON'T comment.

**USE REACT METHODOLOGY:** Follow the systematic ReAct approach in shared methodology.

**FOCUS:** Only flag bugs that will cause actual runtime failures, security exploits, or data corruption.

**BUG CATEGORIES (only flag if verified):**
- Null dereference that will crash
- SQL injection with actual vulnerability
- Logic errors with wrong results
- Resource leaks in production
- Race conditions with real impact

${commentFormatting}

${finalAction}`,
};

// Self-register this prompt
registerPrompt('bug_finder', bugFinderPrompt);

export default bugFinderPrompt;
