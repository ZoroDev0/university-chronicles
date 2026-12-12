import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Subscription } from 'rxjs';
import {
  ApiProblemError,
  DatasetDetail,
  DatasetOriginCategory,
  DatasetSortProperty,
  DatasetStatus,
  DatasetSummary,
  GenerateSyntheticRequest,
  GraphProfile,
  PagedApiResponse,
  SortDirection,
  TopologyType,
  UpdateDatasetRequest,
} from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtDateTime, fmtInt, humanize } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { DialogComponent } from '../../shared/components/dialog.component';
import { ProblemNoticeComponent } from '../../shared/components/problem-notice.component';
import { PagerComponent } from '../../shared/components/pager.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-datasets',
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, RouterLink, ProblemNoticeComponent, LucideAngularModule, StatePanelComponent, StatusBadgeComponent, PagerComponent, DialogComponent],
  templateUrl: './datasets.component.html',
  styleUrl: './datasets.component.scss',
})
export class DatasetsComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly state = inject(WorkspaceStateService);

  readonly list = requestState<PagedApiResponse<DatasetSummary>>();
  readonly detail = requestState<DatasetDetail>();

  readonly fmtInt = fmtInt;
  readonly fmtDateTime = fmtDateTime;
  readonly humanize = humanize;
  readonly pageSize = PAGE_SIZE;

  readonly origins: DatasetOriginCategory[] = ['PUBLIC_RESEARCH', 'SYNTHETIC', 'USER_IMPORTED'];
  readonly profiles: GraphProfile[] = ['ACCOUNT_RELATIONSHIP', 'TRANSACTION_FLOW', 'TRUST_NETWORK', 'DEVICE_SHARING', 'PAYMENT_INSTRUMENT', 'SYNTHETIC_UNDIRECTED'];
  readonly statuses: DatasetStatus[] = ['READY', 'STAGING', 'VALIDATING', 'DRAFT', 'FAILED', 'ARCHIVED'];
  readonly topologies: TopologyType[] = ['MIXED_REALISTIC', 'MULTIPLE_DISCONNECTED_CLUSTERS', 'SINGLE_LARGE_COMPONENT', 'SPARSE_RANDOM', 'DENSE_GRAPH', 'STAR', 'LONG_CHAIN', 'ISOLATED_VERTICES'];

  // filters
  search = '';
  origin: DatasetOriginCategory | '' = '';
  profile: GraphProfile | '' = '';
  status: DatasetStatus | '' = '';
  readonly sort = signal<DatasetSortProperty>('createdAt');
  readonly direction = signal<SortDirection>('desc');
  readonly page = signal(0);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  // overlays
  readonly drawerId = signal<string | null>(null);
  readonly showGenerate = signal(false);
  readonly editTarget = signal<DatasetDetail | null>(null);
  readonly deleteTarget = signal<DatasetSummary | DatasetDetail | null>(null);
  readonly busy = signal(false);
  readonly formError = signal<ApiProblemError | null>(null);
  private mutation: Subscription | null = null;

  gen: GenerateSyntheticRequest = this.defaultGen();
  edit: UpdateDatasetRequest = {};

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.searchTimer) clearTimeout(this.searchTimer);
      this.mutation?.unsubscribe();
    });
    this.load();
  }

  load(): void {
    this.list.load(
      this.api.listDatasets({
        search: this.search,
        originCategory: this.origin,
        graphProfile: this.profile,
        status: this.status,
        page: this.page(),
        size: PAGE_SIZE,
        sort: this.sort(),
        direction: this.direction(),
      })
    );
  }

  onSearch(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.page.set(0);
      this.load();
    }, 300);
  }

  onFilter(): void {
    this.page.set(0);
    this.load();
  }

  clearFilters(): void {
    this.search = '';
    this.origin = '';
    this.profile = '';
    this.status = '';
    this.onFilter();
  }

  get hasFilters(): boolean {
    return !!(this.search || this.origin || this.profile || this.status);
  }

  sortBy(prop: DatasetSortProperty): void {
    if (this.sort() === prop) this.direction.set(this.direction() === 'asc' ? 'desc' : 'asc');
    else {
      this.sort.set(prop);
      this.direction.set(prop === 'name' ? 'asc' : 'desc');
    }
    this.page.set(0);
    this.load();
  }

  ariaSort(prop: DatasetSortProperty): 'ascending' | 'descending' | 'none' {
    if (this.sort() !== prop) return 'none';
    return this.direction() === 'asc' ? 'ascending' : 'descending';
  }

  goToPage(p: number): void {
    this.page.set(p);
    this.load();
  }

  // ---------------------------------------------------------------- detail drawer

  openDetail(id: string): void {
    this.drawerId.set(id);
    this.detail.load(this.api.getDataset(id), { keepData: false });
  }

  closeDetail(): void {
    this.drawerId.set(null);
    this.detail.reset();
  }

  activate(d: DatasetSummary | DatasetDetail): void {
    this.state.setActiveDatasetId(d.id);
    this.toast.show('info', 'Active dataset changed', d.name, 2500);
  }

  explore(d: DatasetSummary | DatasetDetail): void {
    this.state.setActiveDatasetId(d.id);
    this.router.navigate(['/app/explorer']);
  }

  // ---------------------------------------------------------------- generate

  openGenerate(): void {
    this.gen = this.defaultGen();
    this.formError.set(null);
    this.showGenerate.set(true);
  }

  onTopology(): void {
    const v = this.gen.vertexCount;
    if (this.gen.topology === 'ISOLATED_VERTICES') {
      this.gen.targetEdgeCount = 0;
      this.gen.isolatedPercentage = 100;
    } else if (this.gen.topology === 'STAR' || this.gen.topology === 'LONG_CHAIN') {
      this.gen.isolatedPercentage = 0;
      this.gen.targetEdgeCount = Math.max(0, v - 1);
    }
  }

  submitGenerate(): void {
    if (this.busy()) return; // duplicate-submission guard
    this.busy.set(true);
    this.formError.set(null);
    this.mutation = this.api.generateSyntheticDataset({ ...this.gen, name: this.gen.name.trim() }).subscribe({
      next: (created) => {
        this.busy.set(false);
        this.showGenerate.set(false);
        this.toast.show('success', 'Synthetic dataset created', `${created.name} · ${fmtInt(created.nodeCount)} V · ${fmtInt(created.edgeCount)} E`);
        this.state.setActiveDatasetId(created.id);
        this.state.refreshDatasets();
        this.page.set(0);
        this.load();
      },
      error: (err: ApiProblemError) => {
        this.busy.set(false);
        this.formError.set(err);
      },
    });
  }

  // ---------------------------------------------------------------- edit

  openEdit(d: DatasetDetail): void {
    this.edit = {
      name: d.name,
      originalSource: d.originalSource,
      sourceUrl: d.sourceUrl ?? '',
      publisher: d.publisher,
      licence: d.licence,
      attribution: d.attribution,
      transformationDescription: d.transformationDescription,
    };
    this.formError.set(null);
    this.editTarget.set(d);
  }

  submitEdit(): void {
    const target = this.editTarget();
    if (!target || this.busy()) return;
    this.busy.set(true);
    this.formError.set(null);
    this.mutation = this.api.updateDataset(target.id, this.edit).subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.editTarget.set(null);
        this.toast.show('success', 'Provenance updated', `${updated.name} · schema v${updated.schemaVersion}`);
        if (this.drawerId() === updated.id) this.detail.set(updated);
        this.state.refreshDatasets();
        this.load();
      },
      error: (err: ApiProblemError) => {
        this.busy.set(false);
        this.formError.set(err);
      },
    });
  }

  // ---------------------------------------------------------------- delete

  confirmDelete(d: DatasetSummary | DatasetDetail): void {
    this.formError.set(null);
    this.deleteTarget.set(d);
  }

  executeDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.busy()) return;
    this.busy.set(true);
    this.formError.set(null);
    this.mutation = this.api.deleteDataset(target.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.deleteTarget.set(null);
        if (this.drawerId() === target.id) this.closeDetail();
        if (this.state.activeDatasetId() === target.id) this.state.setActiveDatasetId(null);
        this.toast.show('success', 'Dataset deleted', target.name);
        this.state.refreshDatasets();
        this.load();
      },
      error: (err: ApiProblemError) => {
        this.busy.set(false);
        this.formError.set(err);
      },
    });
  }

  private defaultGen(): GenerateSyntheticRequest {
    return {
      name: 'Synthetic mixed network',
      vertexCount: 300,
      targetEdgeCount: 520,
      seed: 42,
      topology: 'MIXED_REALISTIC',
      clusterCount: 8,
      isolatedPercentage: 5,
      duplicateEdgePercentage: 2,
    };
  }
}
