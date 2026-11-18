/** One step of the path; the last one is the current page and has no link. */
type Crumb = { label: string; to?: string }

export type BreadcrumbsProps = { items: Crumb[] }
