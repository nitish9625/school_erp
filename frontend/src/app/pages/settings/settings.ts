import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { gql } from 'apollo-angular';
import { AuthService, GraphQLService } from '../../core/services';

interface PortalMenuConfigItem {
  menuId: string;
  permissionCode: string;
  defaultTitle: string;
  customTitle: string;
  effectiveTitle: string;
  route: string;
  icon: string;
  parentId: string | null;
  parentTitle: string;
  isEnabled: boolean;
  orderIndex: number;
}

const GET_COMPANY_PORTAL_MENUS = gql`
  query GetCompanyPortalMenus($portal: String!, $organizationId: ID) {
    companyPortalMenuConfigs(portal: $portal, organizationId: $organizationId) {
      menuId
      permissionCode
      defaultTitle
      customTitle
      effectiveTitle
      route
      icon
      parentId
      parentTitle
      isEnabled
      orderIndex
    }
  }
`;

const SAVE_COMPANY_PORTAL_MENU = gql`
  mutation SaveCompanyPortalMenu($menuId: ID!, $isEnabled: Boolean!, $customTitle: String, $customOrder: Int, $organizationId: ID) {
    saveCompanyPortalMenuConfig(menuId: $menuId, isEnabled: $isEnabled, customTitle: $customTitle, customOrder: $customOrder, organizationId: $organizationId) {
      menuId
      isEnabled
      customTitle
      effectiveTitle
      orderIndex
    }
  }
`;

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './settings.html',
})
export class SettingsPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly graphql = inject(GraphQLService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly toastMessage = signal<string>('');
  readonly activePortalTab = signal<'STUDENT' | 'TEACHER'>('STUDENT');
  readonly isLoadingMenus = signal<boolean>(false);
  readonly portalMenus = signal<PortalMenuConfigItem[]>([]);

  settings = {
    institutionName: 'Delhi Public School',
    academicYear: '2026-27',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata (IST)',
    attendanceThreshold: 75,
    enableSmsAlerts: true,
    enableWhatsappAlerts: true,
    allowParentFeePayment: true,
  };

  ngOnInit(): void {
    this.loadPortalMenus('STUDENT');
  }

  switchPortalTab(portal: 'STUDENT' | 'TEACHER'): void {
    this.activePortalTab.set(portal);
    this.loadPortalMenus(portal);
  }

  loadPortalMenus(portal: 'STUDENT' | 'TEACHER'): void {
    this.isLoadingMenus.set(true);
    const orgId = this.currentOrg()?.id || null;
    this.graphql
      .query<{ companyPortalMenuConfigs: PortalMenuConfigItem[] }>(GET_COMPANY_PORTAL_MENUS, {
        portal,
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.isLoadingMenus.set(false);
          this.portalMenus.set((res?.companyPortalMenuConfigs || []).map((m) => ({ ...m })));
        },
        error: () => this.isLoadingMenus.set(false),
      });
  }

  saveMenuConfig(item: PortalMenuConfigItem): void {
    const orgId = this.currentOrg()?.id || null;
    this.graphql
      .mutate<{ saveCompanyPortalMenuConfig: { effectiveTitle: string; isEnabled: boolean } }>(SAVE_COMPANY_PORTAL_MENU, {
        menuId: item.menuId,
        isEnabled: item.isEnabled,
        customTitle: item.customTitle || '',
        customOrder: Number(item.orderIndex),
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          const updated = res?.saveCompanyPortalMenuConfig;
          if (updated) {
            item.effectiveTitle = updated.effectiveTitle;
            item.isEnabled = updated.isEnabled;
          }
          this.showToast(`Saved "${item.effectiveTitle}" (${item.isEnabled ? 'Enabled' : 'Disabled'}) for ${this.currentOrg()?.name || 'organization'}.`);
        },
      });
  }

  saveSettings(): void {
    this.showToast('Settings saved successfully.');
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3000);
  }
}
