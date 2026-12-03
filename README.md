# Prompt Decomposition Schedules for AI Coding Agents

Research manuscript and analysis materials for a study of functional completeness and reported token consumption across three web applications.

**Authors:** Nitin Kumar and Ramandeep Guliani  
**Study period:** August 8–November 3, 2026  
**Status:** Revised manuscript for author review; not submission-ready until the outstanding checks below are resolved.

## Study overview

The experiment comprises **108 builds**:

| Factor | Levels |
|---|---|
| Applications | Appointment booking, e-commerce, issue tracking |
| Coding-agent configurations | Grok 4.6 high/fast, Claude Sonnet 5 high, GPT 5.6 Sol medium |
| Implementation schedules | P1, P3, P6, P10 |
| Repetitions per condition | 3 |
| Functional checklist | 25 application-specific checks per build |

| Schedule | Work units in successive prompts |
|---|---|
| P1 | 1–10 |
| P3 | 1–2; 3–7; 8–10 |
| P6 | 1; 2–3; 4–5; 6–7; 8; 9–10 |
| P10 | One work unit per prompt |

Applications and schedules were fixed before data collection. Builds began in fresh projects/sessions, condition order was randomized, and manual code edits were prohibited. No extra clarification prompts, repair requests, manual retries, or answers to agent questions were permitted beyond the scheduled prompts and final validation. This restriction concerns human interventions, not internal agent tool actions.

Nitin Kumar executed the builds. Both authors independently tested the generated applications. The analyzed files contain recorded scores and failure notes, but not separate original evaluator-level outcomes; no numerical inter-rater agreement claim is made in the revision.

## Main observed results

| Schedule | Builds passing all 25 checks | Mean reported tokens, millions |
|---|---:|---:|
| P1 | 17/27 | 2.21 |
| P3 | 27/27 | 3.34 |
| P6 | 27/27 | 5.86 |
| P10 | 24/27 | 7.84 |

P3 consumed 43.0% fewer tokens than P6 and 57.3% fewer than P10 on average. Its lower mean consumption relative to both finer schedules held within all nine application–configuration combinations.

These findings concern the tested schedules and applications. They do not establish a universally optimal prompt count or guarantee future checklist success. Prompt grouping and repeated framing vary together.