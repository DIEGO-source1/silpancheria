import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiCostDetail, ApiDashboardSummary, ApiOfficialScenarioResponse, ApiRecommendationHistoryItem, ApiRecommendationsResponse, ApiWasteRecord, BeefDemoResponse, CreateWasteRequest, ReviewRecommendationRequest, ReviewRecommendationResponse, UpdateIngredientPriceRequest } from './contracts';

@Injectable({ providedIn: 'root' })
export class AdministrationApiService {
  private readonly http = inject(HttpClient);

  dashboard(): Observable<ApiDashboardSummary> {
    return this.http.get<ApiDashboardSummary>('/api/dashboard');
  }

  runOfficialScenario(): Observable<ApiOfficialScenarioResponse> {
    return this.http.post<ApiOfficialScenarioResponse>('/api/demo/scenario', {});
  }

  costs(): Observable<ApiCostDetail[]> {
    return this.http.get<ApiCostDetail[]>('/api/admin/costs');
  }

  applyBeefPrice(): Observable<BeefDemoResponse> {
    return this.http.post<BeefDemoResponse>('/api/admin/prices/beef-demo', {});
  }

  updateIngredientPrice(request: UpdateIngredientPriceRequest): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>('/api/admin/prices', request);
  }

  generateRecommendations(): Observable<ApiRecommendationsResponse> {
    return this.http.get<ApiRecommendationsResponse>('/api/admin/recommendations');
  }

  reviewRecommendation(id: string | number, request: ReviewRecommendationRequest): Observable<ReviewRecommendationResponse> {
    return this.http.patch<ReviewRecommendationResponse>(`/api/admin/recommendations/${encodeURIComponent(String(id))}/review`, request);
  }

  recommendationHistory(): Observable<ApiRecommendationHistoryItem[]> {
    return this.http.get<ApiRecommendationHistoryItem[]>('/api/admin/recommendations/history');
  }

  wasteRecords(): Observable<ApiWasteRecord[]> {
    return this.http.get<ApiWasteRecord[]>('/api/admin/waste');
  }

  registerWaste(request: CreateWasteRequest): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>('/api/admin/waste', request);
  }
}
