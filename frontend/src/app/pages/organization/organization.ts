import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, GraphQLService, PermissionService, MenuService } from '../../core/services';
import { Icon } from '../../core/shared';
import { Organization } from '../../core/interfaces';
import { 
  GET_CURRENT_ORGANIZATION_QUERY, 
  GET_ORGANIZATION_DETAILS_QUERY, 
  GET_ALL_ORGANIZATIONS_QUERY, 
  UPDATE_ORGANIZATION_PROFILE_MUTATION 
} from '../../graphql';

@Component({
  selector: 'app-organization-page',
  standalone: true,
  imports: [CommonModule, FormsModule, Icon],
  templateUrl: './organization.html'
})

export class OrganizationPage implements OnInit {
  readonly authService = inject(AuthService);
  private readonly graphql = inject(GraphQLService);
  readonly permService = inject(PermissionService);
  readonly menuService = inject(MenuService);

  readonly user = computed(() => this.authService.currentUser());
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
  readonly canManageProfile = computed(() => this.isSuperAdmin() || this.isOrgAdmin());

  readonly organization = signal<Organization | null>(null);
  readonly allOrganizations = signal<Organization[]>([]);
  readonly selectedOrgId = signal<string | number>('');

  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly saveSuccess = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);

  // Edit Modal State
  readonly isEditModalOpen = signal<boolean>(false);
  readonly activeEditTab = signal<'BASIC' | 'ACADEMIC' | 'CONTACT' | 'LOCATION' | 'LEGAL'>('BASIC');

  // Form Model
  editModel: {
    name: string;
    code: string;
    orgType: 'SCHOOL' | 'INSTITUTE' | 'COMPANY';
    tagline: string;
    establishedYear: number | null;
    affiliationBoard: string;
    registrationNumber: string;
    affiliationNumber: string;
    principalOrDirectorName: string;
    principalOrDirectorEmail: string;
    logo: string;
    website: string;
    phone: string;
    alternatePhone: string;
    email: string;
    addressLine1: string;
    addressLine2: string;
    cityName: string;
    stateName: string;
    countryName: string;
    postalCode: string;
    address: string;
    taxOrGstNumber: string;
    panNumber: string;
    currencyCode: string;
    timezone: string;
    isActive: boolean;
  } = this.getInitialEditModel();

  ngOnInit() {
    this.loadOrganizationData();
  }

  getInitialEditModel() {
    return {
      name: '',
      code: '',
      orgType: 'SCHOOL' as const,
      tagline: '',
      establishedYear: 2000,
      affiliationBoard: '',
      registrationNumber: '',
      affiliationNumber: '',
      principalOrDirectorName: '',
      principalOrDirectorEmail: '',
      logo: '',
      website: '',
      phone: '',
      alternatePhone: '',
      email: '',
      addressLine1: '',
      addressLine2: '',
      cityName: '',
      stateName: '',
      countryName: '',
      postalCode: '',
      address: '',
      taxOrGstNumber: '',
      panNumber: '',
      currencyCode: 'INR',
      timezone: 'Asia/Kolkata',
      isActive: true,
    };
  }

  loadOrganizationData() {
    this.isLoading.set(true);

    if (this.isSuperAdmin()) {
      // SuperAdmin loads all organizations
      this.graphql.query<{ allOrganizations: Organization[] }>(GET_ALL_ORGANIZATIONS_QUERY).subscribe({
        next: (res) => {
          const orgs = res?.allOrganizations || [];
          this.allOrganizations.set(orgs);

          // Select current org from auth or first org in list
          const currentAuthOrg = this.authService.currentOrganization();
          const targetOrg = orgs.find(o => String(o.id) === String(currentAuthOrg?.id)) || orgs[0];

          if (targetOrg) {
            this.selectedOrgId.set(targetOrg.id);
            this.fetchOrganizationDetails(String(targetOrg.id));
          } else {
            this.isLoading.set(false);
          }
        },
        error: (err) => {
          console.error('Failed to load organizations for SuperAdmin:', err);
          this.isLoading.set(false);
        }
      });
    } else {
      // OrgAdmin / User loads their organization
      this.graphql.query<{ currentOrganization: Organization }>(GET_CURRENT_ORGANIZATION_QUERY).subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res?.currentOrganization) {
            this.organization.set(res.currentOrganization);
            this.selectedOrgId.set(res.currentOrganization.id);
          } else {
            // Fallback to cached organization from authService
            this.organization.set(this.authService.currentOrganization());
          }
        },
        error: (err) => {
          console.warn('Could not fetch current organization via query; fallback to auth state.', err);
          this.isLoading.set(false);
          this.organization.set(this.authService.currentOrganization());
        }
      });
    }
  }

  onOrgSwitch(event: Event) {
    const select = event.target as HTMLSelectElement;
    const orgId = select.value;
    if (orgId) {
      this.selectedOrgId.set(orgId);
      this.fetchOrganizationDetails(orgId);
    }
  }

  fetchOrganizationDetails(orgId: string) {
    this.isLoading.set(true);
    this.graphql.query<{ organization: Organization }>(GET_ORGANIZATION_DETAILS_QUERY, { id: orgId }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res?.organization) {
          this.organization.set(res.organization);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        console.error('Failed to load organization details:', err);
      }
    });
  }

  openEditModal() {
    const org = this.organization();
    if (!org) return;

    this.saveSuccess.set(null);
    this.saveError.set(null);

    this.editModel = {
      name: org.name || '',
      code: org.code || '',
      orgType: (org.orgType as any) || 'SCHOOL',
      tagline: org.tagline || '',
      establishedYear: org.establishedYear || null,
      affiliationBoard: org.affiliationBoard || '',
      registrationNumber: org.registrationNumber || '',
      affiliationNumber: org.affiliationNumber || '',
      principalOrDirectorName: org.principalOrDirectorName || '',
      principalOrDirectorEmail: org.principalOrDirectorEmail || '',
      logo: org.logo || '',
      website: org.website || '',
      phone: org.phone || '',
      alternatePhone: org.alternatePhone || '',
      email: org.email || '',
      addressLine1: org.addressLine1 || '',
      addressLine2: org.addressLine2 || '',
      cityName: org.cityName || '',
      stateName: org.stateName || '',
      countryName: org.countryName || '',
      postalCode: org.postalCode || '',
      address: org.address || '',
      taxOrGstNumber: org.taxOrGstNumber || '',
      panNumber: org.panNumber || '',
      currencyCode: org.currencyCode || 'INR',
      timezone: org.timezone || 'Asia/Kolkata',
      isActive: org.isActive !== false,
    };

    this.activeEditTab.set('BASIC');
    this.isEditModalOpen.set(true);
  }

  closeEditModal() {
    this.isEditModalOpen.set(false);
  }

  saveProfile() {
    const org = this.organization();
    if (!org || !org.id) return;

    if (!this.editModel.name.trim()) {
      this.saveError.set('Institution Name is required.');
      return;
    }
    if (!this.editModel.code.trim()) {
      this.saveError.set('Institution Code is required.');
      return;
    }

    this.isSaving.set(true);
    this.saveSuccess.set(null);
    this.saveError.set(null);

    const input = {
      name: this.editModel.name.trim(),
      code: this.editModel.code.trim(),
      orgType: this.editModel.orgType,
      tagline: this.editModel.tagline.trim(),
      establishedYear: this.editModel.establishedYear ? Number(this.editModel.establishedYear) : null,
      affiliationBoard: this.editModel.affiliationBoard.trim(),
      registrationNumber: this.editModel.registrationNumber.trim(),
      affiliationNumber: this.editModel.affiliationNumber.trim(),
      principalOrDirectorName: this.editModel.principalOrDirectorName.trim(),
      principalOrDirectorEmail: this.editModel.principalOrDirectorEmail.trim(),
      logo: this.editModel.logo.trim(),
      website: this.editModel.website.trim(),
      phone: this.editModel.phone.trim(),
      alternatePhone: this.editModel.alternatePhone.trim(),
      email: this.editModel.email.trim(),
      addressLine1: this.editModel.addressLine1.trim(),
      addressLine2: this.editModel.addressLine2.trim(),
      cityName: this.editModel.cityName.trim(),
      stateName: this.editModel.stateName.trim(),
      countryName: this.editModel.countryName.trim(),
      postalCode: this.editModel.postalCode.trim(),
      address: this.editModel.address.trim(),
      taxOrGstNumber: this.editModel.taxOrGstNumber.trim(),
      panNumber: this.editModel.panNumber.trim(),
      currencyCode: this.editModel.currencyCode.trim(),
      timezone: this.editModel.timezone.trim(),
      isActive: this.editModel.isActive,
    };

    this.graphql.mutate<{ updateOrganizationProfile: Organization }>(
      UPDATE_ORGANIZATION_PROFILE_MUTATION,
      {
        organizationId: org.id,
        input: input
      }
    ).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        const updated = res?.updateOrganizationProfile;
        if (updated) {
          this.organization.set(updated);
          // If this is user's current organization, sync with AuthService
          if (String(this.authService.currentOrganization()?.id) === String(updated.id)) {
            this.authService.updateOrganization(updated);
          }
          this.saveSuccess.set('Organization profile updated successfully.');
          setTimeout(() => {
            this.closeEditModal();
          }, 800);
        } else {
          this.saveError.set('Failed to update organization profile.');
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(err?.message || 'Server error occurred while updating organization.');
        console.error('Failed to update organization profile:', err);
      }
    });
  }

  getMonogram(name?: string | null): string {
    if (!name) return 'ORG';
    const words = name.trim().split(/\s+/);
    if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
    return words.slice(0, 3).map(w => w[0]).join('').toUpperCase();
  }
}
