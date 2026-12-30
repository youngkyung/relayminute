# RelayMinute

[Interactive replay](https://youngkyung.github.io/relayminute/) · [Watch the two-minute walkthrough](https://youngkyung.github.io/relayminute/demo.mp4) · [Read the audit](evidence/audit.md)

**Why did the 08:05 reminder stay in place after a one-hour flight delay?** The airline moved takeoff, but the airport had not moved check-in. With a 09:15 closing time, a ten-minute margin and an hour on the road, leave at 08:05.

ContextCon 07 · Show Your Work. The example uses a fictional service in Seoul. Every notice is synthetic. Three deterministic agents make scheduling decisions against local Meko context. The reminder queue is a simulator.

## Try the record

Use Node.js 22 or newer. There are no npm dependencies.

```sh
npm test
npm start
```

Open [the local viewer](http://127.0.0.1:4173). To make a standalone offline page, run `node bundle.js` and open `RelayMinute.html`. The viewer reads a captured run, verifies the scheduling results and lets you replay the same rules. No account, credentials or network calls are needed for offline replay.

1. Start at decision 2. Choose **Show evidence** to see the verified notice, two arrival targets, the stored personal settings and the retrieved operating rule.
2. Move to decision 3. The airport changes its deadline. Changing the reminder is now reasonable.
3. Compare 4 and 5. The second traffic notice carries the same ID and content. Only one action reaches the queue.
4. At decision 5, choose **Replay from here**. The previous state is the checkpoint, and all 13 remaining outcomes are checked again. Download **Audit report** for the full record.

## Make a new capture with Meko

The included run used [Meko 1.20261215.0](https://github.com/yugabyte/meko/releases/tag/meko-v1.20261215.0). Follow the [official local setup](https://github.com/yugabyte/meko). Use a new local instance, unlinked from cloud sync. Wait for the context engine to be ready. The command creates a conversation for setup, a fresh datapack and three agent conversations in that instance. It indexes only the supplied policy and uses only the synthetic feed.

```sh
meko status
node capture.js --pause 4
node capture.js --resume
npm test
```

The first command in the pair stops after four durable outcomes. The second reads the saved handoff and continues. For an uninterrupted second run use `node capture.js --dir .checkpoint-next`. Each complete run updates `site/trace.json` and `evidence/audit.md`. Latencies and setup polling counts vary. Stop the test instance following the Meko instructions when finished.

## What Meko does

- **Intake** checks date, service, authority, report time and duplicate notices. It writes a verified or rejected notice into its conversation. The next agent reads this handoff back before acting.
- **Planner** looks up the settings that Intake placed in Meko memory. It checks the retrieved record ID and loads the arrival rule with knowledge base search. A missing or unexpected result stops that run. The earlier arrival target wins. The planner subtracts the drive exactly once.
- **Dispatcher** consumes the saved plan, decides on a single queue operation and records a new trip state in Meko. The next turn reads that state. A local checkpoint holds cursor, receipt keys and trace rows together. A restart checks for turns already stored in Meko before writing. A single writer is assumed.

Every agent message includes an input, a short explanation, a plan and structured evidence. The [audit report](evidence/audit.md) is generated directly from the [captured data](site/trace.json). The decision rows have 51 saved turns, 204 measured Meko calls and 51 local operations. Additional setup calls are reported separately. The source feed is fixed, so the 17 saved outcomes can also be compared with independent expectations in [the tests](test/relay.test.js).

## Boundaries

This is a decision-audit prototype for a specific fictional itinerary. Feed labels stand in for authenticated providers. The three-hour buffer and ten-minute margin are examples, not universal travel advice. The simulated dispatch log has eight distinct writes. These include the initial schedule, five replacements, one urgent alert and one cancellation. No operating-system alarm, airline feed, booking, phone or geolocation is connected.

Meko handles local search and retrieval. The timing rules use no generative model, so generated-token usage is zero. Local embedding-token usage is not exposed and remains unknown. No claims about real passenger outcomes or human study completion are made.

Keep checkpoints private. Only the `site` directory is needed to host the interactive replay. The capture client reads the local credential from Meko at runtime. Credentials, installation directories, raw server responses and private conversation IDs are excluded from the viewer.
