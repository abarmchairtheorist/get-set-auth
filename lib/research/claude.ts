import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { costOf, TimeLimitError, type Budget, type Usage } from "./budget.ts";

/** Where costs and raw replies go: files for the command line, the database for the site. */
export type Recorder = {
  /** Called before a call is sent, with the most it could cost. The result corrects that. */
  begin(call: string, worstCase: number): Promise<(usd: number) => Promise<void>>;
  save?(name: string, data: unknown): void | Promise<void>;
};

const MODEL = "claude-sonnet-5-6";
const REQUEST_TIMEOUT_MS = 4 * 60 * 1000;
const MAX_CONTINUATIONS = 3;

export type Request<T extends z.ZodType> = {
  /** Names the saved response and the ledger entry. */
  call: string;
  system: string;
  prompt: string;
  schema: T;
  maxTokens: number;
  effort: "low" | "medium" | "high";
  /** Most input tokens this call could be billed for, tool results included. */
  inputCeiling: number;
  tools?: Anthropic.ToolUnion[];
  maxSearches?: number;
  /** Worth it only when later calls repeat the same system text and tools. */
  cache?: boolean;
  /** Dollars this call must leave for later stages. */
  keep?: number;
};

/**
 * A high guess at the tokens in our own text, at 2 bytes each. Real calls came to about 4.
 * So a prompt longer than expected reserves more, and never costs more than it reserved.
 */
const mostTokens = ({ system, schema }: Request<z.ZodType>, messages: Anthropic.MessageParam[]) =>
  Math.ceil(Buffer.byteLength(system + JSON.stringify(messages) + JSON.stringify(zodOutputFormat(schema).schema)) / 2);

/** The model stopped before finishing its answer, so there is nothing safe to use. */
export class StoppedEarlyError extends Error {
  readonly call: string;
  readonly cutOff: boolean;
  constructor(call: string, reason: string | null) {
    super(`${call} stopped early: ${reason}`);
    this.name = "StoppedEarlyError";
    this.call = call;
    this.cutOff = reason === "max_tokens" || reason === "model_context_window_exceeded";
  }
}

export type Reply<T> = { data: T; content: Anthropic.ContentBlock[] };

export class Claude {
  readonly usage: Usage = {
    inputTokens: 0,
    cacheWriteTokens: 0,
    cacheReadTokens: 0,
    outputTokens: 0,
    searches: 0,
    pageReads: 0,
  };
  private client = new Anthropic({ maxRetries: 0, timeout: REQUEST_TIMEOUT_MS });
  private budget: Budget;
  private recorder: Recorder;
  private deadline: number;

  constructor(budget: Budget, recorder: Recorder, deadline: number) {
    this.budget = budget;
    this.recorder = recorder;
    this.deadline = deadline;
  }

  async ask<T extends z.ZodType>(request: Request<T>): Promise<Reply<z.infer<T>>> {
    const messages: Anthropic.MessageParam[] = [
      { role: "user", content: request.prompt },
    ];
    const content: Anthropic.ContentBlock[] = [];

    for (let part = 0; part <= MAX_CONTINUATIONS; part++) {
      const name = part === 0 ? request.call : `${request.call}-${part + 1}`;
      const message = await this.send(name, request, messages);
      content.push(...message.content);

      if (message.stop_reason === "pause_turn") {
        messages.push({ role: "assistant", content: message.content });
        continue;
      }
      if (message.stop_reason !== "end_turn") {
        throw new StoppedEarlyError(name, message.stop_reason);
      }

      // With server tools, only the last text block holds the final JSON.
      const answer = content.findLast((block) => block.type === "text");
      if (!answer) throw new Error(`${name} returned no answer`);
      return { data: request.schema.parse(JSON.parse(answer.text)), content };
    }
    throw new Error(`${request.call} did not finish`);
  }

  get spent(): number {
    return this.budget.spentSoFar;
  }

  private async send(
    name: string,
    request: Request<z.ZodType>,
    messages: Anthropic.MessageParam[],
  ): Promise<Anthropic.Message> {
    const input = Math.max(request.inputCeiling, request.tools ? 0 : mostTokens(request, messages));
    const worstCase = costOf({
      inputTokens: request.cache ? 0 : input,
      // Storing the instructions for later calls costs a little more than sending them.
      cacheWriteTokens: request.cache ? input : 0,
      cacheReadTokens: 0,
      outputTokens: request.maxTokens,
      searches: request.maxSearches ?? 0,
      pageReads: 0,
    });

    for (let attempt = 1; ; attempt++) {
      await this.budget.reserve(worstCase, request.keep);
      const timeLeft = this.deadline - Date.now();
      let settle: (usd: number) => Promise<void>;
      try {
        if (timeLeft <= 0) throw new TimeLimitError("Run time limit reached");
        settle = await this.recorder.begin(name, worstCase);
      } catch (error) {
        // Nothing was sent.
        this.budget.settle(worstCase, 0);
        throw error;
      }

      let message: Anthropic.Message;
      try {
        message = await this.client.messages.create({
          model: MODEL,
          max_tokens: request.maxTokens,
          system: [
            {
              type: "text",
              text: request.system,
              ...(request.cache && { cache_control: { type: "ephemeral" } }),
            },
          ],
          messages,
          tools: request.tools,
          output_config: {
            effort: request.effort,
            format: zodOutputFormat(request.schema),
          },
        }, { timeout: Math.min(REQUEST_TIMEOUT_MS, Math.max(1000, timeLeft)) });
      } catch (error) {
        const status = error instanceof Anthropic.APIError ? error.status : undefined;
        // An error response is not billed. With no response we cannot know, so
        // assume the worst case.
        const charged = status === undefined ? worstCase : 0;
        this.budget.settle(worstCase, charged);
        await settle(charged);

        if (Date.now() >= this.deadline) throw new TimeLimitError("Run time limit reached");
        const retryable = status === 429 || (status !== undefined && status >= 500);
        const wait = attempt * 10_000;
        if (!retryable || attempt === 3 || Date.now() + wait > this.deadline) throw error;
        await new Promise((resolve) => setTimeout(resolve, wait));
        continue;
      }
      await settle(this.record(name, worstCase, message));
      await this.recorder.save?.(`raw/${name}`, message);
      return message;
    }
  }

  private record(name: string, worstCase: number, message: Anthropic.Message): number {
    const { usage } = message;
    const call: Usage = {
      inputTokens: usage.input_tokens,
      cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
      cacheReadTokens: usage.cache_read_input_tokens ?? 0,
      outputTokens: usage.output_tokens,
      searches: usage.server_tool_use?.web_search_requests ?? 0,
      pageReads: usage.server_tool_use?.web_fetch_requests ?? 0,
    };
    const cost = costOf(call);

    this.budget.settle(worstCase, cost);
    for (const key of Object.keys(call) as (keyof Usage)[]) {
      this.usage[key] += call[key];
    }
    console.log(
      `  ${name}: ${call.inputTokens} in (+${call.cacheWriteTokens} cache write, ${call.cacheReadTokens} cache read), ${call.outputTokens} out, ${call.searches} searches, ${call.pageReads} reads, $${cost.toFixed(4)}`,
    );
    return cost;
  }
}
