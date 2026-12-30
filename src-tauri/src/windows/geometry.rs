use super::placement::Edge;

/// The edge closest to a point inside an area of the given size.
pub fn nearest_edge((x, y): (f64, f64), (width, height): (f64, f64)) -> Edge {
    [
        (y, Edge::Top),
        (height - y, Edge::Bottom),
        (x, Edge::Left),
        (width - x, Edge::Right),
    ]
    .into_iter()
    .min_by(|a, b| a.0.total_cmp(&b.0))
    .map_or(Edge::Top, |(_, edge)| edge)
}

/// Top-left of a window stuck to `edge`, relative to the area, kept fully inside it.
pub fn origin(edge: Edge, along: f64, area: (f64, f64), window: (f64, f64)) -> (f64, f64) {
    let slide = |span: f64, len: f64| (along * span - len / 2.0).clamp(0.0, (span - len).max(0.0));
    match edge {
        Edge::Top => (slide(area.0, window.0), 0.0),
        Edge::Bottom => (slide(area.0, window.0), area.1 - window.1),
        Edge::Left => (0.0, slide(area.1, window.1)),
        Edge::Right => (area.0 - window.0, slide(area.1, window.1)),
    }
}

/// Whether a point in the window is on the pill: docked to the edge, centered along it.
pub fn on_pill(edge: Edge, (x, y): (f64, f64), window: (f64, f64), pill: (f64, f64)) -> bool {
    let (left, top) = origin(edge, 0.5, window, pill);
    x >= left && x <= left + pill.0 && y >= top && y <= top + pill.1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn snaps_places_and_hits_on_every_edge() {
        let area = (1920.0, 1040.0);
        assert_eq!(nearest_edge((900.0, 10.0), area), Edge::Top);
        assert_eq!(nearest_edge((900.0, 1030.0), area), Edge::Bottom);
        assert_eq!(nearest_edge((5.0, 500.0), area), Edge::Left);
        assert_eq!(nearest_edge((1900.0, 500.0), area), Edge::Right);
        assert_eq!(
            origin(Edge::Right, 0.0, area, (160.0, 452.0)),
            (1760.0, 0.0)
        );
        assert_eq!(
            origin(Edge::Bottom, 1.0, area, (452.0, 160.0)),
            (1468.0, 880.0)
        );
        let strip = (36.0, 212.0);
        assert!(on_pill(Edge::Left, (10.0, 186.0), (200.0, 372.0), strip));
        assert!(!on_pill(Edge::Left, (100.0, 186.0), (200.0, 372.0), strip));
        let pill = (212.0, 36.0);
        assert!(on_pill(Edge::Bottom, (226.0, 150.0), (452.0, 160.0), pill));
        assert!(!on_pill(Edge::Bottom, (226.0, 10.0), (452.0, 160.0), pill));
    }
}
