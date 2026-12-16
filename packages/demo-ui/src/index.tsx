import type { ReactNode } from "react";
import "./pagination.css";

export { DemoScenarioProvider, DemoScenarioPanel, RequestFeedback, ErrorBanner, requestErrorMessage, useDemoRequestConfig, useApiRequest } from "./requests";
export { AppShell } from "./AppShell";

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return <div className="bank-skeleton-list" data-testid="skeleton-loader" aria-hidden="true">
    {Array.from({ length: rows }, (_, index) => <div key={index} className="bank-skeleton-row"><span /><span /></div>)}
  </div>;
}

interface ResultListProps<T> {
  items: T[];
  renderItem: (item: T) => ReactNode;
}

export function ResultList<T>({ items, renderItem }: ResultListProps<T>) {
  if (items.length === 0) return <p className="result-empty">No hay resultados para mostrar.</p>;
  return <ul className="result-list">{items.map(renderItem)}</ul>;
}
