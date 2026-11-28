import type { SessionRole } from '../auth/session-role';

export type MeasurementUnit = 'g' | 'ml' | 'unid';
export type OrderMode = 'mesa' | 'para_llevar';
export type PreparationArea = 'cocina' | 'barra';
export type PreparationStatus = 'pendiente' | 'en_preparacion' | 'listo';
export type RecommendationStatus = 'pendiente' | 'aceptada' | 'descartada';

export interface ApiSession {
  id: string;
  displayName: string;
  role: SessionRole;
}

export interface ProductOption {
  id: string;
  name: string;
  category: 'plato' | 'bebida';
  area: PreparationArea;
  salePriceBs: number;
  available: boolean;
}

export interface OrderDraft {
  mode: OrderMode;
  tableNumber?: number;
  items: Array<{ productId: string; quantity: number }>;
}

export interface OrderCommandSummary {
  area: PreparationArea;
  status: PreparationStatus;
  itemCount: number;
}

export interface StockAlert {
  ingredientId: string;
  name: string;
  unit: MeasurementUnit;
  currentStock: number;
  minimumStock: number;
}

export interface OrderReceipt {
  id: string;
  number: number;
  mode: OrderMode;
  tableNumber?: number;
  status: PreparationStatus;
  totalBs: number;
  createdAt: string;
  commands: OrderCommandSummary[];
  stockAlerts: StockAlert[];
}

export interface InventoryItem {
  ingredientId: string;
  name: string;
  unit: MeasurementUnit;
  currentStock: number;
  minimumStock: number;
  alert: boolean;
}

export interface ProductMargin {
  productId: string;
  name: string;
  salePriceBs: number;
  unitCostBs: number;
  grossMarginPercent: number;
  costChangeBs: number;
}

export interface RecommendationEvidence {
  label: string;
  value: string | number;
  unit?: string;
}

export interface AiRecommendation {
  id: string;
  type: 'compras' | 'demanda' | 'anomalias' | 'precios';
  summary: string;
  reasoning: string;
  evidence: RecommendationEvidence[];
  traditionalComparison: string;
  status: RecommendationStatus;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string>;
}
