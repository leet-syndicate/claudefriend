# Security policy

## Supported versions

Only the latest release gets security fixes. Update from Settings -> About.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report it privately through GitHub:
[Report a vulnerability](https://github.com/leet-syndicate/claudefriend/security/advisories/new).

Include what you found, how to reproduce it, which version, and what an attacker could do.
You will get an answer as soon as a maintainer can read it; this is a volunteer project, so
please allow a few days. We will tell you when it is fixed and credit you unless you prefer
not to be named.

## What is in scope

ClaudeFriend runs locally and handles things that deserve care:

- **Microphone audio and transcripts.** They must stay on the computer. Nothing is sent to a
  server, and spoken words must never be written to logs.
- **Voice commands that open or close apps.** A spoken or transcribed phrase must not be
  able to run arbitrary commands.
- **Claude credentials.** The usage bars read the local Claude login; it must never be
  logged, displayed or sent anywhere except Anthropic's own usage endpoint.
- **The updater.** Updates are verified against the project's public signing key.
- **Opening links.** The app only opens `github.com` URLs.
