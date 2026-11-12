import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GraphQLService, AuthService } from '../../core/services';
import { OrganizationGroup } from '../../core/interfaces';
import {
  GET_ORGANIZATION_GROUPS_QUERY,
  CREATE_ORGANIZATION_GROUP_MUTATION,
  UPDATE_ORGANIZATION_GROUP_MUTATION,
  DELETE_ORGANIZATION_GROUP_MUTATION,
} from '../../graphql';

@Component({
  selector: 'app-group',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './group.html',
})
export class GroupPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly groups = signal<OrganizationGroup[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly searchQuery = signal<string>('');

  // Add Group Modal State
  readonly isAddModalOpen = signal<boolean>(false);
  readonly newGroupName = signal<string>('');
  readonly newGroupDescription = signal<string>('');
  readonly isSaving = signal<boolean>(false);
  readonly errorMessage = signal<string>('');

  // Edit Group Modal State
  readonly isEditModalOpen = signal<boolean>(false);
  readonly editingGroup = signal<OrganizationGroup | null>(null);
  readonly editName = signal<string>('');
  readonly editDescription = signal<string>('');
  readonly editErrorMessage = signal<string>('');
  readonly isUpdating = signal<boolean>(false);

  // Delete Confirmation Modal State
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingGroup = signal<OrganizationGroup | null>(null);
  readonly isDeleting = signal<boolean>(false);
  readonly deleteErrorMessage = signal<string>('');

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Filtered groups based on search
  readonly filteredGroups = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return this.groups();
    return this.groups().filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.groupCode && g.groupCode.toLowerCase().includes(q))
    );
  });

  ngOnInit(): void {
    this.fetchGroups();
  }

  fetchGroups(): void {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ organizationGroups: OrganizationGroup[] }>(
        GET_ORGANIZATION_GROUPS_QUERY,
        { organizationId: orgId }
      )
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.groups.set(res?.organizationGroups || []);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to load organization groups:', err);
          this.groups.set([]);
        },
      });
  }

  // --- Add Group Flow ---
  openAddModal(): void {
    this.newGroupName.set('');
    this.newGroupDescription.set('');
    this.errorMessage.set('');
    this.isAddModalOpen.set(true);
  }

  closeAddModal(): void {
    this.isAddModalOpen.set(false);
  }

  createGroup(): void {
    const name = this.newGroupName().trim();
    if (!name) {
      this.errorMessage.set('Please enter a group name.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    const orgId = this.currentOrg()?.id;

    this.graphql
      .mutate<{ createOrganizationGroup: OrganizationGroup }>(
        CREATE_ORGANIZATION_GROUP_MUTATION,
        {
          name,
          description: this.newGroupDescription().trim(),
          organizationId: orgId,
        }
      )
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeAddModal();
          this.fetchGroups();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err.message || 'Failed to create group.');
        },
      });
  }

  // --- Edit Group Flow ---
  openEditModal(group: OrganizationGroup, event?: Event): void {
    if (event) event.stopPropagation();
    this.editingGroup.set(group);
    this.editName.set(group.name);
    this.editDescription.set(group.description || '');
    this.editErrorMessage.set('');
    this.isEditModalOpen.set(true);
  }

  closeEditModal(): void {
    this.isEditModalOpen.set(false);
    this.editingGroup.set(null);
  }

  updateGroup(): void {
    const group = this.editingGroup();
    if (!group) return;

    const name = this.editName().trim();
    if (!name) {
      this.editErrorMessage.set('Group name cannot be empty.');
      return;
    }

    this.isUpdating.set(true);
    this.editErrorMessage.set('');

    this.graphql
      .mutate<{ updateOrganizationGroup: OrganizationGroup }>(
        UPDATE_ORGANIZATION_GROUP_MUTATION,
        {
          roleId: group.id,
          name,
          description: this.editDescription().trim(),
        }
      )
      .subscribe({
        next: () => {
          this.isUpdating.set(false);
          this.closeEditModal();
          this.fetchGroups();
        },
        error: (err) => {
          this.isUpdating.set(false);
          this.editErrorMessage.set(err.message || 'Failed to update group.');
        },
      });
  }

  // --- Delete Group Flow ---
  openDeleteModal(group: OrganizationGroup, event?: Event): void {
    if (event) event.stopPropagation();
    if (group.isSystemRole) {
      return; // Protected system group
    }
    this.deletingGroup.set(group);
    this.deleteErrorMessage.set('');
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingGroup.set(null);
  }

  confirmDeleteGroup(): void {
    const group = this.deletingGroup();
    if (!group) return;

    this.isDeleting.set(true);
    this.deleteErrorMessage.set('');

    this.graphql
      .mutate<{ deleteOrganizationGroup: boolean }>(
        DELETE_ORGANIZATION_GROUP_MUTATION,
        { roleId: group.id }
      )
      .subscribe({
        next: () => {
          this.isDeleting.set(false);
          this.closeDeleteModal();
          this.fetchGroups();
        },
        error: (err) => {
          this.isDeleting.set(false);
          this.deleteErrorMessage.set(
            err.message || 'Failed to delete group.'
          );
        },
      });
  }

  editPermissions(group: OrganizationGroup): void {
    this.router.navigate(['/group/edit-permissions', group.id]);
  }
}
