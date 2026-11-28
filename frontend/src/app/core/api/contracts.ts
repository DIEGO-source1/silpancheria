export type ApiRole = 'admin' | 'cashier' | 'kitchen';
export type ApiNumber = number | string;
export type ApiOrderMode = 'Mesa' | 'Para llevar';
export type ApiOrderStatus = 'Pendiente' | 'En preparación' | 'Listo' | 'Entregado';
export type ApiPreparationArea = 'Cocina' | 'Barra';
export type ApiMeasurementUnit = 'g' | 'ml' | 'unid';

export interface ApiUser {
  id: ApiNumber;
  name: string;
  email: string;
  role: ApiRole;
}

export interface ApiTeamUser extends ApiUser {
  active: boolean;
  created_at: string;
}

export interface CreateTeamUserRequest {
  name: string;
  email: string;
  password: string;
  role: 'cashier' | 'kitchen';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: ApiUser;
}

export interface CurrentUserResponse {
  user: ApiUser;
}

export interface ApiProduct {
  id: string;
  name: string;
  category: 'Platos' | 'Bebidas';
  area: ApiPreparationArea;
  price: ApiNumber;
}

export interface ApiRecipeLine { ingredientId: string; name: string; unit: ApiMeasurementUnit; quantity: number; unitCost: number }
export interface ApiAdminProduct { id: string; name: string; category: 'Platos' | 'Bebidas'; area: ApiPreparationArea; salePrice: number; currentCost: number; recipe: ApiRecipeLine[] }
export interface ProductRecipeInput { ingredientId: string; quantity: number }
export interface CreateProductRequest { name: string; category: 'Platos' | 'Bebidas'; salePrice: number; recipe: ProductRecipeInput[] }

export interface CreateOrderRequest {
  mode: ApiOrderMode;
  tableNumber?: string | number;
  items: Array<{ productId: string; quantity: number }>;
}

export interface ApiOrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice?: ApiNumber;
  unitCost?: ApiNumber;
  area: ApiPreparationArea;
}

export interface ApiOrder {
  id: ApiNumber;
  mode: ApiOrderMode;
  table_number: string | null;
  status: ApiOrderStatus;
  total: ApiNumber;
  created_at: string;
  items?: ApiOrderItem[];
  area_status?: Array<{ area: ApiPreparationArea; status: ApiOrderStatus }>;
}

export interface CreateOrderResponse {
  order: ApiOrder;
  consumption: Record<string, number>;
  alerts: string[];
  comandas: Record<ApiPreparationArea, Array<{
    p: { id: string; name: string; area: ApiPreparationArea; category: 'Platos' | 'Bebidas'; sale_price: ApiNumber };
    quantity: number;
    unitCost: ApiNumber;
  }>>;
}

export interface UpdateOrderStatusRequest {
  area: ApiPreparationArea;
  status: ApiOrderStatus;
}

export interface ApiKitchenComanda {
  order_id: ApiNumber;
  mode: ApiOrderMode;
  table_number: string | null;
  total: ApiNumber;
  created_at: string;
  area: ApiPreparationArea;
  status: ApiOrderStatus;
  items: ApiOrderItem[];
}

export interface ApiKitchenOrdersResponse {
  kitchen: ApiKitchenComanda[];
  bar: ApiKitchenComanda[];
}

export interface ApiInventoryItem {
  id: string;
  name: string;
  unit: ApiMeasurementUnit;
  supplier_id: string;
  supplier_name?: string;
  unit_cost: ApiNumber;
  initial_stock: ApiNumber;
  minimum_stock: ApiNumber;
  stock: ApiNumber;
}

export interface ApiStockAlert {
  id: string;
  name: string;
  stock: ApiNumber;
  minimum_stock: ApiNumber;
  unit: ApiMeasurementUnit;
}
export interface AdjustStockResponse { item: Pick<ApiInventoryItem, 'id' | 'name' | 'unit' | 'stock' | 'minimum_stock'>; difference: number }

export interface ApiProductCost {
  id: string;
  name: string;
  sale_price: ApiNumber;
  cost: ApiNumber;
  margin?: ApiNumber;
}

export interface ApiCostDetail {
  id: string;
  name: string;
  sale_price: ApiNumber;
  current_cost: ApiNumber;
  margin_pct: ApiNumber;
  cost_delta: ApiNumber;
}

export interface ApiDashboardSummary {
  sales: ApiNumber;
  activeOrders: number;
  stockAlerts: number;
  costs: ApiProductCost[];
}

export interface ApiOfficialScenarioResponse {
  ok: boolean;
  orders: ApiOrder[];
  officialStock: { beef: ApiNumber; orange: ApiNumber; soda: ApiNumber; containers: ApiNumber };
}

export interface UpdateIngredientPriceRequest {
  ingredientId: string;
  unitCost: number;
  note?: string;
}
export interface ApiPriceHistoryRecord { id: string; ingredient_id: string; ingredient_name: string; supplier_name: string | null; unit: ApiMeasurementUnit; unit_cost: ApiNumber; recorded_at: string; created_at: string; note: string | null }

export interface BeefDemoResponse {
  ok: boolean;
  costs: ApiProductCost[];
}

export interface ApiTraditionalRecommendation {
  ingredientId: string;
  ingredient: string;
  buy: ApiNumber;
  unit: ApiMeasurementUnit;
}

export interface ApiPurchaseSuggestion {
  ingredientId: string;
  name: string;
  unit: ApiMeasurementUnit;
  stock: number;
  minimumStock: number;
  avgDailyUse: number;
  traditionalBuy: number;
  aiSuggestedBuy: number;
  unitCost: number;
  supplier: string | null;
  reason: string;
}

export interface ApiPriceSuggestion {
  productId: string;
  name: string;
  currentPrice: number;
  suggestedPrice: number;
  baseCost: number;
  currentCost: number;
  costDelta: number;
  drivers: string[];
  reason: string;
}

export interface ApiWaitingOrder {
  id: ApiNumber;
  mode: ApiOrderMode;
  tableNumber: string | null;
  status: ApiOrderStatus;
  minutesWaiting: number;
}

export interface ApiRecommendationsResponse {
  recommendationId: ApiNumber;
  status: 'Pendiente' | 'Aprobada' | 'Descartada';
  createdAt: string;
  suggestions: ApiPurchaseSuggestion[];
  traditional: ApiTraditionalRecommendation[];
  priceSuggestions: ApiPriceSuggestion[];
  waitingOrders: ApiWaitingOrder[];
  source: 'local';
  ai: string;
  comparison: {
    traditionalRule: string;
    example: { beef: number; orange: number };
  };
  requiresHumanApproval: boolean;
}

export interface ReviewRecommendationRequest {
  decision: 'Aprobada' | 'Descartada';
  note?: string;
}

export interface ReviewRecommendationResponse {
  ok: boolean;
  review: { id: ApiNumber; status: 'Aprobada' | 'Descartada'; reviewed_at: string; review_note: string };
  appliedPrices?: Array<{ productId: string; price: number }>;
}

export interface ApiRecommendationHistoryItem {
  id: ApiNumber;
  created_at: string;
  status: 'Pendiente' | 'Aprobada' | 'Descartada';
  payload: { suggestions: ApiPurchaseSuggestion[]; critical: ApiPurchaseSuggestion[]; generatedAt: string; priceSuggestions?: ApiPriceSuggestion[]; waitingOrders?: ApiWaitingOrder[]; source?: 'local'; comparison?: ApiRecommendationsResponse['comparison'] };
  traditional: ApiTraditionalRecommendation[];
  ai_text: string;
  reviewed_at: string | null;
  review_note: string | null;
}

export interface ApiWasteRecord {
  id: string;
  recorded_at: string;
  ingredient_id: string;
  ingredient_name: string;
  quantity: ApiNumber;
  reason: string;
}

export interface CreateWasteRequest {
  ingredientId: string;
  quantity: number;
  reason: string;
}

export interface ApiError {
  error: string;
}
