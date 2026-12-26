<a href="https://murshid-cse.github.io/Murshid-Portfolio/"><img src="assets/network/horizon.svg" width="100%" alt="Murshid S · Computer Networks &amp; Security · Chennai, India · Open to internships" /></a>

<p align="center">
  <a href="https://murshid-cse.github.io/Murshid-Portfolio/"><img alt="Portfolio" src="assets/network/portfolio.svg" width="134" /></a>&nbsp;
  <a href="https://www.linkedin.com/in/murshid-s-b68b5b329/"><img alt="LinkedIn" src="assets/network/linkedin.svg" width="134" /></a>&nbsp;
  <a href="https://leetcode.com/u/SMurshid/"><img alt="LeetCode" src="assets/network/leetcode.svg" width="134" /></a>&nbsp;
  <a href="https://murshid-cse.github.io/Murshid-Portfolio/#contact"><img alt="Contact" src="assets/network/contact.svg" width="134" /></a>
</p>

<a href="https://github.com/Murshid-CSE/Murshid-CSE/blob/main/tools/README.md#contribution-route"><picture><source media="(max-width: 640px)" srcset="https://raw.githubusercontent.com/Murshid-CSE/Murshid-CSE/packet-route/route-compact.svg" /><img src="https://raw.githubusercontent.com/Murshid-CSE/Murshid-CSE/packet-route/route.svg" width="100%" alt="My GitHub contribution calendar. A packet hops through every active day from oldest to newest, then an acknowledgement travels back." /></picture></a>

## <img src="assets/network/about.svg" width="26" align="absmiddle" alt="" /> About Me

I’m Murshid, a Computer Science and Engineering student at **Chennai Institute of Technology** (2024–2028). What draws me to **computer networking** is how much you can learn by following a single packet. If a request reaches the server but the client times out, where did the reply go?

I built [**RouteProof**](https://github.com/Murshid-CSE/RouteProof) to investigate questions like that. I traced a timeout to a missing return route that only mattered when a cable failed. In [**RelayFlow**](https://github.com/Murshid-CSE/RelayFlow), I built a way to resume file transfers after a crash. With [**VerifyFlow**](https://github.com/Murshid-CSE/agentic-ai), I explored how software can flag suspicious changes to payment details.

I’ve solved [**550+ LeetCode problems**](https://leetcode.com/u/SMurshid/) in **Python and C++**. Consistent practice has sharpened my computational thinking. I break problems into smaller steps, weigh time and memory costs, and look for an edge case that could prove me wrong. I bring that discipline to my network labs by predicting what will happen, changing one thing, and checking the packet trace.

**Open to internships** in networking, network security, and backend engineering. [Get in touch](https://murshid-cse.github.io/Murshid-Portfolio/#contact)

## <img src="assets/network/labs.svg" width="26" align="absmiddle" alt="" /> Network labs

<a href="https://murshid-cse.github.io/Murshid-Portfolio/#work/routeproof"><picture><source media="(max-width: 640px)" srcset="assets/network/routeproof-compact.svg" /><img src="assets/network/routeproof.svg" width="100%" alt="RouteProof simulation. Cutting the primary link drops passing checks from seven to three. Restoring the backup return route brings all seven back." /></picture></a>

I removed a backup route in **RouteProof**, my campus network simulator. All seven checks passed until I cut the primary link. Both labs lost DNS and exam portal access. Requests reached the servers, but replies stopped at Core R2. I restored the return route and **all seven checks passed again** with the primary link still down.

[**Try the campus lab**](https://routeproof.murshidbinsiraj.workers.dev/) · [Source code](https://github.com/Murshid-CSE/RouteProof) · [Reproduce the failure](https://github.com/Murshid-CSE/RouteProof/blob/main/docs/CHANGE_GATE.md)

<details>
<summary>Inspect the missing route and run the comparison</summary>

In the Meridian Campus example, Core R2 needs a route to the labs at `10.42.10.0/24` via `10.42.91.1` on the standby link. The proposed change removes that route.

From the [RouteProof repository](https://github.com/Murshid-CSE/RouteProof#readme), run the same fault scenarios against both configurations.

```sh
python -m routeproof.gate examples/campus.json examples/backup-route-removed.json \
  --max-faults 2 --output gate-report.json --summary
```

| Campus scenario | Original | Proposed |
| --- | --- | --- |
| Both links available | 7/7 | 7/7 |
| Primary link down | 7/7 | 3/7 |

[Explore the topology](https://github.com/Murshid-CSE/RouteProof/blob/main/examples/campus.json) · [Read the comparison logic](https://github.com/Murshid-CSE/RouteProof/blob/main/routeproof/resilience.py)

</details>

<a href="https://murshid-cse.github.io/Murshid-Portfolio/#work/relayflow"><picture><source media="(max-width: 640px)" srcset="assets/network/relayflow-compact.svg" /><img src="assets/network/relayflow.svg" width="100%" alt="RelayFlow simulation. The receiver stops before acknowledging a saved chunk, restarts and resumes the encrypted transfer from its checkpoint." /></picture></a>

**RelayFlow** handles a different lost reply. The receiver saves a chunk, then crashes before it can acknowledge it. I built a C++ client and server that use mutual TLS and SQLite checkpoints. In **eight Linux loopback trials**, the client skipped the saved 64 KiB on every restart. All eight recovered files matched the original SHA-256 digest.

[**Open the transfer lab**](https://relayflow-lab.onrender.com/) · [Restart simulation](https://murshid-cse.github.io/Murshid-Portfolio/#work/relayflow) · [Source code](https://github.com/Murshid-CSE/RelayFlow) · [Benchmark](https://github.com/Murshid-CSE/RelayFlow/blob/main/benchmarks/PIPELINING.md) · [Raw trials](https://github.com/Murshid-CSE/RelayFlow/blob/main/benchmarks/pipelining-results/trials.csv)

Explore 12 recorded transfers immediately. After inactivity, the live C++ engine can take a minute or longer to start.

## <img src="assets/network/systems.svg" width="26" align="absmiddle" alt="" /> Backend and AI projects

| Project | What I tested |
| --- | --- |
| [**VerifyFlow**](https://github.com/Murshid-CSE/agentic-ai)<br>[Demo](https://agentic-ai-two-zeta.vercel.app/) | I tested changes to vendor payment details. Across [52 synthetic invoices](https://github.com/Murshid-CSE/agentic-ai/blob/main/verifyflow/data/evaluation/benchmark_report.json), all 22 critical cases went to review or hold. |
| [**GovChain**](https://github.com/Murshid-CSE/govchain-backend)<br>[Demo](https://govchain-self.vercel.app/) | My [PostgreSQL integration test](https://github.com/Murshid-CSE/govchain-backend/blob/main/tests/database_integration.test.js#L508-L537) produced 50 unique IDs and 50 audit events for 50 simultaneous submissions. |
| [**DataForge**](https://github.com/Murshid-CSE/dataforge)<br>[Demo](https://murshid-cse.github.io/dataforge/) | I tested how overlapping inputs affect recall with Hebbian and delta learning across [10 reproducible seeds](https://github.com/Murshid-CSE/dataforge/blob/main/docs/retrieval-experiment.csv). |

<picture><source media="(max-width: 640px)" srcset="assets/network/toolkit-compact.svg" /><img src="assets/network/toolkit.svg" width="100%" alt="Tools I use. Networking with TCP/IP, DNS, VLANs and routing. Security with TLS 1.3, OpenSSL and ACLs. Systems with Linux, C++, Python and Docker. Applications with FastAPI, Node.js and PostgreSQL." /></picture>

## <img src="assets/network/award.svg" width="26" align="absmiddle" alt="" /> Highlights

- **[1st place, Ecoverse ’26](https://murshid-cse.github.io/Murshid-Portfolio/ecoverse-award.jpg)** · My team won the Cybersecurity & Blockchain track at VIT Chennai.
- **[Full Stack Web Development Intern](https://murshid-cse.github.io/Murshid-Portfolio/#experience)** · At Postulate Info Tech, I built a tailoring management app with Google sign-in and scoped customer and order queries to the signed-in account.
- **[Cisco Networking Academy](https://www.linkedin.com/in/murshid-s-b68b5b329/details/certifications/)** · I completed Introduction to Networks and Introduction to Cybersecurity.

[**Explore the interactive portfolio**](https://murshid-cse.github.io/Murshid-Portfolio/) · [Connect on LinkedIn](https://www.linkedin.com/in/murshid-s-b68b5b329/) · [How I drew the networks](tools/draw.mjs)
