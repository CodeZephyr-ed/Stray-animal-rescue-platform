import { Component, Input, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import * as L from 'leaflet';

// Re-using the icon fix for default marker paths
const iconRetinaUrl = 'assets/marker-icon-2x.png';
const iconUrl = 'assets/marker-icon-red.png'; // Use the red icon for cases
const shadowUrl = 'assets/marker-shadow.png';
const iconDefault = L.icon({
  iconRetinaUrl, iconUrl, shadowUrl,
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = iconDefault;

@Component({
  selector: 'app-single-case-map',
  standalone: true,
  imports: [],
  // Use a dynamic ID to prevent conflicts if multiple maps are ever on the same page
  template: `<div [id]="mapId" style="height: 250px; width: 100%; border-radius: 8px;"></div>`,
})
export class SingleCaseMapComponent implements AfterViewInit, OnChanges {
  // Receive the specific case to display from the parent component
  @Input() case: any;
  
  // Generate a unique ID for the map container
  public mapId = `single-map-${Math.random().toString(36).substring(2)}`;
  
  private map!: L.Map;
  private marker: L.Marker | undefined;

  ngAfterViewInit(): void {
    // We only initialize the map after the view is ready
    if (this.case) {
      this.initMap();
    }
  }
  
  // This hook ensures that if the case data changes, the map updates
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['case'] && this.map && this.case) {
      this.updateMap();
    }
  }

  private initMap(): void {
    if (!this.case?.location?.coordinates) return;

    const [lng, lat] = this.case.location.coordinates;
    
    this.map = L.map(this.mapId, {
      center: [lat, lng],
      zoom: 14 // Zoom in closer for a single case
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    this.marker = L.marker([lat, lng]).addTo(this.map);

    // CRITICAL: Force the map to resize correctly inside the modal
    setTimeout(() => this.map.invalidateSize(), 0);
  }

  private updateMap(): void {
    if (!this.case?.location?.coordinates) return;
    const [lng, lat] = this.case.location.coordinates;
    const latLng = L.latLng(lat, lng);
    this.map.setView(latLng, 14);
    this.marker?.setLatLng(latLng);
  }
}