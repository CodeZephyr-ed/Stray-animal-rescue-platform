import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; // <-- IMPORT THIS
import { CaseService } from '../../../services/case.service';

@Component({
  selector: 'app-history',
  standalone: true, // This confirms it's a standalone component
  imports: [CommonModule], // <-- ADD THIS IMPORTS ARRAY
  templateUrl: './history.html',
  styleUrls: ['./history.css']
})
export class HistoryComponent implements OnInit {
  resolvedCases: any[] = [];

  constructor(private caseService: CaseService) {}

  ngOnInit(): void {
    this.caseService.getMyCases().subscribe(cases => {
      this.resolvedCases = cases.filter(c => c.status === 'Resolved' || c.status === 'Closed');
    });
  }
}