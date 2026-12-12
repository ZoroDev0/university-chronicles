export interface NavItem {
  path: string;
  label: string;
  icon: string;
  /** Extra words matched by the command search. */
  keywords?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ path: '/app/overview', label: 'Overview', icon: 'layout-dashboard', keywords: 'dashboard home summary' }],
  },
  {
    label: 'Data',
    items: [
      { path: '/app/datasets', label: 'Datasets', icon: 'database', keywords: 'registry generate synthetic delete edit' },
      { path: '/app/imports', label: 'Imports', icon: 'file-up', keywords: 'upload csv tsv json jsonl validate commit errors' },
      { path: '/app/quality', label: 'Data quality', icon: 'list-checks', keywords: 'quality score statistics degree' },
    ],
  },
  {
    label: 'Investigation',
    items: [
      { path: '/app/explorer', label: 'Graph explorer', icon: 'network', keywords: 'cytoscape node neighbour subgraph' },
      { path: '/app/components', label: 'Component analysis', icon: 'boxes', keywords: 'components members partition rank' },
      { path: '/app/algorithm-lab', label: 'Algorithm lab', icon: 'flask-conical', keywords: 'dfs bfs dsu run compare validate trace' },
      { path: '/app/incremental', label: 'Incremental', icon: 'git-merge', keywords: 'edge insertion union find dsu online' },
    ],
  },
  {
    label: 'Experiments',
    items: [
      { path: '/app/benchmarks', label: 'Benchmark center', icon: 'gauge', keywords: 'benchmark queue run warmup repetitions' },
      { path: '/app/benchmarks/history', label: 'Benchmark history', icon: 'history', keywords: 'compare csv export results' },
      { path: '/app/analytics', label: 'Analytics', icon: 'bar-chart-3', keywords: 'charts scaling distribution' },
    ],
  },
  {
    label: 'Outputs',
    items: [{ path: '/app/reports', label: 'Reports', icon: 'file-text', keywords: 'report markdown html json csv download export' }],
  },
  {
    label: 'System',
    items: [
      { path: '/app/system', label: 'System status', icon: 'server', keywords: 'health database jvm environment' },
      { path: '/app/settings', label: 'Settings', icon: 'settings', keywords: 'theme motion preferences' },
    ],
  },
];
