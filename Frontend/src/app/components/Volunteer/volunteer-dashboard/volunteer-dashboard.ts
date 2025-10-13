import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { CaseService } from '../../../services/case.service';
import { SocketService } from '../../../services/socket';
import { CaseMapComponent } from '../../shared/case-map/case-map';
import { ImageUploaderComponent } from '../../shared/image-uploader/image-uploader';


@Component({
  selector: 'app-volunteer-dashboard',
  standalone: true,
  imports: [CommonModule, CaseMapComponent, ImageUploaderComponent],
  templateUrl: './volunteer-dashboard.html',
  styleUrls: ['./volunteer-dashboard.css']
})
export class VolunteerDashboardComponent implements OnInit, OnDestroy {
  // Data for the main dashboard
  resolvedCasesCount = 0;
  activeCases: any[] = [];
  availableCases: any[] = [];
  
  // THE FIX: Create a new property to hold the combined array for the map
  allMapCases: any[] = [];

  // ... (State for modals is the same)
  isNewCaseModalVisible = false;
  newCaseToShow: any = null;
  isResolveModalVisible = false;
  caseToResolve: any = null;
  resolutionProofBase64: string | null = null;
  isSubmittingResolution = false;

  // ... (General state is the same)
  errorMessage: string | null = null;
  private subscriptions = new Subscription();

  constructor(
    private caseService: CaseService,
    private socketService: SocketService
  ) {}

  ngOnInit(): void {
    this.loadData();
    this.listenForUpdates();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadData(): void {
    // Fetch cases assigned to this volunteer
    this.caseService.getVolunteerCases().subscribe(myCases => {
      this.activeCases = myCases.filter(c => c.status === 'In Progress');
      this.resolvedCasesCount = myCases.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;
      this.updateMapCases(); // <-- THE FIX: Update the map array
    });

    // Fetch all currently available cases on initial load
    this.caseService.getAvailableCases().subscribe(available => {
        this.availableCases = available;
        this.updateMapCases(); // <-- THE FIX: Update the map array
    });
  }

  listenForUpdates(): void {
    const newCaseSub = this.socketService.listen<any>('newCaseAvailable').subscribe((newCase: any) => {
      this.availableCases.unshift(newCase);
      this.updateMapCases(); // <-- THE FIX: Update the map array
      
      if (!this.isNewCaseModalVisible && !this.isResolveModalVisible) {
        this.newCaseToShow = newCase;
        this.isNewCaseModalVisible = true;
      }
    });

    const caseUpdateSub = this.socketService.listen<any>('caseUpdated').subscribe(() => {
      this.loadData(); // This already calls updateMapCases() internally
    });

    this.subscriptions.add(newCaseSub);
    this.subscriptions.add(caseUpdateSub);
  }

  // THE FIX: A new helper method to combine the arrays
  updateMapCases(): void {
    this.allMapCases = [...this.activeCases, ...this.availableCases];
  }
  // Action for both the modal 'Accept' and list 'Accept' buttons
  onAcceptCase(caseId: string): void {
    this.caseService.acceptCase(caseId).subscribe({
      next: () => {
        // If the modal was open for this case, close it
        if (this.isNewCaseModalVisible && this.newCaseToShow?._id === caseId) {
          this.isNewCaseModalVisible = false;
          this.newCaseToShow = null;
        }
        // The 'caseUpdated' socket event will trigger a full data reload
      },
      error: (err) => {
        this.errorMessage = err.error.message || 'Could not accept case. It may have been taken.';
        // Also close the modal on error and reload data
        this.isNewCaseModalVisible = false;
        this.newCaseToShow = null;
        this.loadData();
      }
    });
  }

  onDeclineFromModal(): void {
    // Hide the modal, but leave the case in the "Available Cases" list
    this.isNewCaseModalVisible = false;
    this.newCaseToShow = null;
  }

  // --- Actions for the Resolve Case Modal ---
  openResolveModal(caseItem: any): void {
    this.caseToResolve = caseItem;
    this.resolutionProofBase64 = null;
    this.isResolveModalVisible = true;
  }

  onProofImageSelected(base64: string): void {
    this.resolutionProofBase64 = base64;
  }

  onResolveSubmit(): void {
    if (!this.caseToResolve || !this.resolutionProofBase64) return;
    
    this.isSubmittingResolution = true;
    this.errorMessage = null;

    this.caseService.resolveCase(this.caseToResolve._id, this.resolutionProofBase64).subscribe({
      next: () => {
        this.isSubmittingResolution = false;
        this.isResolveModalVisible = false;
        // The 'caseUpdated' socket event will handle the data refresh
      },
      error: (err) => {
        this.isSubmittingResolution = false;
        this.errorMessage = err.error.message || 'Failed to resolve case.';
      }
    });
  }
}