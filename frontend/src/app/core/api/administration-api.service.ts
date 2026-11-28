import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiAdminProduct, ApiCostDetail, ApiDashboardSummary, ApiOfficialScenarioResponse, ApiPriceHistoryRecord, ApiRecommendationHistoryItem, ApiRecommendationsResponse, ApiTeamUser, ApiUser, ApiWasteRecord, BeefDemoResponse, CreateProductRequest, CreateTeamUserRequest, CreateWasteRequest, ProductRecipeInput, ReviewRecommendationRequest, ReviewRecommendationResponse, UpdateIngredientPriceRequest } from './contracts';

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

  products(): Observable<ApiAdminProduct[]> {
    return this.http.get<ApiAdminProduct[]>('/api/admin/products');
  }

  createProduct(request: CreateProductRequest): Observable<{ product: { id: string } }> {
    return this.http.post<{ product: { id: string } }>('/api/admin/products', request);
  }

  updateProductPrice(id: string, salePrice: number): Observable<{ product: { id: string } }> {
    return this.http.patch<{ product: { id: string } }>(`/api/admin/products/${encodeURIComponent(id)}/price`, { salePrice });
  }

  updateProductRecipe(id: string, recipe: ProductRecipeInput[]): Observable<{ ok: boolean }> {
    return this.http.patch<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}/recipe`, { recipe });
  }

  applyBeefPrice(): Observable<BeefDemoResponse> {
    return this.http.post<BeefDemoResponse>('/api/admin/prices/beef-demo', {});
  }

  updateIngredientPrice(request: UpdateIngredientPriceRequest): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>('/api/admin/prices', request);
  }

  priceHistory(): Observable<ApiPriceHistoryRecord[]> {
    return this.http.get<ApiPriceHistoryRecord[]>('/api/admin/prices/history');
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

  teamUsers(): Observable<ApiTeamUser[]> {
    return this.http.get<ApiTeamUser[]>('/api/admin/users');
  }

  createTeamUser(request: CreateTeamUserRequest): Observable<{ user: ApiUser }> {
    return this.http.post<{ user: ApiUser }>('/api/admin/users', request);
  }

  setTeamUserActive(id: string | number, active: boolean): Observable<ApiTeamUser> {
    return this.http.patch<ApiTeamUser>(`/api/admin/users/${encodeURIComponent(String(id))}/active`, { active });
  }
}
