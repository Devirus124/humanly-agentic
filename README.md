# Humanly Agentic

Humanly as an open agent network — Elijah Otor's entry for the Cognizant
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) on Devpost.

Humanly ([humanlyai.app](https://humanlyai.app/)) helps writers, teachers, and
publishers answer one question: what happened to this content? It detects
AI-writing signals, inspects metadata and provenance, cleans
privacy-sensitive information, and produces AI-use disclosures and authorship
evidence.

Humanly Agentic publishes those abilities as an open agentic website. A
public `agent-network.json` declares four cooperating agents — Detector,
Inspector, Cleaner, and Prover — with their capabilities, inputs, outputs,
and actions, so any browser or other agentic website can discover and call
them. A browser runtime runs the network in order on the visitor's own
device, and an interface lets anyone paste a document and watch the agents
work.

Because cleaning a document is irreversible, the network follows the spec's
consent pattern: the Cleaner pauses and asks the user before it changes
anything. The run ends with the Prover, which turns the whole process into a
disclosure statement the author can publish alongside the work — provenance
as a habit, not an afterthought.

## Run it

No build step, no server needed. Open `index.html` in any modern browser,
or serve the folder with any static host.

- Live site: https://muse.ai/s/humanly-agentic-xaxx6yulxvxnxczk/f8sVL5tcOXFlGS2TjRGbll5V645NmoqsapKs6EeOqF0
- Spec: [Minimum Viable Specification for a Worldwide Agentic Web (MVP Profile 0.3)](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)

## Files

- `index.html` — the whole site: the live agent workspace, the network file
  viewer, the spec mapping, and the Devpost submission pack.
- `agent-network.json` — the published agent-network definition (the same
  file the page shows and offers for download).

## Challenge

- Open Agentic Web Challenge, Cognizant / Devpost
- Prizes: $5,000 / $3,000 / $2,000
- Submission deadline: 11 January 2027, 16:00 UTC

## Author

Built by Elijah Otor, founder of CreatorAI Hub and author of *Don't Feed the AI*.

## License

MIT — see `LICENSE`.
