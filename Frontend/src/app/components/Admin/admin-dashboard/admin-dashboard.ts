import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseService } from '../../../services/case.service';

// This is the correct import path for ng2-charts v4+
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartType } from 'chart.js'; // Import Chart types from chart.js

import { CaseMapComponent } from '../../shared/case-map/case-map';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule, 
    NgChartsModule, 
    CaseMapComponent
  ],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.css']
})
export class AdminDashboardComponent implements OnInit {
  analyticsData: any = null;
  hotspotCases: any[] = [];

  // Chart Configurations
  public statusChartType: ChartType = 'pie';
  public volunteerChartType: ChartType = 'bar';

  public statusChartData: ChartConfiguration['data'] = { labels: [], datasets: [] };
  public volunteerChartData: ChartConfiguration['data'] = { labels: [], datasets: [] };
  
  public chartOptions: ChartConfiguration['options'] = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
        labels: { color: '#e0e0e0' }
      }
    },
    scales: {
      x: {
        ticks: { color: '#c0c0c0' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' }
      },
      y: {
        ticks: { color: '#c0c0c0' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' }
      }
    }
  };

  averageResolutionTime: string = 'N/A'; // <-- New property


  constructor(private caseService: CaseService) {}

  ngOnInit(): void {
    this.caseService.getAnalytics().subscribe(data => {
      this.analyticsData = data;
      this.prepareCharts();
      this.formatAverageTime(data.averageResolutionTime); // <-- Call the new formatter
      this.hotspotCases = data.hotspots.map((spot: any) => ({
        address: `${spot._id} (${spot.count} cases)`,
        location: { coordinates: spot.coords }
      }));
    });
  }

  prepareCharts(): void {
    if (!this.analyticsData) return;

    // Prepare data for the Case Status pie chart
    this.statusChartData = {
      labels: this.analyticsData.statsByStatus.map((s: any) => s._id),
      datasets: [{
        data: this.analyticsData.statsByStatus.map((s: any) => s.count),
        backgroundColor: ['#3f8ff0', '#28a745', '#ffc107', '#dc3545', '#6c757d'],
        hoverBackgroundColor: ['#2a72cc', '#218838', '#e0a800', '#c82333', '#5a6268'],
        borderColor: '#1c233a' // Add a border to make slices distinct
      }]
    };

    // Prepare data for the Volunteer Performance bar chart
    this.volunteerChartData = {
      labels: this.analyticsData.volunteerPerformance.map((v: any) => v.volunteerName),
      datasets: [{
        data: this.analyticsData.volunteerPerformance.map((v: any) => v.resolvedCount),
        label: 'Resolved Cases',
        backgroundColor: '#5a67d8',
        hoverBackgroundColor: '#4a55b8',
        borderRadius: 4
      }]
    };
  }

    formatAverageTime(ms: number): void {
    if (!ms || ms === 0) {
      this.averageResolutionTime = 'N/A';
      return;
    }
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    this.averageResolutionTime = `${hours}h ${minutes}m`;
  }
}