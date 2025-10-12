import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs'; // Import Subscription for cleanup
import { CaseService } from '../../../services/case.service';
import { SocketService } from '../../../services/socket'; // Import the SocketService

@Component({
  selector: 'app-volunteer-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './volunteer-dashboard.html',
  styleUrls: ['./volunteer-dashboard.css']
})
export class VolunteerDashboardComponent implements OnInit, OnDestroy {
  resolvedCasesCount = 0;
  activeCases: any[] = [];
  availableCases: any[] = [];
  errorMessage: string | null = null;
  
  // A property to hold all our subscriptions
  private subscriptions = new Subscription();

  constructor(
    private caseService: CaseService,
    private socketService: SocketService // Inject the SocketService
  ) {}

  ngOnInit(): void {
    // 1. Load the initial state of the dashboard
    this.loadData();

    // 2. Listen for real-time events from the server
    this.listenForUpdates();
  }

  ngOnDestroy(): void {
    // 3. Unsubscribe from all subscriptions when the component is destroyed
    // This is crucial to prevent memory leaks
    this.subscriptions.unsubscribe();
  }

  loadData(): void {
    // Fetch cases assigned to this volunteer
    this.caseService.getVolunteerCases().subscribe(myCases => {
      this.activeCases = myCases.filter(c => c.status === 'In Progress');
      this.resolvedCasesCount = myCases.filter(c => c.status === 'Resolved').length;
    });

    // Fetch cases available for any volunteer to accept
    this.caseService.getAvailableCases().subscribe(available => {
      this.availableCases = available;
    });
  }

  listenForUpdates(): void {
    // Listen for NEW cases reported by users
    const newCaseSub = this.socketService.listen<any>('newCaseAvailable').subscribe((newCase: any) => {
      console.log('New case received via socket:', newCase);
      // Add the new case to the top of the available list in real-time
      this.availableCases.unshift(newCase);
    });

    // Listen for UPDATES to existing cases (e.g., accepted by another volunteer)
    const caseUpdateSub = this.socketService.listen<any>('caseUpdated').subscribe((updatedCase: any) => {
      console.log('Case update received via socket:', updatedCase);
      // An update occurred, so reload everything to get the most accurate state
      // This handles cases being accepted, resolved, etc., by anyone.
      this.loadData();
    });

    // Add these subscriptions to our main subscription manager
    this.subscriptions.add(newCaseSub);
    this.subscriptions.add(caseUpdateSub);
  }

  onAccept(caseId: string): void {
    this.caseService.acceptCase(caseId).subscribe({
      next: () => {
        // No need to call loadData() here anymore.
        // The backend will emit a 'caseUpdated' event, which our listener will catch,
        // and then it will trigger loadData(). This prevents duplicate reloads.
      },
      error: (err) => {
        this.errorMessage = err.error.message || 'Could not accept case. It may have been taken.';
        // Refresh data immediately on error to see if another volunteer just took the case
        this.loadData();
      }
    });
  }

  onResolve(caseId: string): void {
    const proofUrl = prompt('Please enter the URL of the photo proof:');
    if (proofUrl) {
      this.caseService.resolveCase(caseId, proofUrl).subscribe({
        next: () => {
          // Same as onAccept, the 'caseUpdated' event listener will handle the data refresh.
        },
        error: (err) => {
          this.errorMessage = err.error.message || 'Failed to resolve case.';
        }
      });
    }
  }
}