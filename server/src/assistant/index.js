import { detectLanguage } from '../text.js';
import { answerWithKeywords } from './fallback.js';
import { answerWithLLM } from './llm.js';

/**
 * One entry point for every customer question.
 *
 * With an API key the LLM answers from the restaurant's own data. Without one,
 * or if the LLM call fails, the keyword engine answers from the same data.
 */
export async function answerQuestion({ restaurant, menu, hours, faqs, history, message }) {
  const language = detectLanguage(message);

  if (process.env.OPENAI_API_KEY) {
    try {
      const text = await answerWithLLM({ restaurant, menu, hours, faqs, history, message });
      if (text) return { text, source: 'llm' };
    } catch (error) {
      console.warn('[assistant] LLM unavailable, using the keyword engine:', error.message);
    }
  }

  return {
    text: answerWithKeywords({ restaurant, menu, hours, faqs, message, language }),
    source: 'fallback',
  };
}
