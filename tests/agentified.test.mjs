// Node tests for the Humanly Agentic site actions, network and page mount.
// Run: node --test "tests/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  analyzeText,
  inspectDocument,
  checkClean,
  cleanDocument,
  writeDisclosure,
} from "../humanly-core.js";
import { registerActions } from "../site-actions.js";
import { AssistantMount } from "../site.js";

const root = new URL("../", import.meta.url);
const readJson = async (name) => JSON.parse(await readFile(new URL(name, root), "utf8"));

const SAMPLE = "Furthermore, leveraging cutting-edge tools is important to note. "
  + "Write to sample.writer@example.com.\u200B";

test("analyze_text reports signals as an indication, not proof", () => {
  const result = analyzeText(SAMPLE);
  assert.equal(result.ok, true);
  assert.ok(["Moderate", "High"].includes(result.signalLevel));
  assert.ok(result.flaggedPhrasing.includes("furthermore"));
  assert.match(result.caution, /not proof/);
  assert.equal(analyzeText("   ").ok, false);
});

test("inspect_document finds hidden characters and contact details", () => {
  const result = inspectDocument(SAMPLE);
  assert.equal(result.ok, true);
  assert.equal(result.zeroWidthCount, 1);
  assert.deepEqual(result.emails, ["sample.writer@example.com"]);
  assert.equal(inspectDocument("Plain text.").findings.length, 0);
});

test("clean_document removes hidden characters and redacts email; check changes nothing", () => {
  const check = checkClean(SAMPLE);
  assert.equal(check.ok, true);
  assert.ok(check.changes.some((c) => c.includes("hidden character")));
  const cleaned = cleanDocument(SAMPLE);
  assert.equal(cleaned.ok, true);
  assert.ok(!cleaned.cleanedText.includes("\u200B"));
  assert.ok(cleaned.cleanedText.includes("[email removed]"));
  assert.ok(!cleaned.cleanedText.includes("sample.writer@example.com"));
  assert.equal(cleanDocument("").ok, false);
});

test("write_disclosure states only the run facts it is given", () => {
  const result = writeDisclosure({
    signalLevel: "Moderate",
    wordCount: 12,
    flaggedPhrasing: ["furthermore"],
    findingsCount: 2,
    cleanedApplied: false,
  });
  assert.equal(result.ok, true);
  assert.match(result.disclosure, /Moderate AI-writing signal level across 12 words/);
  assert.match(result.disclosure, /not proof of authorship/);
  assert.match(result.disclosure, /skipped at the author's request/);
  assert.equal(writeDisclosure({}).ok, false);
});

test("registered actions match the manifest's bare agentTools and effects", async () => {
  const manifest = await readJson("agent-manifest.json");
  const registered = [];
  registerActions({ register: (definition) => registered.push(definition) });
  assert.deepEqual(
    registered.map((a) => a.name).sort(),
    [...manifest.actions.agentTools].sort(),
  );
  const effects = Object.fromEntries(registered.map((a) => [a.name, a.effect]));
  assert.deepEqual(effects, {
    analyze_text: "read",
    inspect_document: "read",
    clean_document: "irreversible",
    write_disclosure: "write",
  });
  // Every action executes against the shared core and refuses empty input.
  for (const action of registered) {
    const args = action.name === "write_disclosure"
      ? { signalLevel: "Low", findingsCount: 0, cleanedApplied: false }
      : { text: SAMPLE };
    assert.equal(action.execute(args).ok, true, action.name);
  }
});

test("network: 5 agents, website_* tools on specialists, toolbox entries present", async () => {
  const network = await readJson("humanly_agentic.network.json");
  const agents = network.tools.filter((t) => !t.toolbox);
  const toolbox = network.tools.filter((t) => t.toolbox);
  assert.deepEqual(
    agents.map((a) => a.name),
    ["humanly_assistant", "humanly_detector", "humanly_inspector", "humanly_cleaner", "humanly_prover"],
  );
  assert.deepEqual(
    toolbox.map((t) => t.name).sort(),
    ["website_analyze_text", "website_clean_document", "website_inspect_document", "website_write_disclosure"],
  );
  const byName = Object.fromEntries(agents.map((a) => [a.name, a]));
  assert.deepEqual(byName.humanly_assistant.tools,
    ["humanly_detector", "humanly_inspector", "humanly_cleaner", "humanly_prover"]);
  assert.deepEqual(byName.humanly_cleaner.tools, ["website_clean_document"]);
  assert.equal(network.llm_config.model_name, "alibaba/qwen3.8-flash");
});

test("cleaning dialog has visitor words, real details, and refuses empty text", () => {
  const content = AssistantMount.dialogContent({
    action: "clean_document",
    origin: "https://example.test",
    effect: "irreversible",
    arguments: { text: SAMPLE },
  });
  assert.equal(content.title, "Clean this document?");
  assert.equal(content.confirm, "Allow cleaning");
  assert.equal(content.decline, "Skip — keep original");
  assert.equal(content.refusal, undefined);
  assert.match(content.details.Changes, /hidden character/);
  const refused = AssistantMount.dialogContent({
    action: "clean_document",
    origin: "https://example.test",
    effect: "irreversible",
    arguments: { text: "  " },
  });
  assert.match(refused.refusal, /No document text/);
});

test("page mounts the BYOK assistant and keeps checker marks off the local workspace", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  assert.match(html, /<script type="module" src="site\.js"><\/script>/);
  assert.match(html, /id="agent-app"/);
  assert.match(html, /data-ns-slot="chat"/);
  assert.match(html, /data-ns-slot="settings"/);
  assert.match(html, /go to the LLM provider you choose/);
  // The deterministic workspace must not be mistaken for the model chat.
  assert.ok(!html.includes("data-agent-check"));
  const siteJs = await readFile(new URL("site.js", root), "utf8");
  for (const role of ["key", "key-save", "input", "send"]) {
    assert.ok(siteJs.includes(`"${role}"`), role);
  }
});
