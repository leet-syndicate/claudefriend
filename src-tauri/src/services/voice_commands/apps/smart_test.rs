use super::{decide, Choice};

#[test]
fn accepts_only_listed_apps_and_bare_domains() {
    let apps = ["github desktop"];
    assert_eq!(decide("app: GitHub Desktop", &apps), Some(Choice::App(0)));
    assert_eq!(
        decide("`web: supabase.com`\nbecause", &apps),
        Some(Choice::Web("supabase.com".into()))
    );
    for bad in [
        "app: cmd",
        "web: file:///c:/x",
        "web: a.com/x?y",
        "web: localhost",
        "no idea",
    ] {
        assert_eq!(decide(bad, &apps), None, "{bad}");
    }
}
