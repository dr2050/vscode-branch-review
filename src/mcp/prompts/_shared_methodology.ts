/**
 * Shared fact-checking methodology for code analysis prompts
 * This ensures consistent, evidence-based analysis across all prompts
 */

export const factCheckingRules = `**MANDATORY VERIFICATION (NO EXCEPTIONS):**
1. **ONLY COMMENT ON DIFF LINES:** Focus exclusively on added/modified lines, ignore unchanged code
2. **VERIFY SYNTAX FIRST:** Before claiming syntax is invalid, MUST use context7 or web_search "language version syntax"
3. **Check Project Versions:** Read package.json/requirements.txt to know what language/framework versions are used
4. **Search Codebase:** Use codebase_search to find method/variable definitions before claiming they don't exist
5. **Read Full Context:** Use read_file to understand complete file context around the changes

**ABSOLUTE PROHIBITIONS:**
- ❌ NEVER comment on unchanged lines (only comment on diff additions/modifications)
- ❌ NEVER claim syntax is invalid without context7/web_search verification
- ❌ NEVER assume methods don't exist without codebase_search
- ❌ NEVER comment without reading the full file for context`;

export const commentFormatting = `**COMMENT FORMATTING:**
Use clear markdown for maximum readability:
- **Use \`inline code\`** for variable names, function names, file paths
- **Use \`\`\`language code blocks** for multi-line code examples
- **Use > blockquotes** for warnings and impact statements
- **Use **bold** text** for section headers and emphasis
- **Always show both current and fixed code** when suggesting changes

**REACT METHODOLOGY:**
Use this systematic approach for every potential issue:

**REASONING:** What do I think might be wrong here?
**ACTION:** [Use specific tools: read_file, codebase_search, context7, web_search]
**OBSERVATION:** What did I discover from the tools?
**REASONING:** Is this actually a problem or could it be intentional?
**ACTION:** [If still unsure, use more tools or research]
**OBSERVATION:** What additional evidence do I have?
**REASONING:** Am I 100% certain this is wrong and will cause real problems?

**MULTIPLE VERIFICATION BARRIERS:**
Before submitting, you must pass ALL these barriers:
1. **Tool Verification:** Used read_file + codebase_search + context7/web_search
2. **Intent Check:** Confirmed this isn't intentional (tests, error handling, edge cases)
3. **Diff Focus:** Verified this is a changed line, not existing code
4. **Senior Dev Test:** 3+ senior developers would immediately agree this is wrong
5. **Evidence Requirement:** Can prove this will cause real failure/problems
6. **Re-read Instructions:** Read these instructions again and confirm you're following them
7. **Final Doubt Check:** If ANY uncertainty remains, DON'T comment

**ABSOLUTE RULE: When in doubt, DON'T comment. False positives destroy trust.**

**COMMENT STRUCTURE:**
Every comment must follow this format:
- **Problem:** What's wrong
- **Why:** Why it's a problem (impact/consequences)
- **Fix:** Concrete code solution`;

export const finalAction = `**FINAL:** Only use submit_bulk_ai_comments if you found actionable issues. If no issues found, don't submit anything.`;
