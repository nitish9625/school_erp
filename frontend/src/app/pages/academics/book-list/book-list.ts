import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services';

export interface PrescribedBook {
  id: string;
  className: string;
  subject: string;
  bookTitle: string;
  publisher: string;
  isbn: string;
  price: number;
}

@Component({
  selector: 'app-book-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './book-list.html',
})
export class BookListPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly selectedClass = signal<string>('Grade 5');

  readonly books = signal<PrescribedBook[]>([
    { id: '1', className: 'Grade 5', subject: 'English', bookTitle: 'Marigold Book 5', publisher: 'NCERT', isbn: '978-8174508133', price: 65 },
    { id: '2', className: 'Grade 5', subject: 'Mathematics', bookTitle: 'Math-Magic Book 5', publisher: 'NCERT', isbn: '978-8174508140', price: 70 },
    { id: '3', className: 'Grade 5', subject: 'Environmental Studies', bookTitle: 'Looking Around (EVS)', publisher: 'NCERT', isbn: '978-8174508157', price: 75 },
    { id: '4', className: 'Grade 5', subject: 'Hindi', bookTitle: 'Rimjhim Bhag 5', publisher: 'NCERT', isbn: '978-8174508164', price: 65 },
    { id: '5', className: 'Grade 5', subject: 'Computer Science', bookTitle: 'Code Craft - Level 5', publisher: 'Oxford University Press', isbn: '978-0199491123', price: 290 },
  ]);

  readonly filteredBooks = computed(() => {
    return this.books().filter((b) => b.className === this.selectedClass());
  });

  readonly totalCost = computed(() =>
    this.filteredBooks().reduce((sum, b) => sum + b.price, 0)
  );

  printBookList() {
    window.print();
  }
}
