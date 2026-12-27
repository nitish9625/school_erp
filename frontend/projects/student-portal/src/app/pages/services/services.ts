import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import { STUDENT_SERVICES_QUERY } from '../../graphql/student-portal.gql';
import { AuthService } from '../../core/services/auth.service';
import { downloadHtmlDocument, printDocumentHtml } from '../../core/utils/document-generator';

interface LibraryBook {
  title: string;
  author: string;
  isbn: string;
  issueDate: string;
  dueDate: string;
  status: string;
}

interface StudentServiceData {
  id: string;
  transportRoute: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  pickupStop: string;
  pickupTime: string;
  isHosteler: boolean;
  hostelName: string;
  hostelRoomNumber: string;
  wardenName: string;
  libraryCardNumber: string;
  issuedBooks: LibraryBook[];
}

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Campus Services</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Access services enabled for your institution.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="app-tab-container">
            <button type="button" (click)="activeTab.set('all')" [class]="activeTab() === 'all' ? 'app-tab-btn active' : 'app-tab-btn'">Overview</button>
            @if (permService.canView('student_portal.transport.view')) {
              <button type="button" (click)="activeTab.set('transport')" [class]="activeTab() === 'transport' ? 'app-tab-btn active' : 'app-tab-btn'">Transport</button>
            }
            @if (permService.canView('student_portal.library.view')) {
              <button type="button" (click)="activeTab.set('library')" [class]="activeTab() === 'library' ? 'app-tab-btn active' : 'app-tab-btn'">Library</button>
            }
            @if (permService.canView('student_portal.hostel.view')) {
              <button type="button" (click)="activeTab.set('hostel')" [class]="activeTab() === 'hostel' ? 'app-tab-btn active' : 'app-tab-btn'">Hostel</button>
            }
          </div>
          @if (profile()) {
            <button type="button" (click)="downloadServicesPass()" class="app-btn-secondary">
              <i class="ri-download-line"></i><span>Download Service Pass</span>
            </button>
            <button type="button" (click)="printServicesPass()" class="app-btn-secondary">
              <i class="ri-printer-line"></i><span>Print Pass</span>
            </button>
          }
        </div>
      </div>

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading campus services...
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          @if ((activeTab() === 'all' || activeTab() === 'transport') && permService.canView('student_portal.transport.view')) {
            <div class="app-card p-6">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <i class="ri-bus-line text-blue-600 dark:text-sky-400 text-lg"></i>
                  School Transport &amp; Bus Route
                </h2>
                <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                  {{ profile()?.busNumber || 'Not Subscribed' }}
                </span>
              </div>

              @if (profile()?.transportRoute) {
                <div class="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span class="text-xs text-slate-400 block">Assigned Route</span>
                    <span class="font-semibold">{{ profile()!.transportRoute }}</span>
                  </div>
                  <div>
                    <span class="text-xs text-slate-400 block">Pickup Stop</span>
                    <span class="font-semibold">{{ profile()!.pickupStop || 'Main Gate' }}</span>
                  </div>
                  <div>
                    <span class="text-xs text-slate-400 block">Pickup Time</span>
                    <span class="font-semibold text-blue-600 dark:text-sky-400">{{ profile()!.pickupTime || '07:30 AM' }}</span>
                  </div>
                  <div>
                    <span class="text-xs text-slate-400 block">Driver &amp; Contact</span>
                    <span class="font-semibold">{{ profile()!.driverName }} ({{ profile()!.driverPhone }})</span>
                  </div>
                </div>
              } @else {
                <p class="text-sm text-slate-500 dark:text-slate-400">No school bus route currently assigned to this student profile.</p>
              }
            </div>
          }

          @if ((activeTab() === 'all' || activeTab() === 'hostel') && permService.canView('student_portal.hostel.view')) {
            <div class="app-card p-6">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <i class="ri-hotel-line text-sky-600 dark:text-sky-400 text-lg"></i>
                  Residential Hostel Allocation
                </h2>
                <span
                  class="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                  [class]="profile()?.isHosteler
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'">
                  {{ profile()?.isHosteler ? 'Active Boarder' : 'Day Scholar' }}
                </span>
              </div>

              @if (profile()?.isHosteler) {
                <div class="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span class="text-xs text-slate-400 block">Hostel / Block</span>
                    <span class="font-semibold">{{ profile()!.hostelName }}</span>
                  </div>
                  <div>
                    <span class="text-xs text-slate-400 block">Room Number</span>
                    <span class="font-semibold">{{ profile()!.hostelRoomNumber }}</span>
                  </div>
                  <div class="col-span-2">
                    <span class="text-xs text-slate-400 block">Hostel Warden</span>
                    <span class="font-semibold">{{ profile()!.wardenName }}</span>
                  </div>
                </div>
              } @else {
                <p class="text-sm text-slate-500 dark:text-slate-400">
                  Enrolled as a <strong>Day Scholar</strong>. Contact Administration if applying for residential hostel accommodation.
                </p>
              }
            </div>
          }
        </div>

        @if ((activeTab() === 'all' || activeTab() === 'library') && permService.canView('student_portal.library.view')) {
          <div class="app-card overflow-hidden">
            <div class="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <i class="ri-book-2-line text-blue-600 dark:text-sky-400"></i>
                  Library Membership &amp; Issued Books
                </h2>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Library Card #: <strong>{{ profile()?.libraryCardNumber || 'Pending' }}</strong>
                </p>
              </div>
              <span class="text-xs font-semibold text-slate-500">{{ (profile()?.issuedBooks || []).length }} books</span>
            </div>

            <div class="overflow-x-auto">
              <table class="app-table">
                <thead>
                  <tr>
                    <th>Book Title</th>
                    <th>Author</th>
                    <th>ISBN</th>
                    <th>Issued On</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (b of profile()?.issuedBooks || []; track b.isbn) {
                    <tr>
                      <td class="font-semibold">{{ b.title }}</td>
                      <td>{{ b.author }}</td>
                      <td class="font-mono text-xs">{{ b.isbn }}</td>
                      <td>{{ b.issueDate }}</td>
                      <td>{{ b.dueDate }}</td>
                      <td>
                        <span
                          class="text-xs font-bold px-2.5 py-0.5 rounded-full"
                          [class]="b.status === 'RETURNED'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-sky-300'">
                          {{ b.status }}
                        </span>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="6" class="text-center py-8 text-slate-400">No library books currently issued.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class ServicesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly activeTab = signal<'all' | 'transport' | 'library' | 'hostel'>('all');
  readonly profile = signal<StudentServiceData | null>(null);

  ngOnInit(): void {
    const mode = this.route.snapshot.data['mode'];
    if (mode === 'transport' || mode === 'library' || mode === 'hostel') {
      this.activeTab.set(mode);
    }
    this.graphql.query<{ studentServiceProfile: StudentServiceData | null }>(STUDENT_SERVICES_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.profile.set(res.studentServiceProfile);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  private buildPassHtml(): string {
    const p = this.profile();
    const orgName = this.authService.currentOrganization()?.name || 'Campus Services';
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Campus Service Pass</title></head><body style="font-family:Inter,sans-serif;padding:24px;max-width:720px;margin:0 auto;">
      <div style="border:2px solid #2563eb;border-radius:14px;padding:24px;">
        <p style="font-size:11px;font-weight:700;color:#2563eb;text-transform:uppercase;margin:0;">${orgName}</p>
        <h1 style="margin:6px 0 16px;font-size:20px;">Campus Transport, Library &amp; Hostel Pass</h1>
        <p style="font-size:13px;"><strong>Transport Route:</strong> ${p?.transportRoute || 'N/A'} (${p?.busNumber || '—'}) &bull; Pickup: ${p?.pickupStop || '—'} at ${p?.pickupTime || '—'}</p>
        <p style="font-size:13px;"><strong>Library Card #:</strong> ${p?.libraryCardNumber || 'N/A'} &bull; Issued Books: ${p?.issuedBooks?.length || 0}</p>
        <p style="font-size:13px;"><strong>Hostel Allocation:</strong> ${p?.hostelName || 'Day Scholar'} ${p?.hostelRoomNumber ? '• Room ' + p.hostelRoomNumber : ''}</p>
      </div>
    </body></html>`;
  }

  downloadServicesPass(): void {
    downloadHtmlDocument(this.buildPassHtml(), 'Campus-Service-Pass.html');
  }

  printServicesPass(): void {
    printDocumentHtml(this.buildPassHtml());
  }
}
