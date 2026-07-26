/**
 * Strip HTML tags from content, count words, and estimate reading time (200 words/min).
 *
 * @param {string} html HTML content from TipTap
 * @returns {{wordCount: number, readingTime: number}} Calculated values
 */
export function calculateReadingTimeAndWordCount(html) {
  if (!html) {
    return { wordCount: 0, readingTime: 0 };
  }

  // 1. Strip all HTML tags to get plain text
  const plainText = html.replace(/<[^>]*>/g, " ");

  // 2. Split by whitespace and remove empty strings
  const words = plainText.trim().split(/\s+/).filter((word) => word.length > 0);
  const wordCount = words.length;

  // 3. Estimate reading time: minimum 1 minute
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  return {
    wordCount,
    readingTime,
  };
}
