# Murshid S

**Computer Science student · Computer networks and network security**

[LinkedIn](https://www.linkedin.com/in/murshid-s-b68b5b329/) · Open to internships in networking, security, and backend engineering

<img src="assets/profile/connected-horizon.png" alt="Network routes connecting cities across the Indian Ocean" width="100%" />

A request can reach a server even when the reply has no route home. That’s the kind of failure I like to investigate. I build network labs to trace where traffic stops and test how systems recover.

## Networking projects

### [RouteProof](https://github.com/Murshid-CSE/RouteProof) · Network change validation

My campus network model passed **7 of 7** checks after I removed a backup route. When I simulated a primary link failure, only **3 of 7** passed. Tracing the replies exposed the missing route back to the labs. Restoring it brought all seven checks back.

[Try the campus lab](https://routeproof.murshidbinsiraj.workers.dev/) · [Reproduce the failure](https://github.com/Murshid-CSE/RouteProof/blob/main/docs/CHANGE_GATE.md) · [Read the Python comparison logic](https://github.com/Murshid-CSE/RouteProof/blob/main/routeproof/resilience.py)

### [RelayFlow](https://github.com/Murshid-CSE/RelayFlow) · Resumable file transfer

What happens if the receiver saves a chunk and crashes before acknowledging it? My C++ client and server use TCP, mutual TLS, and SQLite checkpoints. In **8 restart trials** on Linux loopback, the client skipped the saved 64 KiB each time and sent only the missing bytes. Every recovered file matched the original SHA-256 digest.

[Try a restart](https://relayflow-murshid.onrender.com/) · [Read the benchmark](https://github.com/Murshid-CSE/RelayFlow/blob/main/benchmarks/PIPELINING.md) · [Inspect the raw trials](https://github.com/Murshid-CSE/RelayFlow/blob/main/benchmarks/pipelining-results/trials.csv)

## Backend and AI projects

| Project | What I tested |
| --- | --- |
| [**VerifyFlow**](https://github.com/Murshid-CSE/agentic-ai) · [Demo](https://agentic-ai-two-zeta.vercel.app/) | A FastAPI service checks changes to supplier payment details. In [52 synthetic cases](https://github.com/Murshid-CSE/agentic-ai/blob/main/verifyflow/data/evaluation/benchmark_report.json), all 22 critical cases went to review or hold. |
| [**GovChain**](https://github.com/Murshid-CSE/govchain-backend) · [Demo](https://govchain-self.vercel.app/) | A civic reporting API built with Node.js and PostgreSQL. The [integration test](https://github.com/Murshid-CSE/govchain-backend/blob/main/tests/database_integration.test.js#L508-L526) checks that 50 concurrent reports get unique IDs and that a failed audit write rolls back the report. |
| [**DataForge**](https://github.com/Murshid-CSE/dataforge) · [Demo](https://murshid-cse.github.io/dataforge/) | A TypeScript lab for associative memory. I compared Hebbian and delta updates across [10 reproducible seeds](https://github.com/Murshid-CSE/dataforge/blob/main/docs/retrieval-experiment.csv) to see how overlapping inputs affect recall. |

## Beyond the projects

My team won **1st place in the Cybersecurity & Blockchain track** at Ecoverse ’26, VIT Chennai. I also practice data structures and algorithms on LeetCode in C++ and Python.
