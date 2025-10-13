import { Component, Input, OnChanges, SimpleChanges, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';

@Component({
  selector: 'app-case-map',
  standalone: true,
  imports: [CommonModule],
  template: `<div id="volunteer-map" style="height: 500px; width: 100%; border-radius: 12px;"></div>`
})
export class CaseMapComponent implements AfterViewInit, OnChanges {
  @Input() cases: any[] = []; // Input for all cases to be displayed
  private map!: L.Map;
  private markersLayer = L.layerGroup(); // A layer to hold all case markers

  // Define custom icons
  private caseIcon = L.icon({
    iconUrl: 'assets/marker-icon-red.png', // A red marker for cases
    shadowUrl: 'assets/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
  });
  private volunteerIcon = L.icon({
    iconUrl: 'assets/marker-icon-blue.png', // A blue marker for the volunteer
    shadowUrl: 'assets/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
  });

  ngAfterViewInit(): void {
    this.initMap();
    this.updateMarkers();
    this.trackVolunteerLocation();
  }
  
  // This lifecycle hook detects when the input 'cases' array changes
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['cases'] && this.map) {
      this.updateMarkers();
    }
  }

  private initMap(): void {
    this.map = L.map('volunteer-map', {
      center: [20.5937, 78.9629], // Default center (India)
      zoom: 5
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);
    this.markersLayer.addTo(this.map);

    setTimeout(() => this.map.invalidateSize(), 0);
  }

  private updateMarkers(): void {
    this.markersLayer.clearLayers(); // Clear old markers

    this.cases.forEach(caseItem => {
      if (caseItem.location && caseItem.location.coordinates) {
        const [lng, lat] = caseItem.location.coordinates;
        const marker = L.marker([lat, lng], { icon: this.caseIcon })
          .bindPopup(`<b>${caseItem.animal} - ${caseItem.caseType}</b><br>${caseItem.address}`);
        this.markersLayer.addLayer(marker);
      }
    });
  }

  private trackVolunteerLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(position => {
        const { latitude, longitude } = position.coords;
        // For simplicity, we'll just add a marker. A real app might continuously update it.
        L.marker([latitude, longitude], { icon: this.volunteerIcon })
          .bindPopup('<b>Your Location</b>')
          .addTo(this.map)
          .openPopup();
        this.map.setView([latitude, longitude], 13);
      }, (err) => {
        console.warn(`ERROR(${err.code}): ${err.message}`);
      }, {
        enableHighAccuracy: true
      });
    }
  }
}