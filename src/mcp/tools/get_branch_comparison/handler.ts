import { McpContext } from '../../server-framework';
import { ServiceFactory } from '../../../services';
import { BaseBranchReader } from '../../../services/ui/BaseBranchReader';

/**
 * Handler for get_branch_comparison tool
 */
export default async function handler(args: any, context: McpContext): Promise<any> {
  // Get workspace root from context (set by standalone server)
  const { workspaceRoot } = context;

  if (!workspaceRoot) {
    throw new Error('Workspace root is required');
  }

  try {
    // ARCHITECTURAL DECISION: Use the EXACT same diff calculation as the webview
    // This ensures AI only sees what's actually displayed to users in the VSCode extension
    // Single source of truth: GitDiffExecutor.generateDiffFromBranch() used by DiffMessageHandler

    // Use the ServiceFactory to create all services with proper dependency injection
    const services = ServiceFactory.createStandaloneServices(workspaceRoot);
    const { gitDiffExecutor, gitBranchManager } = services;

    // Get the actual current branch name
    const currentBranch = await gitBranchManager.getCurrentBranch(workspaceRoot);

    // Use the base branch selected in the UI dropdown, fallback to default branch
    const selectedBaseBranch = BaseBranchReader.getSelectedBaseBranch(workspaceRoot);
    const baseBranch =
      selectedBaseBranch || (await gitBranchManager.getDefaultBranch(workspaceRoot));

    // Generate diff using the SAME logic as DiffMessageHandler
    const currentDiff = await gitDiffExecutor.generateDiffFromBranch(workspaceRoot, baseBranch);

    // Build structured diff data
    const changedFiles: any = {};

    for (const fileDiff of currentDiff) {
      const fileInfo = {
        filePath: fileDiff.filePath,
        status: fileDiff.status || 'modified', // added, deleted, modified
        oldContent: fileDiff.oldContent || '',
        newContent: fileDiff.newContent || '',
        hunks: fileDiff.hunks || [],
        // Extract line-by-line changes for easy AI analysis
        changes: extractLineChanges(fileDiff),
      };

      changedFiles[fileDiff.filePath] = fileInfo;
    }

    const structuredData = {
      base_branch: baseBranch,
      current_branch: currentBranch,
      files_changed_count: currentDiff.length,
      changed_files: changedFiles,
    };

    // Generate human-readable diff format that's both natural and precise
    let diffText = `Branch Comparison (${baseBranch} → ${currentBranch}):
- Workspace: ${workspaceRoot}
- Files Changed: ${currentDiff.length}
- Changed Files: ${Object.keys(changedFiles).join(', ') || 'None'}

`;

    // Add detailed diff for each file
    for (const fileDiff of currentDiff) {
      diffText += `## File: ${fileDiff.filePath} (${fileDiff.status || 'modified'})\n\n`;

      if (fileDiff.hunks && fileDiff.hunks.length > 0) {
        for (const hunk of fileDiff.hunks) {
          // Generate standard diff hunk header
          diffText += `\`\`\`diff\n@@ -${hunk.oldStart},${hunk.oldLines || 0} +${hunk.newStart},${hunk.newLines || 0} @@\n`;

          // Add lines with proper diff formatting
          if (hunk.lines) {
            for (const line of hunk.lines) {
              const prefix = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';
              const lineNum = line.newLineNumber || line.oldLineNumber || '';
              diffText += `${prefix}${line.content}\n`;
            }
          }

          diffText += `\`\`\`\n\n`;
        }
      } else {
        diffText += `*No detailed diff available for this file*\n\n`;
      }
    }

    if (currentDiff.length === 0) {
      diffText += `*No differences found between ${baseBranch} and ${currentBranch}*\n`;
    }

    diffText += `
**Instructions for AI Review:**
- Focus on lines marked with + (added) and - (removed)
- These are the ONLY lines visible in the VSCode extension diff view
- Only comment on line numbers that appear in the diff above
- Use the exact line numbers shown in the diff for your comments
- If you need to reference nearby code, mention it in your comment text but place the comment on a visible line`;

    const summary = diffText;

    return {
      content: [
        {
          type: 'text',
          text: summary,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error getting branch comparison: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }
}

/**
 * Extract line-by-line changes from hunks for easier AI analysis
 */
function extractLineChanges(fileDiff: any): any[] {
  const changes: any[] = [];

  if (!fileDiff.hunks) return changes;

  for (const hunk of fileDiff.hunks) {
    if (!hunk.lines) continue;

    for (const line of hunk.lines) {
      // Include all line types for complete context, but mark which are modified
      changes.push({
        type: line.type,
        oldLineNumber: line.oldLineNumber || null,
        newLineNumber: line.newLineNumber || null,
        content: line.content || '',
        isModified: line.type === 'added' || line.type === 'removed',
        // Include some context for better understanding
        context: {
          hunkHeader: hunk.header || '',
          oldStart: hunk.oldStart || 0,
          newStart: hunk.newStart || 0,
        },
      });
    }
  }

  return changes;
}
