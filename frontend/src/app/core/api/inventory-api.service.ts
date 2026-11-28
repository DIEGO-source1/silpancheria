import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdjustStockResponse, ApiInventoryItem, ApiStockAlert } from './contracts';

@Injectable({ providedIn: 'root' })
export class InventoryApiService {
  private readonly http = inject(HttpClient);

  inventory(): Observable<ApiInventoryItem[]> {
    return this.http.get<ApiInventoryItem[]>('/api/inventory');
  }

  alerts(): Observable<ApiStockAlert[]> {
    return this.http.get<ApiStockAlert[]>('/api/stock-alerts');
  }

  adjustStock(id: string, stock: number): Observable<AdjustStockResponse> {
    return this.http.patch<AdjustStockResponse>(`/api/admin/inventory/${encodeURIComponent(id)}/stock`, { stock });
  }
}
