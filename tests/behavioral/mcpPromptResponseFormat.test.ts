/**
 * Test MCP prompt response format to ensure schema compliance
 */

import { createFrameworkMcpServer } from '../../src/mcp/server-framework';

describe('MCP Prompt Response Format', () => {
  let server: any;
  let mockContext: any;

  beforeEach(() => {
    mockContext = {
      reviewStateManager: {
        getCurrentBaseBranch: () => 'main',
        getCurrentTargetBranch: () => 'feature-branch',
      },
      commentProcessor: {},
      workspaceRoot: '/test/workspace',
    };
  });

  afterEach(async () => {
    if (server) {
      await server.close();
    }
  });

  test('should return prompt response in correct object format (not array)', async () => {
    // Create MCP server
    const { server: mcpServer } = await createFrameworkMcpServer(mockContext);
    server = mcpServer;

    // Mock the GetPromptRequestSchema handler
    const handlers = (server as any)._requestHandlers;
    const getPromptHandler = handlers.get('prompts/get');

    expect(getPromptHandler).toBeDefined();

    // Test code_review prompt with proper MCP request format
    const codeReviewRequest = {
      method: 'prompts/get',
      params: { name: 'code_review' },
    };

    const codeReviewResponse = await getPromptHandler(codeReviewRequest);

    // Verify response structure
    expect(codeReviewResponse).toHaveProperty('description');
    expect(codeReviewResponse).toHaveProperty('messages');
    expect(Array.isArray(codeReviewResponse.messages)).toBe(true);
    expect(codeReviewResponse.messages).toHaveLength(1);

    const message = codeReviewResponse.messages[0];
    expect(message).toHaveProperty('role', 'user');
    expect(message).toHaveProperty('content');

    // CRITICAL: Content should be an OBJECT, not an array
    expect(Array.isArray(message.content)).toBe(false);
    expect(typeof message.content).toBe('object');
    expect(message.content).toHaveProperty('type', 'text');
    expect(message.content).toHaveProperty('text');
    expect(typeof message.content.text).toBe('string');
    expect(message.content.text.length).toBeGreaterThan(0);
  });

  test('should return bug_finder prompt in correct object format', async () => {
    // Create MCP server
    const { server: mcpServer } = await createFrameworkMcpServer(mockContext);
    server = mcpServer;

    // Mock the GetPromptRequestSchema handler
    const handlers = (server as any)._requestHandlers;
    const getPromptHandler = handlers.get('prompts/get');

    expect(getPromptHandler).toBeDefined();

    // Test bug_finder prompt with proper MCP request format
    const bugFinderRequest = {
      method: 'prompts/get',
      params: { name: 'bug_finder' },
    };

    const bugFinderResponse = await getPromptHandler(bugFinderRequest);

    // Verify response structure
    expect(bugFinderResponse).toHaveProperty('description');
    expect(bugFinderResponse).toHaveProperty('messages');
    expect(Array.isArray(bugFinderResponse.messages)).toBe(true);
    expect(bugFinderResponse.messages).toHaveLength(1);

    const message = bugFinderResponse.messages[0];
    expect(message).toHaveProperty('role', 'user');
    expect(message).toHaveProperty('content');

    // CRITICAL: Content should be an OBJECT, not an array
    expect(Array.isArray(message.content)).toBe(false);
    expect(typeof message.content).toBe('object');
    expect(message.content).toHaveProperty('type', 'text');
    expect(message.content).toHaveProperty('text');
    expect(typeof message.content.text).toBe('string');
    expect(message.content.text.length).toBeGreaterThan(0);
  });

  test('should list available prompts correctly', async () => {
    // Create MCP server
    const { server: mcpServer } = await createFrameworkMcpServer(mockContext);
    server = mcpServer;

    // Mock the ListPromptsRequestSchema handler
    const handlers = (server as any)._requestHandlers;
    const listPromptsHandler = handlers.get('prompts/list');

    expect(listPromptsHandler).toBeDefined();

    const listResponse = await listPromptsHandler({
      method: 'prompts/list',
      params: {},
    });

    // Verify response structure
    expect(listResponse).toHaveProperty('prompts');
    expect(Array.isArray(listResponse.prompts)).toBe(true);
    expect(listResponse.prompts.length).toBeGreaterThanOrEqual(2);

    // Check that our prompts are listed
    const promptNames = listResponse.prompts.map((p: any) => p.name);
    expect(promptNames).toContain('code_review');
    expect(promptNames).toContain('bug_finder');

    // Verify each prompt has required properties
    for (const prompt of listResponse.prompts) {
      expect(prompt).toHaveProperty('name');
      expect(prompt).toHaveProperty('description');
      expect(typeof prompt.name).toBe('string');
      expect(typeof prompt.description).toBe('string');
    }
  });

  test('should throw error for unknown prompt', async () => {
    // Create MCP server
    const { server: mcpServer } = await createFrameworkMcpServer(mockContext);
    server = mcpServer;

    // Mock the GetPromptRequestSchema handler
    const handlers = (server as any)._requestHandlers;
    const getPromptHandler = handlers.get('prompts/get');

    expect(getPromptHandler).toBeDefined();

    // Test unknown prompt with proper MCP request format
    const unknownRequest = {
      method: 'prompts/get',
      params: { name: 'nonexistent_prompt' },
    };

    await expect(getPromptHandler(unknownRequest)).rejects.toThrow(
      'Unknown prompt: nonexistent_prompt'
    );
  });

  test('should verify prompt content is actionable and focused', async () => {
    // Create MCP server
    const { server: mcpServer } = await createFrameworkMcpServer(mockContext);
    server = mcpServer;

    // Mock the GetPromptRequestSchema handler
    const handlers = (server as any)._requestHandlers;
    const getPromptHandler = handlers.get('prompts/get');

    // Test code_review prompt content
    const codeReviewRequest = {
      method: 'prompts/get',
      params: { name: 'code_review' },
    };
    const codeReviewResponse = await getPromptHandler(codeReviewRequest);
    const codeReviewText = codeReviewResponse.messages[0].content.text;

    // Verify actionable-only focus
    expect(codeReviewText).toContain('Only comment if 100% CERTAIN it hurts maintainability');
    expect(codeReviewText).toContain('SKIP ENTIRELY');
    expect(codeReviewText).toContain('Praise or "looks good" comments');
    expect(codeReviewText).toContain('MAINTAINABILITY FOCUS');
    expect(codeReviewText).toContain('Readability');

    // Test bug_finder prompt content
    const bugFinderRequest = {
      method: 'prompts/get',
      params: { name: 'bug_finder' },
    };
    const bugFinderResponse = await getPromptHandler(bugFinderRequest);
    const bugFinderText = bugFinderResponse.messages[0].content.text;

    // Verify precision focus
    expect(bugFinderText).toContain('Only comment if 100% CERTAIN');
    expect(bugFinderText).toContain('BUG CATEGORIES');
    expect(bugFinderText).toContain('Null dereference');
    expect(bugFinderText).toContain('SQL injection');
    expect(bugFinderText).toContain('False positives destroy trust');
  });
});
