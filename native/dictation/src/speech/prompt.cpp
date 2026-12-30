#include "speech/prompt.hpp"

std::string whisper_prompt(const std::string& vocabulary) {
    // Whisper keeps the end of a long prompt, so the user's own words go last.
    std::string prompt =
        "A software developer dictating. Supabase, Vercel, GitHub, GitLab, Netlify, Cloudflare, TypeScript, JavaScript, Python, Rust, C++, React, NextJS, NodeJS, Tauri, "
        "Docker, Kubernetes, PostgreSQL, Redis, GraphQL, REST API, WebSocket, OAuth, JSON, YAML, npm, pnpm, cargo, git, "
        "async, await, useEffect, camelCase, snake_case.";
    if (!vocabulary.empty()) prompt += " " + vocabulary + ".";
    return prompt;
}
