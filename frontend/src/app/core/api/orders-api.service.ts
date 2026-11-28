import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiKitchenOrdersResponse, ApiOrder, ApiOrderStatus, ApiPreparationArea, ApiProduct, CreateOrderRequest, CreateOrderResponse } from './contracts';

@Injectable({ providedIn: 'root' })
export class OrdersApiService {
  private readonly http = inject(HttpClient);

  products(): Observable<ApiProduct[]> {
    return this.http.get<ApiProduct[]>('/api/products');
  }

  createOrder(request: CreateOrderRequest): Observable<CreateOrderResponse> {
    return this.http.post<CreateOrderResponse>('/api/orders', request);
  }

  orders(): Observable<ApiOrder[]> {
    return this.http.get<ApiOrder[]>('/api/orders');
  }

  kitchenOrders(): Observable<ApiKitchenOrdersResponse> {
    return this.http.get<ApiKitchenOrdersResponse>('/api/kitchen/orders');
  }

  updateAreaStatus(orderId: string | number, area: ApiPreparationArea, status: ApiOrderStatus): Observable<unknown> {
    return this.http.patch(`/api/orders/${encodeURIComponent(String(orderId))}/status`, { area, status });
  }
}
