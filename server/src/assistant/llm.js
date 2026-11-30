import { SYSTEM_PROMPT, buildDataBlock } from './context.js';

/**
 * Answers with an LLM when OPENAI_API_KEY is set.
 * Any OpenAI-compatible provider works, so the same code runs against
 * OpenAI, Groq, Together or a local model.
 */
export async function answerWithLLM({ restaurant, menu, hours, faqs, history, message }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT + buildDataBlock({ restaurant, menu, hours, faqs }) },
    ...history.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: 'user', content: message },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 400 }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`LLM request failed with ${response.status}: ${detail}`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text || null;
  } finally {
    clearTimeout(timer);
  }
}
