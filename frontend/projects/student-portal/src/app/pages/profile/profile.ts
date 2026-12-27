import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import { MY_STUDENT_PROFILE_QUERY, UPDATE_MY_STUDENT_CONTACT_MUTATION } from '../../graphql/student-portal.gql';
import { buildIdCardHtml, downloadHtmlDocument, printDocumentHtml } from '../../core/utils/document-generator';

interface StudentProfileData {
  id: string;
  admissionNumber: string;
  rollNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  gradeLevel: string;
  section: string;
  gender: string;
  dateOfBirth: string;
  dateOfAdmission: string;
  bloodGroup: string;
  guardianName: string;
  guardianPhone: string;
  guardianRelation: string;
  address: string;
  status: string;
  customFieldsJson: string;
  organization: {
    id: string;
    name: string;
    code: string;
    affiliationBoard: string;
    phone: string;
    email: string;
    address: string;
  } | null;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">My Profile &amp; Digital ID Card</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">View your academic profile, guardian contact details, and printable student ID card.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          @if (permService.canExport('student_portal.profile.view') && profile()) {
            <button type="button" (click)="downloadIdCard()" class="app-btn-secondary">
              <i class="ri-download-line"></i>
              <span>Download ID Card</span>
            </button>
            <button type="button" (click)="printIdCard()" class="app-btn-secondary">
              <i class="ri-printer-line"></i>
              <span>Print ID Card</span>
            </button>
          }
          @if (permService.canEdit('student_portal.profile.view') && profile()) {
            <button type="button" (click)="openEditModal()" class="app-btn-primary">
              <i class="ri-edit-line"></i>
              <span>Edit Contact Info</span>
            </button>
          }
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="text-xs font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading student profile...
        </div>
      } @else if (!profile()) {
        <div class="app-card p-10 text-center text-slate-500 dark:text-slate-400">
          <i class="ri-user-search-line text-3xl block mb-2 text-blue-500"></i>
          No linked Student record found for this account. Administrators can preview individual student records in the main School ERP.
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Left: Digital Student ID Card -->
          <div class="lg:col-span-5">
            <div class="app-card p-5">
              <div class="flex items-center justify-between mb-3">
                <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">Official Digital ID Card</span>
                <span class="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 font-semibold">
                  {{ profile()!.status }}
                </span>
              </div>

              <!-- ID Card Frame -->
              <div id="student-id-card" class="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-md bg-white dark:bg-slate-900">
                <div class="bg-gradient-to-r from-blue-600 to-sky-600 text-white px-5 py-4 flex items-center justify-between">
                  <div>
                    <p class="text-[10px] uppercase tracking-widest text-blue-100">Identity Card</p>
                    <h3 class="text-sm font-bold leading-snug">{{ profile()!.organization?.name || 'School Campus' }}</h3>
                    <p class="text-[11px] text-blue-100">{{ profile()!.organization?.affiliationBoard || 'CBSE' }} • {{ profile()!.organization?.code }}</p>
                  </div>
                  <div class="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-xl">
                    <i class="ri-graduation-cap-fill"></i>
                  </div>
                </div>

                <div class="p-5">
                  <div class="flex items-center gap-4 mb-4">
                    <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-sky-500 text-white flex items-center justify-center text-2xl font-bold shrink-0 shadow">
                      {{ initials() }}
                    </div>
                    <div>
                      <h4 class="text-lg font-bold text-slate-900 dark:text-white">{{ profile()!.fullName }}</h4>
                      <p class="text-xs font-semibold text-blue-600 dark:text-sky-400">
                        Class {{ profile()!.gradeLevel }} - Section {{ profile()!.section }}
                      </p>
                      <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Adm No: <strong class="text-slate-700 dark:text-slate-200">{{ profile()!.admissionNumber }}</strong>
                      </p>
                    </div>
                  </div>

                  <div class="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <span class="text-slate-400 block">Roll Number</span>
                      <span class="font-semibold text-slate-800 dark:text-slate-200">{{ profile()!.rollNumber || 'N/A' }}</span>
                    </div>
                    <div>
                      <span class="text-slate-400 block">Blood Group</span>
                      <span class="font-semibold text-rose-600 dark:text-rose-400">{{ profile()!.bloodGroup || 'N/A' }}</span>
                    </div>
                    <div>
                      <span class="text-slate-400 block">Date of Birth</span>
                      <span class="font-semibold text-slate-800 dark:text-slate-200">{{ profile()!.dateOfBirth || 'N/A' }}</span>
                    </div>
                    <div>
                      <span class="text-slate-400 block">Emergency Phone</span>
                      <span class="font-semibold text-slate-800 dark:text-slate-200">{{ profile()!.guardianPhone || profile()!.phoneNumber || 'N/A' }}</span>
                    </div>
                  </div>
                </div>

                <div class="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Admitted: {{ profile()!.dateOfAdmission || 'Current Session' }}</span>
                  <span class="font-mono font-semibold text-slate-600 dark:text-slate-300">ID#{{ profile()!.admissionNumber }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Academic, Guardian & Custom Information -->
          <div class="lg:col-span-7 space-y-6">
            <div class="app-card p-6">
              <h2 class="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <i class="ri-user-3-line text-blue-600 dark:text-sky-400"></i>
                Personal &amp; Academic Details
              </h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span class="text-xs text-slate-400 block">Full Name</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.fullName }}</span>
                </div>
                <div>
                  <span class="text-xs text-slate-400 block">Email Address</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.email || 'Not set' }}</span>
                </div>
                <div>
                  <span class="text-xs text-slate-400 block">Student Phone</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.phoneNumber || 'Not set' }}</span>
                </div>
                <div>
                  <span class="text-xs text-slate-400 block">Gender</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.gender || 'N/A' }}</span>
                </div>
                <div class="sm:col-span-2">
                  <span class="text-xs text-slate-400 block">Residential Address</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.address || 'Not provided' }}</span>
                </div>
              </div>
            </div>

            <div class="app-card p-6">
              <h2 class="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <i class="ri-parent-line text-blue-600 dark:text-sky-400"></i>
                Parent / Guardian Details
              </h2>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <span class="text-xs text-slate-400 block">Guardian Name</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.guardianName || 'N/A' }}</span>
                </div>
                <div>
                  <span class="text-xs text-slate-400 block">Relation</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.guardianRelation || 'Parent' }}</span>
                </div>
                <div>
                  <span class="text-xs text-slate-400 block">Contact Phone</span>
                  <span class="font-semibold text-slate-800 dark:text-slate-100">{{ profile()!.guardianPhone || 'N/A' }}</span>
                </div>
              </div>
            </div>

            @if (customFields().length > 0) {
              <div class="app-card p-6">
                <h2 class="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <i class="ri-list-settings-line text-blue-600 dark:text-sky-400"></i>
                  Additional School Attributes
                </h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  @for (entry of customFields(); track entry.key) {
                    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
                      <span class="text-xs text-slate-400 block capitalize">{{ entry.key }}</span>
                      <span class="font-semibold text-slate-800 dark:text-slate-100">{{ entry.value }}</span>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Edit Contact Modal -->
      @if (showEditModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Update Contact Information</h3>
              <button type="button" (click)="showEditModal.set(false)" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="saveContact()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Student Phone Number</label>
                <input type="text" [(ngModel)]="editPhone" name="editPhone" class="app-input" placeholder="+91 98..." />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Guardian Phone Number</label>
                <input type="text" [(ngModel)]="editGuardianPhone" name="editGuardianPhone" class="app-input" placeholder="+91 98..." />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Residential Address</label>
                <textarea [(ngModel)]="editAddress" name="editAddress" rows="3" class="app-input"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showEditModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="isSaving()" class="app-btn-primary">
                  {{ isSaving() ? 'Saving...' : 'Save Changes' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class ProfilePage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly isSaving = signal<boolean>(false);
  readonly profile = signal<StudentProfileData | null>(null);
  readonly showEditModal = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  editPhone = '';
  editGuardianPhone = '';
  editAddress = '';

  readonly initials = computed(() => {
    const p = this.profile();
    if (!p?.fullName) return 'ST';
    return p.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
  });

  readonly customFields = computed(() => {
    const raw = this.profile()?.customFieldsJson;
    if (!raw || raw === '{}') return [] as { key: string; value: string }[];
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return Object.entries(parsed).map(([k, v]) => ({
        key: k.replace(/[_-]/g, ' '),
        value: String(v ?? ''),
      }));
    } catch {
      return [];
    }
  });

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.graphql.query<{ myStudentProfile: StudentProfileData | null }>(MY_STUDENT_PROFILE_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.profile.set(res.myStudentProfile);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  openEditModal(): void {
    const p = this.profile();
    if (!p) return;
    this.editPhone = p.phoneNumber || '';
    this.editGuardianPhone = p.guardianPhone || '';
    this.editAddress = p.address || '';
    this.showEditModal.set(true);
  }

  saveContact(): void {
    this.isSaving.set(true);
    this.graphql
      .mutate<{ updateMyStudentContact: { id: string; phoneNumber: string; guardianPhone: string; address: string } | null }>(
        UPDATE_MY_STUDENT_CONTACT_MUTATION,
        {
          phoneNumber: this.editPhone,
          guardianPhone: this.editGuardianPhone,
          address: this.editAddress,
        }
      )
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          if (res.updateMyStudentContact?.id) {
            this.showEditModal.set(false);
            this.feedbackMsg.set('Contact details updated successfully.');
            this.loadProfile();
          }
        },
        error: () => {
          this.isSaving.set(false);
        },
      });
  }

  downloadIdCard(): void {
    const p = this.profile();
    if (!p) return;
    downloadHtmlDocument(
      buildIdCardHtml(p.organization, [p]),
      `Student-ID-Card-${p.admissionNumber || p.id}.html`
    );
    this.feedbackMsg.set('Student ID Card downloaded.');
  }

  printIdCard(): void {
    const p = this.profile();
    if (!p) return;
    printDocumentHtml(buildIdCardHtml(p.organization, [p]));
  }
}
