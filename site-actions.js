// Registers Humanly's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the
// bare names in "actions.agentTools" become model tools, called
// website_<name> by the runtime (so agents list website_analyze_text etc.).
//
// Each action wraps the same deterministic functions the page's own
// workspace uses (humanly-core.js), so the assistant and the manual demo
// share one set of rules. All four run locally in the visitor's browser.
// Operations refuse bad input by returning {ok: false, reason, field}
// before changing anything; a throw is reported to the agent as "unknown".
import {
  analyzeText,
  inspectDocument,
  checkClean,
  cleanDocument,
  writeDisclosure,
} from "./humanly-core.js";

const TEXT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["text"],
  properties: {
    text: {
      type: "string",
      minLength: 1,
      maxLength: 20000,
      description: "The document text the visitor supplied, exactly as given.",
    },
  },
};

/**
 * Describes Humanly's operations as actions the agents can call.
 *
 * The runtime validates arguments against inputSchema before execute runs,
 * and asks the visitor to confirm the "irreversible" action (cleaning)
 * first. Read and write actions run immediately.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.analyzeAction());
    actions.register(SiteActions.inspectAction());
    actions.register(SiteActions.cleanAction());
    actions.register(SiteActions.disclosureAction());
  }

  static analyzeAction() {
    return {
      name: "analyze_text",
      description: "Analyse document text the visitor supplied for AI-writing signals using transparent on-page heuristics (common AI phrasing, sentence rhythm). Returns a signal level (Low to High), flagged phrasing, and word/sentence counts. A signal is an indication to review, not proof of authorship. Changes nothing.",
      effect: "read",
      inputSchema: TEXT_SCHEMA,
      execute: (args) => analyzeText(args.text),
    };
  }

  static inspectAction() {
    return {
      name: "inspect_document",
      description: "Inspect document text the visitor supplied for what travels with it: hidden zero-width characters, email addresses, embedded links, smart quotes and double spaces. Returns every finding, or an empty findings list when nothing is found. Changes nothing.",
      effect: "read",
      inputSchema: TEXT_SCHEMA,
      execute: (args) => inspectDocument(args.text),
    };
  }

  static cleanAction() {
    return {
      name: "clean_document",
      description: "Clean document text the visitor supplied: remove hidden zero-width characters, redact email addresses as [email removed], and normalise spacing. This is irreversible in this workspace, so the browser asks the visitor to confirm before it runs; never call it until the visitor has asked for cleaning. Returns the cleaned text and exactly what changed.",
      effect: "irreversible",
      inputSchema: TEXT_SCHEMA,
      execute: (args) => cleanDocument(args.text),
    };
  }

  static disclosureAction() {
    return {
      name: "write_disclosure",
      description: "Write an AI-use disclosure from a run record: pass the signalLevel, wordCount and flaggedPhrasing from website_analyze_text, the findingsCount from website_inspect_document, and whether cleaning was applied (cleanedApplied) with its cleanChanges. Only facts passed in are stated. Returns the disclosure text for the visitor to publish with the work.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          signalLevel: {
            type: "string",
            maxLength: 40,
            description: "Signal level from website_analyze_text, such as Low, Moderate or High.",
          },
          wordCount: {
            type: "integer",
            minimum: 0,
            maximum: 1000000,
            description: "Word count from website_analyze_text.",
          },
          flaggedPhrasing: {
            type: "array",
            maxItems: 30,
            items: { type: "string", maxLength: 80 },
            description: "Flagged phrases from website_analyze_text.",
          },
          findingsCount: {
            type: "integer",
            minimum: 0,
            maximum: 1000,
            description: "Number of findings from website_inspect_document.",
          },
          cleanedApplied: {
            type: "boolean",
            description: "True only if website_clean_document ran with the visitor's consent; false if cleaning was skipped or declined.",
          },
          cleanChanges: {
            type: "array",
            maxItems: 10,
            items: { type: "string", maxLength: 120 },
            description: "Changes reported by website_clean_document, when it ran.",
          },
        },
      },
      execute: (args) => writeDisclosure(args),
    };
  }
}

// Re-exported for site.js's confirmation dialog (read-only check) and tests.
export { checkClean };

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
