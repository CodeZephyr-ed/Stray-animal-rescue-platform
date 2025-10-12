import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs'; // Import Subscription for cleanup
import { CaseService } from '../../../services/case.service';
import { SocketService } from '../../../services/socket'; // Import the SocketService

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-dashboard.html',
  styleUrls: ['./user-dashboard.css']
})
export class UserDashboardComponent implements OnInit, OnDestroy {
  totalCases = 0;
  ongoingCases = 0;
  latestOngoingCase: any = null;

  // A property to hold our socket subscription
  private caseUpdateSub: Subscription | undefined;

  constructor(
    private caseService: CaseService,
    private socketService: SocketService // Inject the SocketService
  ) {}

  ngOnInit(): void {
    // 1. Load the initial state of the dashboard
    this.loadDashboardData();

    // 2. Listen for real-time updates to cases
    // This will fire when a volunteer accepts or resolves one of OUR cases
    this.caseUpdateSub = this.socketService.listen<any>('caseUpdated').subscribe((updatedCase: any) => {
      console.log('Case update received on user dashboard:', updatedCase);
      // An update occurred, so we reload all data for this user to get the latest status
      this.loadDashboardData();
    });
  }

  ngOnDestroy(): void {
    // 3. Unsubscribe when the component is destroyed to prevent memory leaks
    this.caseUpdateSub?.unsubscribe();
  }

  loadDashboardData(): void {
    this.caseService.getMyCases().subscribe(cases => {
      this.totalCases = cases.length;
      const ongoing = cases.filter(c => c.status !== 'Resolved' && c.status !== 'Closed');
      this.ongoingCases = ongoing.length;
      this.latestOngoingCase = null; // Reset before recalculating

      if (ongoing.length > 0) {
        // Sort by the most recently created date to find the latest case
        this.latestOngoingCase = ongoing.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      }
    });
  }
}