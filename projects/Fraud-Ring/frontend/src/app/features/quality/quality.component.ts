import { Component, computed, effect, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { DatasetStatistics, GraphPreviewResponse, QualityReportResponse } from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtDateTime, fmtInt, fmtNum, fmtPercent, humanize } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { StatePanelComponent } from '../../shared/components/state-panel.component';

interface CountRow {
  key: string;
  count: number;
  share: number;
}

function toRows(rec: Record<string, number> | null | undefined): CountRow[] {
  if (!rec) return [];
  const entries = Object.entries(rec).filter(([, v]) => typeof v === 'number');
  const total = entries.reduce((a, [, v]) => a + v, 0) || 1;
  return entries.sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, count, share: count / total }));
}

@Component({
  selector: 'app-quality',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, StatePanelComponent],
  templateUrl: './quality.component.html',
  styleUrl: './quality.component.scss',
})
export class QualityComponent {
  private readonly api = inject(ApiClientService);
  readonly state = inject(WorkspaceStateService);

  readonly report = requestState<QualityReportResponse>();
  readonly stats = requestState<DatasetStatistics>();
  readonly preview = requestState<GraphPreviewResponse>();

  readonly fmtInt = fmtInt;
  readonly fmtNum = fmtNum;
  readonly fmtPercent = fmtPercent;
  readonly fmtDateTime = fmtDateTime;
  readonly humanize = humanize;

  readonly relRows = computed(() => toRows(this.stats.data()?.relationshipTypeCounts));
  readonly nodeRows = computed(() => toRows(this.stats.data()?.nodeTypeCounts));
  readonly breakdown = computed(() =>
    Object.entries(this.report.data()?.metricsBreakdown ?? {}).map(([k, v]) => ({
      key: k,
      label: humanize(k.replace(/([a-z])([A-Z])/g, '$1_$2')),
      value: typeof v === 'number' ? fmtInt(v) : v === null || v === undefined ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v),
    }))
  );
  readonly parts = computed(() => {
    const r = this.report.data();
    if (!r) return [];
    return [
      { label: 'Completeness', weight: '0.40', v: r.completenessScore, note: 'Rows with both identifiers present' },
      { label: 'Validity', weight: '0.40', v: r.validityScore, note: 'Rows that parsed and passed validation' },
      { label: 'Uniqueness', weight: '0.20', v: r.uniquenessScore, note: 'Rows that are not duplicate edges' },
    ];
  });
  readonly signRows = computed(() => {
    const s = this.stats.data();
    if (!s) return [];
    const total = s.signedPositiveEdges + s.signedNegativeEdges + s.unsignedEdges || 1;
    return [
      { key: 'Positive', count: s.signedPositiveEdges, share: s.signedPositiveEdges / total },
      { key: 'Negative', count: s.signedNegativeEdges, share: s.signedNegativeEdges / total },
      { key: 'Unsigned', count: s.unsignedEdges, share: s.unsignedEdges / total },
    ];
  });

  constructor() {
    effect(() => {
      const id = this.state.activeDatasetId();
      untracked(() => this.load(id));
    });
  }

  load(id: string | null = this.state.activeDatasetId()): void {
    if (!id) {
      this.report.reset();
      this.stats.reset();
      this.preview.reset();
      return;
    }
    this.report.load(this.api.getQualityReport(id), { keepData: false });
    this.stats.load(this.api.getDatasetStatistics(id), { keepData: false });
    this.preview.load(this.api.previewGraph(id, 25), { keepData: false });
  }

  scoreTone(score: number): 'ok' | 'warn' | 'bad' {
    return score >= 95 ? 'ok' : score >= 80 ? 'warn' : 'bad';
  }
}
