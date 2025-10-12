import { Component, AfterViewInit, Output, EventEmitter } from '@angular/core';
import * as L from 'leaflet';

@Component({
  selector: 'app-map-selector',
  template: `<div id="map" style="height: 400px; border-radius: 8px;"></div>`,
  standalone: true,
})
export class MapSelectorComponent implements AfterViewInit {
  @Output() locationSelected = new EventEmitter<{ lat: number, lng: number }>();
  private map: L.Map | undefined;
  private marker: L.Marker | undefined;

  // Use a custom icon for the marker
  private customIcon = L.icon({
    iconUrl: 'marker-icon.png', // Make sure you have a marker icon in your assets
    shadowUrl: 'marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  ngAfterViewInit(): void {
    this.initMap();
    this.centerOnUserLocation();
  }

  private initMap(): void {
    this.map = L.map('map', {
      center: [20.5937, 78.9629], // Default center (India)
      zoom: 5
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.updateMarker(e.latlng);
    });
  }

  private centerOnUserLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(position => {
        const latlng = { lat: position.coords.latitude, lng: position.coords.longitude };
        this.map?.setView(latlng, 13);
        this.updateMarker(latlng);
      });
    }
  }
  
  private updateMarker(latlng: L.LatLngExpression): void {
    if (this.marker) {
      this.marker.setLatLng(latlng);
    } else {
      this.marker = L.marker(latlng, { icon: this.customIcon }).addTo(this.map!);
    }
    // Emit the selected coordinates
    if ('lat' in latlng && 'lng' in latlng) {
        this.locationSelected.emit({ lat: latlng.lat, lng: latlng.lng });
    }
  }
}

