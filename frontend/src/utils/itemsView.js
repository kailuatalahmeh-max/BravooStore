// What the home page shows in the products area.
// - "skeleton": the first load (no products yet)
// - "error":    the load failed and there are no products to show
// - "list":     products (or "no results" when the search finds nothing)
// Products already on screen stay visible while they refresh, and a failed
// refresh keeps them too.
export function itemsView({ loading, error, count }) {
  if (count > 0) return "list";
  if (loading) return "skeleton";
  if (error) return "error";
  return "list";
}
