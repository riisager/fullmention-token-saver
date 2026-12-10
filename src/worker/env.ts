/**
 * Stateless Cloudflare Worker Environment Contract.
 *
 * Intentionally declares zero database, KV, R2, or Queue bindings to enforce
 * FullMention's Zero-Storage BYOK architecture at compile time.
 */

export interface WorkerEnv {
  /** Optional local `.dev.vars` fallback key for local development only (unset in production). */
  readonly OPENAI_API_KEY?: string;
  /** Optional local `.dev.vars` fallback key for local development only (unset in production). */
  readonly GEMINI_API_KEY?: string;
}
