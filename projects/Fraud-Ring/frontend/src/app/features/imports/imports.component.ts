import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Subscription } from 'rxjs';
import {
  ApiProblemError,
  DatasetOriginCategory,
  GraphProfile,
  ImportErrorItem,
  ImportStatusResponse,
  PagedApiResponse,
  UploadInspectionResponse,
  ValidateImportRequest,
  ValidationPreviewResponse,
} from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtBytes, fmtDateTime, fmtInt, fmtPercent, humanize, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { PagerComponent } from '../../shared/components/pager.component';
import { ProblemNoticeComponent } from '../../shared/components/problem-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

type Step = 'upload' | 'map' | 'preview' | 'done';
const FORMATS = ['', 'CSV', 'CSV_GZ', 'TSV', 'JSON', 'JSONL'] as const;
/** Mirrors the server default spring.servlet.multipart.max-file-size (FRAUDRING_MAX_UPLOAD_SIZE=100MB). */
const MAX_FILE_BYTES = 100 * 1024 * 1024;

/** Guess a mapping from detected column names; only a suggestion, the user confirms it. */
export function guessColumn(columns: string[], candidates: string[]): string {
  const lower = columns.map((c) => c.toLowerCase());
  for (const cand of candidates) {
    const i = lower.indexOf(cand);
    if (i >= 0) return columns[i];
  }
  for (const cand of candidates) {
    const i = lower.findIndex((c) => c.includes(cand));
    if (i >= 0) return columns[i];
  }
  return '';
}

@Component({
  selector: 'app-imports',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule, StatePanelComponent, StatusBadgeComponent, PagerComponent, ProblemNoticeComponent],
  templateUrl: './imports.component.html',
  styleUrl: './imports.component.scss',
})
export class ImportsComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  readonly state = inject(WorkspaceStateService);

  readonly fmtInt = fmtInt;
  readonly fmtBytes = fmtBytes;
  readonly fmtDateTime = fmtDateTime;
  readonly fmtPercent = fmtPercent;
  readonly humanize = humanize;
  readonly shortId = shortId;
  readonly formats = FORMATS;
  readonly origins: DatasetOriginCategory[] = ['USER_IMPORTED', 'PUBLIC_RESEARCH', 'SYNTHETIC'];
  readonly profiles: GraphProfile[] = ['ACCOUNT_RELATIONSHIP', 'TRANSACTION_FLOW', 'TRUST_NETWORK', 'DEVICE_SHARING', 'PAYMENT_INSTRUMENT', 'SYNTHETIC_UNDIRECTED'];
  readonly steps: { key: Step; label: string }[] = [
    { key: 'upload', label: 'Upload' },
    { key: 'map', label: 'Map & describe' },
    { key: 'preview', label: 'Validate' },
    { key: 'done', label: 'Commit' },
  ];

  // wizard
  readonly step = signal<Step>('upload');
  readonly file = signal<File | null>(null);
  readonly dragOver = signal(false);
  format: (typeof FORMATS)[number] = '';
  hasHeader = true;
  delimiter = '';
  readonly inspection = signal<UploadInspectionResponse | null>(null);
  readonly preview = signal<ValidationPreviewResponse | null>(null);
  readonly committed = signal<ImportStatusResponse | null>(null);
  readonly busy = signal<'upload' | 'validate' | 'commit' | null>(null);
  readonly wizardError = signal<ApiProblemError | null>(null);
  readonly fileError = signal<string | null>(null);
  form: ValidateImportRequest = this.defaultForm();
  private op: Subscription | null = null;

  readonly stepIndex = computed(() => this.steps.findIndex((s) => s.key === this.step()));

  // history
  readonly history = requestState<ImportStatusResponse[]>();
  readonly errorsFor = signal<string | null>(null);
  readonly errors = requestState<PagedApiResponse<ImportErrorItem>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.op?.unsubscribe());
    effect(() => {
      const id = this.state.activeDatasetId();
      untracked(() => this.loadHistory(id));
    });
  }

  // ---------------------------------------------------------------- step 1: upload

  onFileInput(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    this.pickFile(input.files?.[0] ?? null);
    input.value = '';
  }

  onDrop(ev: DragEvent): void {
    ev.preventDefault();
    this.dragOver.set(false);
    this.pickFile(ev.dataTransfer?.files?.[0] ?? null);
  }

  onDragOver(ev: DragEvent): void {
    ev.preventDefault();
    this.dragOver.set(true);
  }

  pickFile(f: File | null): void {
    this.fileError.set(null);
    this.wizardError.set(null);
    if (!f) return;
    if (f.size === 0) {
      this.fileError.set('The selected file is empty.');
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      this.fileError.set(`File is ${fmtBytes(f.size)}; the server accepts at most ${fmtBytes(MAX_FILE_BYTES)} by default.`);
      return;
    }
    if (!/\.(csv|csv\.gz|tsv|json|jsonl|ndjson)$/i.test(f.name) && !this.format) {
      this.fileError.set('Unrecognised extension. Choose an explicit format or use .csv, .csv.gz, .tsv, .json or .jsonl.');
    }
    this.file.set(f);
  }

  upload(): void {
    const f = this.file();
    if (!f || this.busy()) return;
    this.busy.set('upload');
    this.wizardError.set(null);
    this.op = this.api
      .uploadImportFile(f, { format: this.format || undefined, hasHeader: this.hasHeader, delimiter: this.delimiter || undefined })
      .subscribe({
        next: (res) => {
          this.busy.set(null);
          this.inspection.set(res);
          this.applyGuesses(res, f.name);
          this.step.set('map');
        },
        error: (err: ApiProblemError) => {
          this.busy.set(null);
          this.wizardError.set(err);
        },
      });
  }

  private applyGuesses(res: UploadInspectionResponse, filename: string): void {
    const cols = res.detectedColumns ?? [];
    const base = filename.replace(/\.(csv\.gz|csv|tsv|jsonl|ndjson|json)$/i, '');
    this.form = {
      ...this.defaultForm(),
      datasetName: base.replace(/[_-]+/g, ' ').slice(0, 160),
      sourceColumn: guessColumn(cols, ['source_id', 'source', 'src', 'from', 'sender']) || cols[0] || '',
      targetColumn: guessColumn(cols, ['target_id', 'target', 'dst', 'to', 'receiver']) || cols[1] || '',
      relationshipTypeColumn: guessColumn(cols, ['relationship_type', 'relationship', 'type', 'edge_type']),
      weightColumn: guessColumn(cols, ['weight', 'amount', 'rating']),
      eventStepColumn: guessColumn(cols, ['step', 'timestamp', 'time', 'event_step']),
      hasHeader: res.inferredHeader,
      delimiter: this.delimiter || undefined,
    };
  }

  onProfileChange(): void {
    if (this.form.graphProfile === 'TRUST_NETWORK') {
      this.form.deriveSignFromWeight = true;
      this.form.nodeType = 'TRADER_IDENTITY';
    } else {
      this.form.deriveSignFromWeight = false;
      this.form.nodeType = 'ACCOUNT';
    }
  }

  // ---------------------------------------------------------------- step 2: validate

  get mappingValid(): boolean {
    const f = this.form;
    return !!(f.datasetName?.trim() && f.sourceColumn && f.targetColumn && f.sourceColumn !== f.targetColumn);
  }

  validate(): void {
    const insp = this.inspection();
    if (!insp || this.busy()) return;
    this.busy.set('validate');
    this.wizardError.set(null);
    const req: ValidateImportRequest = { ...this.form, datasetName: this.form.datasetName.trim() };
    for (const k of ['sourceUrl', 'relationshipTypeColumn', 'defaultRelationshipType', 'edgeSignColumn', 'weightColumn', 'eventStepColumn', 'nodeType', 'delimiter'] as const) {
      if (!req[k]) delete req[k];
    }
    this.op = this.api.validateImport(insp.importId, req).subscribe({
      next: (res) => {
        this.busy.set(null);
        this.preview.set(res);
        this.step.set('preview');
      },
      error: (err: ApiProblemError) => {
        this.busy.set(null);
        this.wizardError.set(err);
      },
    });
  }

  // ---------------------------------------------------------------- step 3: commit

  commit(): void {
    const insp = this.inspection();
    if (!insp || this.busy()) return;
    this.busy.set('commit');
    this.wizardError.set(null);
    this.op = this.api.commitImport(insp.importId).subscribe({
      next: (res) => {
        this.busy.set(null);
        this.committed.set(res);
        this.step.set('done');
        this.toast.show('success', 'Import committed', `${fmtInt(res.acceptedRows)} rows accepted`);
        this.state.refreshDatasets();
        this.state.setActiveDatasetId(res.datasetId);
      },
      error: (err: ApiProblemError) => {
        this.busy.set(null);
        this.wizardError.set(err);
      },
    });
  }

  back(): void {
    this.wizardError.set(null);
    if (this.step() === 'preview') this.step.set('map');
    else if (this.step() === 'map') this.step.set('upload');
  }

  restart(): void {
    this.op?.unsubscribe();
    this.busy.set(null);
    this.step.set('upload');
    this.file.set(null);
    this.inspection.set(null);
    this.preview.set(null);
    this.committed.set(null);
    this.wizardError.set(null);
    this.fileError.set(null);
    this.form = this.defaultForm();
  }

  // ---------------------------------------------------------------- history & errors

  loadHistory(datasetId: string | null = this.state.activeDatasetId()): void {
    this.closeErrors();
    if (!datasetId) {
      this.history.reset();
      return;
    }
    this.history.load(this.api.listImportHistory(datasetId), { keepData: false });
  }

  openErrors(importId: string, page = 0): void {
    this.errorsFor.set(importId);
    this.errors.load(this.api.getImportErrors(importId, page, 25), { keepData: page > 0 });
  }

  closeErrors(): void {
    this.errorsFor.set(null);
    this.errors.reset();
  }

  private defaultForm(): ValidateImportRequest {
    return {
      datasetName: '',
      originCategory: 'USER_IMPORTED',
      graphProfile: 'ACCOUNT_RELATIONSHIP',
      directionality: 'DIRECTED',
      originalSource: 'Uploaded edge list',
      sourceUrl: '',
      publisher: 'Local investigator',
      licence: 'Verify upstream licence',
      attribution: 'Uploaded by the workstation user',
      transformationDescription: 'Rows mapped to source/target identifiers; duplicates, self-loops and malformed rows reported by validation.',
      sourceColumn: '',
      targetColumn: '',
      relationshipTypeColumn: '',
      defaultRelationshipType: 'RELATED_TO',
      edgeSignColumn: '',
      deriveSignFromWeight: false,
      weightColumn: '',
      eventStepColumn: '',
      nodeType: 'ACCOUNT',
      hasHeader: true,
    };
  }
}
