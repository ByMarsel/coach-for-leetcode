import { parseJudge } from '../shared/logic.ts';
import { BRIDGE } from '../shared/types.ts';
import type { FromMainMessage, JudgeKind, Problem, ToMainMessage } from '../shared/types.ts';

interface MonacoModel {
  getValue(): string;
  getLanguageId(): string;
}

interface MonacoApi {
  editor: {
    getModels(): MonacoModel[];
    getEditors?(): { getModel(): MonacoModel | null }[];
  };
}

const originalFetch = window.fetch;

function post(message: FromMainMessage): void {
  window.postMessage(message, location.origin);
}

function readCode(): { code: string; lang: string } {
  const monaco = (window as unknown as { monaco?: MonacoApi }).monaco;
  if (!monaco?.editor) throw new Error('Monaco editor not found on the page');
  const editorModels = (monaco.editor.getEditors?.() ?? [])
    .map((e) => e.getModel())
    .filter((m): m is MonacoModel => m !== null);
  const models = editorModels.length > 0 ? editorModels : monaco.editor.getModels();
  const model = models.find((m) => m.getLanguageId() !== 'plaintext');
  if (!model) throw new Error('no code model found in the editor');
  return { code: model.getValue(), lang: model.getLanguageId() };
}

function csrfToken(): string {
  return /(?:^|;\s*)csrftoken=([^;]+)/.exec(document.cookie)?.[1] ?? '';
}

const PROBLEM_QUERY = `query coachQuestion($titleSlug: String!) {
  question(titleSlug: $titleSlug) { questionFrontendId title titleSlug difficulty content isPaidOnly }
}`;

async function fetchProblem(slug: string): Promise<Problem> {
  const res = await originalFetch(`${location.origin}/graphql/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-csrftoken': csrfToken() },
    body: JSON.stringify({ query: PROBLEM_QUERY, variables: { titleSlug: slug } }),
  });
  if (!res.ok) throw new Error(`GraphQL responded ${res.status}`);
  const json = (await res.json()) as {
    data?: {
      question?: {
        questionFrontendId: string;
        title: string;
        titleSlug: string;
        difficulty: Problem['difficulty'];
        content: string | null;
        isPaidOnly: boolean;
      } | null;
    };
  };
  const q = json.data?.question;
  if (!q) throw new Error(`problem ${slug} not found`);
  return {
    slug: q.titleSlug,
    frontendId: q.questionFrontendId,
    title: q.title,
    difficulty: q.difficulty,
    contentHtml: q.content,
    isPaidOnly: q.isPaidOnly,
  };
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window || event.origin !== location.origin) return;
  const msg = event.data as ToMainMessage | undefined;
  if (msg?.source !== BRIDGE || msg.dir !== 'to-main') return;
  const work = msg.type === 'getCode' ? Promise.resolve().then(readCode) : fetchProblem(msg.slug);
  work.then(
    (value) => post({ source: BRIDGE, dir: 'from-main', id: msg.id, type: 'reply', ok: true, value }),
    (err: unknown) =>
      post({
        source: BRIDGE,
        dir: 'from-main',
        id: msg.id,
        type: 'reply',
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      }),
  );
});

interface PendingJudge {
  kind: JudgeKind;
  slug: string;
  input: string | null;
}

const pending = new Map<string, PendingJudge>();

const RUN_ENQUEUE = /^\/problems\/([^/]+)\/interpret_solution\/$/;
const SUBMIT_ENQUEUE = /^\/problems\/([^/]+)\/submit\/$/;
const CHECK = /^\/submissions\/detail\/([^/]+)\/(?:v2\/)?check\/$/;

function requestPath(input: RequestInfo | URL): string | null {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  try {
    const url = new URL(raw, location.href);
    return url.origin === location.origin ? url.pathname : null;
  } catch {
    return null;
  }
}

function runInputFrom(init: RequestInit | undefined): string | null {
  if (typeof init?.body !== 'string') return null;
  try {
    const body = JSON.parse(init.body) as { data_input?: unknown };
    return typeof body.data_input === 'string' ? body.data_input : null;
  } catch {
    return null;
  }
}

async function inspect(path: string, init: RequestInit | undefined, response: Response): Promise<void> {
  const run = RUN_ENQUEUE.exec(path);
  const submit = run ? null : SUBMIT_ENQUEUE.exec(path);
  if (run?.[1] || submit?.[1]) {
    const json = (await response.json()) as { interpret_id?: unknown; submission_id?: unknown };
    const id = run ? json.interpret_id : json.submission_id;
    if (typeof id === 'string' || typeof id === 'number') {
      pending.set(String(id), {
        kind: run ? 'run' : 'submit',
        slug: (run?.[1] ?? submit?.[1]) as string,
        input: run ? runInputFrom(init) : null,
      });
    }
    return;
  }
  const check = CHECK.exec(path);
  const meta = check?.[1] ? pending.get(check[1]) : undefined;
  if (!check?.[1] || !meta) return;
  const result = parseJudge(meta.kind, await response.json(), meta.input, Date.now());
  if (!result) return;
  pending.delete(check[1]);
  post({ source: BRIDGE, dir: 'from-main', type: 'judge', slug: meta.slug, result });
}

window.fetch = async function coachFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await originalFetch(input, init);
  const path = requestPath(input);
  if (path && response.ok && (RUN_ENQUEUE.test(path) || SUBMIT_ENQUEUE.test(path) || CHECK.test(path))) {
    inspect(path, init, response.clone()).catch((err: unknown) => console.warn('[lc-coach] judge parse failed', err));
  }
  return response;
};
