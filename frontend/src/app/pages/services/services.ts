import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services';

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './services.html',
})
export class ServicesPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly activeServiceTab = signal<'TRANSPORT' | 'LIBRARY' | 'HOSTEL' | 'INVENTORY'>('TRANSPORT');

  // Transport Data
  readonly transportRoutes = [
    { routeNo: 'R-01', routeName: 'North City & Model Town', vehicleNo: 'DL 01 A 4321', driver: 'Gurpreet Singh', phone: '+91 98111 55667', studentsCount: 42, status: 'ACTIVE' },
    { routeNo: 'R-02', routeName: 'Civil Lines & Ring Road', vehicleNo: 'DL 01 B 8899', driver: 'Mohan Lal', phone: '+91 98222 33445', studentsCount: 38, status: 'ACTIVE' },
    { routeNo: 'R-03', routeName: 'South Ext & Green Park', vehicleNo: 'DL 01 C 1212', driver: 'Satish Yadav', phone: '+91 98333 77889', studentsCount: 45, status: 'ACTIVE' },
  ];

  // Library Data
  readonly libraryBooks = [
    { isbn: '978-0143330836', title: 'Malgudi Days', author: 'R.K. Narayan', category: 'Fiction / English', totalCopies: 15, availableCopies: 9 },
    { isbn: '978-0199105434', title: 'Oxford Advanced Dictionary', author: 'Oxford Press', category: 'Reference', totalCopies: 25, availableCopies: 21 },
    { isbn: '978-9352923588', title: 'Concepts of Physics (Vol 1)', author: 'H.C. Verma', category: 'Science / Physics', totalCopies: 30, availableCopies: 14 },
    { isbn: '978-8174504920', title: 'Mathematics Exemplar Grade 10', author: 'NCERT', category: 'Mathematics', totalCopies: 40, availableCopies: 28 },
  ];

  // Hostel Data
  readonly hostelRooms = [
    { roomNo: 'H-101', building: 'Boys Hostel Wing A', floor: '1st Floor', capacity: 3, occupied: 3, warden: 'Mr. Arvind Joshi' },
    { roomNo: 'H-102', building: 'Boys Hostel Wing A', floor: '1st Floor', capacity: 3, occupied: 2, warden: 'Mr. Arvind Joshi' },
    { roomNo: 'G-201', building: 'Girls Hostel Wing B', floor: '2nd Floor', capacity: 2, occupied: 2, warden: 'Mrs. Neha Kulkarni' },
    { roomNo: 'G-202', building: 'Girls Hostel Wing B', floor: '2nd Floor', capacity: 2, occupied: 1, warden: 'Mrs. Neha Kulkarni' },
  ];

  // Inventory Data
  readonly inventoryItems = [
    { assetTag: 'AST-IT-101', name: 'Dell OptiPlex Desktop 7090', category: 'IT & Computers', location: 'Senior Computer Lab', qty: 35, condition: 'GOOD' },
    { assetTag: 'AST-SCI-204', name: 'Compound Microscope 1000x', category: 'Lab Equipment', location: 'Biology Laboratory', qty: 24, condition: 'GOOD' },
    { assetTag: 'AST-FUR-310', name: 'Classroom Ergonomic Dual Desk', category: 'Furniture', location: 'Block B Classrooms', qty: 120, condition: 'GOOD' },
    { assetTag: 'AST-SPO-405', name: 'Basketball & Volleyball Kit', category: 'Sports', location: 'Sports Complex', qty: 18, condition: 'FAIR' },
  ];
}
