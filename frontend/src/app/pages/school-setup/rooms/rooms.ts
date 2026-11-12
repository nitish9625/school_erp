import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { Room, RoomInput, RoomTypeEnum } from '../../../core/interfaces';
import {
  GET_ROOMS_QUERY,
  SAVE_ROOM_MUTATION,
  DELETE_ROOM_MUTATION,
  TOGGLE_ROOM_STATUS_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-rooms',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './rooms.html',
})
export class RoomsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly rooms = signal<Room[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Search & Filter
  readonly searchQuery = signal<string>('');
  readonly secondarySearch = signal<string>('');
  readonly activeActionMenuId = signal<string | null>(null);

  // Modals state
  readonly isModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly editingRoom = signal<Room | null>(null);
  readonly deletingRoom = signal<Room | null>(null);

  // Form Fields
  readonly formNumber = signal<string>('');
  readonly formName = signal<string>('');
  readonly formRoomType = signal<string>('Classroom');
  readonly formCapacity = signal<number>(40);
  readonly formStatus = signal<string>('ACTIVE');

  readonly roomTypes: RoomTypeEnum[] = [
    'Classroom',
    'Laboratory',
    'Auditorium',
    'Library',
    'Staff Room',
    'Sports Facility',
    'Conference Hall',
    'Other',
  ];

  // Filtered rooms
  readonly filteredRooms = computed(() => {
    let list = this.rooms();
    const q1 = this.searchQuery().trim().toLowerCase();
    const q2 = this.secondarySearch().trim().toLowerCase();

    if (q1) {
      list = list.filter(
        (r) =>
          r.number.toLowerCase().includes(q1) ||
          r.name.toLowerCase().includes(q1) ||
          (r.roomType && r.roomType.toLowerCase().includes(q1))
      );
    }

    if (q2) {
      list = list.filter(
        (r) =>
          r.number.toLowerCase().includes(q2) ||
          r.name.toLowerCase().includes(q2) ||
          (r.roomType && r.roomType.toLowerCase().includes(q2))
      );
    }

    return list;
  });

  constructor() {
    effect(() => {
      this.currentOrg();
      this.loadRooms();
    });
  }

  ngOnInit(): void {
    this.loadRooms();
  }

  // ─── Data Loading ──────────────────────────────────────────────────────────

  loadRooms(): void {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ rooms: Room[] }>(GET_ROOMS_QUERY, {
        organizationId: orgId ? String(orgId) : null,
      })
      .subscribe({
        next: (res) => {
          this.rooms.set(res?.rooms || []);
          this.isLoading.set(false);
        },
        error: (err: any) => {
          console.error('Failed to load rooms:', err);
          this.showError('Unable to load rooms from server.');
          this.isLoading.set(false);
        },
      });
  }

  // ─── Modal Management ──────────────────────────────────────────────────────

  openAddModal(): void {
    this.editingRoom.set(null);
    this.formNumber.set('');
    this.formName.set('');
    this.formRoomType.set('Classroom');
    this.formCapacity.set(40);
    this.formStatus.set('ACTIVE');
    this.isModalOpen.set(true);
  }

  openEditModal(room: Room): void {
    this.editingRoom.set(room);
    this.formNumber.set(room.number);
    this.formName.set(room.name);
    this.formRoomType.set(room.roomType || 'Classroom');
    this.formCapacity.set(room.capacity || 40);
    this.formStatus.set(room.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingRoom.set(null);
  }

  // ─── Action Menu ───────────────────────────────────────────────────────────

  toggleActionMenu(id: string, event: Event): void {
    event.stopPropagation();
    this.activeActionMenuId.update((curr) => (curr === id ? null : id));
  }

  closeActionMenu(): void {
    this.activeActionMenuId.set(null);
  }

  // ─── CRUD Actions ──────────────────────────────────────────────────────────

  saveRoom(): void {
    const num = this.formNumber().trim();
    const name = this.formName().trim();
    if (!num) {
      this.showError('Room number is required.');
      return;
    }
    if (!name) {
      this.showError('Room name is required.');
      return;
    }

    this.isSaving.set(true);
    const orgId = this.currentOrg()?.id;
    const editing = this.editingRoom();

    const input: RoomInput = {
      id: editing ? editing.id : null,
      number: num,
      name,
      roomType: this.formRoomType(),
      capacity: Number(this.formCapacity()) || 40,
      status: this.formStatus(),
      organizationId: orgId ? String(orgId) : null,
    };

    this.graphql
      .mutate<{ saveRoom: Room }>(SAVE_ROOM_MUTATION, { input })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeModal();
          this.showToast(editing ? 'Room updated successfully.' : 'Room added successfully.');
          this.loadRooms();
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to save room:', err);
          this.showError(err?.message || 'Error saving room.');
        },
      });
  }

  confirmDelete(room: Room): void {
    this.closeActionMenu();
    this.deletingRoom.set(room);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingRoom.set(null);
  }

  deleteRoom(): void {
    const room = this.deletingRoom();
    if (!room) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteRoom: boolean }>(DELETE_ROOM_MUTATION, { id: room.id })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeDeleteModal();
          this.showToast(`Room "${room.number}" deleted.`);
          this.loadRooms();
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to delete room:', err);
          this.showError(err?.message || 'Error deleting room.');
        },
      });
  }

  toggleStatus(room: Room): void {
    this.closeActionMenu();
    this.graphql
      .mutate<{ toggleRoomStatus: Room }>(TOGGLE_ROOM_STATUS_MUTATION, { id: room.id })
      .subscribe({
        next: (res: any) => {
          const newStatus = res?.toggleRoomStatus?.status || 'UPDATED';
          this.showToast(`Room status set to ${newStatus}.`);
          this.loadRooms();
        },
        error: (err: any) => {
          console.error('Error toggling status:', err);
          this.showError('Unable to toggle room status.');
        },
      });
  }

  // ─── Notifications ─────────────────────────────────────────────────────────

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 3500);
  }

  showError(msg: string): void {
    this.errorMessage.set(msg);
    setTimeout(() => {
      this.errorMessage.set('');
    }, 4000);
  }
}

