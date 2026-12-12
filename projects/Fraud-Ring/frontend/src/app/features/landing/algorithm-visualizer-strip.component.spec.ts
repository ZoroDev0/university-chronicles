import { importProvidersFrom } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LucideAngularModule } from 'lucide-angular';
import { APP_ICONS } from '../../core/icons/app-icons';
import { AlgorithmVisualizerStripComponent } from './algorithm-visualizer-strip.component';

describe('AlgorithmVisualizerStripComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlgorithmVisualizerStripComponent],
      providers: [importProvidersFrom(LucideAngularModule.pick(APP_ICONS))],
    }).compileComponents();
  });

  it('renders conceptual DFS, BFS, and DSU modes and advances steps deterministically', () => {
    const fixture = TestBed.createComponent(AlgorithmVisualizerStripComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    expect(cmp.selectedAlgo()).toBe('DFS');
    expect(cmp.stepIdx()).toBe(0);

    cmp.next();
    expect(cmp.stepIdx()).toBe(1);

    cmp.selectAlgo('BFS');
    expect(cmp.selectedAlgo()).toBe('BFS');
    expect(cmp.stepIdx()).toBe(0);

    cmp.selectAlgo('DSU');
    expect(cmp.selectedAlgo()).toBe('DSU');
    expect(cmp.currentStep().label).toContain('singleton');
    expect(cmp.currentStep().components).toBe(6);
  });
});
