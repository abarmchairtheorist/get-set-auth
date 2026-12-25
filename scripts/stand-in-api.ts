/**
 * Pretends to be Claude's API on this computer, for free tests of the whole path:
 * our code, the real SDK, HTTP, the database and the pages. Every page and answer
 * is made up. So it tests our code, not how well the model researches.
 */
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { QUESTIONS } from "../lib/research/look-again.ts";

export type Behaviour = {
  /** Wait before each reply. */
  delayMs?: number;
  /** Replies with this HTTP error when it matches the kind of call. */
  failOn?: { kind: Kind; status: number };
  /** This kind of call runs out of room and stops halfway through its answer. */
  stopsHalfway?: Kind;
  /** The credentials answer is only in the part of the page cut off at first. */
  cutOff?: boolean;
  /** The provider says it is closed to outside developers. */
  closed?: boolean;
  /** Nothing on the page is about getting access. */
  silent?: boolean;
  /** What every page calls its site. */
  siteName?: string;
  /** Tokens to bill for each call. */
  inputTokens?: number;
  /** Bills each call at the most it could cost, or at this share of it. */
  billShare?: number;
  /** Bills searches and pages at this many times the tokens we expect at most. */
  oversize?: number;
  /** How many pages the two searches find together, up to 10. */
  pages?: number;
  /** Every fresh read of a page fails with this error. The saved copy still works. */
  freshFails?: string;
  /** Saved copies fail too. */
  savedFails?: string;
};

export type Kind =
  | "lookup" | "search" | "read" | "rest" | "check" | "answer" | "write";

type Body = {
  system: { text: string }[];
  messages: { content: string }[];
  max_tokens: number;
  tools?: { type: string; allowed_domains?: string[]; max_content_tokens?: number; use_cache?: boolean; max_uses?: number }[];
};

const FACTS = {
  registration: "Create an app in the developer portal by choosing New app.",
  prerequisites: "You need a free developer account before you start.",
  redirect_uri: "Add your redirect URL on the OAuth settings page.",
  scopes: "Choose scopes on the Permissions page.",
  verification: "Every app is reviewed before other people can connect.",
} as const;
const SECRET = "The client ID and client secret are shown on the Credentials page.";
const ENDPOINTS = "Send people to /oauth/authorize, then exchange the code at /oauth/token.";
const CLOSED = "Outside developers cannot get OAuth access to this service.";

/** Which made-up text answers each question that decides the guide's status. */
const ANSWERS: Record<string, string> = {
  access: FACTS.registration,
  prerequisites: FACTS.prerequisites,
  credentials: SECRET,
  redirect: FACTS.redirect_uri,
  scopes: FACTS.scopes,
  endpoints: ENDPOINTS,
  approval: FACTS.verification,
  closed: CLOSED,
};

function pageText(b: Behaviour, whole: boolean): string {
  if (b.closed) return `${CLOSED} Contact sales for anything else.`;
  if (b.silent) return "We sell very good example services. Contact sales for prices.";
  const start = Object.values(FACTS).join("\n\n");
  if (!b.cutOff) return `${start}\n\n${SECRET}\n\n${ENDPOINTS}`;
  const filler = "This paragraph is about something else. ".repeat(560);
  return whole
    ? `${start}\n\n${filler}\n\n${SECRET}\n\n${ENDPOINTS}`
    : `${start}\n\n${filler}and then the page goes`;
}

function kindOf({ system, tools }: Body): Kind {
  const text = system[0].text;
  if (text.startsWith("You match an app's name")) return "lookup";
  if (tools?.[0].type.startsWith("web_search")) return "search";
  if (text.startsWith("You fetch one web page")) return "rest";
  if (tools?.[0].type.startsWith("web_fetch")) return "read";
  if (text.startsWith("You check statements")) return "check";
  if (text.startsWith("You look for answers")) return "answer";
  if (text.startsWith("You write a setup guide")) return "write";
  throw new Error("The stand-in does not know this call");
}

/** When the made-up saved copies were taken. */
export const SAVED_ON = "2026-06-12T08:00:00.000Z";

const notFetched = (error_code: string) => ({
  type: "web_fetch_tool_result",
  tool_use_id: "srvtoolu_1",
  caller: { type: "direct" },
  content: { type: "web_fetch_tool_result_error", error_code },
});

const fetched = (url: string, text: string, siteName?: string, fresh = true) => ({
  type: "web_fetch_tool_result",
  tool_use_id: "srvtoolu_1",
  caller: { type: "direct" },
  content: {
    type: "web_fetch_result",
    url,
    retrieved_at: fresh ? new Date().toISOString() : SAVED_ON,
    content: {
      type: "document",
      title: `Stand-in page ${new URL(url).pathname}${siteName ? ` | ${siteName}` : ""}`,
      citations: null,
      source: { type: "text", media_type: "text/plain", data: text },
    },
  },
});

/** Content blocks before the answer, then the answer. */
function reply(kind: Kind, body: Body, b: Behaviour): { blocks: unknown[]; answer: unknown } {
  const prompt = body.messages[0].content;
  const fresh = body.tools?.[0].use_cache === false;
  switch (kind) {
    case "lookup": {
      const { name } = JSON.parse(prompt);
      return {
        blocks: [],
        answer: { sites: name.includes("unknown") ? [] : [{ name: "Example", site: "example.com", developerSite: null }] },
      };
    }
    case "search": {
      const first = body.tools?.[0].allowed_domains?.[0];
      const site = first ?? prompt.match(/\(([^,)]+)/)![1];
      const paths = ["oauth", "review", ...Array.from({ length: 8 }, (_, i) => `page-${i + 3}`)].slice(0, b.pages ?? 2);
      // The second search finds only what the first had no room for.
      const pages = (first ? paths.slice(0, 6) : paths.slice(6)).map((p) => ({ url: `https://${site}/${p}`, title: p, why: "" }));
      const content = pages.map((p) => ({ type: "web_search_result", ...p, encrypted_content: "", page_age: null }));
      return {
        blocks: [{ type: "web_search_tool_result", tool_use_id: "srvtoolu_1", caller: { type: "direct" }, content }],
        answer: { pages },
      };
    }
    case "read": {
      const url = prompt.match(/Page: (\S+)/)![1];
      const error = fresh ? b.freshFails : b.savedFails;
      if (error) return { blocks: [notFetched(error)], answer: { claims: [], links: [], ownSites: [] } };
      const facts = b.closed
        ? [["no_outside_access", CLOSED]]
        : b.silent
          ? []
          : Object.entries(FACTS);
      return {
        blocks: [fetched(url, pageText(b, false), b.siteName, fresh)],
        answer: {
          claims: url.endsWith("/oauth") ? facts.map(([topic, text]) => ({ topic, text, quote: text, postedAt: null, state: null })) : [],
          links: [],
          ownSites: [],
        },
      };
    }
    case "rest":
      return {
        blocks: [
          fresh && b.freshFails
            ? notFetched(b.freshFails)
            : fetched(prompt.match(/Page: (\S+)/)![1], pageText(b, true), undefined, fresh),
        ],
        answer: { fetched: true },
      };
    case "check":
      return {
        blocks: [],
        answer: {
          verdicts: (JSON.parse(prompt) as { id: string }[]).map(({ id }) => ({
            id, verdict: "supported", reason: "", corrected: null,
          })),
        },
      };
    case "answer": {
      const { questions, passages } = JSON.parse(prompt) as {
        questions: { id: string }[];
        passages: { id: string; text: string }[];
      };
      return {
        blocks: [],
        answer: {
          answers: questions.map(({ id }) => {
            const text = ANSWERS[id];
            const passage = text && passages.find((p) => p.text.includes(text));
            return passage
              ? { questionId: id, status: "passage", claimIds: [], passageId: passage.id, text, quotes: [text] }
              : { questionId: id, status: "not_found", claimIds: [], passageId: null, text: "", quotes: [] };
          }),
        },
      };
    }
    case "write": {
      const { claims } = JSON.parse(prompt) as { claims: { id: string; text: string }[] };
      const cite = (text: string) => claims.filter((c) => c.text === text).slice(0, 1).map((c) => c.id);
      const step = (title: string, text: string, access: string | null, workTypes = ["setting"], more = {}) => ({
        title,
        description: text,
        products: [],
        workTypes,
        workReason: "A made-up reason.",
        mustExist: "You have an account.",
        dependsOn: null,
        onlyIfNeeded: false,
        neededFor: null,
        waiting: null,
        developer: "Does it in the portal",
        agent: null,
        stage: "test_app",
        access,
        values: [],
        claimIds: cite(text),
        ...more,
      });
      return {
        blocks: [],
        answer: {
          summary: "This is made-up text from a stand-in, not guidance.",
          developerPortal: null,
          oauthDocs: null,
          agentSummary: "Drafts the review text.",
          developerSummary: "Creates the app and submits it.",
          prerequisites: [{ text: FACTS.prerequisites, claimIds: cite(FACTS.prerequisites) }],
          readyToUse: [],
          steps: [
            step("Create the app", FACTS.registration, "self_serve"),
            step("Set the redirect URL", FACTS.redirect_uri, null, ["setting", "code"]),
            step("Choose scopes", FACTS.scopes, null),
            ...(cite(SECRET).length ? [step("Copy the credentials", SECRET, null, ["keys"])] : []),
            step("Find your first users", FACTS.verification, null, ["code", "business"], {
              stage: "public_launch",
              dependsOn: "finding 10 made-up users",
            }),
            step("Ask for extra scopes", FACTS.scopes, null, ["review"], {
              stage: "public_launch",
              onlyIfNeeded: true,
              neededFor: "extra scopes",
            }),
            step("Wait for the moon", FACTS.verification, null, [], { stage: "public_launch" }),
          ],
          scopes: [],
          verification: [{
            condition: "Other people connect",
            products: [],
            audience: "others",
            required: "yes",
            submission: [],
            claimIds: cite(FACTS.verification),
            wait: { status: "not_published", minDays: null, maxDays: null, note: "No time is given.", claimIds: [] },
          }],
          blockers: [],
          newQuestions: [],
        },
      };
    }
  }
}

/** The input each kind of call reserves money for. See inputCeiling in lib/research/stages.ts. */
const CEILING: Record<Kind, number> = {
  lookup: 2_000, search: 26_000, read: 20_000, rest: 44_000, check: 18_000, answer: 28_000, write: 16_000,
};

function mostInput(kind: Kind, { tools }: Body, oversize = 1): number {
  const searches = kind === "search" ? (tools?.[0].max_uses ?? 1) : 1;
  return (CEILING[kind] + (searches - 1) * 18_000) * (tools ? oversize : 1);
}

async function read(request: IncomingMessage): Promise<Body> {
  let text = "";
  for await (const part of request) text += part;
  return JSON.parse(text);
}

export async function startStandInApi(behaviour: Behaviour = {}) {
  const calls: Kind[] = [];
  const reads: { url: string; fresh: boolean }[] = [];
  const server = createServer(async (request, response) => {
    const send = (status: number, data: unknown) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(data));
    };
    try {
      const body = await read(request);
      const kind = kindOf(body);
      calls.push(kind);
      if (kind === "read") {
        reads.push({ url: body.messages[0].content.match(/Page: (\S+)/)![1], fresh: body.tools?.[0].use_cache === false });
      }
      if (behaviour.delayMs) await new Promise((r) => setTimeout(r, behaviour.delayMs));
      if (behaviour.failOn?.kind === kind) {
        return send(behaviour.failOn.status, {
          type: "error",
          error: { type: "api_error", message: "Stand-in failure" },
        });
      }
      const { blocks, answer } = reply(kind, body, behaviour);
      const share = behaviour.billShare;
      const input = share ? Math.floor(mostInput(kind, body, behaviour.oversize) * share) : (behaviour.inputTokens ?? 1000);
      const halfway = behaviour.stopsHalfway === kind;
      const text = JSON.stringify(answer);
      send(200, {
        id: "msg_stand_in",
        type: "message",
        role: "assistant",
        model: "stand-in",
        content: [...blocks, { type: "text", text: halfway ? text.slice(0, text.length / 2) : text, citations: null }],
        stop_reason: halfway ? "max_tokens" : "end_turn",
        stop_sequence: null,
        usage: {
          input_tokens: share && kind === "read" ? 0 : input,
          output_tokens: share ? Math.floor(body.max_tokens * share) : 100,
          cache_creation_input_tokens: share && kind === "read" ? input : 0,
          cache_read_input_tokens: 0,
          server_tool_use: { web_search_requests: kind === "search" ? (share ? (body.tools?.[0].max_uses ?? 1) : 1) : 0, web_fetch_requests: 0 },
        },
      });
    } catch (error) {
      console.error("Stand-in API:", error);
      send(400, { type: "error", error: { type: "invalid_request_error", message: "Stand-in problem" } });
    }
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    calls,
    /** Every page asked for, in order. */
    reads,
    /** Change it while it runs. */
    behaviour,
    stop: () => {
      server.closeAllConnections();
      return new Promise<void>((done) => server.close(() => done()));
    },
  };
}

/** Every question that decides the status has a stand-in answer. */
export const unanswered = QUESTIONS.filter((q) => q.affects && !ANSWERS[q.id]).map((q) => q.id);
