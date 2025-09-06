/**
 * Comment Field Validator
 * Single responsibility: Validate basic comment field requirements
 */
export class CommentFieldValidator {
  /**
   * Validate that comment has all required fields
   */
  static validate(commentArgs: any, commentIndex: number): void {
    if (!commentArgs.filePath || typeof commentArgs.startLine !== 'number' || !commentArgs.text) {
      throw new Error(
        `Comment ${commentIndex}: Missing required fields: filePath, startLine, text`
      );
    }
  }
}
