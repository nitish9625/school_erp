import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GraphQLService } from '../../core/services/graphql.service';
import { STUDENT_STUDY_MATERIALS_QUERY } from '../../graphql/student-portal.gql';
import { downloadCsvFile, downloadHtmlDocument } from '../../core/utils/document-generator';

interface StudyMaterialItem {
  id: string;
  gradeLevel: string;
  section: string;
  subjectName: string;
  title: string;
  description: string;
  materialType: string;
  resourceUrl: string;
  uploadedBy: string;
  createdAt: string;
}

@Component({
  selector: 'app-study-materials',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Study Materials &amp; Notes</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Download lecture handouts, slides, lab manuals, and question banks shared by faculty.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="app-tab-container">
            @for (t of types; track t) {
              <button type="button" (click)="selectedType.set(t)" [class]="selectedType() === t ? 'app-tab-btn active' : 'app-tab-btn'">
                {{ t.replace('_', ' ') }}
              </button>
            }
          </div>
          <button type="button" (click)="exportMaterialsCsv()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download Index CSV</span>
          </button>
        </div>
      </div>

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i> Loading study materials...
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (m of filtered(); track m.id) {
            <div class="app-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    {{ m.subjectName }}
                  </span>
                  <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                    {{ m.materialType.replace('_', ' ') }}
                  </span>
                </div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ m.title }}</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{{ m.description }}</p>
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span class="text-slate-400"><i class="ri-user-voice-line mr-1"></i>{{ m.uploadedBy || 'Faculty' }}</span>
                <div class="flex items-center gap-1.5">
                  <button type="button" (click)="downloadHandout(m)" class="app-btn-secondary text-xs py-1 px-2.5">
                    <i class="ri-download-line"></i> Download
                  </button>
                  @if (m.resourceUrl) {
                    <a [href]="m.resourceUrl" target="_blank" rel="noopener noreferrer" class="app-btn-primary text-xs py-1 px-2.5">
                      <i class="ri-external-link-line"></i> Open
                    </a>
                  }
                </div>
              </div>
            </div>
          } @empty {
            <div class="md:col-span-3 app-card p-10 text-center text-slate-400">
              No study materials match the selected filter.
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class StudyMaterialsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly types = ['ALL', 'NOTES', 'SLIDES', 'QUESTION_BANK', 'LAB_MANUAL', 'VIDEO'];
  readonly selectedType = signal<string>('ALL');
  readonly isLoading = signal<boolean>(true);
  readonly items = signal<StudyMaterialItem[]>([]);

  readonly filtered = computed(() => {
    const t = this.selectedType();
    if (t === 'ALL') return this.items();
    return this.items().filter((i) => i.materialType === t);
  });

  ngOnInit(): void {
    this.graphql.query<{ studentStudyMaterials: StudyMaterialItem[] }>(STUDENT_STUDY_MATERIALS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.items.set(res.studentStudyMaterials || []);
      },
      error: () => this.isLoading.set(false),
    });
  }

  downloadHandout(m: StudyMaterialItem): void {
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${m.title}</title></head><body style="font-family:Inter,sans-serif;padding:28px;max-width:760px;margin:0 auto;">
      <p style="color:#2563eb;font-weight:700;font-size:12px;">${m.subjectName} &bull; ${m.materialType.replace('_', ' ')}</p>
      <h1 style="margin:6px 0 12px;">${m.title}</h1>
      <p style="color:#475569;line-height:1.6;">${m.description || 'Course reference handout.'}</p>
      <hr style="margin:18px 0;border:none;border-top:1px solid #e2e8f0;"/>
      <p style="font-size:12px;color:#64748b;">Uploaded by: ${m.uploadedBy || 'Faculty'}${m.resourceUrl ? ` &bull; Link: ${m.resourceUrl}` : ''}</p>
    </body></html>`;
    downloadHtmlDocument(html, `Study-Material-${m.id}.html`);
  }

  exportMaterialsCsv(): void {
    downloadCsvFile(
      ['Subject', 'Type', 'Title', 'Description', 'Uploaded By', 'Resource Link'],
      this.filtered().map((m) => [m.subjectName, m.materialType, m.title, m.description, m.uploadedBy, m.resourceUrl]),
      'Study-Materials.csv'
    );
  }
}
