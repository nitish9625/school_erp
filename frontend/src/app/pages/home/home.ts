import { Component, computed, inject, signal, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService, PermissionService, MenuService, GraphQLService } from '../../core/services';
import { Icon } from '../../core/shared';
import { GET_ORGANIZATION_DATA_QUERY, GET_ALL_ORGANIZATIONS_QUERY } from '../../graphql';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, Icon],
  templateUrl: './home.html'
})
export class HomePage implements OnInit {
  readonly authService = inject(AuthService);
  readonly permService = inject(PermissionService);
  readonly menuService = inject(MenuService);
  private readonly graphql = inject(GraphQLService);

  readonly user = computed(() => this.authService.currentUser());
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly isSuperAdmin = computed(() => {
    const u: any = this.user();
    return !!(u?.isSuperuser || u?.is_superuser);
  });
  readonly isOrgAdmin = computed(() => {
    const u: any = this.user();
    const isSuper = !!(u?.isSuperuser || u?.is_superuser);
    const isOrg = !!(u?.isOrgAdmin || u?.is_org_admin);
    return isOrg && !isSuper;
  });
  readonly isTeacher = computed(() => {
    if (this.isSuperAdmin() || this.isOrgAdmin()) return false;
    const roleName = this.user()?.role?.name?.toLowerCase() || '';
    return roleName.includes('teacher') || roleName.includes('professor') || roleName.includes('trainer');
  });
  readonly isStudent = computed(() => {
    if (this.isSuperAdmin() || this.isOrgAdmin()) return false;
    const roleName = this.user()?.role?.name?.toLowerCase() || '';
    return roleName.includes('student') || roleName.includes('scholar') || roleName.includes('trainee');
  });

  readonly employees = signal<any[]>([]);
  readonly students = signal<any[]>([]);
  readonly allOrganizations = signal<any[]>([]);
  readonly isLoadingData = signal<boolean>(false);
  readonly activeMemberView = signal<'EMPLOYEES' | 'STUDENTS'>('EMPLOYEES');

  constructor() {
    effect(() => {
      const u = this.user();
      if (u) {
        this.loadDashboardData();
      }
    });
  }

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.isLoadingData.set(true);

    if (this.isSuperAdmin()) {
      // SuperAdmin loads all tenant organizations
      this.graphql.query<{ allOrganizations: any[] }>(GET_ALL_ORGANIZATIONS_QUERY).subscribe({
        next: (res) => {
          this.allOrganizations.set(res?.allOrganizations || []);
          this.isLoadingData.set(false);
        },
        error: (err) => {
          console.error('Failed to load all organizations for SuperAdmin:', err);
          this.isLoadingData.set(false);
        }
      });
    } else {
      // Scoped strictly to the logged-in user's organization under code
      this.graphql.query<{ organizationEmployees: any[]; organizationStudents: any[] }>(GET_ORGANIZATION_DATA_QUERY).subscribe({
        next: (res) => {
          this.employees.set(res?.organizationEmployees || []);
          this.students.set(res?.organizationStudents || []);
          this.isLoadingData.set(false);
        },
        error: (err) => {
          console.error('Failed to load organization members:', err);
          this.isLoadingData.set(false);
        }
      });
    }
  }
}

