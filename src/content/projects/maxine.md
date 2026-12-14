---
title: Project Maxine
company: Food delivery service
caseNote: Food delivery interview case (simulated data)
oneLiner: A program dashboard for health, roadmap and risks, taken from a spin-up doc to a live dashboard.
dashboardUrl: https://maxine.omidaminpour.com
tags: [program health, roadmap, risks, live data]
order: 1
---

## The problem
A food delivery company's most critical services take the orders, take the payments, dispatch the deliveries and assign the couriers. Every order is a write, but Aurora accepts writes on only one node per cluster. Once peak volume hits that ceiling, checkout fails. Grocery orders make it worse, because each item can be substituted, refunded or repriced. The case asked for a program to move all of these critical services from Aurora to CockroachDB. It had to lose no data, keep downtime near zero, and leave domain teams able to run the new database on their own.

## How I set it up
- **Four workstreams:** legacy migrations, platform tooling, product dependencies, and health and operability.
- **Hardest migrations first:** engineers handle the riskiest services, and each hand-run migration is turned into tooling. That way about half of all migrations can run through an automated pipeline.
- **Three gates per service:** ready to shadow, ready to switch writes, done. Parity checks on live traffic block any gate until they pass.
- **Ramp:** 25% of critical write traffic in Q1, 50% in Q2, 75% in Q3, all of it by end of Q4.

## When things go wrong, exec comms help to sunshine and create awareness
At week 7 of Q1, the parity gate did its job. It caught data mismatches on 6 of 41 orders tables before any customer saw them.
- **Why escalate:** switching writes for the highest-volume service with known gaps would risk wrong order and payment records. Holding the date quietly would hide that risk.
- **What I sent:** an email to the executive sponsor asking for a decision by Monday. It explained the cause: 14 tables with no primary key, and price and timestamp fields losing precision in transit.
- **The options:** hold the Q1 date with known gaps, swap in easier services to hit the number, or shift orders 4 weeks and recover in Q2. I recommended the shift. Q2's 50% target and the Q4 end date held.
- **How we make the time back:** the fixes become automated checks in the migration pipeline, and next quarter's services start their compatibility audits early.

## What it shows
One dashboard is the single source of truth, read live from a Google Sheet.
- **Program Home:** the headline metric, critical tables passing parity (15.2% against a 25% target).
- **Health:** the trend for that metric.
- **Roadmap:** milestones.
- **Risks:** the risk register.
- **Migrations:** every critical service grouped by gate.
- **Refresh:** pulls the sheet's latest values.
