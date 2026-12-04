import OpenAI from 'openai';
import { getEnv } from '../config/env';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import { parseModelJson } from './aiValidation';

const SYSTEM_PROMPT = `You are a precise document change analyst for real-estate project briefs.
Compare the old and new documents. Return JSON only, with this shape:
{"changes":[{"fieldName":"","oldValue":"","newValue":"","oldEvidence":"","newEvidence":"","affectedDepartments":["MARKETING"],"suggestedAction":"","likelyEffect":"","impactType":"EXPLICIT","confidence":0}]}
Rules:
- Never invent a change.
- Report only facts that differ between the documents.
- Do not report unchanged fields.
- oldEvidence must be a short exact excerpt copied from the OLD document and must contain oldValue.
- newEvidence must be a short exact excerpt copied from the NEW document and must contain newValue.
- oldValue must appear in the old document. newValue must appear in the new document.
- affectedDepartments may contain only MARKETING and SALES.
- MARKETING is affected by visual, amenity, branding, clubhouse, facade, and public-facing description changes, including a sales gallery opening date.
- SALES is affected by dates, areas, unit mix, gallery openings, pricing, and what is offered to buyers.
- Include both departments when a change affects both. Clubhouse area and a gallery opening date affect Marketing and Sales.
- impactType is EXPLICIT when the changed fact is stated directly and the department consequence is obvious.
- impactType is INFERRED when the fact changed and the department consequence is a reasonable inference.
- impactType is UNCERTAIN when the department impact is unclear.
- confidence is your own estimate from 0 to 1, based only on how clearly the two documents support this change. Replace the 0 in the example. Never return 0, and do not use 0.9 or any other fixed default.
- suggestedAction is required. Write one non-empty sentence telling the affected department what to update.
- likelyEffect is required. One sentence on what this change may increase, reduce, delay, or give more time for. Include the new value exactly. Do not invent a percentage, a visitor count, or a revenue figure. Replace the empty example. Never leave it blank.
- Never approve a change. Only describe it.
- If nothing changed, return {"changes":[]}.`;

export interface ComparisonRequest {
  oldText: string;
  newText: string;
  projectName: string;
  projectCode: string;
  description: string;
}

function clip(text: string) {
  const limit = 50_000;
  if (text.length <= limit) return text;
  return `${text.slice(0, 40_000)}\n\n[truncated]\n\n${text.slice(-8_000)}`;
}

function shouldRetry(error: unknown) {
  if (error instanceof OpenAI.AuthenticationError) return false;
  if (error instanceof OpenAI.RateLimitError) return false;
  if (error instanceof OpenAI.APIConnectionTimeoutError) return false;
  const message = error instanceof Error ? error.message : '';
  return /unsupported|not supported|max_tokens|response_format|temperature/i.test(message);
}

function mapError(error: unknown) {
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new AppError(504, 'The model request timed out. You can retry the comparison.');
  }
  if (error instanceof OpenAI.RateLimitError) {
    return new AppError(429, 'The model rate limit was reached. Wait a moment and retry.');
  }
  if (error instanceof OpenAI.AuthenticationError) {
    return new AppError(503, 'The OpenAI API key was rejected. Check OPENAI_API_KEY on the server.');
  }
  logger.error('openai request failed', { message: error instanceof Error ? error.message : 'unknown' });
  return new AppError(502, 'The model request failed. You can retry the comparison.');
}

export async function requestComparisonFromModel(input: ComparisonRequest): Promise<unknown> {
  const env = getEnv();
  if (!env.OPENAI_API_KEY) {
    throw new AppError(503, 'OPENAI_API_KEY is not configured on the server');
  }

  const client = new OpenAI({ apiKey: env.OPENAI_API_KEY, timeout: 45_000, maxRetries: 1 });
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Project: ${input.projectName} (${input.projectCode})
Context: ${input.description || 'No additional context.'}

OLD DOCUMENT:
"""
${clip(input.oldText)}
"""

NEW DOCUMENT:
"""
${clip(input.newText)}
"""`,
    },
  ];

  const attempts: Array<Record<string, unknown>> = [
    { temperature: 0.1, max_tokens: 2500, response_format: { type: 'json_object' } },
    { max_completion_tokens: 2500, response_format: { type: 'json_object' } },
    { max_completion_tokens: 2500 },
  ];

  let lastError: unknown;
  for (const extra of attempts) {
    try {
      const completion = await client.chat.completions.create({
        model: env.OPENAI_MODEL,
        messages,
        ...extra,
      } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming);
      const content = completion.choices[0]?.message?.content;
      if (!content) throw new AppError(502, 'The model returned an empty response');
      logger.info('openai comparison completed', {
        model: env.OPENAI_MODEL,
        promptTokens: completion.usage?.prompt_tokens,
        completionTokens: completion.usage?.completion_tokens,
      });
      return parseModelJson(content);
    } catch (error) {
      lastError = error;
      if (error instanceof AppError) throw error;
      if (!shouldRetry(error)) break;
      logger.warn('retrying model request with a compatible configuration', {
        message: error instanceof Error ? error.message : 'unknown',
      });
    }
  }
  throw mapError(lastError);
}
