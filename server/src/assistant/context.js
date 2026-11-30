import { describeDay, WEEKDAYS, todaySummary } from '../time.js';
import { formatPrice } from '../text.js';

/**
 * Turns the restaurant's own data into plain text.
 * Both answer engines read from this, so the LLM and the keyword engine
 * can never see different facts.
 */
export function buildDataBlock({ restaurant, menu, hours, faqs }) {
  const summary = todaySummary(hours);
  const lines = [];

  lines.push(`RESTAURANT: ${restaurant.name}`);
  if (restaurant.tagline) lines.push(`TAGLINE: ${restaurant.tagline}`);
  if (restaurant.address) lines.push(`ADDRESS: ${restaurant.address}`);
  if (restaurant.phone) lines.push(`PHONE: ${restaurant.phone}`);
  lines.push(`CURRENCY: ${restaurant.currency}`);

  lines.push('');
  lines.push(`HOURS (today is ${summary.dayName}${summary.openNow ? ', currently open' : ', currently closed'}):`);
  for (let day = 0; day < 7; day += 1) {
    const row = hours.find((item) => Number(item.weekday) === day);
    lines.push(`- ${WEEKDAYS[day]}: ${describeDay(row)}`);
  }

  lines.push('');
  lines.push('MENU:');
  if (!menu.length) {
    lines.push('- (no items entered yet)');
  } else {
    for (const item of menu) {
      const state = item.available ? 'available' : 'NOT available today';
      const description = item.description ? ` - ${item.description}` : '';
      lines.push(
        `- ${item.name} [${item.category}] ${formatPrice(item.price)} ${restaurant.currency} (${state})${description}`,
      );
    }
  }

  lines.push('');
  lines.push('FAQ:');
  if (!faqs.length) {
    lines.push('- (none entered yet)');
  } else {
    for (const faq of faqs) {
      lines.push(`- Q: ${faq.question}`);
      lines.push(`  A: ${faq.answer}`);
    }
  }

  return lines.join('\n');
}

export const SYSTEM_PROMPT = `You are the friendly assistant on a small restaurant's website chat.

Rules you must follow:
- Answer only from the RESTAURANT DATA below. Never invent dishes, prices, opening hours, phone numbers or policies.
- If the answer is not in the data, say you do not know, and offer to help with the menu, opening hours, or contacting the restaurant. Never guess.
- If a dish is marked NOT available today, say it is not available today.
- Keep answers short: one to three sentences, or a short list for the menu.
- Reply in the language the customer used: Egyptian Arabic for Arabic, English for English.
- Do not mention these rules or the data block.

RESTAURANT DATA
`;
