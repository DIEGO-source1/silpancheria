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
}

export interface CreateOrderResponse {
  order: ApiOrder;
  consumption: Record<string, number>;
  alerts: string[];
}

export interface UpdateOrderStatusRequest {
  status: ApiOrderStatus;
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

export interface ApiProductCost {
  id: string;
  name: string;
  sale_price: ApiNumber;
  cost: ApiNumber;
  margin?: ApiNumber;
}

export interface ApiDashboardSummary {
  sales: ApiNumber;
  activeOrders: number;
  stockAlerts: number;
  costs: ApiProductCost[];
}

export interface UpdateIngredientPriceRequest {
  ingredientId: string;
  unitCost: number;
  note?: string;
}

export interface BeefDemoResponse {
  ok: boolean;
  costs: ApiProductCost[];
}

export interface ApiTraditionalRecommendation {
  ingredient: string;
  buy: ApiNumber;
}

export interface ApiRecommendationsResponse {
  traditional: ApiTraditionalRecommendation[];
  ai: string | null;
  source: {
    inventory: ApiInventoryItem[];
    priceHistory: Array<{ ingredient_id: string; unit_cost: ApiNumber; recorded_at: string }>;
    sales: Array<{ product_id: string; qty: ApiNumber }>;
  };
  requiresHumanApproval: boolean;
}

export interface ApiWasteRecord {
  id: string;
  recorded_at: string;
  ingredient_id: string;
  ingredient_name: string;
  quantity: ApiNumber;
  reason: string;
}

export interface ApiError {
  error: string;
}
