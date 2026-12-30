use serde_json::json;

#[test]
fn picks_the_right_playlist_and_device() {
    let lists =
        json!([{"name": "Chill Vibes Extra", "uri": "b"}, {"name": "Chill-Vibes", "uri": "a"}]);
    assert_eq!(super::named(&lists, "chill vibes").as_deref(), Some("a"));
    assert_eq!(super::named(&lists, "extra").as_deref(), Some("b"));
    assert_eq!(super::named(&lists, "rock"), None);
    let devices = json!({"devices": [{"id": "pc", "type": "Computer", "is_active": false}]});
    assert_eq!(super::pick_device(&devices).as_deref(), Some("pc"));
}
