//! Developer sites speech recognition tends to misspell; used when developer mode is on.

/// (ways it may be heard, without spaces) -> domain.
const SITES: &[(&[&str], &str)] = &[
    (
        &[
            "supabase",
            "superbase",
            "supabass",
            "superbass",
            "soupabase",
            "subabase",
        ],
        "supabase.com",
    ),
    (&["github", "gethub", "githup"], "github.com"),
    (&["gitlab", "getlab"], "gitlab.com"),
    (
        &[
            "vercel", "versel", "versell", "vercell", "virsel", "fourcel",
        ],
        "vercel.com",
    ),
    (&["netlify", "netlifi", "netlafy"], "app.netlify.com"),
    (&["cloudflare", "cloudflair"], "dash.cloudflare.com"),
    (&["railway"], "railway.com"),
    (&["npm", "npmjs"], "npmjs.com"),
    (&["dockerhub"], "hub.docker.com"),
    (&["stackoverflow"], "stackoverflow.com"),
    (&["huggingface", "huggingphase"], "huggingface.co"),
];

pub(super) fn site(name: &str) -> Option<&'static str> {
    let heard = name.replace(' ', "");
    SITES
        .iter()
        .find(|(spellings, _)| spellings.iter().any(|s| close(&heard, s)))
        .map(|(_, domain)| *domain)
}

/// Equal, or one letter off for longer names ("supabaase"). Short ones must be exact.
fn close(heard: &str, known: &str) -> bool {
    if heard == known {
        return true;
    }
    let (a, b) = (heard.as_bytes(), known.as_bytes());
    if b.len() < 8 || a.len().abs_diff(b.len()) > 1 {
        return false;
    }
    let start = a.iter().zip(b).take_while(|(x, y)| x == y).count();
    // Skip the one wrong, extra or missing letter; the rest must match.
    let skip_a = usize::from(a.len() >= b.len());
    let skip_b = usize::from(b.len() >= a.len());
    a.get(start + skip_a..) == b.get(start + skip_b..)
}

#[cfg(test)]
mod tests {
    #[test]
    fn corrects_misheard_developer_sites() {
        assert_eq!(super::site("super base"), Some("supabase.com"));
        assert_eq!(super::site("git hub"), Some("github.com"));
        assert_eq!(super::site("supa baase"), Some("supabase.com"));
        assert_eq!(super::site("open four cel"), None);
        assert_eq!(super::site("discord"), None);
    }
}
