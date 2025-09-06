/**
 * Comment Content Validator
 * Single responsibility: Validate comment text content (length, line count)
 */
export class CommentContentValidator {
  private static readonly MAX_COMMENT_LENGTH = 2000;
  private static readonly MAX_LINES = 20;

  /**
   * Validate comment text length and line count
   */
  static validate(commentArgs: any, commentIndex: number): void {
    const commentText = commentArgs.text.trim();

    // Validate text length
    if (commentText.length > this.MAX_COMMENT_LENGTH) {
      throw new Error(
        `Comment ${commentIndex}: Too long (${commentText.length} chars). Max ${this.MAX_COMMENT_LENGTH} chars allowed.`
      );
    }

    // Validate line count
    const lineCount = commentText.split('\n').length;
    if (lineCount > this.MAX_LINES) {
      throw new Error(
        `Comment ${commentIndex}: Too many lines (${lineCount}). Max ${this.MAX_LINES} lines allowed.`
      );
    }
  }
}
