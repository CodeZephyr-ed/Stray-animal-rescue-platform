import { Component, Input, OnChanges, SimpleChanges, AfterViewInit, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';
import 'leaflet-routing-machine';
import { FacilityService } from '../../../services/facility';

// Icon fix code (no changes here)
const iconRetinaUrl = 'assets/marker-icon-2x.png';
const iconUrl = 'assets/marker-icon.png';
const shadowUrl = 'assets/marker-shadow.png';
const iconDefault = L.icon({
  iconRetinaUrl, iconUrl, shadowUrl,
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = iconDefault;


@Component({
  selector: 'app-case-map',
  standalone: true,
  imports: [CommonModule],
  template: `<div id="volunteer-map" style="height: 500px; width: 100%; border-radius: 12px;"></div>`
})
export class CaseMapComponent implements OnInit, AfterViewInit, OnChanges {
  @Input() cases: any[] = [];
  private map!: L.Map;
  private caseMarkersLayer = L.layerGroup();
  private volunteerMarker: L.Marker | undefined;
  
  private facilities: any[] = [];
  private routingControl: L.Routing.Control | null = null;

  // Icon definitions (no changes here)
  private caseIcon = L.icon({ iconUrl: 'assets/marker-icon-red.png', shadowUrl: 'assets/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] });
  private volunteerIcon = L.icon({ iconUrl: 'assets/marker-icon-blue.png', shadowUrl: 'assets/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] });
  private facilityIcon = L.icon({ iconUrl: 'assets/marker-icon-green.png', shadowUrl: 'assets/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] });

  constructor(private facilityService: FacilityService) {}

  // --- Component Lifecycle Hooks and Initial Setup (no changes) ---
  ngOnInit(): void { this.facilityService.getFacilities().subscribe(data => { this.facilities = data; if (this.map) { this.addFacilityMarkers(); } }); }
  ngAfterViewInit(): void { this.initMap(); this.updateCaseMarkers(); this.trackVolunteerLocation(); this.addFacilityMarkers(); }
  ngOnChanges(changes: SimpleChanges): void { if (changes['cases'] && this.map) { this.updateCaseMarkers(); } }
  private initMap(): void { this.map = L.map('volunteer-map', { center: [20.5937, 78.9629], zoom: 5 }); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(this.map); this.caseMarkersLayer.addTo(this.map); setTimeout(() => this.map.invalidateSize(), 0); }
  private addFacilityMarkers(): void { if (!this.map || this.facilities.length === 0) return; this.facilities.forEach(facility => { const [lng, lat] = facility.location.coordinates; L.marker([lat, lng], { icon: this.facilityIcon }).addTo(this.map).bindPopup(`<b>${facility.name}</b><br>${facility.type}`); }); }
  private updateCaseMarkers(): void { this.caseMarkersLayer.clearLayers(); this.cases.forEach(caseItem => { if (caseItem.location && caseItem.location.coordinates) { const [lng, lat] = caseItem.location.coordinates; const marker = L.marker([lat, lng], { icon: this.caseIcon }).bindPopup(`<b>${caseItem.animal} - ${caseItem.caseType}</b><br>Click to find nearest vet`).on('click', () => { this.calculateShortestPath(caseItem); }); this.caseMarkersLayer.addLayer(marker); } }); }
  
  private calculateShortestPath(caseItem: any): void {
    if (this.facilities.length === 0) {
      alert('Facility locations are still loading. Please try again in a moment.');
      return;
    }

    const caseLocation = L.latLng(caseItem.location.coordinates[1], caseItem.location.coordinates[0]);

    let nearestFacility: any = null;
    let shortestDistance = Infinity;

    this.facilities.forEach(facility => {
      const facilityLocation = L.latLng(facility.location.coordinates[1], facility.location.coordinates[0]);
      const distance = caseLocation.distanceTo(facilityLocation);
      if (distance < shortestDistance) {
        shortestDistance = distance;
        nearestFacility = facility;
      }
    });

    if (!nearestFacility) {
        alert('Could not find a nearby facility.');
        return;
    }
    
    const nearestFacilityLocation = L.latLng(nearestFacility.location.coordinates[1], nearestFacility.location.coordinates[0]);

    if (this.routingControl) {
      this.map.removeControl(this.routingControl);
    }
    
    const plan = new L.Routing.Plan([
        caseLocation,
        nearestFacilityLocation
    ], {
        // THE FIX 1: Return 'false' instead of 'null' to satisfy the TypeScript type definition.
        createMarker: () => false
    });

    this.routingControl = L.Routing.control({
      plan: plan,
      routeWhileDragging: false,
      // THE FIX 2: Remove the 'lineOptions' property to avoid the complex type error.
      // The route will now use the default (blue) line style.
    }).addTo(this.map);
  }

  // --- trackVolunteerLocation (no changes) ---
  private trackVolunteerLocation(): void { if (navigator.geolocation) { navigator.geolocation.watchPosition((position) => { const { latitude, longitude } = position.coords; const latLng = L.latLng(latitude, longitude); if (!this.volunteerMarker) { this.volunteerMarker = L.marker(latLng, { icon: this.volunteerIcon }).addTo(this.map).bindPopup('<b>Your Location</b>'); this.map.setView(latLng, 13); } else { this.volunteerMarker.setLatLng(latLng); } }, (err) => { console.warn(`Could not get location: ${err.message}`); }, { enableHighAccuracy: true }); } }
}