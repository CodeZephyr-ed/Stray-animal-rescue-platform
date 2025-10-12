import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CaseService } from '../../../services/case.service';

@Component({
  selector: 'app-report-case',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './report-case.html',
  styleUrls: ['./report-case.css']
})
export class ReportCaseComponent {
  reportForm: FormGroup;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  // THE FIX: Add the isSubmitting property here.
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private caseService: CaseService,
    private router: Router
  ) {
    this.reportForm = this.fb.group({
      caseType: ['', Validators.required],
      animal: ['', Validators.required],
      imageUrl: ['', Validators.required],
      location: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.reportForm.invalid || this.isSubmitting) {
      this.reportForm.markAllAsTouched();
      return;
    }
    
    this.isSubmitting = true;
    this.errorMessage = null;
    this.successMessage = null;

    this.caseService.reportCase(this.reportForm.value).subscribe({
      next: () => {
        this.successMessage = 'Case reported successfully! Redirecting...';
        this.reportForm.reset(); 
        this.isSubmitting = false;
        setTimeout(() => {
          this.successMessage = null;
          this.router.navigate(['/user/dashboard']);
        }, 2000);
      },
      error: (err) => {
        this.errorMessage = err.error.message || 'Failed to report case.';
        this.isSubmitting = false;
      }
    });
  }
}