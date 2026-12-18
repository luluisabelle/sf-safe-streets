---
title: "A feedback page, and why it only works because of who it's emailing"
date: 2026-12-18
summary: "Added a feedback form that emails straight to my inbox via Resend -- without owning a custom domain."
---

## The constraint that shaped the design

Resend (the email API used here) requires a verified sending domain for
general-purpose email -- you prove you own a domain via DNS records, then
send as anything@yourdomain.com. This project doesn't have a custom
domain, so that path was out.

Resend's workaround for exactly this situation: an unverified account can
still send from a shared sandbox address (`onboarding@resend.dev`), but
**only to the email address the Resend account itself was signed up
with**. That's a real constraint for a general mailer, but it's not a
constraint at all for a feedback form whose only recipient is ever the
project owner. The Resend account was created with that same address, so
the sandbox sender just works, no domain purchase or DNS required.

This is the kind of thing worth writing down: it's not a workaround I'd
want load-bearing for, say, a transactional email system serving many
users. It's exactly the right amount of infrastructure for a single-
recipient feedback box on a portfolio project.

## What it does

`/feedback` -- a short form (message required, name and email optional,
explicitly anonymous-friendly) that POSTs to `/api/feedback`, which sends
via the Resend Node SDK. If a visitor leaves their email, it's set as the
reply-to header so a reply goes straight to them without it ever being
stored anywhere. Nothing is persisted to the database -- it's a one-way
message, not a ticket queue, which matches how small this feature needs to
be for a project at this scale.
