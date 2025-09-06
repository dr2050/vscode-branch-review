# Services Directory

> **FOR AI CODING ASSISTANTS**: This directory contains the core business logic services. Follow these rules strictly to maintain clean architecture.

## Project Context

**Directory Purpose**: Business logic services for VSCode Branch Review extension
**Architecture**: Service-oriented with dependency injection via ServiceFactory
**Key Pattern**: Single Responsibility Principle with focused, cohesive classes

## Core Principles

### Code Reusability is CRITICAL
- **MANDATORY**: Scan entire codebase BEFORE creating any new service
- **NEVER duplicate existing functionality** - extend and reuse instead
- **Use `codebase_search`** to find existing services with similar functionality
- **Check all service directories** (`comments/`, `git/`, `diff/`, `ai/`, etc.)
- **Extend existing services** rather than creating new ones when possible
- **Compose existing service methods** rather than rewriting logic

### Single Responsibility Principle
- **NEVER** create "god classes" that handle multiple concerns
- Each service class must have ONE clear purpose
- If a class grows beyond ~100 lines, consider splitting it

### Service Factory Pattern
- **ALWAYS** use `ServiceFactory` for service creation
- **NEVER** create services manually with `new`
- Add new services to the factory, don't create them manually
- **CHECK existing services in factory** before adding new ones

### Directory Organization
Group related services in subdirectories with proper barrel exports:

```
services/
├── comments/           # Comment-related services
├── git/               # Git operations (subdivided)
│   ├── branch/        # Branch operations
│   └── status/        # Status operations
├── diff/              # Diff processing (subdivided)
├── factories/         # Service factories
└── constants.ts       # Shared constants
```

## Required Patterns

### Service Creation
```typescript
✅ CORRECT:
const services = ServiceFactory.createServices(context);

❌ WRONG:
const gitBranchManager = new GitBranchManager();
const gitStatusChecker = new GitStatusChecker();
```

### Class Structure
```typescript
✅ CORRECT: Focused, single responsibility
class GitBranchManager {
  // Only handles branch operations
  async getCurrentBranch(): Promise<string> { }
  async getCommonAncestor(baseBranch: string, currentBranch: string): Promise<string> { }
}

❌ WRONG: Multiple responsibilities
class GitService {
  // Handles branches, status, diffs, commits, etc.
}
```

### Factory Integration
```typescript
// src/services/factories/ServiceFactory.ts
export class ServiceFactory {
  static createServices(context: vscode.ExtensionContext) {
    const gitBranchManager = new GitBranchManager();
    // ... other services

    return {
      gitBranchManager,
      // ... other services
    };
  }
}
```

## Workflow

### Adding New Services

1. **🔍 SCAN CODEBASE FIRST (MANDATORY)**:
   - **Use `codebase_search`** to find existing services with similar functionality
   - **Search all service directories**: `comments/`, `git/`, `diff/`, `ai/`, `markdown/`
   - **Check ServiceFactory** for existing services that might be extended
   - **Look for similar patterns** in existing service implementations
   - **NEVER proceed without this step**

2. **♻️ Evaluate Reuse Options**:
   - **Can you extend an existing service** instead of creating new?
   - **Can you compose existing service methods** to achieve the goal?
   - **Can you add methods to existing service** while maintaining single responsibility?
   - **Only create new service if truly needed**

3. **Determine Responsibility**: Ask "What is this service's SINGLE responsibility?"

4. **Find Correct Directory**:
   - Comment-related → `comments/`
   - Git operations → `git/branch/` or `git/status/`
   - Diff processing → `diff/parsing/`, `diff/execution/`, or `diff/content/`
   - AI functionality → `ai/`
   - Cross-cutting concerns → Consider if it belongs in `shared/`

5. **Follow Naming Convention**:
   - **PascalCase** for class files: `GitBranchManager.ts`
   - **Descriptive names** that indicate purpose
   - **Avoid generic names** like `Helper`, `Util`, `Manager` (unless specific)

6. **Update Factory**: Add service creation to `ServiceFactory.ts` and wire dependencies

7. **Update Exports**: Export from appropriate `index.ts` barrel export

### Testing Requirements
- **Write tests FIRST** (TDD approach)
- Use existing patterns from similar services
- Follow behavioral testing principles (test behavior, not implementation)

## Prohibited Practices

**NEVER:**
1. **Create new services without scanning codebase first** - ALWAYS search for existing functionality
2. **Duplicate existing service functionality** - extend and reuse instead
3. Create services without using ServiceFactory
4. Mix different concerns in one service
5. Create services directly in UI components
6. Skip barrel exports (`index.ts`)
7. Create circular dependencies

## Required Practices

**ALWAYS:**
1. **SCAN CODEBASE** using `codebase_search` before creating new services
2. **REUSE AND EXTEND** existing services when possible
3. **COMPOSE EXISTING METHODS** rather than rewriting logic
4. Write tests FIRST (TDD approach)
5. Use existing patterns from similar services
6. Keep classes small and focused
7. Update ServiceFactory when adding services
8. Follow the established directory structure

## Checklist for New Services

- [ ] **SCANNED CODEBASE** for existing similar functionality using `codebase_search`
- [ ] **EVALUATED REUSE OPTIONS** - extending existing services vs creating new
- [ ] **VERIFIED NO DUPLICATION** - not reinventing existing functionality
- [ ] Service has single, clear responsibility
- [ ] Placed in correct subdirectory
- [ ] Uses PascalCase naming
- [ ] Added to ServiceFactory
- [ ] Exported from index.ts
- [ ] Has comprehensive tests
- [ ] Follows existing patterns
- [ ] No circular dependencies

## Key Files

### Core Factory
- `src/services/factories/ServiceFactory.ts` - Service creation and dependency injection
- `src/services/index.ts` - Main service exports

### Service Categories
- `src/services/comments/` - Comment storage and validation
- `src/services/git/` - Git operations (branches, status)
- `src/services/diff/` - Diff processing and execution

### Testing
- Follow TDD patterns from existing service tests
- Use behavioral testing approach (test what services do, not how)

Remember: **"Simple to understand" means clean separation of concerns with focused, cohesive classes - not fewer lines of code!**
